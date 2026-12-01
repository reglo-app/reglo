<?php

namespace App\Platform;

use App\Entity\ActionStatus;
use App\Entity\DiagnosticStatus;
use Doctrine\DBAL\Connection;
use Symfony\Component\Clock\ClockInterface;

/**
 * Usage statistics of the back office (BI admin, phase 1): how the client
 * organizations use REGLO, from the data already stored. Definitions follow
 * Alexis's mockup (data-service/bi-admin, docs/02-bi-admin-fonctionnalites.md),
 * with the last activity of each account instead of sessions (not collected
 * yet).
 *
 * Plain SQL on purpose: the REGLO team belongs to no organization, so the
 * ORM tenant filter would hide everything. Only totals leave this class,
 * never a person or an organization name, and the route is for the REGLO
 * team only (ROLE_PLATFORM_ADMIN).
 */
final class UsageStatistics
{
    /**
     * Adoption funnel of the organizations, in order: an organization counts
     * at a step when it has done this step and every step before. To be
     * validated with the data team.
     */
    public const FUNNEL_STEPS = [
        'created' => 'Organisation créée',
        'admin_activated' => 'Administrateur activé',
        'team' => 'Collègue invité ou ajouté',
        'diagnostic_submitted' => 'Diagnostic soumis',
        'first_action' => 'Première action',
        'first_document' => 'Premier justificatif',
        'first_lesson' => 'Première leçon terminée',
    ];

    /**
     * Organizations by number of evidence documents: label => [min, max].
     */
    public const DOCUMENT_CLASSES = [
        '0' => [0, 0],
        '1-2' => [1, 2],
        '3-5' => [3, 5],
        '6-10' => [6, 10],
        'plus de 10' => [11, \PHP_INT_MAX],
    ];

    public function __construct(
        private readonly Connection $connection,
        private readonly ClockInterface $clock,
    ) {
    }

    /**
     * @return array<string, mixed>
     */
    public function compute(): array
    {
        $now = $this->clock->now();
        $dates = [
            'd7' => $now->modify('-7 days')->format('Y-m-d H:i:s'),
            'd30' => $now->modify('-30 days')->format('Y-m-d H:i:s'),
        ];

        return [
            'generatedAt' => $now->format(\DATE_ATOM),
            'accounts' => $this->accounts($dates),
            'organizations' => $this->organizations($dates),
            'funnel' => $this->funnel(),
            'content' => $this->content(),
        ];
    }

    /**
     * Client accounts only: the REGLO team belongs to no organization.
     *
     * @param array{d7: string, d30: string} $dates
     *
     * @return array<string, int>
     */
    private function accounts(array $dates): array
    {
        $row = $this->connection->fetchAssociative(<<<'SQL'
            SELECT
                COUNT(*) AS total,
                COUNT(activated_at) AS activated,
                COUNT(*) FILTER (WHERE activated_at IS NULL) AS pending,
                COUNT(*) FILTER (WHERE last_seen_at >= :d7) AS active7,
                COUNT(*) FILTER (WHERE last_seen_at >= :d30) AS active30,
                COUNT(*) FILTER (WHERE activated_at IS NOT NULL AND last_seen_at < :d30) AS inactive30,
                COUNT(*) FILTER (WHERE activated_at IS NOT NULL AND last_seen_at IS NULL) AS never_seen,
                COUNT(*) FILTER (WHERE created_at >= :d30) AS new30
            FROM app_user
            WHERE organization_id IS NOT NULL
            SQL, $dates) ?: [];

        return [
            'total' => (int) ($row['total'] ?? 0),
            'activated' => (int) ($row['activated'] ?? 0),
            'pending' => (int) ($row['pending'] ?? 0),
            'active7Days' => (int) ($row['active7'] ?? 0),
            'active30Days' => (int) ($row['active30'] ?? 0),
            'inactive30Days' => (int) ($row['inactive30'] ?? 0),
            'neverSeen' => (int) ($row['never_seen'] ?? 0),
            'new30Days' => (int) ($row['new30'] ?? 0),
        ];
    }

