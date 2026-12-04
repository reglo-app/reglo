<?php

namespace App\Tests\Controller\Admin;

use App\Entity\Action;
use App\Entity\ActionType;
use App\Entity\Diagnostic;
use App\Entity\Document;
use App\Entity\Organization;
use App\Entity\QhsePillar;
use App\Entity\User;
use Symfony\Component\Clock\Test\ClockSensitiveTrait;

/**
 * BI admin, phase 1: usage statistics of the client organizations. Acme
 * (ProfileTestCase) goes far in the funnel, Globex and Initech do not.
 */
final class AdminStatisticsTest extends AdminTestCase
{
    use ClockSensitiveTrait;

    protected function setUp(): void
    {
        parent::setUp();
        self::mockTime('2026-12-01 12:00:00 UTC');
    }

    public function testTheStatisticsCountAccountsOrganizationsFunnelAndContent(): void
    {
        $this->createClients();

        $this->adminGet('/api/admin/statistics');

        self::assertResponseIsSuccessful();
        $data = $this->responseData();
        self::assertSame('2026-12-01T12:00:00+00:00', $data['generatedAt']);
        // The REGLO team account is not a client account.
        self::assertSame([
            'total' => 4,
            'activated' => 3,
            'pending' => 1,
            'active7Days' => 1,
            'active30Days' => 1,
            'inactive30Days' => 1,
            'neverSeen' => 1,
            'new30Days' => 3,
        ], $data['accounts']);
        self::assertSame(['total' => 3, 'new30Days' => 2], $data['organizations']);
        self::assertSame([
            'created' => 3,
            'admin_activated' => 3,
            'team' => 1,
            'diagnostic_submitted' => 1,
            'first_action' => 1,
            'first_document' => 1,
            'first_lesson' => 0,
        ], array_column($data['funnel'], 'count', 'key'));
        self::assertSame('Organisation créée', $data['funnel'][0]['label']);
        self::assertSame(['total' => 2, 'totalBytes' => 1500], array_intersect_key($data['content']['documents'], ['total' => 1, 'totalBytes' => 1]));
        self::assertSame(
            ['0' => 2, '1-2' => 1, '3-5' => 0, '6-10' => 0, 'plus de 10' => 0],
            array_column($data['content']['documents']['organizationsByCount'], 'count', 'label'),
        );
        self::assertSame(['todo' => 2, 'in_progress' => 0, 'in_review' => 0, 'done' => 0], $data['content']['actionsByStatus']);
        self::assertSame(1, $data['content']['diagnosticsSubmitted']);
        self::assertSame(0, $data['content']['lessonsCompleted']);
    }

    public function testAStepCountsOnlyAfterTheStepsBefore(): void
    {
        // Globex has an action, but no colleague: it stops at the admin.
        $this->createClients();

        $this->adminGet('/api/admin/statistics');

        $funnel = array_column($this->responseData()['funnel'], 'count', 'key');
        self::assertSame(1, $funnel['first_action']);
    }

    public function testOnlyTotalsLeaveTheApi(): void
    {
        $this->createClients();

        $this->adminGet('/api/admin/statistics');

        $content = (string) $this->client->getResponse()->getContent();
        foreach (['Acme', 'Globex', '@', 'duerp', 'Vérifier'] as $personalOrClientData) {
            self::assertStringNotContainsString($personalOrClientData, $content);
        }
    }

    public function testWithoutClientsEverythingIsZero(): void
    {
        $connection = $this->entityManager->getConnection();
        $connection->executeStatement('DELETE FROM app_user WHERE organization_id IS NOT NULL');
        $connection->executeStatement('DELETE FROM organization');

        $this->adminGet('/api/admin/statistics');

        self::assertResponseIsSuccessful();
        $data = $this->responseData();
        self::assertSame(0, $data['accounts']['total']);
        self::assertSame([0, 0, 0, 0, 0, 0, 0], array_column($data['funnel'], 'count'));
        self::assertSame(0, $data['content']['documents']['totalBytes']);
    }

    /**
     * Acme: Claire (active this week) and Paul (pending), a submitted
     * diagnostic, an action and two documents. Globex: Gina, inactive for
     * two months, and an action. Initech: Ian, activated but never seen.
     * Dates are set in SQL: the entities take the real time.
     */
    private function createClients(): void
    {
        $paul = (new User('paul@acme.test'))->setOrganization($this->organization);
        $this->entityManager->persist($paul);

        $diagnostic = new Diagnostic($this->organization, 'v1', $this->user);
        $diagnostic->submit(['global' => 50]);
        $this->entityManager->persist($diagnostic);
        $this->entityManager->persist(new Action($this->organization, 'Vérifier les extincteurs', '', QhsePillar::Safety, ActionType::Preventive, new \DateTimeImmutable('+10 days'), $this->user, $this->user));
        foreach ([1000, 500] as $size) {
            $this->entityManager->persist(new Document($this->organization, 'duerp.pdf', bin2hex(random_bytes(16)), 'application/pdf', $size, null, $this->user));
        }

        $globex = new Organization('Globex');
        $initech = new Organization('Initech');
        $this->entityManager->persist($globex);
        $this->entityManager->persist($initech);
        $gina = $this->createUser('gina@globex.test', $globex);
        $this->createUser('ian@initech.test', $initech);
        $this->entityManager->persist(new Action($globex, 'Vérifier le registre', '', QhsePillar::Quality, ActionType::Preventive, new \DateTimeImmutable('+10 days'), $gina, $gina));
        $this->entityManager->flush();

        $connection = $this->entityManager->getConnection();
        foreach ([
            ['Acme', '2026-11-20'],
            ['Globex', '2026-09-01'],
            ['Initech', '2026-11-30'],
        ] as [$name, $date]) {
            $connection->executeStatement('UPDATE organization SET created_at = ? WHERE name = ?', [$date, $name]);
        }
        foreach ([
            [self::EMAIL, '2026-11-20', '2026-11-29 09:00:00'],
            ['paul@acme.test', '2026-11-25', null],
            ['gina@globex.test', '2026-09-01', '2026-10-01 09:00:00'],
            ['ian@initech.test', '2026-11-30', null],
        ] as [$email, $createdAt, $lastSeenAt]) {
            $connection->executeStatement('UPDATE app_user SET created_at = ?, last_seen_at = ? WHERE email = ?', [$createdAt, $lastSeenAt, $email]);
        }
    }
}
