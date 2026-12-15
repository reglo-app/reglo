// @vitest-environment node
import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";

import { proxy } from "./proxy";

function visit(path: string, cookies: string[] = []) {
    const request = new NextRequest(new URL(path, "https://app.reglo.test"), {
        headers: { cookie: cookies.map((name) => `${name}=1`).join("; ") },
    });
    const response = proxy(request);
    return response.headers.get("location");
}

const SIGNED_IN = ["reglo_session"];
const ONBOARDING = ["reglo_session", "reglo_onboarding"];

describe("proxy", () => {
    it("sends a signed-out visitor to the login page", () => {
        expect(visit("/onboarding")).toBe(
            "https://app.reglo.test/login?next=%2Fonboarding",
        );
    });

    it("lets a signed-in user through", () => {
        expect(visit("/actions", SIGNED_IN)).toBeNull();
    });

    it.each(["/dashboard", "/actions", "/team", "/diagnostic"])(
        "keeps a new client on the onboarding instead of %s",
        (path) => {
            expect(visit(path, ONBOARDING)).toBe(
                "https://app.reglo.test/onboarding",
            );
        },
    );

    it.each([
        "/onboarding",
        "/onboarding/organisation",
        "/onboarding/diagnostic",
        "/onboarding/score",
    ])("lets a new client open %s", (path) => {
        expect(visit(path, ONBOARDING)).toBeNull();
    });

    it("keeps the legal pages and e-mail links open during the onboarding", () => {
        expect(visit("/mentions-legales", ONBOARDING)).toBeNull();
        expect(visit("/invitation", ONBOARDING)).toBeNull();
    });
});
