import type { RegulatoryText, RegulatoryTextPage } from "@/lib/api/types";
import { DOMAIN_KEYS, type DomainKey } from "@/lib/domains";

/** Same page size as the API (RegulatoryWatch::PAGE_SIZE). */
export const NEWS_PAGE_SIZE = 20;

/** Filters of the regulatory watch (US-15), kept in the URL. */
export type NewsFilters = {
    domain?: DomainKey;
    /** From 1; absent for the first page. */
    page?: number;
};

/**
 * The filters of a URL. A hand-written value that does not exist is ignored:
 * the whole list is better than an error page.
 */
export function parseNewsFilters(
    params: Record<string, string | string[] | undefined>,
): NewsFilters {
    const domain = DOMAIN_KEYS.find((key) => key === params.domain);
    const page =
        typeof params.page === "string" && /^[1-9]\d{0,3}$/.test(params.page)
            ? Number(params.page)
            : undefined;
    return {
        ...(domain ? { domain } : {}),
        ...(page && page > 1 ? { page } : {}),
    };
}

/** "?domain=safety&page=2", or "" without any filter. */
export function newsFiltersQuery(filters: NewsFilters): string {
    const query = new URLSearchParams();
    if (filters.domain) query.set("domain", filters.domain);
    if (filters.page && filters.page > 1)
        query.set("page", String(filters.page));
    const text = query.toString();
    return text === "" ? "" : `?${text}`;
}

/** The same filter and pages as the API, for the mock data only. */
export function filterRegulatoryTexts(
    texts: RegulatoryText[],
    filters: NewsFilters,
): RegulatoryTextPage {
    const found = texts.filter(
        (text) => !filters.domain || text.domains.includes(filters.domain),
    );
    const page = filters.page ?? 1;
    return {
        total: found.length,
        page,
        pageSize: NEWS_PAGE_SIZE,
        items: found.slice((page - 1) * NEWS_PAGE_SIZE, page * NEWS_PAGE_SIZE),
    };
}

const NATURE_LABELS: Record<string, string> = {
    LOI: "Loi",
    ORDONNANCE: "Ordonnance",
    DECRET: "Décret",
    ARRETE: "Arrêté",
    DECISION: "Décision",
    CIRCULAIRE: "Circulaire",
};

/** "DECRET" → "Décret"; an unknown nature is shown as given. */
export function natureLabel(nature: string | null): string | null {
    if (nature === null) return null;
    return NATURE_LABELS[nature.toUpperCase()] ?? nature;
}

/** Number of pages; at least 1, so an empty list still has its page. */
export function pageCount(page: RegulatoryTextPage): number {
    return Math.max(1, Math.ceil(page.total / page.pageSize));
}
