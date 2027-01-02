import { callApi } from "@/lib/api/call";
import type { Organization } from "@/lib/api/types";

export type OrganizationField = "name" | "sector" | "headcount" | "siteCount";

export type OrganizationFormState = {
    /** Message shown above the form. Never a technical detail (rule 3). */
    error?: string;
    fields?: Partial<Record<OrganizationField, string>>;
    /** The submitted values, shown again after a refusal. */
    values?: Partial<Record<OrganizationField, string>>;
    /** Saved (settings only: the onboarding moves to its next step). */
    saved?: boolean;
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
 * Sends the whole profile of the organization (onboarding and settings).
 * Every field is required; the API checks them and the role again.
 */
export async function sendOrganizationProfile(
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

    return { saved: true };
}
