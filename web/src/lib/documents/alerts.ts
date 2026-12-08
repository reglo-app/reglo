import type { DashboardSummary, EvidenceDocument } from "@/lib/api/types";

/**
 * Adds the documents to renew (expired or expiring soon, US-18) to the
 * alerts of the dashboard, most urgent first, with the late actions.
 */
export function withDocumentAlerts(
    summary: DashboardSummary,
    documents: EvidenceDocument[],
): DashboardSummary {
    const documentAlerts = documents.flatMap((document) =>
        document.validUntil === null
            ? []
            : [
                  {
                      id: `document-${document.id}`,
                      kind: "document_expiring" as const,
                      title: document.name,
                      domain: document.domain,
                      dueDate: document.validUntil,
                  },
              ],
    );

    return {
        ...summary,
        alerts: [...summary.alerts, ...documentAlerts].sort((a, b) =>
            a.dueDate.slice(0, 10).localeCompare(b.dueDate.slice(0, 10)),
        ),
    };
}
