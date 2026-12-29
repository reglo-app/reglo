"use client";

import type { ReactNode } from "react";
import Image from "next/image";
import { useSelectedLayoutSegment } from "next/navigation";
import {
    HelpCircleIcon,
    Logout01Icon,
    Tick02Icon,
} from "@hugeicons/core-free-icons";

import { BrandCarousel } from "@/components/auth/brand-carousel";
import { Icon } from "@/components/ui/icon";
import { logout } from "@/lib/auth/actions";
import { CONTACT_EMAIL } from "@/lib/legal";
import {
    ONBOARDING_STEPS,
    brandSlides,
    stepIndex,
} from "@/lib/onboarding/steps";
import { cn } from "@/lib/utils";

const HELP_HREF = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent("Aide pour la mise en route de REGLO")}`;

/**
 * Frame of the onboarding, built like the login page: brand panel with the
 * rotating messages on the left (desktop only; the first message is the one
 * of the current step), content panel sliding over it on the right, with
 * the step indicator at the top. On mobile, the navigation of each step is
 * fixed at the bottom (see OnboardingNav), so the panel keeps room for it.
 */
export function OnboardingFrame({
    footer,
    children,
}: {
    footer: ReactNode;
    children: ReactNode;
}) {
    const index = stepIndex(useSelectedLayoutSegment());

    return (
        <main className="grid min-h-full flex-1 bg-auth-panel lg:grid-cols-2">
            <div className="hidden items-center justify-center p-12 pr-[calc(3rem+2.5rem)] lg:sticky lg:top-0 lg:flex lg:h-dvh">
                {/* Keyed: each step starts on its own message. */}
                <BrandCarousel key={index} slides={brandSlides(index)} />
            </div>

            <div className="relative z-10 flex flex-col bg-white px-4 pt-6 pb-28 sm:px-8 lg:-ml-10 lg:rounded-l-[2.5rem] lg:px-16 lg:pt-10 lg:pb-7 lg:shadow-(--shadow-drawer)">
                <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-8">
                    <Header index={index} />
                    {index !== null && <Stepper current={index} />}
                    <div className="flex flex-1 flex-col">{children}</div>
                    {footer}
                </div>
            </div>
        </main>
    );
}

function Header({ index }: { index: number | null }) {
    const step = index === null ? null : ONBOARDING_STEPS[index];

    return (
        <>
            {/* Mobile: logo, help and sign out. */}
            <div className="flex items-center justify-between gap-3 lg:hidden">
                <Image
                    src="/brand/reglo-symbol.png"
                    alt="REGLO"
                    width={36}
                    height={28}
                    priority
                />
                <div className="flex items-center gap-1">
                    <a
                        href={HELP_HREF}
                        aria-label="Besoin d'aide ?"
                        className="flex size-11 items-center justify-center rounded-full text-green-700 hover:bg-green-50"
                    >
                        <Icon icon={HelpCircleIcon} className="size-6" />
                    </a>
                    <form action={logout}>
                        <button
                            type="submit"
                            aria-label="Se déconnecter"
                            className="flex size-11 items-center justify-center rounded-full text-ink-muted hover:bg-green-50"
                        >
                            <Icon icon={Logout01Icon} className="size-5" />
                        </button>
                    </form>
                </div>
            </div>

            {/* Desktop: where the user is, help and sign out. */}
            <div className="hidden items-center justify-between gap-4 text-sm font-medium lg:flex">
                <p className="text-ink-muted">
                    {step &&
                        `Étape ${(index ?? 0) + 1} sur ${ONBOARDING_STEPS.length} · ${step.label}`}
                </p>
                <div className="flex items-center gap-6">
                    <a
                        href={HELP_HREF}
                        className="link-underline flex items-center gap-1.5 text-green-700"
                    >
                        <Icon icon={HelpCircleIcon} className="size-4.5" />
                        Besoin d&apos;aide ?
                    </a>
                    <form action={logout}>
                        <button
                            type="submit"
                            className="link-underline text-ink-muted"
                        >
                            Se déconnecter
                        </button>
                    </form>
                </div>
            </div>
        </>
    );
}

/**
 * Step indicator. Done steps show a check (not only a colour), the current
 * one is announced with aria-current="step". On mobile the labels give way
 * to "Étape x sur 4 · name" above the bars.
 */
function Stepper({ current }: { current: number }) {
    const total = ONBOARDING_STEPS.length;

    return (
        <nav aria-label="Étapes de la mise en route" className="-mt-2 lg:mt-0">
            <p className="mb-3 text-sm text-ink-muted lg:hidden">
                Étape {current + 1} sur {total} ·{" "}
                <span className="font-semibold text-ink">
                    {ONBOARDING_STEPS[current].label}
                </span>
            </p>
            <ol className="grid grid-cols-4 gap-2 lg:gap-3">
                {ONBOARDING_STEPS.map((step, index) => {
                    const done = index < current;
                    const isCurrent = index === current;
                    return (
                        <li
                            key={step.path}
                            aria-current={isCurrent ? "step" : undefined}
                            className="flex min-w-0 flex-col gap-2.5"
                        >
                            <span
                                aria-hidden="true"
                                className={cn(
                                    "h-1 rounded-xs",
                                    done && "bg-green-600",
                                    isCurrent && "bg-brand-teal",
                                    !done && !isCurrent && "bg-border",
                                )}
                            />
                            <span className="flex items-center gap-2 text-[0.8125rem] max-lg:sr-only">
                                <span
                                    aria-hidden="true"
                                    className={cn(
                                        "flex size-5.5 shrink-0 items-center justify-center rounded-full text-xs font-semibold",
                                        done && "bg-green-600 text-white",
                                        isCurrent && "bg-brand-teal text-white",
                                        !done &&
                                            !isCurrent &&
                                            "border-[1.5px] border-border-strong text-ink-muted",
                                    )}
                                >
                                    {done ? (
                                        <Icon
                                            icon={Tick02Icon}
                                            className="size-3.5"
                                            strokeWidth={2.5}
                                        />
                                    ) : (
                                        index + 1
                                    )}
                                </span>
                                <span
                                    className={cn(
                                        "truncate",
                                        isCurrent
                                            ? "font-semibold text-ink"
                                            : "font-medium",
                                        done && "text-ink",
                                        !done && !isCurrent && "text-ink-muted",
                                    )}
                                >
                                    {step.label}
                                    {done && (
                                        <span className="sr-only">
                                            {" "}
                                            (terminée)
                                        </span>
                                    )}
                                </span>
                            </span>
                        </li>
                    );
                })}
            </ol>
        </nav>
    );
}

/**
 * Buttons of a step: under the content on desktop, fixed at the bottom of
 * the screen on mobile.
 */
export function OnboardingNav({
    children,
    className,
}: {
    children: ReactNode;
    className?: string;
}) {
    return (
        <div
            className={cn(
                "fixed inset-x-0 bottom-0 z-20 flex flex-wrap items-center justify-between gap-3 border-t border-border bg-white px-4 py-3 sm:px-8 lg:static lg:mt-auto lg:border-0 lg:p-0 lg:pt-8",
                className,
            )}
        >
            {children}
        </div>
    );
}
