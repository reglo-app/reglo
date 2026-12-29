import { redirect } from "next/navigation";

import { api } from "@/lib/api";

/**
 * Server check of the (app) pages: a client whose onboarding is unfinished
 * goes back to it, even without the cookie the proxy reads (the API refuses
 * the other routes anyway). Renders nothing.
 */
export async function OnboardingGate() {
    const user = await api.getCurrentUser();

    if (user.organization && !user.organization.onboardingCompleted) {
        redirect("/onboarding/reprendre");
    }

    return null;
}
