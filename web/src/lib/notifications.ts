import type {
    ActionsOverview,
    EvidenceDocument,
    IncidentReport,
    RegulatoryText,
} from "@/lib/api/types";
import { validityLabel } from "@/lib/documents/validity";
import { daysUntil, formatDate, formatDueIn } from "@/lib/format";
import { REPORT_KIND_LABELS } from "@/lib/reports/labels";

/** How long a new regulatory text stays in the notifications. */
export const NEWS_NOTIFICATION_DAYS = 14;

/** At most this many items in the menu, most urgent first. */
export const MAX_NOTIFICATIONS = 10;

export type NotificationKind = "report" | "action" | "document" | "news";

export type AppNotification = {
    /**
     * Stable while nothing changes: a late action gets a new id, so it is
     * shown as unread again.
     */
    id: string;
    kind: NotificationKind;
    title: string;
    /** "En retard de 3 jours", "Expire le 15 déc. 2026", … */
    detail: string;
    href: string;
    /** Opens a site outside REGLO (Légifrance, EUR-Lex). */
    external: boolean;
    urgent: boolean;
};

type Sources = {
    today: string;
    overview: ActionsOverview | null;
    documentsToRenew: EvidenceDocument[];
    news: RegulatoryText[];
    /** Reports of the QR codes waiting to be handled (US-20). */
    reports?: IncidentReport[];
};

/**
 * The notifications of the topbar, built from what the dashboard already
 * shows: reports to handle, late or soon due actions, documents to renew and
 * the texts of the regulatory watch published lately.
 */
export function buildNotifications({
    today,
    overview,
    documentsToRenew,
    news,
    reports = [],
}: Sources): AppNotification[] {
    const newReports = reports.map((report) => ({
        id: `report-${report.id}`,
        kind: "report" as const,
        title: `${REPORT_KIND_LABELS[report.kind]} : ${report.placeName}`,
        detail: `Reçu le ${formatDate(report.createdAt)}, à traiter`,
        href: "/signalements?statut=new",
        external: false,
        urgent: true,
    }));

    const actions = (overview?.urgent ?? []).map((action) => {
        const late = daysUntil(action.dueDate, today) < 0;
        return {
            id: `action-${action.id}-${late ? "late" : "soon"}`,
            kind: "action" as const,
            title: action.title,
            detail: formatDueIn(action.dueDate, today),
            href: `/actions/${action.id}`,
            external: false,
            urgent: late,
        };
    });

    const documents = documentsToRenew.flatMap((document) => {
        if (document.validUntil === null) return [];
        const expired = daysUntil(document.validUntil, today) < 0;
        return [
            {
                id: `document-${document.id}-${expired ? "expired" : "soon"}`,
                kind: "document" as const,
                title: document.name,
                detail: validityLabel(document.validUntil.slice(0, 10), today),
                href: "/documents?validity=to_renew",
                external: false,
                urgent: expired,
            },
        ];
    });

    const recentNews = news
        .filter(
            (text) =>
                -daysUntil(text.publishedAt, today) <= NEWS_NOTIFICATION_DAYS,
        )
        .map((text) => ({
            id: `news-${text.id}`,
            kind: "news" as const,
            title: text.title,
            detail: `Publié le ${formatDate(text.publishedAt)}`,
            href: text.url,
            external: true,
            urgent: false,
        }));

    // Late items first, then the rest in their own order.
    const ordered = [...newReports, ...actions, ...documents];
    return [
        ...ordered.filter((item) => item.urgent),
        ...ordered.filter((item) => !item.urgent),
        ...recentNews,
    ].slice(0, MAX_NOTIFICATIONS);
}
