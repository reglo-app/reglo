<?php

namespace App\Regulatory;

use App\Entity\QhsePillar;
use Psr\Log\LoggerInterface;
use Symfony\Contracts\HttpClient\Exception\ExceptionInterface;
use Symfony\Contracts\HttpClient\HttpClientInterface;

/**
 * Regulatory watch (US-15): official texts collected by the data service
 * from the Journal officiel and EUR-Lex (data-service/docs/08), shown by
 * QHSE pillar. Metadata only: title, nature, authority, date and the link
 * to the official source, never a summary.
 */
final class RegulatoryWatch
{
    public const PAGE_SIZE = 20;

    /**
     * PROVISIONAL: the data service still classifies the texts by the themes
     * of the former RSE positioning. Until it classifies them by QHSE pillar
     * itself (to ask the data team), each theme is shown under these pillars.
     */
    public const THEME_PILLARS = [
        'social' => [QhsePillar::Safety, QhsePillar::Hygiene],
        'dechets' => [QhsePillar::Environment],
        'loi_climat' => [QhsePillar::Environment],
        'csrd' => [QhsePillar::Quality],
    ];

    /** Most texts the data service gives in one call (its last 90 days). */
    private const FETCH_LIMIT = 200;

    public function __construct(
        private readonly HttpClientInterface $dataServiceClient,
        private readonly LoggerInterface $logger,
    ) {
    }

    /**
     * Latest first, PAGE_SIZE per page.
     *
     * @return array{total: int, page: int, pageSize: int, items: list<array<string, mixed>>}
     *
     * @throws RegulatoryWatchUnavailableException
     */
    public function texts(?QhsePillar $pillar, int $page = 1): array
    {
        $texts = array_values(array_filter(
            $this->allTexts(),
            static fn (array $text): bool => null === $pillar || \in_array($pillar->value, $text['domains'], true),
        ));

        return [
            'total' => \count($texts),
            'page' => $page,
            'pageSize' => self::PAGE_SIZE,
            'items' => \array_slice($texts, ($page - 1) * self::PAGE_SIZE, self::PAGE_SIZE),
        ];
    }

    /**
     * @return list<array<string, mixed>>
     */
    private function allTexts(): array
    {
        try {
            $data = $this->dataServiceClient->request('GET', '/veille/texts', [
                'query' => ['limit' => self::FETCH_LIMIT],
            ])->toArray();
        } catch (ExceptionInterface $exception) {
            $this->logger->error('The data service did not give the regulatory texts.', ['exception' => $exception]);

            throw new RegulatoryWatchUnavailableException(previous: $exception);
        }

        if (!\is_array($data['texts'] ?? null)) {
            $this->logger->error('The data service answered unexpected regulatory texts.', ['response' => $data]);

            throw new RegulatoryWatchUnavailableException();
        }

        $texts = [];
        foreach ($data['texts'] as $text) {
            $view = \is_array($text) ? self::view($text) : null;
            if (null !== $view) {
                $texts[] = $view;
            }
        }

        return $texts;
    }

    /**
     * The text as sent to the web app, or null when it cannot be shown: no
     * title, no date, a link that is not https, or no QHSE pillar.
     *
     * @param array<mixed> $text
     *
     * @return array<string, mixed>|null
     */
    private static function view(array $text): ?array
    {
        $title = $text['title'] ?? null;
        $url = $text['url'] ?? null;
        $date = \is_string($text['published_at'] ?? null) ? \DateTimeImmutable::createFromFormat('!Y-m-d', $text['published_at']) : false;
        if (!\is_string($title) || '' === trim($title) || !\is_string($url) || !str_starts_with($url, 'https://') || false === $date) {
            return null;
        }

        $domains = [];
        foreach (\is_array($text['themes'] ?? null) ? $text['themes'] : [] as $theme) {
            foreach (self::THEME_PILLARS[$theme] ?? [] as $pillar) {
                $domains[$pillar->value] = true;
            }
        }
        if ([] === $domains) {
            return null;
        }
        // Always in the order of the four pillars.
        $domains = array_values(array_filter(
            array_map(static fn (QhsePillar $pillar): string => $pillar->value, QhsePillar::cases()),
            static fn (string $pillar): bool => isset($domains[$pillar]),
        ));

        return [
            'id' => \is_string($text['id'] ?? null) ? $text['id'] : md5($url),
            'title' => $title,
            'nature' => \is_string($text['nature'] ?? null) ? $text['nature'] : null,
            'authority' => \is_string($text['authority'] ?? null) ? $text['authority'] : null,
            'source' => \is_string($text['source'] ?? null) ? $text['source'] : null,
            'reference' => \is_string($text['reference'] ?? null) ? $text['reference'] : null,
            'publishedAt' => $date->format('Y-m-d'),
            'url' => $url,
            'domains' => $domains,
        ];
    }
}
