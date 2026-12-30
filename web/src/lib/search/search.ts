import { STATUS_LABELS } from "@/lib/action-plan/labels";
import type {
    Action,
    EvidenceDocument,
    TrainingSummary,
} from "@/lib/api/types";
import { DOCUMENT_SEARCH_MAX_LENGTH } from "@/lib/documents/filters";
import type { DomainKey } from "@/lib/domains";

import { normalizeText } from "./normalize";

/** Below this, almost everything matches. */
export const SEARCH_MIN_LENGTH = 2;
export const SEARCH_MAX_LENGTH = 100;
/** Results shown per group: the popup stays short. */
export const SEARCH_GROUP_SIZE = 5;

export type SearchHit = {
    id: string;
    label: string;
    /** Short extra information, e.g. the status of an action. */
    detail: string | null;
    domain: DomainKey | null;
    href: string;
};

export type SearchGroup = {
    key: "actions" | "documents" | "trainings";
    label: string;
    /** All the matches, `hits` only holds the first ones. */
    total: number;
    hits: SearchHit[];
};

export type SearchContent = {
    actions: Action[];
    documents: EvidenceDocument[];
    trainings: TrainingSummary[];
};

/**
 * The items that hold every word of the query, in any order, whatever the
 * case and the accents. Items whose title matches come first.
 */
function findMatches<T>(
    items: readonly T[],
    query: string,
    title: (item: T) => string,
    body: (item: T) => string = () => "",
): T[] {
    const words = normalizeText(query).split(/\s+/).filter(Boolean);
    if (words.length === 0) return [];
    const inTitle: T[] = [];
    const inBody: T[] = [];
    for (const item of items) {
        const titleText = normalizeText(title(item));
        const allText = `${titleText} ${normalizeText(body(item))}`;
        if (words.every((word) => titleText.includes(word))) {
            inTitle.push(item);
        } else if (words.every((word) => allText.includes(word))) {
            inBody.push(item);
        }
    }
    return [...inTitle, ...inBody];
}

function toGroup<T>(
    key: SearchGroup["key"],
    label: string,
    matches: T[],
    toHit: (item: T) => SearchHit,
): SearchGroup {
    return {
        key,
        label,
        total: matches.length,
        hits: matches.slice(0, SEARCH_GROUP_SIZE).map(toHit),
    };
}

/** Results by kind of content, without the empty groups. */
export function buildSearchGroups(
    query: string,
    { actions, documents, trainings }: SearchContent,
): SearchGroup[] {
    return [
        toGroup(
            "actions",
            "Plan d'actions",
            findMatches(
                actions,
                query,
                (action) => action.title,
                (action) => action.description,
            ),
            (action) => ({
                id: action.id,
                label: action.title,
                detail: STATUS_LABELS[action.status],
                domain: action.domain,
                href: `/actions/${encodeURIComponent(action.id)}`,
            }),
        ),
        toGroup(
            "documents",
            "Justificatifs",
            findMatches(documents, query, (document) => document.name),
            (document) => ({
                id: document.id,
                label: document.name,
                detail: null,
                domain: document.domain,
                // No page per document: the list, filtered on its name.
                href: `/documents?${new URLSearchParams({
                    q: document.name.slice(0, DOCUMENT_SEARCH_MAX_LENGTH),
                })}`,
            }),
        ),
        toGroup(
            "trainings",
            "Formations",
            findMatches(
                trainings,
                query,
                (training) => training.title,
                (training) => training.summary,
            ),
            (training) => ({
                id: training.id,
                label: training.title,
                detail: training.free ? null : "Payante",
                domain: training.domain,
                href: `/trainings/${encodeURIComponent(training.id)}`,
            }),
        ),
    ].filter((group) => group.total > 0);
}
