import { describe, expect, it } from "vitest";

import { mockRegulatoryTexts } from "@/lib/api/mocks";

import {
    filterRegulatoryTexts,
    natureLabel,
    newsFiltersQuery,
    pageCount,
    parseNewsFilters,
} from "./filters";

describe("parseNewsFilters", () => {
    it("keeps a known pillar and a page after the first", () => {
        expect(parseNewsFilters({ domain: "safety", page: "3" })).toEqual({
            domain: "safety",
            page: 3,
        });
    });

    it("ignores what does not exist, and page 1", () => {
        expect(parseNewsFilters({ domain: "csrd", page: "1" })).toEqual({});
        expect(parseNewsFilters({ page: "-2" })).toEqual({});
        expect(parseNewsFilters({ page: ["2", "3"] })).toEqual({});
    });
});

describe("newsFiltersQuery", () => {
    it("builds the query of the API and of the page", () => {
        expect(newsFiltersQuery({ domain: "quality", page: 2 })).toBe(
            "?domain=quality&page=2",
        );
        expect(newsFiltersQuery({ page: 1 })).toBe("");
    });
});

describe("filterRegulatoryTexts", () => {
    it("filters the mock texts like the API", () => {
        const page = filterRegulatoryTexts(mockRegulatoryTexts, {
            domain: "environment",
        });
        expect(page.total).toBe(2);
        expect(page.items.every((t) => t.domains.includes("environment"))).toBe(
            true,
        );
        expect(
            filterRegulatoryTexts(mockRegulatoryTexts, { page: 2 }).items,
        ).toEqual([]);
    });
});

describe("natureLabel and pageCount", () => {
    it("names the nature in French", () => {
        expect(natureLabel("DECRET")).toBe("Décret");
        expect(natureLabel("Règlement")).toBe("Règlement");
        expect(natureLabel(null)).toBeNull();
    });

    it("always has at least one page", () => {
        expect(pageCount({ total: 0, page: 1, pageSize: 20, items: [] })).toBe(
            1,
        );
        expect(pageCount({ total: 41, page: 1, pageSize: 20, items: [] })).toBe(
            3,
        );
    });
});
