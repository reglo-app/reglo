import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { STATUS_LABELS } from "@/lib/action-plan/labels";
import { funnelRows, percent } from "@/lib/admin/statistics";
import { ACTION_STATUSES, type AdminStatistics } from "@/lib/api/types";
import { formatFileSize } from "@/lib/documents/documents";

/** A key figure with its explanation. */
function StatTile({
    label,
    value,
    detail,
}: {
    label: string;
    value: string | number;
    detail?: string;
}) {
    return (
        <div className="flex flex-col gap-1 rounded-lg border border-border p-4">
            <dt className="text-sm text-ink-muted">{label}</dt>
            <dd className="font-display text-2xl font-extrabold text-ink">
                {value}
            </dd>
            {detail && <dd className="text-sm text-ink-muted">{detail}</dd>}
        </div>
    );
}

/** Accounts and organizations: the key figures of the back office. */
export function KeyFigures({ statistics }: { statistics: AdminStatistics }) {
    const { accounts, organizations } = statistics;

    return (
        <Card>
            <CardHeader>
                <CardTitle>
                    <h2>L&apos;essentiel</h2>
                </CardTitle>
            </CardHeader>
            <CardContent>
                <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
                    <StatTile
                        label="Organisations clientes"
                        value={organizations.total}
                        detail={`${organizations.new30Days} nouvelle${organizations.new30Days > 1 ? "s" : ""} sur 30 jours`}
                    />
                    <StatTile
                        label="Comptes clients"
                        value={accounts.total}
                        detail={`${accounts.pending} en attente d'activation`}
                    />
                    <StatTile
                        label="Actifs sur 7 jours"
                        value={`${percent(accounts.active7Days, accounts.activated)} %`}
                        detail={`${accounts.active7Days} comptes activés sur ${accounts.activated}`}
                    />
                    <StatTile
                        label="Actifs sur 30 jours"
                        value={`${percent(accounts.active30Days, accounts.activated)} %`}
                        detail={`${accounts.active30Days} comptes activés sur ${accounts.activated}`}
                    />
                    <StatTile
                        label="Nouveaux comptes"
                        value={accounts.new30Days}
                        detail="sur 30 jours"
                    />
                    <StatTile
                        label="Inactifs"
                        value={accounts.inactive30Days}
                        detail="aucune activité depuis 30 jours"
                    />
                    <StatTile
                        label="Jamais connectés"
                        value={accounts.neverSeen}
                        detail="activés, mais aucune activité"
                    />
                </dl>
            </CardContent>
        </Card>
    );
}

/** Horizontal bar, decorative: the numbers are in the same row. */
function Bar({ value }: { value: number }) {
    return (
        <div
            aria-hidden="true"
            className="h-2 w-full min-w-16 overflow-hidden rounded-full bg-teal-50"
        >
            <div
                className="h-full rounded-full bg-green-600"
                style={{ width: `${value}%` }}
            />
        </div>
    );
}

/**
 * Adoption funnel of the organizations. A table, so the chart is its own
 * text alternative (RGAA): the bars only repeat the percentages.
 */
export function AdoptionFunnel({
    statistics,
}: {
    statistics: AdminStatistics;
}) {
    const rows = funnelRows(statistics.funnel);

    return (
        <Card>
            <CardHeader>
                <CardTitle>
                    <h2 id="funnel-title">Entonnoir d&apos;adoption</h2>
                </CardTitle>
                <p className="text-sm text-ink-muted">
                    Organisations qui ont franchi chaque étape et toutes les
                    étapes précédentes.
                </p>
            </CardHeader>
            <CardContent className="overflow-x-auto">
                <table
                    aria-labelledby="funnel-title"
                    className="w-full text-left text-sm"
                >
                    <thead className="text-ink-muted">
                        <tr>
                            <th scope="col" className="py-2 pr-4 font-medium">
                                Étape
                            </th>
                            <th scope="col" className="py-2 pr-4 font-medium">
                                Organisations
                            </th>
                            <th scope="col" className="py-2 pr-4 font-medium">
                                Part
                            </th>
                            <th scope="col" className="py-2 font-medium">
                                Perdues
                            </th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                        {rows.map((row) => (
                            <tr key={row.key}>
                                <th
                                    scope="row"
                                    className="py-2.5 pr-4 font-normal"
                                >
                                    {row.label}
                                </th>
                                <td className="py-2.5 pr-4">{row.count}</td>
                                <td className="py-2.5 pr-4">
                                    <div className="flex items-center gap-3">
                                        <span className="w-12 shrink-0">
                                            {row.percentOfTotal} %
                                        </span>
                                        <Bar value={row.percentOfTotal} />
                                    </div>
                                </td>
                                <td className="py-2.5">
                                    {row.lostFromPrevious === null
                                        ? "—"
                                        : row.lostFromPrevious}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </CardContent>
        </Card>
    );
}

/** What the clients store and do in REGLO. */
export function ContentFigures({
    statistics,
}: {
    statistics: AdminStatistics;
}) {
    const { content, organizations } = statistics;
    const actions = ACTION_STATUSES.reduce(
        (sum, status) => sum + content.actionsByStatus[status],
        0,
    );

    return (
        <Card>
            <CardHeader>
                <CardTitle>
                    <h2>Contenu</h2>
                </CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-6">
                <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
                    <StatTile
                        label="Justificatifs"
                        value={content.documents.total}
                        detail={formatFileSize(content.documents.totalBytes)}
                    />
                    <StatTile label="Actions" value={actions} />
                    <StatTile
                        label="Diagnostics soumis"
                        value={content.diagnosticsSubmitted}
                    />
                    <StatTile
                        label="Leçons terminées"
                        value={content.lessonsCompleted}
                    />
                </dl>
                <div className="grid gap-6 lg:grid-cols-2">
                    <DistributionTable
                        id="documents-distribution"
                        title="Organisations par nombre de justificatifs"
                        firstColumn="Justificatifs"
                        rows={content.documents.organizationsByCount}
                        total={organizations.total}
                    />
                    <DistributionTable
                        id="actions-distribution"
                        title="Actions par statut"
                        firstColumn="Statut"
                        rows={ACTION_STATUSES.map((status) => ({
                            label: STATUS_LABELS[status],
                            count: content.actionsByStatus[status],
                        }))}
                        total={actions}
                    />
                </div>
            </CardContent>
        </Card>
    );
}

function DistributionTable({
    id,
    title,
    firstColumn,
    rows,
    total,
}: {
    id: string;
    title: string;
    firstColumn: string;
    rows: { label: string; count: number }[];
    total: number;
}) {
    return (
        <div className="overflow-x-auto">
            <h3 id={id} className="mb-2 font-semibold">
                {title}
            </h3>
            <table aria-labelledby={id} className="w-full text-left text-sm">
                <thead className="text-ink-muted">
                    <tr>
                        <th scope="col" className="py-2 pr-4 font-medium">
                            {firstColumn}
                        </th>
                        <th scope="col" className="py-2 pr-4 font-medium">
                            Nombre
                        </th>
                        <th scope="col" className="py-2 font-medium">
                            Part
                        </th>
                    </tr>
                </thead>
                <tbody className="divide-y divide-border">
                    {rows.map((row) => (
                        <tr key={row.label}>
                            <th scope="row" className="py-2 pr-4 font-normal">
                                {row.label}
                            </th>
                            <td className="py-2 pr-4">{row.count}</td>
                            <td className="py-2">
                                <div className="flex items-center gap-3">
                                    <span className="w-12 shrink-0">
                                        {percent(row.count, total)} %
                                    </span>
                                    <Bar value={percent(row.count, total)} />
                                </div>
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}
