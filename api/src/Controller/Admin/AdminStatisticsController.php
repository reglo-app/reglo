<?php

namespace App\Controller\Admin;

use App\Entity\User;
use App\Platform\UsageStatistics;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\Routing\Attribute\Route;
use Symfony\Component\Security\Http\Attribute\IsGranted;

/**
 * Back office: usage statistics of the client organizations (BI admin,
 * phase 1). Totals only, for the REGLO team.
 */
#[IsGranted(User::ROLE_PLATFORM_ADMIN)]
final class AdminStatisticsController
{
    #[Route('/api/admin/statistics', name: 'admin_statistics', methods: ['GET'])]
    public function __invoke(UsageStatistics $statistics): JsonResponse
    {
        return new JsonResponse($statistics->compute());
    }
}
