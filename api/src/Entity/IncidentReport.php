<?php

namespace App\Entity;

use App\Repository\IncidentReportRepository;
use App\Tenant\OrganizationOwnedInterface;
use App\Tenant\OrganizationOwnedTrait;
use Doctrine\DBAL\Types\Types;
use Doctrine\ORM\Mapping as ORM;

/**
 * A danger or a near miss reported by anyone on site through the QR code of
 * a place, without account (US-20). A member turns it into an action or
 * closes it. Anonymous unless the person left a contact; no IP address kept.
 */
#[ORM\Entity(repositoryClass: IncidentReportRepository::class)]
#[ORM\Table(name: 'incident_report')]
#[ORM\Index(name: 'idx_incident_report_status', columns: ['organization_id', 'status', 'created_at'])]
class IncidentReport implements OrganizationOwnedInterface
{
    use OrganizationOwnedTrait;

    public const DESCRIPTION_MIN_LENGTH = 10;
    public const DESCRIPTION_MAX_LENGTH = 1000;
    public const CONTACT_MAX_LENGTH = 120;
    public const REASON_MAX_LENGTH = 300;

    #[ORM\Id]
    #[ORM\GeneratedValue]
    #[ORM\Column]
    private ?int $id = null;

    /** Null once the place is deleted: its name is kept below. */
    #[ORM\ManyToOne]
    #[ORM\JoinColumn(onDelete: 'SET NULL')]
    private ?ReportingPlace $place;

    #[ORM\Column(length: ReportingPlace::NAME_MAX_LENGTH)]
    private string $placeName;

    #[ORM\Column(length: 16, enumType: ReportKind::class)]
    private ReportKind $kind;

    #[ORM\Column(type: Types::TEXT)]
    private string $description;

    /** Name, phone or e-mail, only if the person chose to leave it. */
    #[ORM\Column(length: self::CONTACT_MAX_LENGTH, nullable: true)]
    private ?string $contact;

    /** Random name in the storage (ReportPhotoStorage), never sent. */
    #[ORM\Column(length: 40, nullable: true)]
    private ?string $photoFile;

    #[ORM\Column(length: 16, enumType: ReportStatus::class)]
    private ReportStatus $status = ReportStatus::New;

    #[ORM\Column]
    private \DateTimeImmutable $createdAt;

    #[ORM\Column(nullable: true)]
    private ?\DateTimeImmutable $handledAt = null;

    /** Null once the member has left the organization. */
    #[ORM\ManyToOne]
    #[ORM\JoinColumn(onDelete: 'SET NULL')]
    private ?User $handledBy = null;

    /** Why it was closed without action. */
    #[ORM\Column(length: self::REASON_MAX_LENGTH, nullable: true)]
    private ?string $dismissReason = null;

    /** Null while not converted, or once the action is deleted. */
    #[ORM\OneToOne]
    #[ORM\JoinColumn(onDelete: 'SET NULL')]
    private ?Action $action = null;

    public function __construct(ReportingPlace $place, ReportKind $kind, string $description, ?string $contact, ?string $photoFile)
    {
        $organization = $place->getOrganization();
        if (null === $organization) {
            throw new \LogicException('A reporting place always has an organization.');
        }

        $this->setOrganization($organization);
        $this->place = $place;
        $this->placeName = $place->getName();
        $this->kind = $kind;
        $this->description = $description;
        $this->contact = $contact;
        $this->photoFile = $photoFile;
        $this->createdAt = new \DateTimeImmutable();
    }

    public function getId(): ?int
    {
        return $this->id;
    }

    public function getPlace(): ?ReportingPlace
    {
        return $this->place;
    }

    public function getPlaceName(): string
    {
        return $this->placeName;
    }

    public function getKind(): ReportKind
    {
        return $this->kind;
    }

    public function getDescription(): string
    {
        return $this->description;
    }

    public function getContact(): ?string
    {
        return $this->contact;
    }

    public function getPhotoFile(): ?string
    {
        return $this->photoFile;
    }

    public function getStatus(): ReportStatus
    {
        return $this->status;
    }

    public function getCreatedAt(): \DateTimeImmutable
    {
        return $this->createdAt;
    }

    public function getHandledAt(): ?\DateTimeImmutable
    {
        return $this->handledAt;
    }

    public function getHandledBy(): ?User
    {
        return $this->handledBy;
    }

    public function getDismissReason(): ?string
    {
        return $this->dismissReason;
    }

    public function getAction(): ?Action
    {
        return $this->action;
    }

    public function convertTo(Action $action, User $by): void
    {
        $this->handle(ReportStatus::Converted, $by);
        $this->action = $action;
    }

    public function dismiss(string $reason, User $by): void
    {
        $this->handle(ReportStatus::Dismissed, $by);
        $this->dismissReason = $reason;
    }

    /** Closed by mistake: waits to be handled again. */
    public function reopen(): void
    {
        if (ReportStatus::Dismissed !== $this->status) {
            throw new \LogicException('Only a closed report is opened again.');
        }

        $this->status = ReportStatus::New;
        $this->handledAt = null;
        $this->handledBy = null;
        $this->dismissReason = null;
    }

    private function handle(ReportStatus $status, User $by): void
    {
        if (ReportStatus::New !== $this->status) {
            throw new \LogicException('A report is handled once.');
        }

        $this->status = $status;
        $this->handledAt = new \DateTimeImmutable();
        $this->handledBy = $by;
    }
}
