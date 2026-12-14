<?php

namespace App\Tests\Command;

use App\Command\SeedDemoCommand;
use App\Demo\DemoData;
use App\Demo\DemoSeeder;
use App\Entity\Organization;
use App\Entity\User;
use App\Repository\UserRepository;
use App\Storage\DocumentStorage;
use App\Tests\DatabaseResetTrait;
use App\Tests\DataServiceMock;
use Doctrine\DBAL\Connection;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Bundle\FrameworkBundle\Console\Application;
use Symfony\Bundle\FrameworkBundle\Test\KernelTestCase;
use Symfony\Component\Clock\Test\ClockSensitiveTrait;
use Symfony\Component\Console\Command\Command;
use Symfony\Component\Console\Tester\CommandTester;
use Symfony\Component\HttpClient\Response\MockResponse;
use Symfony\Component\PasswordHasher\Hasher\UserPasswordHasherInterface;

/**
 * The demo organization. Today is 7 December 2026 in France.
 */
final class SeedDemoCommandTest extends KernelTestCase
{
    use ClockSensitiveTrait;
    use DatabaseResetTrait;

    private EntityManagerInterface $entityManager;
    private Connection $connection;
    private CommandTester $tester;

    protected function setUp(): void
    {
        $kernel = self::bootKernel();
        self::mockTime('2026-12-07 10:00:00 Europe/Paris');
        DataServiceMock::reset();
        $this->entityManager = static::getContainer()->get(EntityManagerInterface::class);
        self::resetDatabase($this->entityManager);
        $this->connection = $this->entityManager->getConnection();
        $this->emptyDocumentsFolder();

        $this->tester = new CommandTester((new Application($kernel))->find('app:demo:seed'));
    }

    protected function tearDown(): void
    {
        $this->emptyDocumentsFolder();
        parent::tearDown();
    }

    public function testCreatesTheTeamWithOnePasswordShownOnce(): void
    {
        self::assertSame(Command::SUCCESS, $this->tester->execute([]));

        $display = $this->tester->getDisplay();
        self::assertSame(1, preg_match('/shown only now\):\s+(\S{20})\s/', $display, $matches));
        $users = static::getContainer()->get(UserRepository::class)->findBy([], ['id' => 'ASC']);
        self::assertCount(\count(DemoData::TEAM), $users);
        $hasher = static::getContainer()->get(UserPasswordHasherInterface::class);
        foreach ($users as $user) {
            self::assertStringEndsWith('@atelier-demo.test', $user->getEmail());
            self::assertStringContainsString($user->getEmail(), $display);
            self::assertSame(DemoData::ORGANIZATION, $user->getOrganization()?->getName());
            self::assertTrue($user->isActivated());
            self::assertTrue($hasher->isPasswordValid($user, $matches[1]));
        }
        self::assertSame('oceane.mercier@atelier-demo.test', DemoSeeder::email('Océane', 'Mercier'));
        // The dates were moved afterwards: every account can still sign in.
        self::assertSame(0, (int) $this->connection->fetchOne('SELECT COUNT(*) FROM app_user WHERE activated_at IS NULL'));
        // Nobody is told by e-mail about a demo account.
        self::assertEmailCount(0);
    }

    public function testTellsAStoryOfProgress(): void
    {
        $scores = [44.6, 72.5];
        DataServiceMock::$handler = static function () use (&$scores): MockResponse {
            return DataServiceMock::score((float) array_shift($scores));
        };

        $this->tester->execute([]);

        $diagnostics = $this->connection->fetchAllAssociative("SELECT status, submitted_at::date AS day, score->>'global' AS global FROM diagnostic ORDER BY submitted_at");
        self::assertSame([
            ['status' => 'submitted', 'day' => '2026-09-08', 'global' => '44.6'],
            ['status' => 'submitted', 'day' => '2026-11-30', 'global' => '72.5'],
        ], $diagnostics);

        // The second score counts the documents that prove the answers.
        $answers = array_column(DataServiceMock::$requests[1]['body']['answers'], 'has_document', 'question_id');
        self::assertTrue($answers['safety.risques.01']);
        self::assertFalse($answers['quality.pilotage.01']);
        self::assertFalse(array_column(DataServiceMock::$requests[0]['body']['answers'], 'has_document', 'question_id')['safety.risques.01']);

        $late = $this->connection->fetchFirstColumn("SELECT title FROM qhse_action WHERE status <> 'done' AND due_date < '2026-12-07' ORDER BY due_date");
        self::assertSame(['Mettre à jour le DUERP', 'Afficher le protocole de nettoyage des vestiaires'], $late);
        self::assertSame(4, (int) $this->connection->fetchOne("SELECT COUNT(*) FROM qhse_action WHERE status = 'done'"));
        self::assertSame(0, (int) $this->connection->fetchOne("SELECT COUNT(*) FROM qhse_action WHERE description = ''"));
        // A done action went through every step, before its due date.
        self::assertSame(['created-todo', 'todo-in_progress', 'in_progress-in_review', 'in_review-done'], $this->connection->fetchFirstColumn(
            "SELECT COALESCE(c.from_status, 'created') || '-' || c.to_status FROM action_status_change c JOIN qhse_action a ON a.id = c.action_id WHERE a.title = 'Organiser un exercice d''évacuation' ORDER BY c.changed_at",
        ));
        self::assertSame(0, (int) $this->connection->fetchOne('SELECT COUNT(*) FROM action_status_change c JOIN qhse_action a ON a.id = c.action_id WHERE c.changed_at >= a.due_date'));
    }

