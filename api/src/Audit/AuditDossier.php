<?php

namespace App\Audit;

use App\ActionPlan\ActionDueDates;
use App\Entity\Action;
use App\Entity\ActionStatus;
use App\Entity\Document;
use App\Entity\DocumentAccess;
use App\Entity\DocumentAccessKind;
use App\Entity\QhsePillar;
use App\Entity\User;
use App\Pdf\PdfRenderer;
use App\Repository\ActionRepository;
use App\Repository\DiagnosticRepository;
use App\Repository\DocumentRepository;
use App\Storage\DocumentStorage;
use Doctrine\ORM\EntityManagerInterface;

/**
 * "Prêt pour le contrôle" (US-19): a ZIP to give to an auditor or an
 * inspector, for the whole organization or one QHSE pillar. It holds a PDF
 * summary (latest diagnostic score, actions, list of documents) and the
 * files of the documents, sorted by pillar. Every file put in it counts as
 * a download in the access history of its document (US-12).
 *
 * Only the data of the organization of the user: the repositories are
 * filtered by OrganizationFilter.
 */
final class AuditDossier
{
    /**
     * Folders of the files, without accents: some archive tools (old
     * Windows or macOS unzip) show accented names wrongly.
     */
    public const FOLDERS = [
        'quality' => 'Qualite',
        'hygiene' => 'Hygiene-Sante',
        'safety' => 'Securite',
        'environment' => 'Environnement',
    ];
    public const NO_PILLAR_FOLDER = 'Sans-domaine';

    private const TIME_ZONE = 'Europe/Paris';

    private const STATUS_LABELS = [
        'todo' => 'À faire',
        'in_progress' => 'En cours',
        'in_review' => 'En revue',
        'done' => 'Terminée',
    ];

    public function __construct(
        private readonly DiagnosticRepository $diagnostics,
        private readonly ActionRepository $actions,
        private readonly DocumentRepository $documents,
        private readonly DocumentStorage $storage,
        private readonly ActionDueDates $dueDates,
        private readonly PdfRenderer $renderer,
        private readonly EntityManagerInterface $entityManager,
    ) {
    }

    /**
     * Builds the ZIP in a temporary file and returns its path: the caller
     * sends it, then deletes it.
     */
    public function build(User $user, ?QhsePillar $pillar): string
    {
        $actions = $this->actions->findFiltered(null, $pillar, null, null, null, $this->dueDates->today(), $this->dueDates->dueSoonLimit());
        $documents = $this->documents->findFiltered(pillar: $pillar, sort: 'name');

        $path = (string) tempnam(sys_get_temp_dir(), 'dossier');
        $zip = new \ZipArchive();
        if (true !== $zip->open($path, \ZipArchive::OVERWRITE)) {
            throw new \RuntimeException('The dossier archive could not be created.');
        }

        $included = [];
        $missing = [];
        foreach ($documents as $document) {
            $file = $this->storage->path($document->getStoredName());
            if (!is_file($file)) {
                $missing[] = $document;
                continue;
            }
            $zip->addFile($file, self::entryName($document), flags: \ZipArchive::FL_OVERWRITE | \ZipArchive::FL_ENC_UTF_8);
            $included[] = $document;
        }

        $zip->addFromString('synthese.pdf', $this->renderer->render('pdf/audit_dossier.html.twig', $this->data($user, $pillar, $actions, $included, $missing)), \ZipArchive::FL_OVERWRITE | \ZipArchive::FL_ENC_UTF_8);
        $zip->close();

        foreach ($included as $document) {
            $this->entityManager->persist(new DocumentAccess($document, $user, DocumentAccessKind::Download));
        }
        $this->entityManager->flush();

        return $path;
    }

