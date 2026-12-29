import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import {
    ArrowRight02Icon,
    CheckmarkCircle02Icon,
    PlusSignIcon,
} from "@hugeicons/core-free-icons";

import { OnboardingNav } from "@/components/onboarding/onboarding-frame";
import { Pill } from "@/components/onboarding/pill";
import { ScoreRing, scoreLevel } from "@/components/score";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { api, type DomainScore } from "@/lib/api";
import { roundScore } from "@/lib/diagnostic/result";
import { questionSteps } from "@/lib/diagnostic/questionnaire";
import {
    DOMAIN_FILL_CLASSES,
    DOMAIN_ICON_CLASSES,
    DOMAINS,
} from "@/lib/domains";
import { requireOnboardingAdmin } from "@/lib/onboarding/guard";
import { domainScores, scoreSummary } from "@/lib/onboarding/score";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Votre score" };

/** Decorative avatars of the invitation row (initials and fills). */
const AVATARS = [
    { initials: "JD", className: "bg-brand-blue" },
    { initials: "SB", className: "bg-brand-yellow" },
    { initials: "LK", className: "bg-green-100" },
    { initials: "AM", className: "bg-teal-50 max-sm:hidden" },
];

/**
 * Step 4: the first score, its level and the score of each pillar, then
 * the invitation of the team and the dashboard. Still reachable once the
 * onboarding is over (the diagnostic just ended it).
 */
export default async function ScoreStepPage() {
    await requireOnboardingAdmin({ allowCompleted: true });
    const [result, questionnaire] = await Promise.all([
        api.getLatestResult(),
        api.getQuestionnaire(),
    ]);

    if (result === null || result.score.global === null) {
        redirect("/onboarding/diagnostic");
    }

    const global = roundScore(result.score.global);
    const level = scoreLevel(global);
    const domains = domainScores(result);

    return (
        <>
            <div className="flex flex-1 flex-col justify-center gap-3">
                <div className="flex flex-col items-start gap-2.5">
                    <Pill icon={CheckmarkCircle02Icon}>Diagnostic terminé</Pill>
                    <h1 className="text-[1.75rem] leading-tight font-semibold lg:text-4xl lg:leading-11">
                        Voici votre point de départ
                    </h1>
                    <p className="text-ink-muted lg:text-lg lg:leading-7">
                        Calculé à partir de vos{" "}
                        {questionSteps(questionnaire).length} réponses. Vous
                        pourrez refaire le diagnostic pour mesurer vos progrès.
                    </p>
                </div>

                <section
                    aria-label="Score global"
                    className="flex items-center gap-4 rounded-xl bg-score-hero px-4 py-4 text-white sm:gap-6 sm:px-6"
                >
                    <ScoreRing
                        score={global}
                        label={`Score global : ${global} sur 100`}
                        className="size-24 sm:size-28"
                        numberClassName="text-[1.75rem] sm:text-[2.125rem]"
                        unitClassName="text-xs text-white/85"
                    />
                    <div className="flex flex-1 flex-col gap-1">
                        <p className="text-sm font-medium">Score global</p>
                        <p className="text-2xl font-semibold sm:text-[1.75rem] sm:leading-8.5">
                            {level}
                        </p>
                        <p className="text-sm sm:text-[0.9375rem] sm:leading-5.5">
                            {scoreSummary(level, domains)}
                        </p>
                    </div>
                </section>

                <ul
                    aria-label="Score par domaine"
                    className="grid grid-cols-2 gap-3"
                >
                    {domains.map((domain) => (
                        <DomainCard key={domain.domain} {...domain} />
                    ))}
                </ul>

                {/* The whole row is one link; the avatars are decorative. */}
                <Link
                    href="/team?inviter=1"
                    prefetch={false}
                    className="flex items-center justify-between gap-3 rounded-[0.875rem] border border-border bg-surface-subtle py-3 pr-3.5 pl-5 transition-colors hover:bg-green-50"
                >
                    <span className="text-[0.9375rem] leading-5 font-semibold">
                        Invitez votre équipe à votre organisation
                    </span>
                    <span aria-hidden="true" className="flex shrink-0">
                        {AVATARS.map((avatar) => (
                            <span
                                key={avatar.initials}
                                className={cn(
                                    "-mr-2 flex size-8 items-center justify-center rounded-full border-2 border-white text-[0.6875rem] font-semibold text-ink",
                                    avatar.className,
                                )}
                            >
                                {avatar.initials}
                            </span>
                        ))}
                        <span className="flex size-8 items-center justify-center rounded-full border-2 border-white bg-brand-gradient text-white">
                            <Icon icon={PlusSignIcon} className="size-4" />
                        </span>
                    </span>
                </Link>
            </div>

            <OnboardingNav className="lg:justify-end">
                <Button asChild size="lg" className="text-base max-lg:flex-1">
                    {/* Forgets the onboarding cookie, then the dashboard. */}
                    <Link href="/onboarding/terminer" prefetch={false}>
                        Accéder à mon tableau de bord
                        <Icon icon={ArrowRight02Icon} />
                    </Link>
                </Button>
            </OnboardingNav>
        </>
    );
}

function DomainCard({ domain, score }: DomainScore) {
    const { label, icon } = DOMAINS[domain];
    return (
        <li className="flex flex-col gap-3.5 rounded-xl border border-border bg-white px-4 py-4 shadow-xs sm:px-5 sm:py-4.5">
            <span className="flex items-center gap-2 text-sm font-medium">
                <Icon
                    icon={icon}
                    className={cn(
                        "size-4.5 shrink-0",
                        DOMAIN_ICON_CLASSES[domain],
                    )}
                />
                {label}
            </span>
            <span className="text-[2.5rem] leading-11 text-ink">
                {score}
                <span className="ml-1 text-[0.8125rem] text-border-strong">
                    <span aria-hidden="true">/100</span>
                    <span className="sr-only"> sur 100</span>
                </span>
            </span>
            <span
                aria-hidden="true"
                className="h-1.5 overflow-hidden rounded-full bg-teal-50"
            >
                <span
                    className={cn(
                        "block h-full rounded-full",
                        DOMAIN_FILL_CLASSES[domain],
                    )}
                    style={{ width: `${score}%` }}
                />
            </span>
        </li>
    );
}
