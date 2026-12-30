import Link from "next/link";

import { ScoreRing, Trend, scoreLevel } from "@/components/score";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import type { DashboardSummary, DomainScore } from "@/lib/api";
import {
    DOMAIN_FILL_CLASSES,
    DOMAIN_ICON_CLASSES,
    DOMAINS,
} from "@/lib/domains";
import { cn } from "@/lib/utils";
import { ArrowRight01Icon, TaskDone01Icon } from "@hugeicons/core-free-icons";
import { Icon } from "@/components/ui/icon";

/** One QHSE pillar: name, score, trend and a bar in its colour. */
function DomainTile(score: DomainScore) {
    const { label, icon: domainIcon } = DOMAINS[score.domain];
    return (
        <li className="flex">
            <Link
                href={`/domains/${score.domain}`}
                className="group flex flex-1 flex-col justify-between gap-3 rounded-xl border border-border bg-white p-4 shadow-xs transition-shadow hover:shadow-md"
            >
                <span className="flex items-center gap-2 text-sm font-medium text-ink">
                    <Icon
                        icon={domainIcon}
                        aria-hidden="true"
                        className={cn(
                            "size-5 shrink-0",
                            DOMAIN_ICON_CLASSES[score.domain],
                        )}
                    />
                    <span className="flex-1">{label}</span>
                    <Icon
                        icon={ArrowRight01Icon}
                        aria-hidden="true"
                        className="size-4 text-ink-muted opacity-0 transition-opacity group-hover:opacity-100"
                    />
                </span>
                <span className="flex items-end justify-between gap-2">
                    <span className="text-4xl font-light text-ink">
                        {score.score}
                        <span className="ml-1 text-sm font-normal text-ink-muted">
                            <span aria-hidden="true">/100</span>
                            <span className="sr-only"> sur 100</span>
                        </span>
                    </span>
                    <Trend
                        score={score.score}
                        previousScore={score.previousScore}
                    />
                </span>
                {/* Decorative: the number above says the same thing. */}
                <span
                    aria-hidden="true"
                    className="h-1.5 overflow-hidden rounded-full bg-surface-subtle"
                >
                    <span
                        className={cn(
                            "block h-full rounded-full",
                            DOMAIN_FILL_CLASSES[score.domain],
                        )}
                        style={{ width: `${score.score}%` }}
                    />
                </span>
            </Link>
        </li>
    );
}

/** Block 1, "Où en suis-je ?": global score card on the left, pillars in a 2 × 2 grid. */
export function ScoreOverview({
    summary,
    hasDraft = false,
    children,
}: {
    summary: DashboardSummary;
    /** A diagnostic is in progress: the block invites to go on with it. */
    hasDraft?: boolean;
    /** Actions under the global score (links to the result, diagnostic). */
    children?: React.ReactNode;
}) {
    if (summary.globalScore === null) {
        return (
            <Card tone="brand">
                <CardContent className="flex flex-col items-start gap-4 sm:flex-row sm:items-center">
                    <Icon
                        icon={TaskDone01Icon}
                        aria-hidden="true"
                        className="size-8"
                    />
                    <h2 className="flex-1 text-lg font-semibold">
                        {hasDraft
                            ? "Terminez votre premier diagnostic"
                            : "Faites votre premier diagnostic"}
                    </h2>
                    <Button asChild variant="highlight">
                        <Link href="/diagnostic">
                            {hasDraft ? "Poursuivre" : "Commencer"}
                        </Link>
                    </Button>
                </CardContent>
            </Card>
        );
    }

    const globalScore = summary.globalScore;

    return (
        <div className="grid gap-4 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
            {/* Global score: yellow ring on the dark brand card. */}
            <div
                data-slot="card"
                className="relative isolate flex flex-col gap-5 overflow-hidden rounded-xl bg-score-hero p-6 text-white shadow-md"
            >
                <span
                    aria-hidden="true"
                    className="absolute -top-16 -right-16 -z-10 size-48 rounded-full bg-white/5"
                />
                {/* Side by side only when this card is wide enough for the
                    longest level, whatever the size of the screen. */}
                <div className="@container">
                    <div className="flex flex-col items-center gap-5 @min-[22rem]:flex-row">
                        <ScoreRing
                            score={globalScore}
                            label={`Score global : ${globalScore} sur 100`}
                            className="size-36"
                            valueClassName="stroke-brand-yellow"
                            trackClassName="stroke-white/15"
                        />
                        <div className="flex flex-col items-center gap-2 text-center @min-[22rem]:items-start @min-[22rem]:text-left">
                            <h2 className="text-sm font-medium text-white/85">
                                Score QHSE
                            </h2>
                            <span className="sr-only">Score global</span>
                            <span className="text-3xl font-semibold">
                                {scoreLevel(globalScore)}
                            </span>
                            <Trend
                                score={globalScore}
                                previousScore={summary.previousGlobalScore}
                                className="rounded-full bg-white/10 px-2.5 py-0.5 text-white"
                            />
                        </div>
                    </div>
                </div>
                {children && (
                    // Mobile: one action per full-width row.
                    <div className="mt-2 grid gap-2 sm:flex sm:flex-wrap">
                        {children}
                    </div>
                )}
            </div>

            {/* Detailed scores: the four pillars in a 2 × 2 grid that
                fills the height of the global score card. */}
            <ul className="grid gap-4 sm:grid-cols-2 sm:grid-rows-2">
                {summary.domains.map((score) => (
                    <DomainTile key={score.domain} {...score} />
                ))}
            </ul>
        </div>
    );
}

// Kept for existing imports.
export { scoreLevel };