    /**
     * "reglo-dossier-controle-securite-2026-12-01.zip", the day in France.
     */
    public function fileName(?QhsePillar $pillar): string
    {
        $slug = match ($pillar) {
            null => '',
            QhsePillar::Quality => '-qualite',
            QhsePillar::Hygiene => '-hygiene-sante',
            QhsePillar::Safety => '-securite',
            QhsePillar::Environment => '-environnement',
        };

        return \sprintf('reglo-dossier-controle%s-%s.zip', $slug, $this->dueDates->today()->format('Y-m-d'));
    }

    /**
     * "justificatifs/Securite/12-duerp-2026.pdf": the id keeps two files of
     * the same name apart. The original name was cleaned at the upload.
     */
    public static function entryName(Document $document): string
    {
        $pillar = $document->getPillar();

        return \sprintf(
            'justificatifs/%s/%d-%s',
            null === $pillar ? self::NO_PILLAR_FOLDER : self::FOLDERS[$pillar->value],
            $document->getId(),
            $document->getOriginalName(),
        );
    }

    /**
     * @param list<Action>   $actions
     * @param list<Document> $included
     * @param list<Document> $missing  documents whose file could not be read
     *
     * @return array<string, mixed>
     */
    private function data(User $user, ?QhsePillar $pillar, array $actions, array $included, array $missing): array
    {
        $diagnostic = $this->diagnostics->findLastSubmitted();
        $score = $diagnostic?->getScore() ?? [];
        $pillarScores = \is_array($score['pillars'] ?? null) ? $score['pillars'] : [];

        $scores = [];
        foreach (QhsePillar::cases() as $case) {
            if ((null === $pillar || $pillar === $case) && is_numeric($pillarScores[$case->value] ?? null)) {
                $scores[] = ['label' => $case->label(), 'score' => (int) round((float) $pillarScores[$case->value])];
            }
        }

        $actionRow = fn (Action $action): array => [
            'title' => $action->getTitle(),
            'pillar' => $action->getPillar()->label(),
            'status' => self::STATUS_LABELS[$action->getStatus()->value],
            'dueDate' => $action->getDueDate()->format('d/m/Y'),
            'assignee' => self::name($action->getAssignee()),
            'late' => $this->dueDates->isOverdue($action),
        ];
        $documentRow = static fn (Document $document): array => [
            'name' => $document->getOriginalName(),
            'pillar' => $document->getPillar()?->label() ?? 'Sans domaine',
            'addedAt' => $document->getCreatedAt()->setTimezone(new \DateTimeZone(self::TIME_ZONE))->format('d/m/Y'),
            'addedBy' => self::name($document->getUploadedBy()),
            'file' => self::entryName($document),
        ];

        return [
            'organization' => $user->getOrganization()?->getName() ?? '',
            'scope' => null === $pillar ? 'Tous les domaines QHSE' : $pillar->label(),
            'date' => PdfRenderer::frenchDate($this->dueDates->today()),
            'preparedBy' => self::name($user),
            'diagnosticDate' => null === $diagnostic?->getSubmittedAt() ? null : PdfRenderer::frenchDate($diagnostic->getSubmittedAt()->setTimezone(new \DateTimeZone(self::TIME_ZONE))),
            'global' => null === $pillar && is_numeric($score['global'] ?? null) ? (int) round((float) $score['global']) : null,
            'scores' => $scores,
            'openActions' => array_map($actionRow, array_values(array_filter($actions, static fn (Action $action): bool => ActionStatus::Done !== $action->getStatus()))),
            'doneActions' => array_map($actionRow, array_values(array_filter($actions, static fn (Action $action): bool => ActionStatus::Done === $action->getStatus()))),
            'documents' => array_map($documentRow, $included),
            'missing' => array_map(static fn (Document $document): string => $document->getOriginalName(), $missing),
            'logo' => $this->renderer->logo(),
        ];
    }

    private static function name(?User $user): string
    {
        if (null === $user) {
            return 'Ancien membre';
        }
        $name = trim(($user->getFirstName() ?? '').' '.($user->getLastName() ?? ''));

        return '' === $name ? $user->getEmail() : $name;
    }
}
