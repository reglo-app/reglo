import { expect, test, type Page } from "@playwright/test";

// CYB-02: security headers on the pages, and no page blocked by the
// Content-Security-Policy (dev server: the policy also allows hot reload).

/** Records the violations of the policy reported by the browser. */
async function watchPolicyViolations(page: Page): Promise<string[]> {
    const violations: string[] = [];
    await page.exposeFunction("reportPolicyViolation", (text: string) => {
        violations.push(text);
    });
    await page.addInitScript(() => {
        document.addEventListener("securitypolicyviolation", (event) => {
            (
                window as unknown as {
                    reportPolicyViolation: (text: string) => void;
                }
            ).reportPolicyViolation(
                `${event.violatedDirective} ${event.blockedURI}`,
            );
        });
    });
    return violations;
}

const PAGES = [
    "/dashboard",
    "/diagnostic",
    "/actions",
    "/signalements",
    "/news",
    "/documents",
    "/trainings",
    // Lesson with a video (privacy-friendly embed)
    "/trainings/initiation-duerp?lesson=video",
    "/team",
    "/settings",
    "/domains/quality",
    "/mentions-legales",
];

test("pages send the security headers", async ({ page }) => {
    const response = await page.goto("/dashboard");
    const headers = response!.headers();

    expect(headers["content-security-policy"]).toContain(
        "frame-ancestors 'self'",
    );
    expect(headers["content-security-policy"]).toContain("object-src 'none'");
    expect(headers["x-frame-options"]).toBe("SAMEORIGIN");
    expect(headers["x-content-type-options"]).toBe("nosniff");
    expect(headers["referrer-policy"]).toBe("strict-origin-when-cross-origin");
    expect(headers["strict-transport-security"]).toContain("max-age=");
    expect(headers["permissions-policy"]).toContain("camera=()");
    expect(headers["x-powered-by"]).toBeUndefined();
});

test("no page is blocked by the content security policy", async ({ page }) => {
    const violations = await watchPolicyViolations(page);

    for (const path of PAGES) {
        await page.goto(path);
        await page.waitForLoadState("networkidle");
        expect(violations, path).toEqual([]);
    }
});

test.describe("signed out", () => {
    test.use({ storageState: { cookies: [], origins: [] } });

    test("the login page is not blocked by the policy", async ({ page }) => {
        const violations = await watchPolicyViolations(page);

        await page.goto("/login");
        await page.waitForLoadState("networkidle");

        expect(violations).toEqual([]);
    });
});
