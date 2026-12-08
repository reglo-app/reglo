import { describe, expect, it } from "vitest";

import { mockRegulatoryTexts } from "@/lib/api/mocks";
import type { RegulatoryText } from "@/lib/api/types";

import { newActionFromText } from "./to-action";

function params(href: string): URLSearchParams {
    expect(href.startsWith("/actions/nouvelle?")).toBe(true);
    return new URL(href, "http://localhost").searchParams;
}

const [twoPillars] = mockRegulatoryTexts;

describe("newActionFromText", () => {
    it("prefills a preventive action that cites the official text", () => {
        const query = params(newActionFromText(twoPillars));

        expect(query.get("titre")).toBe(`Analyser : ${twoPillars.title}`);
        expect(query.get("type")).toBe("preventive");
        const description = query.get("description") ?? "";
        expect(description).toContain("Décret, publié le 24 nov. 2026");
        expect(description).toContain(twoPillars.authority);
        expect(description).toContain(`Texte officiel : ${twoPillars.url}`);
    });

    it("takes the pillar being browsed, or else the first of the text", () => {
        expect(
            params(newActionFromText(twoPillars, "safety")).get("domaine"),
        ).toBe("safety");
        expect(params(newActionFromText(twoPillars)).get("domaine")).toBe(
            "hygiene",
        );
        // Not a pillar of the text: its own first pillar.
        expect(
            params(newActionFromText(twoPillars, "quality")).get("domaine"),
        ).toBe("hygiene");
    });

    it("keeps a long title within the limit of the API", () => {
        const long: RegulatoryText = { ...twoPillars, title: "a".repeat(300) };

        const title = params(newActionFromText(long)).get("titre") ?? "";

        expect(title).toHaveLength(120);
        expect(title.endsWith("…")).toBe(true);
    });
});
