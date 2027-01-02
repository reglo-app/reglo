"use server";

import { redirect } from "next/navigation";

import {
    sendOrganizationProfile,
    type OrganizationFormState,
} from "@/lib/organization/profile";

/**
 * Step 2 of the onboarding: name and profile of the organization, then the
 * diagnostic.
 */
export async function saveOrganizationProfile(
    _previous: OrganizationFormState,
    formData: FormData,
): Promise<OrganizationFormState> {
    const state = await sendOrganizationProfile(formData);
    if (!state.saved) return state;

    redirect("/onboarding/diagnostic");
}
