<?php

namespace App\Entity;

use App\Repository\ReportingPlaceRepository;
use App\Tenant\OrganizationOwnedInterface;
use App\Tenant\OrganizationOwnedTrait;
use Doctrine\ORM\Mapping as ORM;

/**
 * A place of the company with its poster (US-20): the QR code opens the
 * public form at the address holding the token.
 *
 * The token is stored as is, unlike the login tokens: the poster is printed
 * again whenever needed, and it only gives the right to send a report.
 */
#[ORM\Entity(repositoryClass: ReportingPlaceRepository::class)]
#[ORM\Table(name: 'reporting_place')]
#[ORM\UniqueConstraint(name: 'uniq_reporting_place_token', columns: ['token'])]
class ReportingPlace implements OrganizationOwnedInterface
{
    use OrganizationOwnedTrait;

    public const NAME_MAX_LENGTH = 80;

    #[ORM\Id]
    #[ORM\GeneratedValue]
    #[ORM\Column]
    private ?int $id = null;

    #[ORM\Column(length: self::NAME_MAX_LENGTH)]
    private string $name;

    #[ORM\Column(length: 32)]
    private string $token;

    /** False: the QR code no longer works (poster lost or misused). */
    #[ORM\Column]
    private bool $active = true;

    #[ORM\Column]
    private \DateTimeImmutable $createdAt;

    public function __construct(Organization $organization, string $name)
    {
        $this->setOrganization($organization);
        $this->name = $name;
        $this->token = bin2hex(random_bytes(16));
        $this->createdAt = new \DateTimeImmutable();
    }

    public function getId(): ?int
    {
        return $this->id;
    }

    public function getName(): string
    {
        return $this->name;
    }

    public function rename(string $name): void
    {
        $this->name = $name;
    }

    public function getToken(): string
    {
        return $this->token;
    }

    public function isActive(): bool
    {
        return $this->active;
    }

    public function setActive(bool $active): void
    {
        $this->active = $active;
    }

    public function getCreatedAt(): \DateTimeImmutable
    {
        return $this->createdAt;
    }
}
