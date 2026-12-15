import { NextResponse, type NextRequest } from "next/server";

import { LEGAL_PATHS } from "@/lib/legal";

// Same value as SESSION_COOKIE in lib/auth/session.ts (that module uses
// next/headers, which the proxy cannot import).
const SESSION_COOKIE = "reglo_session";
// Same value as ONBOARDING_COOKIE in lib/auth/session.ts.
const ONBOARDING_COOKIE = "reglo_onboarding";

/** The onboarding of a new client and its steps (route group (onboarding)). */
const ONBOARDING_PATH = "/onboarding";

/** Pages reachable without being signed in. */
const PUBLIC_PATHS = ["/login", "/forgot-password"];

/**
 * Pages reachable whether signed in or not: links of e-mails (activation,
 * new address, invitation, new password) must work even if someone else is
 * signed in on this browser. The legal pages are readable by anyone.
 */
const ALWAYS_PUBLIC_PATHS = [
    "/activation",
    "/email-confirmation",
    "/invitation",
    "/reset-password",
    ...LEGAL_PATHS,
];

/**
 * Optimistic check on the cookie only: the API still checks the token on
 * every request and answers 401 if it is invalid or expired.
 */
export function proxy(request: NextRequest) {
    const { pathname, search } = request.nextUrl;

    // Deletes a refused session (app/session-expired/route.ts): it must run
    // whether the cookie is there or not.
    if (
        pathname === "/session-expired" ||
        ALWAYS_PUBLIC_PATHS.includes(pathname) ||
        // Form behind the QR codes (US-20): anyone on site, without account
        pathname.startsWith("/signaler/")
    ) {
        return NextResponse.next();
    }

    const isSignedIn = request.cookies.has(SESSION_COOKIE);
    const isPublic = PUBLIC_PATHS.includes(pathname);

    if (!isSignedIn && !isPublic) {
        const loginUrl = new URL("/login", request.url);
        if (pathname !== "/") {
            loginUrl.searchParams.set("next", `${pathname}${search}`);
        }
        return NextResponse.redirect(loginUrl);
    }

    if (isSignedIn && isPublic) {
        return NextResponse.redirect(new URL("/dashboard", request.url));
    }

    // New client: nothing but the onboarding until the first diagnostic is
    // submitted. The (app) layout checks it again with the API, which
    // refuses the other routes anyway.
    const isOnboarding =
        pathname === ONBOARDING_PATH ||
        pathname.startsWith(`${ONBOARDING_PATH}/`);
    if (isSignedIn && request.cookies.has(ONBOARDING_COOKIE) && !isOnboarding) {
        return NextResponse.redirect(new URL(ONBOARDING_PATH, request.url));
    }

    return NextResponse.next();
}

export const config = {
    // Skip the API (served by Symfony behind Caddy), Next.js assets and
    // files from public/ (anything with an extension). Also document-files:
    // through the proxy, the body of an upload would be held in memory and
    // cut at 10 MB; these routes check the session themselves. Same for
    // report-files, which is public (US-20).
    matcher: [
        "/((?!api|bundles|document-files|report-files|_next/static|_next/image|.*\\.[\\w]+$).*)",
    ],
};
