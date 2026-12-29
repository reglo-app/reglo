"use server";

import { redirect } from "next/navigation";

import { callApi } from "@/lib/api/call";
import type { Organization } from "@/lib/api/types";

export type OrganizationField = "name" | "sector" | "headcount" | "siteCount";

export type OrganizationFormState = {
    /** Message shown above the form. Never a technical detail (rule 3). */
    error?: string;
    fields?: Partial<Record<OrganizationField, string>>;
    /** The submitted values, shown again after a refusal. */
    values?: Partial<Record<OrganizationField, string>>;
};

const MESSAGES = {
    name: "Saisissez le nom de l'organisation.",
    sector: "Choisissez le secteur d'activité.",
    headcount: "Choisissez l'effectif.",
    siteCount: "Choisissez le nombre de sites.",
    unavailable:
        "L'enregistrement est impossible pour le moment. Réessayez dans un instant.",
    summary: "Vérifiez les informations signalées.",
};

const FIELDS: OrganizationField[] = [
    "name",
    "sector",
    "headcount",
    "siteCount",
];

/**
 * Step 2 of the onboarding: name and profile of the organization, then the
 * diagnostic. Every field is required; the API checks them again.
 */
export async function saveOrganizationProfile(
    _previous: OrganizationFormState,
    formData: FormData,
): Promise<OrganizationFormState> {
    const values = Object.fromEntries(
        FIELDS.map((field) => [
            field,
            String(formData.get(field) ?? "").trim(),
        ]),
    ) as Record<OrganizationField, string>;

    const missing = Object.fromEntries(
        FIELDS.filter((field) => values[field] === "").map((field) => [
            field,
            MESSAGES[field],
        ]),
    );
    if (Object.keys(missing).length > 0) {
        return { error: MESSAGES.summary, fields: missing, values };
    }

    const result = await callApi<Organization>(
        "PATCH",
        "/api/organization",
        values,
    );

    if (result.status === "rejected") {
        return {
            error: result.fields ? MESSAGES.summary : result.message,
            fields: result.fields,
            values,
        };
    }
    if (result.status !== "success") {
        return { error: MESSAGES.unavailable, values };
    }

    redirect("/onboarding/diagnostic");
}
