<?php

namespace App\Tests\Controller;

use App\Controller\IncidentReportController;
use App\Controller\PublicReportController;
use App\Entity\IncidentReport;
use App\Entity\Organization;
use App\Entity\OrganizationRole;
use App\Entity\ReportingPlace;
use App\Entity\ReportKind;
use App\Entity\User;
use App\Platform\OrganizationEraser;
use App\Storage\ReportPhotoStorage;
use PHPUnit\Framework\Attributes\DataProvider;
use Symfony\Component\HttpFoundation\File\UploadedFile;

/**
 * US-20: reports sent from a QR code without account, then handled by the
 * organization. The user of ProfileTestCase is a member of Acme.
 */
final class IncidentReportTest extends ProfileTestCase
{
    private const DESCRIPTION = 'Flaque d\'huile devant la presse 3, quelqu\'un a glissé.';

    private ReportingPlace $place;
    private User $admin;
    private string $adminToken;

    protected function setUp(): void
    {
        parent::setUp();
        static::getContainer()->get('cache.rate_limiter_state')->clear();
        $this->admin = $this->createUser('admin@acme.test', $this->organization)->setOrganizationRole(OrganizationRole::Admin);
        $this->user->setOrganizationRole(OrganizationRole::Member);
        $this->place = new ReportingPlace($this->organization, 'Atelier A');
        $this->entityManager->persist($this->place);
        $this->entityManager->flush();
        $this->adminToken = $this->issueToken($this->admin);
    }

    protected function tearDown(): void
    {
        array_map(unlink(...), $this->storedPhotos());
        parent::tearDown();
    }

    public function testTheFormShowsTheCompanyAndThePlaceWithoutAccount(): void
    {
        $this->client->request('GET', $this->publicUri());

        self::assertResponseIsSuccessful();
        self::assertSame(['placeName' => 'Atelier A', 'organizationName' => 'Acme'], $this->responseData());
    }

    public function testAReportIsSentWithoutAccountThenListed(): void
    {
        $this->send(['kind' => 'danger', 'description' => self::DESCRIPTION]);

        self::assertResponseStatusCodeSame(201);
        self::assertSame(['received' => true], $this->responseData());

        $this->getAs('/api/reports?status=new');
        self::assertResponseIsSuccessful();
        [$report] = $this->responseList();
        self::assertSame('Atelier A', $report['placeName']);
        self::assertSame('danger', $report['kind']);
        self::assertSame(self::DESCRIPTION, $report['description']);
        self::assertNull($report['contact']);
        self::assertFalse($report['hasPhoto']);
        self::assertSame('new', $report['status']);
    }

    public function testOnlyAdministratorsAreToldByEmailWithoutTheContent(): void
    {
        $this->send(['kind' => 'danger', 'description' => self::DESCRIPTION, 'contact' => 'Paul, 06 00 00 00 00']);

        self::assertEmailCount(1);
        $email = self::getMailerMessage();
        self::assertNotNull($email);
        self::assertEmailAddressContains($email, 'To', 'admin@acme.test');
        self::assertEmailTextBodyContains($email, 'Atelier A');
        self::assertEmailTextBodyContains($email, '/signalements');
        self::assertEmailTextBodyNotContains($email, 'huile');
        self::assertEmailTextBodyNotContains($email, 'Paul');
    }

    public function testThePhotoIsReencodedReducedAndServedToTheOrganizationOnly(): void
    {
        $this->send(['kind' => 'danger', 'description' => self::DESCRIPTION], self::photo(2000, 1000));

        self::assertResponseStatusCodeSame(201);
        $files = $this->storedPhotos();
        self::assertCount(1, $files);
        self::assertMatchesRegularExpression('#/reports/[0-9a-f]{32}\.webp$#', $files[0]);
        $size = getimagesize($files[0]);
        self::assertIsArray($size);
        self::assertSame([1600, 800, 'image/webp'], [$size[0], $size[1], $size['mime']]);

        $id = $this->reportId();
        $this->getAs("/api/reports/$id/photo");
        self::assertResponseIsSuccessful();
        self::assertResponseHeaderSame('Content-Type', 'image/webp');
        self::assertResponseHeaderSame('X-Content-Type-Options', 'nosniff');

        $this->client->request('GET', "/api/reports/$id/photo", server: ['HTTP_AUTHORIZATION' => '']);
        self::assertResponseStatusCodeSame(401);
    }

