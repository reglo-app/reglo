import type { IncidentReport } from "@/lib/api/types";
import { formatDate } from "@/lib/format";

import { REPORT_KIND_DOMAINS, REPORT_KIND_LABELS } from "./labels";

const TITLE_MAX_LENGTH = 120;

/**
 * Values proposed in the new action form to answer a report (US-20). All of
 * them can be changed. The contact of the person is never copied: the action
 * is read by more people than the report.
 */
export function actionDefaultsFromReport(report: IncidentReport) {
    const title = `${report.placeName} : ${report.description.replace(/\s+/g, " ")}`;

    return {
        title:
            title.length <= TITLE_MAX_LENGTH
                ? title
                : `${title.slice(0, TITLE_MAX_LENGTH - 1).trimEnd()}…`,
        description: `Signalement du ${formatDate(report.createdAt)} (${REPORT_KIND_LABELS[report.kind]}), lieu : ${report.placeName}.\n\n« ${report.description} »`,
        domain: REPORT_KIND_DOMAINS[report.kind],
        type: "corrective" as const,
    };
}
