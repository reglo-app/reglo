import { API_INTERNAL_URL } from "@/lib/api/internal-url";
import { getSessionToken } from "@/lib/auth/session";

/**
 * Photo of a report (US-20), fetched with the session token like the profile
 * photos: the API only shows those of the same organization (404 otherwise).
 */
export async function GET(
    _request: Request,
    { params }: RouteContext<"/report-photos/[id]">,
) {
    const { id } = await params;
    const token = await getSessionToken();
    if (!token || !/^\d+$/.test(id)) {
        return new Response(null, { status: 404 });
    }

    let response: Response;
    try {
        response = await fetch(`${API_INTERNAL_URL}/api/reports/${id}/photo`, {
            headers: { Authorization: `Bearer ${token}` },
            cache: "no-store",
        });
    } catch {
        return new Response(null, { status: 503 });
    }
    if (!response.ok || !response.body) {
        return new Response(null, { status: 404 });
    }

    return new Response(response.body, {
        headers: {
            "Content-Type": "image/webp",
            "Cache-Control": "private, no-store",
            "X-Content-Type-Options": "nosniff",
            "Content-Security-Policy": "default-src 'none'; sandbox",
        },
    });
}
