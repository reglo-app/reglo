import { describe, expect, it } from "vitest";

import {
    commonSecurityHeaders,
    contentSecurityPolicy,
    PAGE_SOURCE,
    pageSecurityHeaders,
} from "./security-headers";

describe("contentSecurityPolicy", () => {
    it("only allows the app itself and the video hosts", () => {
        const policy = contentSecurityPolicy(false);

        expect(policy).toContain("default-src 'self'");
        expect(policy).toContain("object-src 'none'");
        expect(policy).toContain("base-uri 'self'");
        expect(policy).toContain("form-action 'self'");
        expect(policy).toContain("frame-ancestors 'self'");
        expect(policy).toContain(
            "frame-src 'self' https://www.youtube-nocookie.com https://player.vimeo.com",
        );
        expect(policy).not.toContain("*");
    });

    it("allows eval and WebSockets in development only", () => {
        expect(contentSecurityPolicy(false)).not.toContain("'unsafe-eval'");
        expect(contentSecurityPolicy(false)).not.toContain("ws:");
        expect(contentSecurityPolicy(true)).toContain("'unsafe-eval'");
        expect(contentSecurityPolicy(true)).toContain("connect-src 'self' ws:");
    });
});

describe("security headers", () => {
    it("sends HSTS, nosniff, the referrer and permissions policies", () => {
        const names = commonSecurityHeaders().map((header) => header.key);

        expect(names).toEqual([
            "Strict-Transport-Security",
            "X-Content-Type-Options",
            "Referrer-Policy",
            "Permissions-Policy",
        ]);
    });

    it("lets the app frame its own pages only", () => {
        expect(pageSecurityHeaders(false)).toContainEqual({
            key: "X-Frame-Options",
            value: "SAMEORIGIN",
        });
    });

    it("leaves the file routes to the policy of the API", () => {
        const pages = new RegExp(`^${PAGE_SOURCE}$`);

        expect(pages.test("/dashboard")).toBe(true);
        expect(pages.test("/documents")).toBe(true);
        expect(pages.test("/document-files/12")).toBe(false);
        expect(pages.test("/report-files/abc")).toBe(false);
    });
});
