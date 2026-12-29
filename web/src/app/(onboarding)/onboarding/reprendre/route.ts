import { redirect } from "next/navigation";

import { setOnboardingPending } from "@/lib/auth/session";

/**
 * Reached when a page of the app finds the onboarding unfinished (see
 * OnboardingGate): sets the cookie read by the proxy, so the next pages
 * open the onboarding at once, then opens it.
 */
export async function GET(): Promise<never> {
    await setOnboardingPending();
    redirect("/onboarding");
}
