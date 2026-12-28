// @vitest-environment node
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

import manifest from "./manifest";

/** Width and height written in the header of a PNG file. */
function pngSize(file: string): string {
    const png = readFileSync(path.join(process.cwd(), "public", file));
    return `${png.readUInt32BE(16)}x${png.readUInt32BE(20)}`;
}

describe("manifest", () => {
    it("opens the app full screen on the dashboard", () => {
        expect(manifest()).toMatchObject({
            name: "REGLO",
            start_url: "/dashboard",
            scope: "/",
            display: "standalone",
        });
    });

    it("has the icons a phone needs to install the app", () => {
        const icons = manifest().icons!.map(
            ({ sizes, purpose }) => `${sizes} ${purpose}`,
        );

        expect(icons).toEqual([
            "192x192 any",
            "512x512 any",
            "512x512 maskable",
        ]);
    });

    it("announces the real size of each icon", () => {
        for (const icon of manifest().icons!) {
            expect(pngSize(icon.src), icon.src).toBe(icon.sizes);
        }
    });
});
