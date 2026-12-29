"use client";

import { useEffect, useRef, useState } from "react";

import { Icon } from "@/components/ui/icon";
import { cn } from "@/lib/utils";
import { ArrowDown01Icon } from "@hugeicons/core-free-icons";

export type TocEntry = { id: string; title: string };

/**
 * Table of contents of a legal page. On large screens it stays on the left
 * of the text and follows the reading; on smaller ones it folds above the
 * text. Plain links: it works without JavaScript too.
 */
export function LegalToc({ entries }: { entries: TocEntry[] }) {
    const [active, setActive] = useState<string | undefined>(entries[0]?.id);
    // Section picked in the list: kept until the reader scrolls by hand, so
    // a short section near the end stays marked once reached.
    const picked = useRef<string | null>(null);

    useEffect(() => {
        const sections = entries
            .map(({ id }) => document.getElementById(id))
            .filter((section): section is HTMLElement => section !== null);
        // The active section is the last one whose title went above the
        // upper third of the window.
        const update = () => {
            const line = window.innerHeight / 3;
            if (picked.current) return;
            let current: string | undefined = sections[0]?.id;
            for (const section of sections) {
                if (section.getBoundingClientRect().top <= line) {
                    current = section.id;
                }
            }
            // At the very bottom, the last short sections never reach it.
            if (
                window.innerHeight + window.scrollY >=
                document.documentElement.scrollHeight - 2
            ) {
                current = sections.at(-1)?.id;
            }
            setActive(current);
        };
        // pointerdown comes before the click on a link of the list
        const release = () => {
            picked.current = null;
        };
        const manual = ["wheel", "touchmove", "keydown", "pointerdown"];
        update();
        window.addEventListener("scroll", update, { passive: true });
        window.addEventListener("resize", update);
        for (const type of manual) {
            window.addEventListener(type, release, { passive: true });
        }
        return () => {
            window.removeEventListener("scroll", update);
            window.removeEventListener("resize", update);
            for (const type of manual) {
                window.removeEventListener(type, release);
            }
        };
    }, [entries]);

    const links = (foldBack = false) => (
        <ul className="flex flex-col border-l border-border">
            {entries.map(({ id, title }) => (
                <li key={id}>
                    <a
                        href={`#${id}`}
                        aria-current={id === active ? "location" : undefined}
                        onClick={(event) => {
                            setActive(id);
                            picked.current = id;
                            if (foldBack) {
                                event.currentTarget
                                    .closest("details")
                                    ?.removeAttribute("open");
                            }
                        }}
                        className={cn(
                            "-ml-px block border-l-2 py-2 pr-2 pl-4 text-sm leading-snug transition-colors",
                            id === active
                                ? "border-brand-teal font-medium text-ink"
                                : "border-transparent text-ink-muted hover:border-border-strong hover:text-ink",
                        )}
                    >
                        {title}
                    </a>
                </li>
            ))}
        </ul>
    );

    return (
        <>
            {/* Phone and tablet: folded above the text */}
            <details className="group rounded-lg border border-border lg:hidden">
                <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 px-4 font-medium text-ink [&::-webkit-details-marker]:hidden">
                    Sommaire
                    <Icon
                        icon={ArrowDown01Icon}
                        aria-hidden="true"
                        className="size-4 transition-transform group-open:rotate-180"
                    />
                </summary>
                <nav aria-label="Sommaire" className="px-4 pb-3">
                    {/* Folds back once a section is picked */}
                    {links(true)}
                </nav>
            </details>

            {/* Large screens: on the left, following the reading */}
            <nav
                aria-label="Sommaire"
                className="sticky top-8 hidden max-h-[calc(100vh-4rem)] overflow-y-auto lg:block"
            >
                <p className="mb-3 text-xs font-semibold tracking-wide text-ink-muted uppercase">
                    Sur cette page
                </p>
                {links()}
            </nav>
        </>
    );
}
