import { redirect } from "next/navigation";

import { API_INTERNAL_URL } from "@/lib/api/internal-url";
import { getSessionToken } from "@/lib/auth/session";
import { DOMAIN_KEYS } from "@/lib/domains";

/** Opened by a link: a short sentence in place of the file, never details. */
function failure(message: string, status: number) {
    return new Response(message, {
        status,
        headers: {
            "Content-Type": "text/plain; charset=utf-8",
            "X-Content-Type-Options": "nosniff",
        },
    });
}

/**
 * "Prêt pour le contrôle" (US-19): the ZIP built by the API with the
 * session token, for the whole organization or "?domain=safety". The API
 * refuses readers (403).
 */
export async function GET(request: Request) {
    const token = await getSessionToken();
    if (!token) redirect("/login?next=/documents");

    const domain = new URL(request.url).searchParams.get("domain") ?? "";
    if (domain !== "" && !DOMAIN_KEYS.some((key) => key === domain)) {
        return failure("Ce domaine n'existe pas.", 404);
    }

    let response: Response;
    try {
        response = await fetch(
            `${API_INTERNAL_URL}/api/audit-dossier${domain ? `?domain=${domain}` : ""}`,
            {
                headers: { Authorization: `Bearer ${token}` },
                cache: "no-store",
            },
        );
    } catch {
        return failure(
            "Le dossier ne peut pas être préparé pour le moment. Réessayez dans un instant.",
            503,
        );
    }

    if (response.status === 401) redirect("/session-expired");
    if (response.status === 403) {
        return failure(
            "Votre rôle ne permet pas de préparer le dossier de contrôle.",
            403,
        );
    }
    if (!response.ok || !response.body) {
        return failure(
            "Le dossier ne peut pas être préparé pour le moment. Réessayez dans un instant.",
            503,
        );
    }

    const headers = new Headers({
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
    });
    for (const name of [
        "Content-Type",
        "Content-Length",
        "Content-Disposition",
    ]) {
        const value = response.headers.get(name);
        if (value) headers.set(name, value);
    }

    return new Response(response.body, { headers });
}
