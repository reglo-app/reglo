import { describe, expect, it } from "vitest";

import { funnelRows, percent } from "./statistics";

describe("percent", () => {
    it("rounds the share, and gives 0 when there is nothing", () => {
        expect(percent(1, 3)).toBe(33);
        expect(percent(2, 3)).toBe(67);
        expect(percent(0, 0)).toBe(0);
    });
});

describe("funnelRows", () => {
    it("gives each step its share of the start and its loss", () => {
        const rows = funnelRows([
            { key: "created", label: "Créée", count: 8 },
            { key: "admin", label: "Admin", count: 6 },
            { key: "team", label: "Équipe", count: 2 },
        ]);

        expect(rows.map((row) => row.percentOfTotal)).toEqual([100, 75, 25]);
        expect(rows.map((row) => row.lostFromPrevious)).toEqual([null, 2, 4]);
    });

    it("has no share without organizations", () => {
        expect(
            funnelRows([{ key: "created", label: "Créée", count: 0 }])[0]
                .percentOfTotal,
        ).toBe(0);
    });
});
