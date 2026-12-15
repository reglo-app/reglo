import { Children, isValidElement, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";

import { LegalTabs } from "@/components/legal/legal-tabs";
import { LegalToc, type TocEntry } from "@/components/legal/legal-toc";
import { LEGAL_VERSION_DATE } from "@/lib/legal";
import { cn } from "@/lib/utils";

/**
 * Width shared by the header and the page: the table of contents (15rem),
 * the gap (3rem) and the text (48rem), plus the side padding.
 */
const COLUMNS = "mx-auto w-full max-w-[69rem] px-4 sm:px-6";

/** "Qui y a accès ?" => "qui-y-a-acces": the anchor of a section. */
export function sectionId(title: string): string {
    return title
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "");
}

/** The sections of the page, in order, for the table of contents. */
function tableOfContents(children: ReactNode): TocEntry[] {
    return Children.toArray(children).flatMap((child) =>
        isValidElement<{ title: string }>(child) && child.type === LegalSection
            ? [{ id: sectionId(child.props.title), title: child.props.title }]
            : [],
    );
}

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
            <a
                href="#legal-content"
                className="sr-only z-50 rounded-md bg-brand-teal px-4 py-3 text-white focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
            >
                Aller au contenu
            </a>
            {/* Tabs styled like the back office. The logo lines up with the
                table of contents, the tabs with the right edge of the text;
                on a phone the tabs take their own row. */}
            <header className="border-b border-border bg-white">
                <div
                    className={cn(
                        COLUMNS,
                        "flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-3",
                    )}
                >
                    <Link
                        href="/dashboard"
                        className="flex min-h-10 items-center gap-2 justify-self-start rounded-md"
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
                    <div className="w-full md:w-auto">
                        <LegalTabs current={current} />
                    </div>
                </div>
            </header>

            <div
                className={cn(
                    COLUMNS,
                    "grid flex-1 grid-cols-[minmax(0,1fr)] gap-8 py-8 lg:grid-cols-[15rem_minmax(0,48rem)] lg:gap-12 lg:py-12",
                )}
            >
                <aside>
                    <LegalToc entries={tableOfContents(children)} />
                </aside>
                <main
                    id="legal-content"
                    tabIndex={-1}
                    className="max-w-3xl outline-none"
                >
                    <h1 className="font-display text-3xl font-extrabold text-ink">
                        {title}
                    </h1>
                    <p className="mt-2 text-sm text-ink-muted">
                        Version provisoire du {LEGAL_VERSION_DATE}, en cours de
                        validation par l&apos;équipe. Réglo est une entreprise
                        fictive, créée pour un projet pédagogique.
                    </p>
                    <div className="mt-8 flex flex-col gap-10 text-ink [&_a]:font-medium [&_a]:text-brand-teal [&_a]:underline [&_a]:underline-offset-2">
                        {children}
                    </div>
                </main>
            </div>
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
        <section
            id={sectionId(title)}
            aria-labelledby={`${sectionId(title)}-title`}
            className="flex scroll-mt-6 flex-col gap-3 leading-relaxed"
        >
            <h2
                id={`${sectionId(title)}-title`}
                className="font-display text-xl font-bold text-ink"
            >
                {title}
            </h2>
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
