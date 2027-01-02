"use server";

import { revalidatePath } from "next/cache";

import {
    sendOrganizationProfile,
    type OrganizationFormState,
} from "@/lib/organization/profile";

/** Settings: an administrator changes the profile of the organization. */
export async function updateOrganizationProfile(
    _previous: OrganizationFormState,
    formData: FormData,
): Promise<OrganizationFormState> {
    const state = await sendOrganizationProfile(formData);
    // The name is shown on several pages.
    if (state.saved) revalidatePath("/", "layout");

    return state;
}
