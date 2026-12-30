"use server";

import { unstable_rethrow } from "next/navigation";

import { api } from "@/lib/api";

import {
    buildSearchGroups,
    SEARCH_MAX_LENGTH,
    SEARCH_MIN_LENGTH,
    type SearchGroup,
} from "./search";

export type SearchAnswer = { groups: SearchGroup[] } | { error: string };

/**
 * Searches the actions, evidence documents and trainings the signed-in user
 * can already list: the API applies the organization and the permissions,
 * and only the matches are sent to the browser.
 */
export async function searchContent(query: string): Promise<SearchAnswer> {
    // Called from the browser: the argument can be anything.
    const text =
        typeof query === "string"
            ? query.trim().slice(0, SEARCH_MAX_LENGTH)
            : "";
    if (text.length < SEARCH_MIN_LENGTH) return { groups: [] };

    try {
        const [actions, documents, trainings] = await Promise.all([
            api.getActions(),
            api.getDocuments(),
            api.getTrainings(),
        ]);
        return {
            groups: buildSearchGroups(text, { actions, documents, trainings }),
        };
    } catch (error) {
        // An expired session still opens the login page.
        unstable_rethrow(error);
        return {
            error: "La recherche est indisponible pour le moment. Réessayez dans un instant.",
        };
    }
}
