import { redirect } from "next/navigation";

import { api, type CurrentUser, type Organization } from "@/lib/api";

export type OnboardingUser = CurrentUser & { organization: Organization };

/**
 * The signed-in administrator of a client whose onboarding is unfinished.
 * Anyone else leaves the onboarding pages: the REGLO team and finished
 * clients for the app, the other members for the waiting page. The API
 * checks the same rules (OnboardingGateListener).
 */
export async function requireOnboardingAdmin(
    options: { allowCompleted?: boolean } = {},
): Promise<OnboardingUser> {
    const user = await api.getCurrentUser();
    const organization = user.organization;

    if (organization === null) redirect("/dashboard");
    if (organization.onboardingCompleted && !options.allowCompleted) {
        redirect("/onboarding/terminer");
    }
    if (user.role !== "admin") {
        redirect(
            organization.onboardingCompleted
                ? "/onboarding/terminer"
                : "/onboarding/attente",
        );
    }

    return { ...user, organization };
}

/** Sector, headcount and number of sites are all known. */
export function hasCompleteProfile(organization: Organization): boolean {
    return (
        organization.sector !== null &&
        organization.headcount !== null &&
        organization.siteCount !== null
    );
}
