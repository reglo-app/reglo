import Link from "next/link";

import { BlockHeader, EmptyLine } from "@/components/dashboard/block";
import { DomainBadge } from "@/components/domain-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import type { RegulatoryText } from "@/lib/api/types";
import type { DomainKey } from "@/lib/domains";
import { formatDate } from "@/lib/format";
import { natureLabel } from "@/lib/news/filters";
import { newActionFromText } from "@/lib/news/to-action";
import {
    LinkSquare02Icon,
    NewsIcon,
    TaskAdd01Icon,
} from "@hugeicons/core-free-icons";
import { Icon } from "@/components/ui/icon";

export const NEWS_UNAVAILABLE =
    "La veille réglementaire est momentanément indisponible. Réessayez dans un instant.";

/**
 * Official texts, latest first. Each title opens the text on Légifrance or
 * EUR-Lex, in a new tab: REGLO shows no summary of its own. Members and
 * administrators turn a text into an action of their plan (US-17).
 */
export function RegulatoryTextList({
    texts,
    headingLevel = 3,
    canCreateAction = false,
    domain,
}: {
    texts: RegulatoryText[];
    /** Level of the title of each text, under the heading of the block. */
    headingLevel?: 2 | 3;
    /** False for readers: they do not create actions (US-16). */
    canCreateAction?: boolean;
    /** Pillar being browsed: the one of the new action. */
    domain?: DomainKey;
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
                                <Icon
                                    icon={LinkSquare02Icon}
                                    aria-hidden="true"
                                    className="mt-1 size-4 shrink-0 text-ink-muted"
                                />
                            </a>
                        </Heading>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap gap-2">
                                {text.domains.map((key) => (
                                    <DomainBadge key={key} domain={key} />
                                ))}
                            </div>
                            {canCreateAction && (
                                <Button asChild variant="outline" size="row">
                                    <Link
                                        href={newActionFromText(text, domain)}
                                    >
                                        <Icon
                                            icon={TaskAdd01Icon}
                                            aria-hidden="true"
                                        />
                                        Créer une action{" "}
                                        <span className="sr-only">
                                            à partir de : {text.title}
                                        </span>
                                    </Link>
                                </Button>
                            )}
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
    canCreateAction = false,
    domain,
}: {
    texts: RegulatoryText[] | null;
    seeAllHref: string;
    canCreateAction?: boolean;
    domain?: DomainKey;
}) {
    return (
        <Card>
            <BlockHeader
                icon={NewsIcon}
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
                    <RegulatoryTextList
                        texts={texts.slice(0, 3)}
                        canCreateAction={canCreateAction}
                        domain={domain}
                    />
                )}
            </CardContent>
        </Card>
    );
}
