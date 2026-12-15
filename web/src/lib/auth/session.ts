import { cookies } from "next/headers";

/** Also read by src/proxy.ts (keep the name in sync). */
export const SESSION_COOKIE = "reglo_session";

/** Same lifetime as the API access token (app.access_token_ttl). */
const SESSION_MAX_AGE = 60 * 60;

/**
 * The API access token is kept in an HttpOnly cookie: JavaScript in the
 * browser can never read it (US-02, CYB-02).
 */
export async function setSessionToken(token: string): Promise<void> {
    (await cookies()).set(SESSION_COOKIE, token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/",
        maxAge: SESSION_MAX_AGE,
    });
}

export async function getSessionToken(): Promise<string | null> {
    return (await cookies()).get(SESSION_COOKIE)?.value ?? null;
}

export async function clearSession(): Promise<void> {
    const store = await cookies();
    store.delete(SESSION_COOKIE);
    store.delete(ONBOARDING_COOKIE);
}

/**
 * Also read by src/proxy.ts (keep the name in sync). Set while the
 * organization of the user has not finished its onboarding, so the proxy
 * sends every page to /onboarding at once. Only a shortcut: the (app)
 * layout checks the real state with the API, and the API refuses the other
 * routes anyway.
 */
export const ONBOARDING_COOKIE = "reglo_onboarding";

export async function setOnboardingPending(): Promise<void> {
    (await cookies()).set(ONBOARDING_COOKIE, "1", {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/",
        maxAge: SESSION_MAX_AGE,
    });
}

export async function clearOnboardingPending(): Promise<void> {
    (await cookies()).delete(ONBOARDING_COOKIE);
}