    public function testStoresRealFilesWithTheirValidity(): void
    {
        $this->tester->execute([]);

        $storage = static::getContainer()->get(DocumentStorage::class);
        $documents = $this->connection->fetchAllAssociativeIndexed('SELECT original_name, stored_name, mime_type, valid_until::date AS valid_until FROM document');
        self::assertCount(\count(DemoData::DOCUMENTS), $documents);
        foreach ($documents as $document) {
            self::assertFileExists($storage->path($document['stored_name']));
        }
        self::assertStringStartsWith('%PDF', (string) file_get_contents($storage->path($documents['duerp-2026.pdf']['stored_name'])));
        self::assertStringStartsWith('date;dechet', (string) file_get_contents($storage->path($documents['bordereaux-dechets-dangereux.csv']['stored_name'])));
        self::assertSame('2026-11-27', $documents['verification-extincteurs.pdf']['valid_until']);
        self::assertNull($documents['plan-nettoyage-locaux.pdf']['valid_until']);
    }

    public function testShowsReportsInEveryStatus(): void
    {
        $this->tester->execute([]);

        self::assertSame(\count(DemoData::PLACES), (int) $this->connection->fetchOne('SELECT COUNT(*) FROM reporting_place WHERE active'));
        self::assertSame(
            ['converted' => 1, 'dismissed' => 1, 'new' => 2],
            $this->connection->fetchAllKeyValue('SELECT status, COUNT(*) FROM incident_report GROUP BY status ORDER BY status'),
        );
        self::assertSame('Installer un bac de tri pour les métaux', $this->connection->fetchOne('SELECT a.title FROM incident_report r JOIN qhse_action a ON a.id = r.action_id WHERE r.created_at < a.created_at'));
        self::assertSame(0, (int) $this->connection->fetchOne("SELECT COUNT(*) FROM incident_report WHERE created_at > '2026-12-07 10:00'"));
    }

    public function testRunsAgainOnlyWithResetAndKeepsTheOtherOrganizations(): void
    {
        $client = new Organization('Acme');
        $this->entityManager->persist($client);
        $this->entityManager->persist((new User('claire@acme.test'))->setOrganization($client));
        $this->entityManager->flush();
        $this->tester->execute([]);

        self::assertSame(Command::FAILURE, $this->tester->execute([]));
        self::assertStringContainsString('--reset', $this->tester->getDisplay());

        self::assertSame(Command::SUCCESS, $this->tester->execute(['--reset' => true]));
        self::assertSame(['Acme', DemoData::ORGANIZATION], $this->connection->fetchFirstColumn('SELECT name FROM organization ORDER BY id'));
        self::assertSame(1, (int) $this->connection->fetchOne("SELECT COUNT(*) FROM app_user WHERE email = 'claire@acme.test'"));
        self::assertSame(2, (int) $this->connection->fetchOne('SELECT COUNT(*) FROM diagnostic'));
        // The files of the deleted demo are gone with it.
        self::assertCount(\count(DemoData::DOCUMENTS), $this->documentFiles());
    }

    public function testIsRefusedOnTheProductionSiteUnlessAsked(): void
    {
        $command = new SeedDemoCommand(static::getContainer()->get(DemoSeeder::class), 'https://app.reglo.site');
        $tester = new CommandTester($command);

        self::assertSame(Command::FAILURE, $tester->execute([]));
        self::assertStringContainsString('production', $tester->getDisplay());
        self::assertSame(0, (int) $this->connection->fetchOne('SELECT COUNT(*) FROM organization'));

        self::assertSame(Command::SUCCESS, $tester->execute(['--production' => true]));
    }

    public function testKeepsNothingWhenTheDataServiceIsDown(): void
    {
        DataServiceMock::$handler = static fn (): MockResponse => new MockResponse('', ['http_code' => 503]);

        self::assertSame(Command::FAILURE, $this->tester->execute([]));

        self::assertStringContainsString('data service', $this->tester->getDisplay());
        self::assertSame(0, (int) $this->connection->fetchOne('SELECT COUNT(*) FROM organization'));
        self::assertSame(0, (int) $this->connection->fetchOne('SELECT COUNT(*) FROM app_user'));
    }

    public function testATypedPasswordFollowsThePolicy(): void
    {
        $this->tester->setInputs(['court']);

        self::assertSame(Command::FAILURE, $this->tester->execute(['--ask-password' => true]));
        self::assertSame(0, (int) $this->connection->fetchOne('SELECT COUNT(*) FROM organization'));

        $this->tester->setInputs(['a-long-demo-passphrase']);
        self::assertSame(Command::SUCCESS, $this->tester->execute(['--ask-password' => true]));
        self::assertStringNotContainsString('shown only now', $this->tester->getDisplay());
    }

    /**
     * @return list<string>
     */
    private function documentFiles(): array
    {
        $folder = static::getContainer()->getParameter('app.documents_dir');
        \assert(\is_string($folder));

        return array_values(array_diff((array) @scandir($folder), ['.', '..']));
    }

    private function emptyDocumentsFolder(): void
    {
        $folder = static::getContainer()->getParameter('app.documents_dir');
        \assert(\is_string($folder));
        foreach ($this->documentFiles() as $file) {
            unlink($folder.'/'.$file);
        }
    }
}
