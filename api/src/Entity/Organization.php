<?php

namespace App\Entity;

use App\Repository\OrganizationRepository;
use Doctrine\ORM\Mapping as ORM;

/**
 * A client company. Every piece of business data belongs to exactly one
 * organization and must never be visible from another one.
 */
#[ORM\Entity(repositoryClass: OrganizationRepository::class)]
#[ORM\Table(name: 'organization')]
#[ORM\UniqueConstraint(name: 'uniq_organization_name', columns: ['name'])]
class Organization
{
    public const MAX_NAME_LENGTH = 180;

    #[ORM\Id]
    #[ORM\GeneratedValue]
    #[ORM\Column]
    private ?int $id = null;

    #[ORM\Column(length: self::MAX_NAME_LENGTH)]
    private string $name;

    #[ORM\Column]
    private \DateTimeImmutable $createdAt;

    /** Profile asked during the onboarding; null until then. */
    #[ORM\Column(length: 32, nullable: true, enumType: OrganizationSector::class)]
    private ?OrganizationSector $sector = null;

    #[ORM\Column(length: 16, nullable: true, enumType: OrganizationHeadcount::class)]
    private ?OrganizationHeadcount $headcount = null;

    #[ORM\Column(length: 16, nullable: true, enumType: OrganizationSiteCount::class)]
    private ?OrganizationSiteCount $siteCount = null;

    /**
     * True from the creation of a new client until its first diagnostic is
     * submitted: until then the API only lets its administrators through
     * the onboarding (see OnboardingGateListener). False for organizations
     * created before the onboarding existed.
     */
    #[ORM\Column(options: ['default' => false])]
    private bool $onboardingPending = false;

    #[ORM\Column(nullable: true)]
    private ?\DateTimeImmutable $onboardingCompletedAt = null;

    public function __construct(string $name)
    {
        $this->name = self::normalizeName($name);
        $this->createdAt = new \DateTimeImmutable();
    }

    /**
     * Trims and collapses inner spaces, so "  Acme   SAS " and "Acme SAS"
     * are the same organization.
     */
    public static function normalizeName(string $name): string
    {
        return (string) preg_replace('/\s+/u', ' ', trim($name));
    }

    public function getId(): ?int
    {
        return $this->id;
    }

    public function getName(): string
    {
        return $this->name;
    }

    public function rename(string $name): static
    {
        $this->name = self::normalizeName($name);

        return $this;
    }

    public function getCreatedAt(): \DateTimeImmutable
    {
        return $this->createdAt;
    }

    public function getSector(): ?OrganizationSector
    {
        return $this->sector;
    }

    public function setSector(OrganizationSector $sector): static
    {
        $this->sector = $sector;

        return $this;
    }

    public function getHeadcount(): ?OrganizationHeadcount
    {
        return $this->headcount;
    }

    public function setHeadcount(OrganizationHeadcount $headcount): static
    {
        $this->headcount = $headcount;

        return $this;
    }

    public function getSiteCount(): ?OrganizationSiteCount
    {
        return $this->siteCount;
    }

    public function setSiteCount(OrganizationSiteCount $siteCount): static
    {
        $this->siteCount = $siteCount;

        return $this;
    }

    /** Sector, headcount and number of sites are all known. */
    public function hasCompleteProfile(): bool
    {
        return null !== $this->sector && null !== $this->headcount && null !== $this->siteCount;
    }

    /** A new client: its first administrator goes through the onboarding. */
    public function requireOnboarding(): static
    {
        $this->onboardingPending = true;
        $this->onboardingCompletedAt = null;

        return $this;
    }

    public function isOnboardingPending(): bool
    {
        return $this->onboardingPending;
    }

    /** First diagnostic submitted: the whole app opens to every member. */
    public function completeOnboarding(\DateTimeImmutable $now): static
    {
        if ($this->onboardingPending) {
            $this->onboardingPending = false;
            $this->onboardingCompletedAt = $now;
        }

        return $this;
    }

    public function getOnboardingCompletedAt(): ?\DateTimeImmutable
    {
        return $this->onboardingCompletedAt;
    }
}
