import { parseMocks } from "@/lib/api/client";
import { API_INTERNAL_URL } from "@/lib/api/internal-url";
import { mockPublicPlace } from "@/lib/api/mocks";
import type { PublicReportingPlace } from "@/lib/api/types";

import { PLACE_TOKEN_PATTERN } from "./labels";

export type PublicPlaceResult =
    | { status: "found"; place: PublicReportingPlace }
    | { status: "unknown" }
    | { status: "unavailable" };

/** The place behind a QR code (US-20). Called without any session. */
export async function getPublicPlace(
    token: string,
): Promise<PublicPlaceResult> {
    if (!PLACE_TOKEN_PATTERN.test(token)) return { status: "unknown" };
    if (parseMocks(process.env.API_MOCKS).has("reports")) {
        return { status: "found", place: mockPublicPlace };
    }

    try {
        const response = await fetch(
            `${API_INTERNAL_URL}/api/public/reporting-places/${token}`,
            { headers: { Accept: "application/json" }, cache: "no-store" },
        );
        if (response.status === 404) return { status: "unknown" };
        if (!response.ok) return { status: "unavailable" };
        return {
            status: "found",
            place: (await response.json()) as PublicReportingPlace,
        };
    } catch {
        return { status: "unavailable" };
    }
}
