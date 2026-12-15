"use server";

import { revalidatePath } from "next/cache";

import { callApi, type ApiCallResult } from "@/lib/api/call";

/** Messages are shown as is: never a technical detail (rule 3). */
export type ReportActionResult = { ok: true } | { error: string };

const UNAVAILABLE =
    "L'opération est impossible pour le moment. Réessayez dans un instant.";

function finish(result: ApiCallResult<unknown>): ReportActionResult {
    if (result.status === "success") {
        revalidatePath("/", "layout");
        return { ok: true };
    }
    return {
        error: result.status === "rejected" ? result.message : UNAVAILABLE,
    };
}

const report = (id: string) => `/api/reports/${encodeURIComponent(id)}`;
const place = (id: string) => `/api/reporting-places/${encodeURIComponent(id)}`;

/** Closes a report without action; the reason is shown to everyone. */
export async function dismissReport(id: string, reason: string) {
    return finish(await callApi("POST", `${report(id)}/dismiss`, { reason }));
}

export async function reopenReport(id: string) {
    return finish(await callApi("POST", `${report(id)}/reopen`));
}

/** For good, with its photo: administrators only (checked by the API). */
export async function deleteReport(id: string) {
    return finish(await callApi("DELETE", report(id)));
}

/** Places and their QR codes: administrators only (checked by the API). */
export async function createPlace(name: string) {
    return finish(await callApi("POST", "/api/reporting-places", { name }));
}

export async function setPlaceActive(id: string, active: boolean) {
    return finish(await callApi("PATCH", place(id), { active }));
}

export async function deletePlace(id: string) {
    return finish(await callApi("DELETE", place(id)));
}
