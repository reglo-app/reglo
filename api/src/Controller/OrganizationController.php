<?php

namespace App\Controller;

use App\Entity\Organization;
use App\Entity\OrganizationHeadcount;
use App\Entity\OrganizationSector;
use App\Entity\OrganizationSiteCount;
use App\Entity\User;
use App\Platform\AccountProvisioner;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\Routing\Attribute\Route;
use Symfony\Component\Security\Http\Attribute\CurrentUser;
use Symfony\Component\Security\Http\Attribute\IsGranted;

/**
 * The organization of the signed-in user: name and profile (sector,
 * headcount, number of sites), asked during the onboarding of its first
 * administrator. Every role reads it; only administrators change it. There
 * is no id in the URL: nobody can ever reach another organization here.
 */
#[Route('/api/organization', name: 'organization_')]
final class OrganizationController
{
    public const NO_ORGANIZATION = 'Votre compte n\'appartient à aucune organisation.';

    private const MESSAGES = [
        AccountProvisioner::NAME_INVALID => 'Saisissez le nom de l\'organisation (180 caractères au maximum).',
        AccountProvisioner::NAME_TAKEN => 'Une organisation porte déjà ce nom.',
        'sector' => 'Choisissez le secteur d\'activité.',
        'headcount' => 'Choisissez l\'effectif.',
        'siteCount' => 'Choisissez le nombre de sites.',
    ];

    #[Route('', name: 'show', methods: ['GET'])]
    public function show(#[CurrentUser] User $user): JsonResponse
    {
        $organization = $user->getOrganization();

        return null === $organization ? self::noOrganization() : new JsonResponse(self::view($organization));
    }

    /**
     * Body: {"name", "sector", "headcount", "siteCount"}, all sent each time
     * (the form of the onboarding).
     */
    #[Route('', name: 'update', methods: ['PATCH'])]
    #[IsGranted('ROLE_ADMIN')]
    public function update(
        Request $request,
        #[CurrentUser] User $user,
        AccountProvisioner $provisioner,
        EntityManagerInterface $entityManager,
    ): JsonResponse {
        $organization = $user->getOrganization();
        if (null === $organization) {
            return self::noOrganization();
        }

        $name = JsonBody::string($request, 'name');
        $sector = OrganizationSector::tryFrom(JsonBody::string($request, 'sector'));
        $headcount = OrganizationHeadcount::tryFrom(JsonBody::string($request, 'headcount'));
        $siteCount = OrganizationSiteCount::tryFrom(JsonBody::string($request, 'siteCount'));

        $nameError = $provisioner->nameError($name, $organization);
        $errors = array_filter([
            'name' => null === $nameError ? null : self::MESSAGES[$nameError],
            'sector' => null === $sector ? self::MESSAGES['sector'] : null,
            'headcount' => null === $headcount ? self::MESSAGES['headcount'] : null,
            'siteCount' => null === $siteCount ? self::MESSAGES['siteCount'] : null,
        ]);

        if ([] !== $errors || null === $sector || null === $headcount || null === $siteCount) {
            return new JsonResponse([
                'error' => (string) reset($errors),
                'code' => 'invalid_organization',
                'fields' => $errors,
            ], Response::HTTP_UNPROCESSABLE_ENTITY);
        }

        $organization->rename($name)
            ->setSector($sector)
            ->setHeadcount($headcount)
            ->setSiteCount($siteCount);
        $entityManager->flush();

        return new JsonResponse(self::view($organization));
    }

    /**
     * Shape of Organization in web/src/lib/api/types.ts.
     *
     * @return array<string, mixed>
     */
    public static function view(Organization $organization): array
    {
        return [
            'id' => (string) $organization->getId(),
            'name' => $organization->getName(),
            'sector' => $organization->getSector()?->value,
            'headcount' => $organization->getHeadcount()?->value,
            'siteCount' => $organization->getSiteCount()?->value,
            'onboardingCompleted' => !$organization->isOnboardingPending(),
        ];
    }

    private static function noOrganization(): JsonResponse
    {
        return new JsonResponse(['error' => self::NO_ORGANIZATION, 'code' => 'no_organization'], Response::HTTP_FORBIDDEN);
    }
}
