<?php

namespace App\Tests\Controller;

use App\Controller\DocumentController;
use App\Entity\Document;
use App\Entity\Organization;
use App\Entity\OrganizationRole;
use App\Entity\QhsePillar;
use App\Entity\User;
use PHPUnit\Framework\Attributes\DataProvider;
use Symfony\Component\Clock\Test\ClockSensitiveTrait;
use Symfony\Component\HttpFoundation\File\UploadedFile;

/**
 * US-18: the last valid day of an evidence document, and the documents to
 * renew (expired or expiring within 60 days). Today is 1 December 2026 in
 * France. The logged-in user of ProfileTestCase is a member of Acme.
 */
final class DocumentValidityTest extends ProfileTestCase
{
    use ClockSensitiveTrait;

    private const PDF = "%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF\n";

    /** @var list<string> */
    private array $tempFiles = [];

    protected function setUp(): void
    {
        parent::setUp();
        self::mockTime('2026-12-01 10:00:00 Europe/Paris');
    }

    protected function tearDown(): void
    {
        array_map(unlink(...), array_filter($this->tempFiles, is_file(...)));
        $folder = static::getContainer()->getParameter('app.documents_dir');
        \assert(\is_string($folder));
        foreach (array_diff((array) @scandir($folder), ['.', '..']) as $file) {
            unlink($folder.'/'.$file);
        }
        parent::tearDown();
    }

    public function testTheValidityDateIsKeptAtUpload(): void
    {
        $this->upload(['validUntil' => '2027-03-31']);

        self::assertResponseStatusCodeSame(201);
        self::assertSame('2027-03-31', $this->responseData()['validUntil']);
    }

    public function testADocumentWithoutValidityDateDoesNotExpire(): void
    {
        $this->upload(['validUntil' => '']);

        self::assertResponseStatusCodeSame(201);
        self::assertNull($this->responseData()['validUntil']);
    }

    /**
     * @return iterable<string, array{string}>
     */
    public static function wrongDates(): iterable
    {
        yield 'not a date' => ['demain'];
        yield 'no such day' => ['2027-02-30'];
        yield 'french format' => ['31/03/2027'];
    }

    #[DataProvider('wrongDates')]
    public function testAWrongDateIsRefusedAtUploadWithNothingKept(string $date): void
    {
        $this->upload(['validUntil' => $date]);

        self::assertResponseStatusCodeSame(422);
        self::assertSame(['error' => DocumentController::INVALID_VALID_UNTIL, 'code' => 'invalid_valid_until'], $this->responseData());
        self::assertSame(0, (int) $this->entityManager->getConnection()->fetchOne('SELECT COUNT(*) FROM document'));
    }

    public function testTheAuthorChangesOrRemovesTheValidityDate(): void
    {
        $id = $this->createDocument('controle-electrique.pdf', $this->user, '2026-12-15');

        $this->jsonAs('PATCH', '/api/documents/'.$id, ['validUntil' => '2027-12-15']);
        self::assertResponseIsSuccessful();
        self::assertSame('2027-12-15', $this->responseData()['validUntil']);

        $this->jsonAs('PATCH', '/api/documents/'.$id, ['validUntil' => null]);
        self::assertResponseIsSuccessful();
        self::assertNull($this->responseData()['validUntil']);
    }

    /**
     * @return iterable<string, array{array<string, mixed>}>
     */
    public static function wrongBodies(): iterable
    {
        yield 'no date' => [[]];
        yield 'wrong date' => [['validUntil' => '2027-13-01']];
        yield 'number' => [['validUntil' => 20271201]];
    }

    /**
     * @param array<string, mixed> $body
     */
    #[DataProvider('wrongBodies')]
    public function testAWrongUpdateIsRefused(array $body): void
    {
        $id = $this->createDocument('rapport.pdf', $this->user, '2026-12-15');

        $this->jsonAs('PATCH', '/api/documents/'.$id, $body);

        self::assertResponseStatusCodeSame(422);
        self::assertSame('invalid_valid_until', $this->responseData()['code']);
        self::assertSame('2026-12-15', $this->validUntilInDatabase($id));
    }

