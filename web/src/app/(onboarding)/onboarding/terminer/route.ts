import { redirect } from "next/navigation";

import { clearOnboardingPending } from "@/lib/auth/session";

/**
 * End of the onboarding ("Accéder à mon tableau de bord", or a member whose
 * organization has finished it): forgets the cookie read by the proxy. The
 * (app) layout checks the real state with the API anyway.
 */
export async function GET(): Promise<never> {
    await clearOnboardingPending();
    redirect("/dashboard");
}
