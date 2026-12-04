<?php

namespace App\Tests\Controller;

use App\Entity\Action;
use App\Entity\ActionStatus;
use App\Entity\ActionType;
use App\Entity\Document;
use App\Entity\Organization;
use App\Entity\OrganizationRole;
use App\Entity\QhsePillar;
use App\Entity\User;
use App\Storage\DocumentStorage;
use Symfony\Component\Clock\Test\ClockSensitiveTrait;

/**
 * US-19: the "Prêt pour le contrôle" ZIP. Today is 1 December 2026 in
 * France. The logged-in user of ProfileTestCase is a member of Acme.
 */
final class AuditDossierTest extends ProfileTestCase
{
    use ClockSensitiveTrait;

    /** @var list<string> */
    private array $tempFiles = [];

    protected function setUp(): void
    {
        parent::setUp();
        self::mockTime('2026-12-01 10:00:00 Europe/Paris');
        $this->emptyDocumentsFolder();
    }

    protected function tearDown(): void
    {
        array_map(unlink(...), array_filter($this->tempFiles, is_file(...)));
        $this->emptyDocumentsFolder();
        parent::tearDown();
    }

    public function testTheDossierHoldsTheSummaryAndTheFilesSortedByPillar(): void
    {
        $duerp = $this->createDocument('duerp.pdf', QhsePillar::Safety, 'DUERP');
        $registre = $this->createDocument('registre.csv', null, 'date;controle');
        $this->createAction('Vérifier les extincteurs', ActionStatus::InProgress);
        $this->createAction('Afficher les consignes', ActionStatus::Done);

        $this->getAs('/api/audit-dossier');

        self::assertResponseIsSuccessful();
        self::assertResponseHeaderSame('Content-Type', 'application/zip');
        self::assertResponseHeaderSame('X-Content-Type-Options', 'nosniff');
        self::assertSame('attachment; filename=reglo-dossier-controle-2026-12-01.zip', $this->client->getResponse()->headers->get('Content-Disposition'));

        $entries = $this->zipEntries();
        self::assertSame([
            'justificatifs/Sans-domaine/'.$registre.'-registre.csv',
            'justificatifs/Securite/'.$duerp.'-duerp.pdf',
            'synthese.pdf',
        ], array_keys($entries));
        self::assertStringStartsWith('%PDF', $entries['synthese.pdf']);
        self::assertSame('DUERP', $entries['justificatifs/Securite/'.$duerp.'-duerp.pdf']);
    }

    public function testADossierForOnePillarHoldsItsFilesOnly(): void
    {
        $duerp = $this->createDocument('duerp.pdf', QhsePillar::Safety, 'DUERP');
        $this->createDocument('dechets.pdf', QhsePillar::Environment, 'dechets');

        $this->getAs('/api/audit-dossier?domain=safety');

        self::assertResponseIsSuccessful();
        self::assertSame('attachment; filename=reglo-dossier-controle-securite-2026-12-01.zip', $this->client->getResponse()->headers->get('Content-Disposition'));
        self::assertSame(['justificatifs/Securite/'.$duerp.'-duerp.pdf', 'synthese.pdf'], array_keys($this->zipEntries()));
    }

    public function testEveryFileOfTheDossierCountsAsADownload(): void
    {
        $duerp = $this->createDocument('duerp.pdf', QhsePillar::Safety, 'DUERP');
        $lost = $this->createDocument('perdu.pdf', QhsePillar::Safety, null);

        $this->getAs('/api/audit-dossier');

        self::assertResponseIsSuccessful();
        // A file that cannot be read is left out, without failing the dossier.
        self::assertArrayNotHasKey('justificatifs/Securite/'.$lost.'-perdu.pdf', $this->zipEntries());
        $rows = $this->entityManager->getConnection()->fetchAllAssociative('SELECT document_id, accessed_by_id, kind FROM document_access');
        self::assertSame([['document_id' => $duerp, 'accessed_by_id' => $this->user->getId(), 'kind' => 'download']], $rows);
    }