    public function testOnlyTheAuthorAndAdministratorsChangeIt(): void
    {
        // Users first: the requests below reboot the kernel.
        $paul = $this->createUser('paul@acme.test', $this->organization);
        $lea = $this->createUser('lea@acme.test', $this->organization)->setOrganizationRole(OrganizationRole::Reader);
        $admin = $this->createUser('admin@acme.test', $this->organization)->setOrganizationRole(OrganizationRole::Admin);
        $this->entityManager->flush();
        [$paulToken, $leaToken, $adminToken] = [$this->issueToken($paul), $this->issueToken($lea), $this->issueToken($admin)];
        $id = $this->createDocument('rapport.pdf', $paul, '2026-12-15');

        // A member who is not the author.
        $this->jsonAs('PATCH', '/api/documents/'.$id, ['validUntil' => '2027-01-01']);
        self::assertResponseStatusCodeSame(403);
        self::assertSame(['error' => DocumentController::UPDATE_FORBIDDEN, 'code' => 'update_forbidden'], $this->responseData());

        // A reader: readers only consult (US-16).
        $this->jsonAs('PATCH', '/api/documents/'.$id, ['validUntil' => '2027-01-01'], $leaToken);
        self::assertResponseStatusCodeSame(403);
        self::assertSame('2026-12-15', $this->validUntilInDatabase($id));

        // The author, then an administrator.
        $this->jsonAs('PATCH', '/api/documents/'.$id, ['validUntil' => '2027-01-01'], $paulToken);
        self::assertResponseIsSuccessful();
        $this->jsonAs('PATCH', '/api/documents/'.$id, ['validUntil' => '2027-06-30'], $adminToken);
        self::assertResponseIsSuccessful();
        self::assertSame('2027-06-30', $this->validUntilInDatabase($id));
    }

    public function testAnotherOrganizationCannotChangeIt(): void
    {
        $globex = new Organization('Globex');
        $this->entityManager->persist($globex);
        $spy = $this->createUser('spy@globex.test', $globex)->setOrganizationRole(OrganizationRole::Admin);
        $this->entityManager->flush();
        $id = $this->createDocument('rapport.pdf', $this->user, '2026-12-15');

        $this->jsonAs('PATCH', '/api/documents/'.$id, ['validUntil' => null], $this->issueToken($spy));

        self::assertResponseStatusCodeSame(404);
        self::assertSame('2026-12-15', $this->validUntilInDatabase($id));
    }

    public function testTheDocumentsToRenewAreTheExpiredAndThoseExpiringWithin60Days(): void
    {
        $this->createDocument('expire.pdf', $this->user, '2026-11-30', QhsePillar::Safety);
        $this->createDocument('dans-60-jours.pdf', $this->user, '2027-01-30', QhsePillar::Safety);
        $this->createDocument('apres-60-jours.pdf', $this->user, '2027-01-31', QhsePillar::Safety);
        $this->createDocument('sans-date.pdf', $this->user, null, QhsePillar::Safety);
        $this->createDocument('qualite.pdf', $this->user, '2026-12-10', QhsePillar::Quality);

        $this->getAs('/api/documents?validity=to_renew&sort=validity');
        self::assertResponseIsSuccessful();
        self::assertSame(['expire.pdf', 'qualite.pdf', 'dans-60-jours.pdf'], array_column($this->responseList(), 'name'));

        $this->getAs('/api/documents?validity=to_renew&sort=validity&domain=safety');
        self::assertSame(['expire.pdf', 'dans-60-jours.pdf'], array_column($this->responseList(), 'name'));
    }

    public function testAnUnknownValidityFilterIsRefused(): void
    {
        $this->getAs('/api/documents?validity=expired');

        self::assertResponseStatusCodeSame(422);
        self::assertSame('invalid_filter', $this->responseData()['code']);
    }

    /**
     * @param array<string, string> $fields
     */
    private function upload(array $fields): void
    {
        $path = (string) tempnam(sys_get_temp_dir(), 'doc');
        file_put_contents($path, self::PDF);
        $this->tempFiles[] = $path;

        $this->client->request(
            'POST',
            '/api/documents',
            $fields,
            ['file' => new UploadedFile($path, 'verification.pdf', null, null, true)],
            ['HTTP_AUTHORIZATION' => 'Bearer '.$this->token],
        );
    }

    private function createDocument(string $name, User $author, ?string $validUntil, ?QhsePillar $pillar = null): int
    {
        $document = new Document($this->organization, $name, bin2hex(random_bytes(16)), 'application/pdf', 100, $pillar, $author);
        $document->setValidUntil(null === $validUntil ? null : new \DateTimeImmutable($validUntil));
        $this->entityManager->persist($document);
        $this->entityManager->flush();

        return (int) $document->getId();
    }

    private function validUntilInDatabase(int $id): ?string
    {
        $value = $this->entityManager->getConnection()->fetchOne('SELECT valid_until FROM document WHERE id = ?', [$id]);

        return false === $value || null === $value ? null : (string) $value;
    }
}
