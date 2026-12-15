import { redirect } from "next/navigation";

import { API_INTERNAL_URL } from "@/lib/api/internal-url";
import { getSessionToken } from "@/lib/auth/session";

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

/** The poster of a place with its QR code, as a PDF to print (US-20). */
export async function GET(
    _request: Request,
    { params }: RouteContext<"/reporting-posters/[id]">,
) {
    const { id } = await params;
    const token = await getSessionToken();
    if (!token) redirect("/login?next=/signalements/lieux");
    if (!/^\d+$/.test(id)) return failure("Ce lieu n'existe pas.", 404);

    let response: Response;
    try {
        response = await fetch(
            `${API_INTERNAL_URL}/api/reporting-places/${id}/poster`,
            {
                headers: { Authorization: `Bearer ${token}` },
                cache: "no-store",
            },
        );
    } catch {
        return failure(
            "L'affiche ne peut pas être préparée pour le moment. Réessayez dans un instant.",
            503,
        );
    }

    if (response.status === 401) redirect("/session-expired");
    if (response.status === 403) {
        return failure("Votre rôle ne permet pas d'imprimer l'affiche.", 403);
    }
    if (response.status === 404) {
        return failure("Ce lieu n'existe pas ou a été supprimé.", 404);
    }
    if (!response.ok || !response.body) {
        return failure(
            "L'affiche ne peut pas être préparée pour le moment. Réessayez dans un instant.",
            503,
        );
    }

    return new Response(response.body, {
        headers: {
            "Content-Type": "application/pdf",
            "Content-Disposition":
                response.headers.get("Content-Disposition") ?? "attachment",
            "Cache-Control": "private, no-store",
            "X-Content-Type-Options": "nosniff",
        },
    });
}