    /**
     * @return iterable<string, array{array<string, string>, string}>
     */
    public static function invalidReports(): iterable
    {
        yield 'no kind' => [['description' => self::DESCRIPTION], 'kind'];
        yield 'unknown kind' => [['kind' => 'fire', 'description' => self::DESCRIPTION], 'kind'];
        yield 'no description' => [['kind' => 'danger'], 'description'];
        yield 'too short' => [['kind' => 'danger', 'description' => '   huile   '], 'description'];
        yield 'too long' => [['kind' => 'danger', 'description' => str_repeat('a', 1001)], 'description'];
        yield 'contact too long' => [['kind' => 'danger', 'description' => self::DESCRIPTION, 'contact' => str_repeat('a', 121)], 'contact'];
    }

    /**
     * @param array<string, string> $fields
     */
    #[DataProvider('invalidReports')]
    public function testAnInvalidReportIsRefusedWithTheField(array $fields, string $invalid): void
    {
        $this->send($fields);

        self::assertResponseStatusCodeSame(422);
        self::assertSame([$invalid], array_keys((array) $this->responseData()['fields']));
        self::assertSame(0, $this->countReports());
    }

    public function testAFileThatIsNotAPhotoIsRefused(): void
    {
        $path = (string) tempnam(sys_get_temp_dir(), 'report');
        file_put_contents($path, '<?php echo "pirate";');

        $this->send(['kind' => 'danger', 'description' => self::DESCRIPTION], new UploadedFile($path, 'photo.jpg', 'image/jpeg', test: true));

        self::assertResponseStatusCodeSame(422);
        self::assertSame(['photo'], array_keys((array) $this->responseData()['fields']));
        self::assertSame(0, $this->countReports());
        self::assertSame([], $this->storedPhotos());
    }

    public function testAnUnknownOrTurnedOffCodeGetsTheSameAnswer(): void
    {
        $this->client->request('GET', '/api/public/reporting-places/'.str_repeat('0', 32));
        self::assertResponseStatusCodeSame(404);
        $unknown = $this->responseData();

        $this->jsonAs('PATCH', '/api/reporting-places/'.$this->place->getId(), ['active' => false], $this->adminToken);
        self::assertResponseIsSuccessful();

        $this->client->request('GET', $this->publicUri());
        self::assertResponseStatusCodeSame(404);
        self::assertSame($unknown, $this->responseData());
        $this->send(['kind' => 'danger', 'description' => self::DESCRIPTION]);
        self::assertResponseStatusCodeSame(404);
        self::assertSame(PublicReportController::UNKNOWN_PLACE, $this->responseData()['error']);
    }

    public function testTooManyReportsFromOnePlaceAreRefused(): void
    {
        $limiter = static::getContainer()->get('limiter.public_report')->create('place-'.$this->place->getId());
        $limiter->consume(30);

        $this->send(['kind' => 'danger', 'description' => self::DESCRIPTION]);

        self::assertResponseStatusCodeSame(429);
        self::assertSame(0, $this->countReports());
    }

    /**
     * Someone logged in elsewhere scans the code: the report still goes to
     * the company of the place, not to theirs.
     */
    public function testTheReportGoesToTheOrganizationOfThePlaceWhoeverIsLoggedIn(): void
    {
        $outsider = $this->outsider();

        $this->client->request('POST', $this->publicUri().'/reports', ['kind' => 'danger', 'description' => self::DESCRIPTION], server: ['HTTP_AUTHORIZATION' => 'Bearer '.$outsider]);

        self::assertResponseStatusCodeSame(201);
        $this->getAs('/api/reports', $outsider);
        self::assertSame([], $this->responseList());
        $this->getAs('/api/reports');
        self::assertCount(1, $this->responseList());
    }

    public function testAnotherOrganizationNeverSeesNorHandlesAReportOrAPlace(): void
    {
        $outsider = $this->outsider();
        $this->send(['kind' => 'danger', 'description' => self::DESCRIPTION], self::photo(10, 10));
        $id = $this->reportId();
        $placeId = $this->place->getId();

        foreach ([
            ['GET', "/api/reports/$id"],
            ['GET', "/api/reports/$id/photo"],
            ['POST', "/api/reports/$id/dismiss"],
            ['POST', "/api/reports/$id/reopen"],
            ['DELETE', "/api/reports/$id"],
            ['GET', "/api/reporting-places/$placeId/poster"],
            ['PATCH', "/api/reporting-places/$placeId"],
            ['DELETE', "/api/reporting-places/$placeId"],
        ] as [$method, $uri]) {
            $this->jsonAs($method, $uri, ['reason' => 'Rien', 'name' => 'Volé'], $outsider);
            self::assertResponseStatusCodeSame(404, "$method $uri");
        }
        $this->getAs('/api/reporting-places', $outsider);
        self::assertSame([], $this->responseList());
        $this->jsonAs('POST', '/api/actions', ['reportId' => $id] + $this->actionBody($this->outsiderId()), $outsider);
        self::assertResponseStatusCodeSame(404);
        self::assertSame('report_not_found', $this->responseData()['code']);
    }

