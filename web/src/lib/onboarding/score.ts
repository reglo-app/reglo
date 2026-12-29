import type { DiagnosticResult, DomainScore } from "@/lib/api/types";
import { roundScore } from "@/lib/diagnostic/result";
import { DOMAIN_KEYS, type DomainKey } from "@/lib/domains";

/** Domain names with their article, for a sentence. */
const WITH_ARTICLE: Record<DomainKey, string> = {
    quality: "la Qualité",
    hygiene: "l'Hygiène-Santé",
    safety: "la Sécurité",
    environment: "l'Environnement",
};

/** First words of the summary, by level (see scoreLevel). */
const OPENINGS: Record<string, string> = {
    Initial: "Tout reste à construire, pas à pas.",
    "En structuration": "Les premières bases sont posées.",
    Maîtrisé: "Une bonne base.",
    Exemplaire: "Une démarche déjà solide.",
};

/** Score of each pillar of the result, rounded, in the order of the app. */
export function domainScores(result: DiagnosticResult): DomainScore[] {
    return DOMAIN_KEYS.flatMap((domain) => {
        const score = result.score.pillars[domain];
        return score === null || score === undefined
            ? []
            : [{ domain, score: roundScore(score), previousScore: null }];
    });
}

/**
 * One sentence under the level of the first score: "Une bonne base. Vos
 * priorités portent sur la Sécurité et l'Environnement." The priorities are
 * the two weakest pillars below 75 (none when everything is exemplary).
 */
export function scoreSummary(level: string, domains: DomainScore[]): string {
    const opening = OPENINGS[level] ?? "";
    const weakest = [...domains]
        .filter((domain) => domain.score < 75)
        .sort((a, b) => a.score - b.score)
        .slice(0, 2)
        .map((domain) => WITH_ARTICLE[domain.domain]);

    if (weakest.length === 0) return opening;
    const names =
        weakest.length === 2 ? `${weakest[0]} et ${weakest[1]}` : weakest[0];
    return `${opening} Vos priorités portent sur ${names}.`.trim();
}
