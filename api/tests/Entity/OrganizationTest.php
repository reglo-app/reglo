<?php

namespace App\Tests\Entity;

use App\Entity\Organization;
use App\Entity\OrganizationHeadcount;
use App\Entity\OrganizationSector;
use App\Entity\OrganizationSiteCount;
use PHPUnit\Framework\TestCase;

final class OrganizationTest extends TestCase
{
    public function testAnOrganizationNeedsNoOnboardingUnlessAsked(): void
    {
        $organization = new Organization('Acme');

        self::assertFalse($organization->isOnboardingPending());
        self::assertNull($organization->getOnboardingCompletedAt());
    }

    public function testCompletingTheOnboardingKeepsTheFirstDate(): void
    {
        $organization = (new Organization('Acme'))->requireOnboarding();
        self::assertTrue($organization->isOnboardingPending());

        $first = new \DateTimeImmutable('2026-12-15 10:00');
        $organization->completeOnboarding($first);
        $organization->completeOnboarding(new \DateTimeImmutable('2026-12-20 10:00'));

        self::assertFalse($organization->isOnboardingPending());
        self::assertSame($first, $organization->getOnboardingCompletedAt());
    }

    public function testTheProfileIsCompleteOnceTheThreeAnswersAreKnown(): void
    {
        $organization = new Organization('Acme');
        self::assertFalse($organization->hasCompleteProfile());

        $organization->setSector(OrganizationSector::Industry)->setHeadcount(OrganizationHeadcount::From10To49);
        self::assertFalse($organization->hasCompleteProfile());

        $organization->setSiteCount(OrganizationSiteCount::One);
        self::assertTrue($organization->hasCompleteProfile());
    }
}