    /**
     * @param array{d7: string, d30: string} $dates
     *
     * @return array<string, int>
     */
    private function organizations(array $dates): array
    {
        $row = $this->connection->fetchAssociative(
            'SELECT COUNT(*) AS total, COUNT(*) FILTER (WHERE created_at >= :d30) AS new30 FROM organization',
            ['d30' => $dates['d30']],
        ) ?: [];

        return [
            'total' => (int) ($row['total'] ?? 0),
            'new30Days' => (int) ($row['new30'] ?? 0),
        ];
    }

    /**
     * @return list<array{key: string, label: string, count: int}>
     */
    private function funnel(): array
    {
        $rows = $this->connection->fetchAllAssociative(<<<'SQL'
            SELECT
                EXISTS (SELECT 1 FROM app_user u WHERE u.organization_id = o.id AND u.activated_at IS NOT NULL) AS admin_activated,
                ((SELECT COUNT(*) FROM app_user u WHERE u.organization_id = o.id) >= 2
                    OR EXISTS (SELECT 1 FROM invitation i WHERE i.organization_id = o.id)) AS team,
                EXISTS (SELECT 1 FROM diagnostic d WHERE d.organization_id = o.id AND d.status = :submitted) AS diagnostic_submitted,
                EXISTS (SELECT 1 FROM qhse_action a WHERE a.organization_id = o.id) AS first_action,
                EXISTS (SELECT 1 FROM document d WHERE d.organization_id = o.id) AS first_document,
                EXISTS (SELECT 1 FROM lesson_completion l WHERE l.organization_id = o.id) AS first_lesson
            FROM organization o
            SQL, ['submitted' => DiagnosticStatus::Submitted->value]);

        $counts = array_fill_keys(array_keys(self::FUNNEL_STEPS), 0);
        foreach ($rows as $row) {
            // Each step needs the ones before: stop at the first one missing.
            foreach (array_keys(self::FUNNEL_STEPS) as $step) {
                if ('created' !== $step && !$row[$step]) {
                    break;
                }
                ++$counts[$step];
            }
        }

        $funnel = [];
        foreach (self::FUNNEL_STEPS as $key => $label) {
            $funnel[] = ['key' => $key, 'label' => $label, 'count' => $counts[$key]];
        }

        return $funnel;
    }

    /**
     * @return array<string, mixed>
     */
    private function content(): array
    {
        $documents = $this->connection->fetchAssociative(
            'SELECT COUNT(*) AS total, COALESCE(SUM(size), 0) AS bytes FROM document',
        ) ?: [];

        $perOrganization = $this->connection->fetchFirstColumn(
            'SELECT COUNT(d.id) FROM organization o LEFT JOIN document d ON d.organization_id = o.id GROUP BY o.id',
        );
        $classes = [];
        foreach (self::DOCUMENT_CLASSES as $label => [$min, $max]) {
            $classes[] = [
                'label' => (string) $label,
                'count' => \count(array_filter($perOrganization, static fn (mixed $count): bool => (int) $count >= $min && (int) $count <= $max)),
            ];
        }

        $byStatus = array_fill_keys(array_map(static fn (ActionStatus $status): string => $status->value, ActionStatus::cases()), 0);
        foreach ($this->connection->fetchAllKeyValue('SELECT status, COUNT(*) FROM qhse_action GROUP BY status') as $status => $count) {
            if (isset($byStatus[$status])) {
                $byStatus[$status] = (int) $count;
            }
        }

        return [
            'documents' => [
                'total' => (int) ($documents['total'] ?? 0),
                'totalBytes' => (int) ($documents['bytes'] ?? 0),
                'organizationsByCount' => $classes,
            ],
            'actionsByStatus' => $byStatus,
            'diagnosticsSubmitted' => (int) $this->connection->fetchOne(
                'SELECT COUNT(*) FROM diagnostic WHERE status = ?',
                [DiagnosticStatus::Submitted->value],
            ),
            'lessonsCompleted' => (int) $this->connection->fetchOne('SELECT COUNT(*) FROM lesson_completion'),
        ];
    }
}
