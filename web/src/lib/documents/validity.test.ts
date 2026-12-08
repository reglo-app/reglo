import { describe, expect, it } from "vitest";

import { mockDashboardSummary, mockDocuments } from "@/lib/api/mocks";

import { withDocumentAlerts } from "./alerts";
import { filterDocuments } from "./filters";
import { RENEWAL_DAYS, validityLabel, validityStatus } from "./validity";

const TODAY = "2026-12-01";

describe("validityStatus", () => {
    it("tells expired, to renew within 60 days, and valid", () => {
        expect(validityStatus("2026-11-30", TODAY)).toBe("expired");
        // The last valid day is still valid.
        expect(validityStatus(TODAY, TODAY)).toBe("to_renew");
        expect(validityStatus("2027-01-30", TODAY)).toBe("to_renew");
        expect(validityStatus("2027-01-31", TODAY)).toBe("valid");
        expect(validityStatus(null, TODAY)).toBeNull();
        expect(RENEWAL_DAYS).toBe(60);
    });

    it("says it in French", () => {
        expect(validityLabel("2026-11-30", TODAY)).toBe(
            "Expiré le 30 nov. 2026",
        );
        expect(validityLabel("2026-12-20", TODAY)).toBe(
            "Expire le 20 déc. 2026",
        );
        expect(validityLabel("2027-09-20", TODAY)).toBe(
            "Valable jusqu'au 20 sept. 2027",
        );
    });
});

describe("filterDocuments with the validity", () => {
    it("keeps the documents to renew, soonest expiry first", () => {
        const found = filterDocuments(
            mockDocuments,
            { validity: "to_renew", sort: "validity" },
            new Date("2026-12-01T10:00:00Z"),
        );

        expect(found.map((document) => document.validUntil)).toEqual([
            "2026-11-15",
            "2026-12-20",
        ]);
    });
});

describe("withDocumentAlerts", () => {
    it("adds the documents to renew to the alerts, most urgent first", () => {
        const summary = {
            ...mockDashboardSummary,
            alerts: [
                {
                    id: "action-1",
                    kind: "action_due" as const,
                    title: "Mettre à jour le DUERP",
                    domain: "safety" as const,
                    dueDate: "2026-12-05",
                },
            ],
        };
        const documents = mockDocuments.filter(
            (document) => document.validUntil !== null,
        );

        const alerts = withDocumentAlerts(summary, documents).alerts;

        expect(alerts.map((alert) => alert.id)).toEqual([
            "document-4",
            "action-1",
            "document-2",
            "document-3",
        ]);
        expect(alerts[0]).toMatchObject({
            kind: "document_expiring",
            title: "Vérifications-extincteurs.csv",
        });
    });
});
