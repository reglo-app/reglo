import { api, ApiError } from "@/lib/api";
import type { RegulatoryTextPage } from "@/lib/api/types";

import type { NewsFilters } from "./filters";

/**
 * The texts of the regulatory watch, or null when the data service does not
 * answer (503): the block says so, the rest of the page still works.
 */
export async function loadRegulatoryTexts(
    filters: NewsFilters = {},
): Promise<RegulatoryTextPage | null> {
    try {
        return await api.getRegulatoryTexts(filters);
    } catch (error) {
        if (error instanceof ApiError && error.status === 503) return null;
        throw error;
    }
}
