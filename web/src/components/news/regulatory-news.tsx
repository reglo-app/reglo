import { ExternalLink, Newspaper } from "lucide-react";

import { BlockHeader, EmptyLine } from "@/components/dashboard/block";
import { DomainBadge } from "@/components/domain-badge";
import { Card, CardContent } from "@/components/ui/card";
import type { RegulatoryText } from "@/lib/api/types";
import { formatDate } from "@/lib/format";
import { natureLabel } from "@/lib/news/filters";

export const NEWS_UNAVAILABLE =
    "La veille réglementaire est momentanément indisponible. Réessayez dans un instant.";

/**
 * Official texts, latest first. Each title opens the text on Légifrance or
 * EUR-Lex, in a new tab: REGLO shows no summary of its own.
 */
export function RegulatoryTextList({
    texts,
    headingLevel = 3,
}: {
    texts: RegulatoryText[];
    /** Level of the title of each text, under the heading of the block. */
    headingLevel?: 2 | 3;
}) {
    const Heading = `h${headingLevel}` as const;

    return (
        <ul className="divide-y divide-border">
            {texts.map((text) => {
                const nature = natureLabel(text.nature);
                return (
                    <li key={text.id} className="flex flex-col gap-2 py-3">
                        <div className="flex flex-wrap items-center gap-2 text-sm text-ink-muted">
                            <time dateTime={text.publishedAt}>
                                {formatDate(text.publishedAt)}
                            </time>
                            {nature && <span>· {nature}</span>}
                            {text.authority && <span>· {text.authority}</span>}
                        </div>
                        <Heading className="text-base font-semibold">
                            <a
                                href={text.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-start gap-1.5 hover:underline focus-visible:underline"
                            >
                                {text.title}{" "}
                                <span className="sr-only">
                                    (sur {sourceName(text.source)}, nouvel
                                    onglet)
                                </span>
                                <ExternalLink
                                    aria-hidden="true"
                                    className="mt-1 size-4 shrink-0 text-ink-muted"
                                />
                            </a>
                        </Heading>
                        <div className="flex flex-wrap gap-2">
                            {text.domains.map((domain) => (
                                <DomainBadge key={domain} domain={domain} />
                            ))}
                        </div>
                    </li>
                );
            })}
        </ul>
    );
}

function sourceName(source: string | null): string {
    return source === "EUR-Lex" ? "EUR-Lex" : "Légifrance";
}

/**
 * The latest texts in a block of the dashboard or of a pillar page. null:
 * the data service did not answer.
 */
export function RegulatoryNewsCard({
    texts,
    seeAllHref,
}: {
    texts: RegulatoryText[] | null;
    seeAllHref: string;
}) {
    return (
        <Card>
            <BlockHeader
                icon={Newspaper}
                title="Veille réglementaire"
                seeAll={{ href: seeAllHref, label: "veille réglementaire" }}
            />
            <CardContent>
                {texts === null ? (
                    <EmptyLine>{NEWS_UNAVAILABLE}</EmptyLine>
                ) : texts.length === 0 ? (
                    <EmptyLine>
                        Aucune actualité pour ce thème pour le moment.
                    </EmptyLine>
                ) : (
                    <RegulatoryTextList texts={texts.slice(0, 3)} />
                )}
            </CardContent>
        </Card>
    );
}
