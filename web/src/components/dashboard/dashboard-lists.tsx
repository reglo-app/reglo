import Link from "next/link";

import { BlockHeader, EmptyLine } from "@/components/dashboard/block";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import type {
    ActionsOverview,
    ActionSummary,
    AlertKind,
    DashboardAlert,
} from "@/lib/api";
import { DOMAIN_ICON_CLASSES, DOMAINS, type DomainKey } from "@/lib/domains";
import { validityLabel } from "@/lib/documents/validity";
import { daysUntil, formatDueIn } from "@/lib/format";
import { cn } from "@/lib/utils";
import { CheckListIcon, Notification02Icon } from "@hugeicons/core-free-icons";
import { Icon } from "@/components/ui/icon";

/** Coloured domain icon; its name is read by screen readers only. */
function DomainIcon({ domain }: { domain: DomainKey }) {
    const { label, icon: domainIcon } = DOMAINS[domain];
    return (
        <>
            <Icon
                icon={domainIcon}
                aria-hidden="true"
                className={cn("size-4 shrink-0", DOMAIN_ICON_CLASSES[domain])}
            />
            <span className="sr-only">{label} : </span>
        </>
    );
}

const ALERT_KIND_LABELS: Record<AlertKind, string> = {
    action_due: "Action",
    document_expiring: "Justificatif",
    training_expiring: "Habilitation",
};

/** "Où en est le plan d'actions ?": each number opens the matching list. */
export function ActionCountsCard({
    counts,
}: {
    counts: ActionsOverview["counts"];
}) {
    const items = [
        { label: "À faire", value: counts.todo, query: "status=todo" },
        {
            label: "En cours",
            value: counts.in_progress,
            query: "status=in_progress",
        },
        {
            label: "En revue",
            value: counts.in_review,
            query: "status=in_review",
        },
        { label: "Terminées", value: counts.done, query: "status=done" },
        {
            label: "En retard",
            value: counts.overdue,
            query: "due=overdue",
            tone: "text-danger-700",
            tile: "bg-danger-50",
        },
        {
            label: "Échéance proche",
            value: counts.dueSoon,
            query: "due=soon",
            tone: "text-yellow-900",
            tile: "bg-yellow-50",
        },
    ];

    return (
        <Card>
            <BlockHeader
                icon={CheckListIcon}
                title="Suivi des actions"
                seeAll={{ href: "/actions", text: "Ouvrir le plan d'actions" }}
            />
            <CardContent>
                <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
                    {items.map(({ label, value, query, tone, tile }) => (
                        <li key={label}>
                            <Link
                                href={`/actions?${query}`}
                                // Late and due soon tiles take their colour
                                // when they count something.
                                className={cn(
                                    "flex h-full flex-col gap-0.5 rounded-lg px-3 py-2.5 transition-[background-color,filter] duration-200",
                                    value > 0 && tile
                                        ? `${tile} hover:brightness-95`
                                        : "bg-surface-subtle hover:bg-green-100",
                                )}
                            >
                                <span
                                    className={cn(
                                        "text-2xl font-light text-ink",
                                        value > 0 && tone,
                                    )}
                                >
                                    {value}
                                </span>{" "}
                                <span className="text-sm text-ink-muted">
                                    {label}
                                </span>
                            </Link>
                        </li>
                    ))}
                </ul>
            </CardContent>
        </Card>
    );
}

/** Block 2, "Qu'est-ce qui presse ?": late or expiring items, max 5. */
export function AlertsCard({
    alerts,
    today,
}: {
    alerts: DashboardAlert[];
    today: string;
}) {
    return (
        <Card>
            <BlockHeader
                icon={Notification02Icon}
                title="Alertes"
                seeAll={{ href: "/actions", label: "alertes" }}
            />
            <CardContent>
                {alerts.length === 0 ? (
                    <EmptyLine>Rien d&apos;urgent.</EmptyLine>
                ) : (
                    <ul className="divide-y divide-border">
                        {alerts.slice(0, 5).map((alert) => {
                            const late = daysUntil(alert.dueDate, today) < 0;
                            return (
                                <li
                                    key={alert.id}
                                    className="flex items-center gap-3 py-2.5"
                                >
                                    {alert.domain ? (
                                        <DomainIcon domain={alert.domain} />
                                    ) : (
                                        <span className="size-4 shrink-0" />
                                    )}
                                    <p className="min-w-0 flex-1 truncate text-sm text-ink">
                                        <span className="sr-only">
                                            {ALERT_KIND_LABELS[alert.kind]}{" "}
                                            :{" "}
                                        </span>
                                        {alert.title}
                                    </p>
                                    <Badge
                                        variant={
                                            late ? "destructive" : "warning"
                                        }
                                    >
                                        {alert.kind === "document_expiring"
                                            ? validityLabel(
                                                  alert.dueDate.slice(0, 10),
                                                  today,
                                              )
                                            : formatDueIn(alert.dueDate, today)}
                                    </Badge>
                                </li>
                            );
                        })}
                    </ul>
                )}
            </CardContent>
        </Card>
    );
}

/** Block 3, "Que faire ensuite ?": next open actions and on-time rate. */
export function UpcomingActionsCard({
    actions,
    onTimeRate,
    today,
}: {
    actions: ActionSummary[];
    onTimeRate: number | null;
    today: string;
}) {
    return (
        <Card>
            <BlockHeader
                icon={CheckListIcon}
                title="Prochaines actions"
                extra={
                    onTimeRate !== null && (
                        <Badge
                            variant="success"
                            title="Actions clôturées dans les délais"
                        >
                            {onTimeRate} % à l&apos;heure
                        </Badge>
                    )
                }
                seeAll={{ href: "/actions", label: "plan d'actions" }}
            />
            <CardContent>
                {actions.length === 0 ? (
                    <EmptyLine>Aucune action en cours.</EmptyLine>
                ) : (
                    <ul className="divide-y divide-border">
                        {actions.slice(0, 5).map((action) => (
                            <li
                                key={action.id}
                                className="flex items-center gap-3 py-2.5"
                            >
                                <DomainIcon domain={action.domain} />
                                <p className="min-w-0 flex-1 truncate text-sm text-ink">
                                    {action.title}
                                </p>
                                <span className="shrink-0 text-xs text-ink-muted">
                                    {formatDueIn(action.dueDate, today)}
                                </span>
                            </li>
                        ))}
                    </ul>
                )}
            </CardContent>
        </Card>
    );
}
