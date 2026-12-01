import type { RegulatoryText } from "@/lib/api/types";
import type { DomainKey } from "@/lib/domains";
import { formatDate } from "@/lib/format";

import { natureLabel } from "./filters";

/** Same limits as the API (Action::TITLE_MAX_LENGTH, DESCRIPTION_MAX_LENGTH). */
const TITLE_MAX_LENGTH = 120;
const DESCRIPTION_MAX_LENGTH = 2000;

function truncate(text: string, max: number): string {
    return text.length <= max ? text : `${text.slice(0, max - 1).trimEnd()}…`;
}

/**
 * The new action form, prefilled from an official text of the watch: the
 * user checks what it changes for the organization (US-17). Everything stays
 * editable. The pillar is the one being browsed when the text has several.
 */
export function newActionFromText(
    text: RegulatoryText,
    domain?: DomainKey,
): string {
    const pillar =
        domain && text.domains.includes(domain) ? domain : text.domains[0];
    const facts = [
        natureLabel(text.nature),
        `publié le ${formatDate(text.publishedAt)}`,
        text.authority,
    ].filter(Boolean);
    const description = [
        `Vérifier ce que ce texte change pour l'organisation et mettre en place ce qu'il demande.`,
        `Texte : ${text.title} (${facts.join(", ")}).`,
        `Texte officiel : ${text.url}`,
    ].join("\n\n");

    const query = new URLSearchParams({
        titre: truncate(`Analyser : ${text.title}`, TITLE_MAX_LENGTH),
        domaine: pillar,
        type: "preventive",
        description: truncate(description, DESCRIPTION_MAX_LENGTH),
    });
    return `/actions/nouvelle?${query.toString()}`;
}
