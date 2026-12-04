<?php

namespace App\Tests\Controller;

use App\Controller\RegulatoryNewsController;
use App\Entity\OrganizationRole;
use App\Regulatory\RegulatoryWatch;
use App\Tests\DataServiceMock;
use PHPUnit\Framework\Attributes\DataProvider;
use Symfony\Component\HttpClient\Response\MockResponse;
use Symfony\Contracts\HttpClient\ResponseInterface;

/**
 * US-15. The data service gives the texts (GET /veille/texts), simulated by
 * DataServiceMock. The logged-in user of ProfileTestCase is a member of Acme.
 */
final class RegulatoryNewsControllerTest extends ProfileTestCase
{
    protected function setUp(): void
    {
        parent::setUp();
        DataServiceMock::reset();
    }

    public function testTheTextsAreShownByQhsePillarWithTheirOfficialSource(): void
    {
        $this->dataServiceGives([
            self::text('JORFTEXT1', 'Décret relatif aux maladies professionnelles', ['social'], '2026-11-24'),
            self::text('celex-1', 'Règlement sur les déchets d\'emballages', ['dechets', 'loi_climat'], '2026-11-20', 'EUR-Lex'),
        ]);

        $this->getAs('/api/news');

        self::assertResponseIsSuccessful();
        $data = $this->responseData();
        self::assertSame(['total' => 2, 'page' => 1, 'pageSize' => RegulatoryWatch::PAGE_SIZE], array_intersect_key($data, ['total' => 1, 'page' => 1, 'pageSize' => 1]));
        self::assertSame([
            'id' => 'JORFTEXT1',
            'title' => 'Décret relatif aux maladies professionnelles',
            'nature' => 'DECRET',
            'authority' => 'Ministère du travail',
            'source' => 'JORF',
            'reference' => 'NOR-JORFTEXT1',
            'publishedAt' => '2026-11-24',
            'url' => 'https://www.legifrance.gouv.fr/jorf/id/JORFTEXT1',
            'domains' => ['hygiene', 'safety'],
        ], $data['items'][0]);
        // Two themes of the same pillar: listed once.
        self::assertSame(['environment'], $data['items'][1]['domains']);

        self::assertCount(1, DataServiceMock::$requests);
        self::assertSame('GET', DataServiceMock::$requests[0]['method']);
        self::assertStringContainsString('/veille/texts?limit=200', DataServiceMock::$requests[0]['url']);
    }

    /**
     * @return iterable<string, array{string, list<string>}>
     */
    public static function domains(): iterable
    {
        yield 'safety' => ['safety', ['JORFTEXT1']];
        yield 'hygiene' => ['hygiene', ['JORFTEXT1']];
        yield 'environment' => ['environment', ['celex-1']];
        yield 'quality' => ['quality', ['JORFTEXT3']];
    }

    /**
     * @param list<string> $ids
     */
    #[DataProvider('domains')]
    public function testTheTextsAreFilteredByPillar(string $domain, array $ids): void
    {
        $this->dataServiceGives([
            self::text('JORFTEXT1', 'Décret travail', ['social']),
            self::text('celex-1', 'Règlement déchets', ['dechets']),
            self::text('JORFTEXT3', 'Ordonnance reporting', ['csrd']),
        ]);

        $this->getAs('/api/news?domain='.$domain);

        self::assertResponseIsSuccessful();
        self::assertSame($ids, array_column($this->responseData()['items'], 'id'));
    }

    public function testTextsThatCannotBeShownAreLeftOut(): void
    {
        $this->dataServiceGives([
            self::text('ok', 'Texte valide', ['social']),
            self::text('no-pillar', 'Thème inconnu', ['autre']),
            ['url' => 'javascript:alert(1)'] + self::text('bad-link', 'Lien dangereux', ['social']),
            ['published_at' => 'hier'] + self::text('bad-date', 'Date invalide', ['social']),
            ['title' => ' '] + self::text('no-title', '', ['social']),
            'not a text',
        ]);

        $this->getAs('/api/news');

        self::assertSame(['ok'], array_column($this->responseData()['items'], 'id'));
    }

