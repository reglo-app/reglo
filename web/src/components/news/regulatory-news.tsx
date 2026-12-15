import Link from "next/link";

import { BlockHeader, EmptyLine } from "@/components/dashboard/block";
import { DomainBadge } from "@/components/domain-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import type { RegulatoryText } from "@/lib/api/types";
import { DOMAINS, type DomainKey } from "@/lib/domains";
import { formatDate } from "@/lib/format";
import { natureLabel } from "@/lib/news/filters";
import { newActionFromText } from "@/lib/news/to-action";
import { cn } from "@/lib/utils";
import {
    LinkSquare02Icon,
    NewsIcon,
    TaskAdd01Icon,
} from "@hugeicons/core-free-icons";
import { Icon } from "@/components/ui/icon";

export const NEWS_UNAVAILABLE =
    "La veille réglementaire est momentanément indisponible. Réessayez dans un instant.";

type TextLinkProps = {
    text: RegulatoryText;
    /** Pillar being browsed: the one of the new action. */
    domain?: DomainKey;
};

/** Date, nature and authority of a text. */
function TextMeta({
    text,
    className,
}: {
    text: RegulatoryText;
    className?: string;
}) {
    const nature = natureLabel(text.nature);
    return (
        <div
            className={cn(
                "flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-ink-muted",
                className,
            )}
        >
            <time dateTime={text.publishedAt}>
                {formatDate(text.publishedAt)}
            </time>
            {nature && <span>· {nature}</span>}
            {text.authority && <span>· {text.authority}</span>}
        </div>
    );
}

/** Title of a text: opens it on Légifrance or EUR-Lex, in a new tab. */
function TextTitleLink({
    text,
    iconClassName = "text-ink-muted",
}: {
    text: RegulatoryText;
    iconClassName?: string;
}) {
    return (
        <a
            href={text.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-start gap-1.5 hover:underline focus-visible:underline"
        >
            {text.title}{" "}
            <span className="sr-only">
                (sur {sourceName(text.source)}, nouvel onglet)
            </span>
            <Icon
                icon={LinkSquare02Icon}
                aria-hidden="true"
                className={cn("mt-1 size-4 shrink-0", iconClassName)}
            />
        </a>
    );
}

function CreateActionLink({ text, domain }: TextLinkProps) {
    return (
        <Button asChild variant="outline" size="row">
            <Link href={newActionFromText(text, domain)}>
                <Icon icon={TaskAdd01Icon} aria-hidden="true" />
                Créer une action{" "}
                <span className="sr-only">à partir de : {text.title}</span>
            </Link>
        </Button>
    );
}

const COVER_CLASSES: Record<DomainKey, string> = {
    quality: "bg-news-quality",
    hygiene: "bg-news-hygiene",
    safety: "bg-news-safety",
    environment: "bg-news-environment",
};

/**
 * Decorative cover of a text, from its first pillar (the sources give no
 * picture): the pillar gradient and its icon, large and faint.
 */
export function NewsCover({
    domain,
    className,
    iconClassName,
}: {
    domain: DomainKey;
    className?: string;
    iconClassName?: string;
}) {
    return (
        <div
            aria-hidden="true"
            data-domain={domain}
            className={cn(
                "relative overflow-hidden",
                COVER_CLASSES[domain],
                className,
            )}
        >
            <Icon
                icon={DOMAINS[domain].icon}
                strokeWidth={1.5}
                className={cn(
                    "absolute -right-[6%] -bottom-[18%] h-[90%] w-auto -rotate-12 text-white/20",
                    iconClassName,
                )}
            />
        </div>
    );
}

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
            {texts.map((text) => (
                <li key={text.id} className="flex flex-col gap-2 py-3">
                    <TextMeta text={text} />
                    <Heading className="text-base font-semibold">
                        <TextTitleLink text={text} />
                    </Heading>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap gap-2">
                            {text.domains.map((key) => (
                                <DomainBadge key={key} domain={key} />
                            ))}
                        </div>
                        {canCreateAction && (
                            <CreateActionLink text={text} domain={domain} />
                        )}
                    </div>
                </li>
            ))}
        </ul>
    );
}

