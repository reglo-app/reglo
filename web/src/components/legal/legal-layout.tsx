import type { ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";

import { LegalLinks } from "@/components/legal/legal-links";
import { LEGAL_VERSION_DATE } from "@/lib/legal";

/**
 * Layout of a legal page: readable by anyone, signed in or not. The logo
 * leads to the dashboard, or to the login page when signed out.
 */
export function LegalLayout({
    title,
    current,
    children,
}: {
    title: string;
    /** href of the page, marked as current in the navigation. */
    current: string;
    children: ReactNode;
}) {
    return (
        <div className="flex min-h-full flex-1 flex-col bg-white">
            <header className="border-b border-border">
                <div className="mx-auto flex w-full max-w-3xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6">
                    <Link
                        href="/dashboard"
                        className="flex items-center gap-3 rounded-md"
                    >
                        <Image
                            src="/brand/reglo-symbol.png"
                            alt="REGLO, retour à l'application"
                            width={36}
                            height={28}
                        />
                        <span
                            aria-hidden="true"
                            className="font-display text-2xl font-extrabold text-brand-teal"
                        >
                            REGLO
                        </span>
                    </Link>
                    <LegalLinks
                        current={current}
                        label="Informations légales"
                    />
                </div>
            </header>

            <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-10 sm:px-6">
                <h1 className="font-display text-3xl font-extrabold text-ink">
                    {title}
                </h1>
                <p className="mt-2 text-sm text-ink-muted">
                    Version provisoire du {LEGAL_VERSION_DATE}, en cours de
                    validation par l&apos;équipe. Réglo est une entreprise
                    fictive, créée pour un projet pédagogique.
                </p>
                <div className="mt-8 flex flex-col gap-8 text-ink [&_a]:font-medium [&_a]:text-brand-teal [&_a]:underline [&_a]:underline-offset-2">
                    {children}
                </div>
            </main>
        </div>
    );
}

/** A titled part of a legal page. */
export function LegalSection({
    title,
    children,
}: {
    title: string;
    children: ReactNode;
}) {
    return (
        <section className="flex flex-col gap-3 leading-relaxed">
            <h2 className="font-display text-xl font-bold text-ink">{title}</h2>
            {children}
        </section>
    );
}

/** Information the team still has to give: shown, never hidden. */
export function ToComplete({ children }: { children: ReactNode }) {
    return (
        <mark className="rounded bg-yellow-50 px-1 text-yellow-900 ring-1 ring-yellow-800/30">
            À compléter : {children}
        </mark>
    );
}

/** Bulleted list with the spacing of the legal pages. */
export function LegalList({ children }: { children: ReactNode }) {
    return <ul className="flex list-disc flex-col gap-1.5 pl-5">{children}</ul>;
}
