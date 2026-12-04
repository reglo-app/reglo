<?php

namespace App\Controller;

use App\Entity\QhsePillar;
use App\Regulatory\RegulatoryWatch;
use App\Regulatory\RegulatoryWatchUnavailableException;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\Routing\Attribute\Route;

/**
 * Regulatory watch (US-15): the same official texts for every organization,
 * read only, for every role. Optional filters: domain (QHSE key) and page.
 */
final class RegulatoryNewsController
{
    public const UNAVAILABLE = 'La veille réglementaire est momentanément indisponible. Réessayez dans un instant.';

    #[Route('/api/news', name: 'news', methods: ['GET'])]
    public function __invoke(Request $request, RegulatoryWatch $watch): JsonResponse
    {
        $query = $request->query;
        $domain = QhsePillar::tryFrom($query->getString('domain'));
        $page = filter_var($query->getString('page', '1'), \FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]]);
        if ((null === $domain && '' !== $query->getString('domain')) || false === $page) {
            return self::error('Ce filtre n\'existe pas.', 'invalid_filter', Response::HTTP_UNPROCESSABLE_ENTITY);
        }

        try {
            return new JsonResponse($watch->texts($domain, $page));
        } catch (RegulatoryWatchUnavailableException) {
            return self::error(self::UNAVAILABLE, 'news_unavailable', Response::HTTP_SERVICE_UNAVAILABLE);
        }
    }

    private static function error(string $message, string $code, int $status): JsonResponse
    {
        return new JsonResponse(['error' => $message, 'code' => $code], $status);
    }
}