/** The latest text in large: its title over its cover. */
function FeaturedText({
    text,
    canCreateAction,
    domain,
    className,
}: TextLinkProps & { canCreateAction: boolean; className?: string }) {
    return (
        <article
            className={cn(
                "relative isolate flex flex-col justify-end overflow-hidden rounded-xl shadow-sm",
                className,
            )}
        >
            <NewsCover
                domain={text.domains[0]}
                className="absolute inset-0 -z-10"
                iconClassName="top-[6%] right-[4%] bottom-auto h-[55%] text-white/25"
            />
            <div className="bg-news-scrim flex flex-col gap-3 p-5 pt-32 text-white sm:p-7 sm:pt-44">
                <TextMeta text={text} className="text-white/90" />
                <h3 className="text-xl leading-snug font-semibold">
                    <TextTitleLink text={text} iconClassName="text-white/80" />
                </h3>
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap gap-2">
                        {text.domains.map((key) => (
                            <DomainBadge key={key} domain={key} />
                        ))}
                    </div>
                    {canCreateAction && (
                        <CreateActionLink text={text} domain={domain} />
                    )}
                </div>
            </div>
        </article>
    );
}

/** The next texts, each with its small cover first. */
function CoveredTextList({
    texts,
    canCreateAction,
    domain,
    flushTop = false,
}: {
    texts: RegulatoryText[];
    canCreateAction: boolean;
    domain?: DomainKey;
    /** First text without top space: lines up with the large one. */
    flushTop?: boolean;
}) {
    return (
        <ul className="divide-y divide-border">
            {texts.map((text) => (
                <li
                    key={text.id}
                    className={cn("flex gap-4 py-4", flushTop && "first:pt-0")}
                >
                    <NewsCover
                        domain={text.domains[0]}
                        className="aspect-[4/3] w-24 shrink-0 self-start rounded-lg sm:w-32"
                    />
                    <div className="flex min-w-0 flex-1 flex-col gap-2">
                        <TextMeta text={text} />
                        <h3 className="text-base font-semibold">
                            <TextTitleLink text={text} />
                        </h3>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap gap-2">
                                {text.domains.map((key) => (
                                    <DomainBadge key={key} domain={key} />
                                ))}
                            </div>
                            {canCreateAction && (
                                <CreateActionLink text={text} domain={domain} />
                            )}
                        </div>
                    </div>
                </li>
            ))}
        </ul>
    );
}

/**
 * Page of the regulatory watch: the latest text in large on the left, its
 * title over its cover, and the next ones on the right, cover first.
 */
export function RegulatoryNewsFeed({
    texts,
    canCreateAction = false,
    domain,
}: {
    texts: RegulatoryText[];
    canCreateAction?: boolean;
    domain?: DomainKey;
}) {
    const [featured, ...others] = texts;
    if (!featured) {
        return null;
    }

    return (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:items-start">
            {/* Stays in view while the list on the right scrolls. */}
            <FeaturedText
                text={featured}
                canCreateAction={canCreateAction}
                domain={domain}
                className="min-h-[24rem] sm:min-h-[32rem] lg:sticky lg:top-24"
            />

            {others.length > 0 && (
                <Card className="py-2">
                    <CardContent className="px-4 sm:px-5">
                        <CoveredTextList
                            texts={others}
                            canCreateAction={canCreateAction}
                            domain={domain}
                        />
                    </CardContent>
                </Card>
            )}
        </div>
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
    covers = false,
}: {
    texts: RegulatoryText[] | null;
    seeAllHref: string;
    canCreateAction?: boolean;
    domain?: DomainKey;
    /** Same look as the watch page: the latest in large, covers. */
    covers?: boolean;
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
                ) : covers ? (
                    <div className="grid gap-5 pt-1 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
                        <FeaturedText
                            text={texts[0]}
                            canCreateAction={canCreateAction}
                            domain={domain}
                            className="min-h-[20rem]"
                        />
                        {texts.length > 1 && (
                            <CoveredTextList
                                flushTop
                                texts={texts.slice(1, 3)}
                                canCreateAction={canCreateAction}
                                domain={domain}
                            />
                        )}
                    </div>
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
