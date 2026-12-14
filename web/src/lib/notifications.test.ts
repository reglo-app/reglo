import { describe, expect, it } from "vitest";

import {
    mockActions,
    mockActionsOverview,
    mockDocuments,
    mockRegulatoryTexts,
} from "@/lib/api/mocks";
import {
    MAX_NOTIFICATIONS,
    NEWS_NOTIFICATION_DAYS,
    buildNotifications,
} from "@/lib/notifications";

const today = "2026-12-01";
const action = mockActions[0];
const document = mockDocuments[0];
const text = mockRegulatoryTexts[0];

function build(sources: Partial<Parameters<typeof buildNotifications>[0]>) {
    return buildNotifications({
        today,
        overview: { ...mockActionsOverview, urgent: [] },
        documentsToRenew: [],
        news: [],
        ...sources,
    });
}

describe("buildNotifications", () => {
    it("returns nothing when there is nothing to follow", () => {
        expect(build({})).toEqual([]);
        expect(build({ overview: null })).toEqual([]);
    });

    it("lists late actions as urgent, with a link to the action", () => {
        const [item] = build({
            overview: {
                ...mockActionsOverview,
                urgent: [{ ...action, dueDate: "2026-11-28" }],
            },
        });
        expect(item).toMatchObject({
            id: `action-${action.id}-late`,
            kind: "action",
            title: action.title,
            detail: "En retard de 3 jours",
            href: `/actions/${action.id}`,
            external: false,
            urgent: true,
        });
    });

    it("gives a new id when a soon due action becomes late", () => {
        const soon = build({
            overview: {
                ...mockActionsOverview,
                urgent: [{ ...action, dueDate: "2026-12-03" }],
            },
        });
        expect(soon[0]).toMatchObject({
            id: `action-${action.id}-soon`,
            detail: "Dans 2 jours",
            urgent: false,
        });
    });

    it("lists documents to renew and skips the ones that never expire", () => {
        const items = build({
            documentsToRenew: [
                { ...document, id: "a", validUntil: "2026-11-20" },
                { ...document, id: "b", validUntil: "2026-12-20" },
                { ...document, id: "c", validUntil: null },
            ],
        });
        expect(items.map((item) => item.id)).toEqual([
            "document-a-expired",
            "document-b-soon",
        ]);
        expect(items[0]).toMatchObject({
            detail: "Expiré le 20 nov. 2026",
            href: "/documents?validity=to_renew",
            urgent: true,
        });
    });

    it(`keeps the regulatory texts of the last ${NEWS_NOTIFICATION_DAYS} days, opened outside REGLO`, () => {
        const items = build({
            news: [
                { ...text, id: "new", publishedAt: "2026-11-25" },
                { ...text, id: "old", publishedAt: "2026-10-01" },
            ],
        });
        expect(items).toHaveLength(1);
        expect(items[0]).toMatchObject({
            id: "news-new",
            kind: "news",
            href: text.url,
            external: true,
        });
    });

    it("puts late items first, then the others, then the news", () => {
        const items = build({
            overview: {
                ...mockActionsOverview,
                urgent: [{ ...action, dueDate: "2026-12-05" }],
            },
            documentsToRenew: [{ ...document, validUntil: "2026-11-30" }],
            news: [{ ...text, publishedAt: "2026-11-30" }],
        });
        expect(items.map((item) => item.kind)).toEqual([
            "document",
            "action",
            "news",
        ]);
    });

    it(`shows at most ${MAX_NOTIFICATIONS} items`, () => {
        const items = build({
            news: Array.from({ length: 15 }, (_, index) => ({
                ...text,
                id: String(index),
                publishedAt: "2026-11-30",
            })),
        });
        expect(items).toHaveLength(MAX_NOTIFICATIONS);
    });
});
