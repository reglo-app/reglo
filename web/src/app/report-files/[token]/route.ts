import { API_INTERNAL_URL } from "@/lib/api/internal-url";
import {
    PLACE_TOKEN_PATTERN,
    REPORT_PHOTO_MAX_BYTES,
    REPORT_UNAVAILABLE,
} from "@/lib/reports/labels";

/** The photo plus the rest of the form. */
const MAX_REQUEST_BYTES = REPORT_PHOTO_MAX_BYTES + 1024 * 1024;

function refusal(error: string, status: number, fields?: object) {
    return Response.json({ error, fields }, { status });
}

/**
 * The public report form (US-20), passed on to the API as it arrives. No
 * session is read nor sent: the report is never linked to an account.
 */
export async function POST(
    request: Request,
    { params }: RouteContext<"/report-files/[token]">,
) {
    const { token } = await params;
    const contentType = request.headers.get("content-type") ?? "";
    const contentLength = Number(request.headers.get("content-length"));
    if (
        !PLACE_TOKEN_PATTERN.test(token) ||
        !contentType.startsWith("multipart/form-data") ||
        !contentLength ||
        !request.body
    ) {
        return refusal(REPORT_UNAVAILABLE, 400);
    }
    if (contentLength > MAX_REQUEST_BYTES) {
        const message = "Cette photo est trop lourde (10 Mo maximum).";
        return refusal(message, 422, { photo: message });
    }

    let response: Response;
    try {
        response = await fetch(
            `${API_INTERNAL_URL}/api/public/reporting-places/${token}/reports`,
            {
                method: "POST",
                headers: {
                    Accept: "application/json",
                    "Content-Type": contentType,
                    "Content-Length": String(contentLength),
                },
                body: request.body,
                // Required by Node.js to send a stream
                duplex: "half",
                cache: "no-store",
            } as RequestInit & { duplex: "half" },
        );
    } catch {
        return refusal(REPORT_UNAVAILABLE, 503);
    }

    if (response.status === 201) {
        return Response.json({ received: true }, { status: 201 });
    }

    // Only the API's own messages, written for users (rule 3).
    const body = (await response.json().catch(() => null)) as {
        error?: unknown;
        fields?: object;
    } | null;
    return [404, 422, 429].includes(response.status) &&
        typeof body?.error === "string"
        ? refusal(body.error, response.status, body.fields)
        : refusal(REPORT_UNAVAILABLE, 503);
}