    public function testTheTextsArePaginated(): void
    {
        $this->dataServiceGives(array_map(
            static fn (int $i): array => self::text('JORFTEXT'.$i, 'Texte '.$i, ['social']),
            range(1, RegulatoryWatch::PAGE_SIZE + 5),
        ));

        $this->getAs('/api/news?page=2');

        $data = $this->responseData();
        self::assertSame(RegulatoryWatch::PAGE_SIZE + 5, $data['total']);
        self::assertSame(2, $data['page']);
        self::assertSame(['JORFTEXT21', 'JORFTEXT22', 'JORFTEXT23', 'JORFTEXT24', 'JORFTEXT25'], array_column($data['items'], 'id'));

        $this->getAs('/api/news?page=9');
        self::assertSame([], $this->responseData()['items']);
    }

    public function testNoTextIsNotAnError(): void
    {
        $this->dataServiceGives([]);

        $this->getAs('/api/news?domain=quality');

        self::assertResponseIsSuccessful();
        self::assertSame(0, $this->responseData()['total']);
    }

    #[DataProvider('wrongFilters')]
    public function testAWrongFilterIsRefused(string $query): void
    {
        $this->getAs('/api/news'.$query);

        self::assertResponseStatusCodeSame(422);
        self::assertSame('invalid_filter', $this->responseData()['code']);
        self::assertSame([], DataServiceMock::$requests);
    }

    /**
     * @return iterable<string, array{string}>
     */
    public static function wrongFilters(): iterable
    {
        yield 'domain of the RSE era' => ['?domain=csrd'];
        yield 'page 0' => ['?page=0'];
        yield 'page not a number' => ['?page=deux'];
    }

    /**
     * @return iterable<string, array{\Closure(): ResponseInterface}>
     */
    public static function dataServiceFailures(): iterable
    {
        yield 'down' => [static fn (): ResponseInterface => new MockResponse('', ['error' => 'Connection refused'])];
        yield 'server error' => [static fn (): ResponseInterface => new MockResponse('{}', ['http_code' => 500])];
        yield 'unexpected answer' => [static fn (): ResponseInterface => new MockResponse('{"status": "ok"}', ['http_code' => 200])];
    }

    /**
     * @param \Closure(): ResponseInterface $failure
     */
    #[DataProvider('dataServiceFailures')]
    public function testWhenTheDataServiceFailsTheUserIsToldWithoutDetails(\Closure $failure): void
    {
        DataServiceMock::$handler = static fn (): ResponseInterface => $failure();

        $this->getAs('/api/news');

        self::assertResponseStatusCodeSame(503);
        self::assertSame(['error' => RegulatoryNewsController::UNAVAILABLE, 'code' => 'news_unavailable'], $this->responseData());
    }

    public function testEveryRoleReadsTheWatchButNotWithoutSession(): void
    {
        $this->dataServiceGives([self::text('JORFTEXT1', 'Décret', ['social'])]);
        $reader = $this->createUser('lea@acme.test', $this->organization)->setOrganizationRole(OrganizationRole::Reader);
        $this->entityManager->flush();

        $this->getAs('/api/news', $this->issueToken($reader));
        self::assertResponseIsSuccessful();

        $this->client->request('GET', '/api/news');
        self::assertResponseStatusCodeSame(401);
    }

    /**
     * @param list<mixed> $texts
     */
    private function dataServiceGives(array $texts): void
    {
        DataServiceMock::$handler = static fn (): ResponseInterface => new MockResponse(
            json_encode(['total' => \count($texts), 'themes' => [], 'texts' => $texts], \JSON_THROW_ON_ERROR),
            ['http_code' => 200, 'response_headers' => ['content-type' => 'application/json']],
        );
    }

    /**
     * A text as the data service stores it (data-service/service/reglo_data/db.py).
     *
     * @param list<string> $themes
     *
     * @return array<string, mixed>
     */
    private static function text(string $id, string $title, array $themes, string $date = '2026-11-24', string $source = 'JORF'): array
    {
        return [
            'id' => $id,
            'source' => $source,
            'nature' => 'DECRET',
            'reference' => 'NOR-'.$id,
            'title' => $title,
            'authority' => 'Ministère du travail',
            'published_at' => $date,
            'url' => 'https://www.legifrance.gouv.fr/jorf/id/'.$id,
            'themes' => $themes,
            'naf_scope' => [],
            'collected_at' => '2026-11-25T06:00:00+00:00',
        ];
    }
}
