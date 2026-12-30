import { beforeEach, describe, expect, it, vi } from "vitest";

import type {
    Action,
    EvidenceDocument,
    TrainingSummary,
} from "@/lib/api/types";

const { getActions, getDocuments, getTrainings } = vi.hoisted(() => ({
    getActions: vi.fn(),
    getDocuments: vi.fn(),
    getTrainings: vi.fn(),
}));
vi.mock("@/lib/api", () => ({
    api: { getActions, getDocuments, getTrainings },
}));

import { searchContent } from "./actions";
import { buildSearchGroups, SEARCH_GROUP_SIZE } from "./search";

const action = (id: string, title: string, description = "") =>
    ({
        id,
        title,
        description,
        domain: "safety",
        status: "in_progress",
    }) as Action;
const evidence = (id: string, name: string) =>
    ({ id, name, domain: null }) as EvidenceDocument;
const training = (id: string, title: string, free = true) =>
    ({ id, title, summary: "", domain: "quality", free }) as TrainingSummary;

const EMPTY = { actions: [], documents: [], trainings: [] };

describe("buildSearchGroups", () => {
    it("ignores the case, the accents and the order of the words", () => {
        const [group] = buildSearchGroups("EXTINCTEURS verifier", {
            ...EMPTY,
            actions: [
                action("1", "Vérifier les extincteurs"),
                action("2", "Vérifier les échelles"),
            ],
        });

        expect(group.hits).toEqual([
            {
                id: "1",
                label: "Vérifier les extincteurs",
                detail: "En cours",
                domain: "safety",
                href: "/actions/1",
            },
        ]);
    });

    it("puts the matches in the title before those in the description", () => {
        const [group] = buildSearchGroups("duerp", {
            ...EMPTY,
            actions: [
                action("1", "Former l'équipe", "Suite au DUERP"),
                action("2", "Mettre à jour le DUERP"),
            ],
        });

        expect(group.hits.map((hit) => hit.id)).toEqual(["2", "1"]);
    });

    it("keeps the first results and says how many there are", () => {
        const [group] = buildSearchGroups("plan", {
            ...EMPTY,
            actions: Array.from({ length: SEARCH_GROUP_SIZE + 3 }, (_, i) =>
                action(String(i), `Plan ${i}`),
            ),
        });

        expect(group.hits).toHaveLength(SEARCH_GROUP_SIZE);
        expect(group.total).toBe(SEARCH_GROUP_SIZE + 3);
    });

    it("opens a document in the list, filtered on its name", () => {
        const groups = buildSearchGroups("devis", {
            ...EMPTY,
            documents: [evidence("1", "Devis & plan 100%.pdf")],
            trainings: [training("payante", "Lire un devis", false)],
        });

        expect(groups.map((group) => group.key)).toEqual([
            "documents",
            "trainings",
        ]);
        expect(groups[0].hits[0].href).toBe(
            "/documents?q=Devis+%26+plan+100%25.pdf",
        );
        expect(groups[1].hits[0].detail).toBe("Payante");
    });

    it("finds nothing for blank text or without a match", () => {
        const content = { ...EMPTY, actions: [action("1", "Plan")] };

        expect(buildSearchGroups("   ", content)).toEqual([]);
        expect(buildSearchGroups("inconnu", content)).toEqual([]);
    });
});

describe("searchContent", () => {
    beforeEach(() => {
        vi.clearAllMocks();
        getActions.mockResolvedValue([action("1", "Plan de prévention")]);
        getDocuments.mockResolvedValue([]);
        getTrainings.mockResolvedValue([]);
    });

    it("returns the matches only", async () => {
        expect(await searchContent(" prevention ")).toEqual({
            groups: [expect.objectContaining({ key: "actions", total: 1 })],
        });
    });

    it.each([[""], [" a "], [undefined], [{ query: "plan" }]])(
        "never calls the API for %j",
        async (query) => {
            expect(await searchContent(query as string)).toEqual({
                groups: [],
            });
            expect(getActions).not.toHaveBeenCalled();
        },
    );

    it("hides the technical detail of an error", async () => {
        getDocuments.mockRejectedValue(new Error("GET /api/documents failed"));

        expect(await searchContent("plan")).toEqual({
            error: "La recherche est indisponible pour le moment. Réessayez dans un instant.",
        });
    });
});