    public function testAReaderConsultsWithoutTheContactAndChangesNothing(): void
    {
        $reader = $this->createUser('reader@acme.test', $this->organization)->setOrganizationRole(OrganizationRole::Reader);
        $this->entityManager->flush();
        $token = $this->issueToken($reader);
        $this->send(['kind' => 'near_miss', 'description' => self::DESCRIPTION, 'contact' => 'Paul']);
        $id = $this->reportId();

        $this->getAs('/api/reports', $token);
        self::assertResponseIsSuccessful();
        self::assertNull($this->responseList()[0]['contact']);
        $this->getAs('/api/reports');
        self::assertSame('Paul', $this->responseList()[0]['contact']);

        $this->jsonAs('POST', "/api/reports/$id/dismiss", ['reason' => 'Rien'], $token);
        self::assertResponseStatusCodeSame(403);
        $this->getAs('/api/reporting-places', $token);
        self::assertResponseStatusCodeSame(403);
    }

    public function testAReportBecomesAnActionOnce(): void
    {
        $this->send(['kind' => 'danger', 'description' => self::DESCRIPTION]);
        $id = $this->reportId();
        $body = ['reportId' => $id] + $this->actionBody((int) $this->user->getId());

        $this->jsonAs('POST', '/api/actions', $body);
        self::assertResponseStatusCodeSame(201);
        $action = $this->responseData();
        self::assertIsArray($action['report']);
        self::assertSame($id, $action['report']['id']);
        self::assertSame('Atelier A', $action['report']['placeName']);

        $this->getAs("/api/reports/$id");
        $report = $this->responseData();
        self::assertSame('converted', $report['status']);
        self::assertSame(['id' => $action['id'], 'title' => 'Nettoyer'], $report['action']);

        $this->jsonAs('POST', '/api/actions', $body);
        self::assertResponseStatusCodeSame(409);
        $this->jsonAs('POST', "/api/reports/$id/dismiss", ['reason' => 'Rien']);
        self::assertResponseStatusCodeSame(409);
        self::assertSame(IncidentReportController::ALREADY_HANDLED, $this->responseData()['error']);

        // Without the action, the trace of the report stays
        $this->jsonAs('DELETE', '/api/actions/'.$action['id']);
        $this->getAs("/api/reports/$id");
        self::assertSame('converted', $this->responseData()['status']);
        self::assertNull($this->responseData()['action']);
    }

    public function testAnInvalidActionLeavesTheReportToHandle(): void
    {
        $this->send(['kind' => 'danger', 'description' => self::DESCRIPTION]);
        $id = $this->reportId();

        $this->jsonAs('POST', '/api/actions', ['reportId' => $id, 'title' => '']);

        self::assertResponseStatusCodeSame(422);
        $this->getAs("/api/reports/$id");
        self::assertSame('new', $this->responseData()['status']);
    }

    public function testAReportIsClosedWithAReasonThenReopened(): void
    {
        $this->send(['kind' => 'other', 'description' => self::DESCRIPTION]);
        $id = $this->reportId();

        $this->jsonAs('POST', "/api/reports/$id/dismiss", ['reason' => '  ']);
        self::assertResponseStatusCodeSame(422);
        $this->jsonAs('POST', "/api/reports/$id/reopen");
        self::assertResponseStatusCodeSame(409);

        $this->jsonAs('POST', "/api/reports/$id/dismiss", ['reason' => 'Déjà nettoyé.']);
        self::assertResponseIsSuccessful();
        self::assertSame('dismissed', $this->responseData()['status']);
        self::assertSame('Déjà nettoyé.', $this->responseData()['dismissReason']);

        $this->jsonAs('POST', "/api/reports/$id/reopen");
        self::assertResponseIsSuccessful();
        self::assertSame('new', $this->responseData()['status']);
        self::assertNull($this->responseData()['handledBy']);
    }

    public function testOnlyAnAdministratorDeletesAReportAndItsPhoto(): void
    {
        $this->send(['kind' => 'danger', 'description' => self::DESCRIPTION], self::photo(10, 10));
        $id = $this->reportId();

        $this->jsonAs('DELETE', "/api/reports/$id");
        self::assertResponseStatusCodeSame(403);
        $this->jsonAs('DELETE', "/api/reports/$id", token: $this->adminToken);
        self::assertResponseStatusCodeSame(204);
        self::assertSame(0, $this->countReports());
        self::assertSame([], $this->storedPhotos());
    }