    public function testTheDossierHoldsNothingOfAnotherOrganization(): void
    {
        $globex = new Organization('Globex');
        $this->entityManager->persist($globex);
        $spy = $this->createUser('spy@globex.test', $globex);
        $this->entityManager->flush();
        $this->createDocument('secret-globex.pdf', QhsePillar::Safety, 'secret', $globex, $spy);
        $mine = $this->createDocument('duerp.pdf', QhsePillar::Safety, 'DUERP');

        $this->getAs('/api/audit-dossier');

        self::assertSame(['justificatifs/Securite/'.$mine.'-duerp.pdf', 'synthese.pdf'], array_keys($this->zipEntries()));
    }

    public function testReadersAndTheRegloTeamCannotTakeTheDossier(): void
    {
        $reader = $this->createUser('lea@acme.test', $this->organization)->setOrganizationRole(OrganizationRole::Reader);
        $team = $this->createUser('team@reglo.test', null)->setRoles([User::ROLE_PLATFORM_ADMIN]);
        $this->entityManager->flush();
        [$readerToken, $teamToken] = [$this->issueToken($reader), $this->issueToken($team)];

        $this->getAs('/api/audit-dossier', $readerToken);
        self::assertResponseStatusCodeSame(403);

        $this->getAs('/api/audit-dossier', $teamToken);
        self::assertResponseStatusCodeSame(403);

        $this->client->request('GET', '/api/audit-dossier');
        self::assertResponseStatusCodeSame(401);
    }

    public function testAnUnknownPillarIsRefused(): void
    {
        $this->getAs('/api/audit-dossier?domain=rse');

        self::assertResponseStatusCodeSame(422);
        self::assertSame('invalid_filter', $this->responseData()['code']);
    }

    /**
     * A document and its file. A null content leaves the file missing.
     */
    private function createDocument(string $name, ?QhsePillar $pillar, ?string $content, ?Organization $organization = null, ?User $author = null): int
    {
        $storedName = bin2hex(random_bytes(16));
        $document = new Document($organization ?? $this->organization, $name, $storedName, 'application/pdf', \strlen((string) $content), $pillar, $author ?? $this->user);
        $this->entityManager->persist($document);
        $this->entityManager->flush();

        if (null !== $content) {
            $path = static::getContainer()->get(DocumentStorage::class)->path($storedName);
            if (!is_dir(\dirname($path))) {
                mkdir(\dirname($path), recursive: true);
            }
            file_put_contents($path, $content);
        }

        return (int) $document->getId();
    }

    private function createAction(string $title, ActionStatus $status): void
    {
        $action = new Action($this->organization, $title, '', QhsePillar::Safety, ActionType::Preventive, new \DateTimeImmutable('2026-12-15'), $this->user, $this->user);
        if (ActionStatus::Done === $status) {
            $action->moveTo(ActionStatus::Done, $this->user);
        } elseif (ActionStatus::Todo !== $status) {
            $action->moveTo($status, $this->user);
        }
        $this->entityManager->persist($action);
        $this->entityManager->flush();
    }

    /**
     * Entries of the ZIP answered, by name (sorted), with their content.
     *
     * @return array<string, string>
     */
    private function zipEntries(): array
    {
        $path = (string) tempnam(sys_get_temp_dir(), 'zip');
        $this->tempFiles[] = $path;
        file_put_contents($path, (string) $this->client->getInternalResponse()->getContent());

        $zip = new \ZipArchive();
        self::assertTrue($zip->open($path));
        $entries = [];
        for ($i = 0; $i < $zip->numFiles; ++$i) {
            $name = (string) $zip->getNameIndex($i);
            $entries[$name] = (string) $zip->getFromIndex($i);
        }
        $zip->close();
        ksort($entries);

        return $entries;
    }

    private function emptyDocumentsFolder(): void
    {
        $folder = static::getContainer()->getParameter('app.documents_dir');
        \assert(\is_string($folder));
        foreach (array_diff((array) @scandir($folder), ['.', '..']) as $file) {
            unlink($folder.'/'.$file);
        }
    }
}
