import { REPORT_UNAVAILABLE } from "./labels";
import { shrinkPhoto } from "./photo";

export type ReportField = "kind" | "description" | "contact" | "photo";

export type SendReportResult =
    | { ok: true }
    | { error: string; fields?: Partial<Record<ReportField, string>> };

/** Sends the form to app/report-files/[token]/route.ts. */
export async function sendReport(
    token: string,
    values: {
        kind: string;
        description: string;
        contact: string;
        photo: File | null;
    },
): Promise<SendReportResult> {
    const body = new FormData();
    body.set("kind", values.kind);
    body.set("description", values.description);
    body.set("contact", values.contact);
    if (values.photo) body.set("photo", await shrinkPhoto(values.photo));

    try {
        const response = await fetch(`/report-files/${token}`, {
            method: "POST",
            body,
        });
        if (response.status === 201) return { ok: true };

        const data = (await response.json().catch(() => null)) as {
            error?: unknown;
            fields?: Partial<Record<ReportField, string>>;
        } | null;
        return {
            error:
                typeof data?.error === "string"
                    ? data.error
                    : REPORT_UNAVAILABLE,
            fields: data?.fields,
        };
    } catch {
        return {
            error: "Pas de connexion. Vérifiez votre réseau, puis réessayez : votre texte est gardé.",
        };
    }
}