    public function testPlacesAreManagedByAdministratorsAndPrintedByMembers(): void
    {
        $this->jsonAs('POST', '/api/reporting-places', ['name' => 'Quai']);
        self::assertResponseStatusCodeSame(403);

        $this->jsonAs('POST', '/api/reporting-places', ['name' => ' atelier a '], $this->adminToken);
        self::assertResponseStatusCodeSame(422);
        $this->jsonAs('POST', '/api/reporting-places', ['name' => ''], $this->adminToken);
        self::assertResponseStatusCodeSame(422);

        $this->jsonAs('POST', '/api/reporting-places', ['name' => 'Quai'], $this->adminToken);
        self::assertResponseStatusCodeSame(201);
        $place = $this->responseData();
        self::assertIsString($place['url']);
        self::assertMatchesRegularExpression('#/signaler/[0-9a-f]{32}$#', $place['url']);
        self::assertIsString($place['id']);

        $this->getAs('/api/reporting-places');
        self::assertSame(['Atelier A', 'Quai'], array_column($this->responseList(), 'name'));

        $this->getAs('/api/reporting-places/'.$place['id'].'/poster');
        self::assertResponseIsSuccessful();
        self::assertResponseHeaderSame('Content-Type', 'application/pdf');
        self::assertStringStartsWith('%PDF-', (string) $this->client->getResponse()->getContent());
    }

    public function testDeletingAPlaceKeepsItsReports(): void
    {
        $this->send(['kind' => 'danger', 'description' => self::DESCRIPTION]);

        $this->jsonAs('DELETE', '/api/reporting-places/'.$this->place->getId(), token: $this->adminToken);

        self::assertResponseStatusCodeSame(204);
        $this->getAs('/api/reports');
        self::assertSame(['Atelier A'], array_column($this->responseList(), 'placeName'));
    }

    public function testErasingTheOrganizationRemovesThePhotos(): void
    {
        $photo = static::getContainer()->get(ReportPhotoStorage::class)->store(self::photo(10, 10));
        $this->entityManager->persist(new IncidentReport($this->place, ReportKind::Danger, self::DESCRIPTION, null, $photo));
        $this->entityManager->flush();
        self::assertCount(1, $this->storedPhotos());

        static::getContainer()->get(OrganizationEraser::class)->erase($this->organization);

        self::assertSame([], $this->storedPhotos());
        self::assertSame(0, $this->countReports());
    }

    private function publicUri(): string
    {
        return '/api/public/reporting-places/'.$this->place->getToken();
    }

    /**
     * @param array<string, string> $fields
     */
    private function send(array $fields, ?UploadedFile $photo = null): void
    {
        $this->client->request('POST', $this->publicUri().'/reports', $fields, null === $photo ? [] : ['photo' => $photo]);
    }

    private function reportId(): string
    {
        $id = $this->entityManager->getConnection()->fetchOne('SELECT id FROM incident_report ORDER BY id DESC LIMIT 1');
        self::assertIsInt($id);

        return (string) $id;
    }

    private function countReports(): int
    {
        $count = $this->entityManager->getConnection()->fetchOne('SELECT COUNT(*) FROM incident_report');
        self::assertIsInt($count);

        return $count;
    }

    /** Token of an administrator of another organization. */
    private function outsider(): string
    {
        $other = new Organization('Autre');
        $this->entityManager->persist($other);
        $user = $this->createUser('admin@autre.test', $other)->setOrganizationRole(OrganizationRole::Admin);
        $this->entityManager->flush();

        return $this->issueToken($user);
    }

    private function outsiderId(): int
    {
        $id = $this->entityManager->getConnection()->fetchOne('SELECT id FROM app_user WHERE email = ?', ['admin@autre.test']);
        self::assertIsInt($id);

        return $id;
    }

    /**
     * @return array<string, mixed>
     */
    private function actionBody(int $assigneeId): array
    {
        return [
            'title' => 'Nettoyer',
            'description' => '',
            'domain' => 'safety',
            'type' => 'corrective',
            'assigneeId' => $assigneeId,
            'dueDate' => (new \DateTimeImmutable('+7 days'))->format('Y-m-d'),
        ];
    }

    /**
     * @param positive-int $width
     * @param positive-int $height
     */
    private static function photo(int $width, int $height): UploadedFile
    {
        $path = (string) tempnam(sys_get_temp_dir(), 'report');
        imagejpeg(imagecreatetruecolor($width, $height), $path);

        return new UploadedFile($path, 'photo.jpg', 'image/jpeg', test: true);
    }

    /**
     * @return list<string>
     */
    private function storedPhotos(): array
    {
        $directory = static::getContainer()->getParameter('app.uploads_dir');
        self::assertIsString($directory);

        return glob($directory.'/reports/*') ?: [];
    }
}
