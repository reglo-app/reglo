import type { Metadata } from "next";

import { OrganizationForm } from "@/components/onboarding/organization-form";
import { requireOnboardingAdmin } from "@/lib/onboarding/guard";

export const metadata: Metadata = { title: "Votre organisation" };

/** Step 2: name and profile of the organization. */
export default async function OrganizationStepPage() {
    const user = await requireOnboardingAdmin();

    return <OrganizationForm organization={user.organization} />;
}
