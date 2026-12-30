"use client";

import Link from "next/link";
import { useEffect, useId, useState } from "react";

import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog";
import { DOMAIN_ICON_CLASSES, DOMAINS } from "@/lib/domains";
import { searchContent, type SearchAnswer } from "@/lib/search/actions";
import {
    SEARCH_MAX_LENGTH,
    SEARCH_MIN_LENGTH,
    type SearchGroup,
    type SearchHit,
} from "@/lib/search/search";
import { cn } from "@/lib/utils";
import {
    CommandIcon,
    FileValidationIcon,
    Search01Icon,
} from "@hugeicons/core-free-icons";
import { Icon } from "@/components/ui/icon";

/** Typing pauses this long before the search starts. */
const SEARCH_DELAY_MS = 300;

const UNAVAILABLE =
    "La recherche est indisponible pour le moment. Réessayez dans un instant.";

/** One result: opens its page and closes the popup. */
function ResultLink({
    hit,
    group,
    onOpen,
}: {
    hit: SearchHit;
    group: SearchGroup["key"];
    onOpen: () => void;
}) {
    const domain = hit.domain ? DOMAINS[hit.domain] : null;
    const props = {
        href: hit.href,
        onClick: onOpen,
        className:
            "flex min-h-11 items-center gap-3 rounded-md px-3 py-2 text-sm hover:bg-surface-subtle",
        children: (
            <>
                <Icon
                    icon={domain?.icon ?? FileValidationIcon}
                    className={cn(
                        "size-5 shrink-0",
                        hit.domain
                            ? DOMAIN_ICON_CLASSES[hit.domain]
                            : "text-ink-muted",
                    )}
                />
                <span className="min-w-0 flex-1 font-medium break-words text-ink">
                    {hit.label}
                </span>
                {domain && <span className="sr-only">, {domain.label}</span>}
                {hit.detail && (
                    <span className="shrink-0 text-ink-muted">
                        <span className="sr-only">, </span>
                        {hit.detail}
                    </span>
                )}
            </>
        ),
    };
    // Full page load: from the documents page, its search field would
    // otherwise keep its old text (it only reads the URL when it opens).
    return group === "documents" ? <a {...props} /> : <Link {...props} />;
}

/** The field and its results. Unmounted, so emptied, when the popup closes. */
function SearchPanel({ onOpenResult }: { onOpenResult: () => void }) {
    const headingId = useId();
    const [text, setText] = useState("");
    // The last answer, with the query it belongs to.
    const [last, setLast] = useState<{
        query: string;
        answer: SearchAnswer;
    } | null>(null);

    const query = text.trim();
    const isLongEnough = query.length >= SEARCH_MIN_LENGTH;
    const answer = isLongEnough && last?.query === query ? last.answer : null;
    const groups = answer && "groups" in answer ? answer.groups : [];
    const total = groups.reduce((sum, group) => sum + group.total, 0);

    useEffect(() => {
        if (query.length < SEARCH_MIN_LENGTH) return;
        let isCurrent = true;
        const timer = setTimeout(async () => {
            const next = await searchContent(query).catch((): SearchAnswer => ({
                error: UNAVAILABLE,
            }));
            // A slower answer to an older query never replaces a newer one.
            if (isCurrent) setLast({ query, answer: next });
        }, SEARCH_DELAY_MS);
        return () => {
            isCurrent = false;
            clearTimeout(timer);
        };
    }, [query]);

    let message = "Recherche en cours…";
    if (!isLongEnough) {
        message =
            "Cherchez dans vos actions, vos justificatifs et les formations.";
    } else if (answer && "error" in answer) {
        message = answer.error;
    } else if (answer) {
        message =
            total === 0
                ? `Aucun résultat pour « ${query} ».`
                : `${total} résultat${total > 1 ? "s" : ""}`;
    }

    return (
        <>
            <form
                role="search"
                className="relative border-b border-border"
                onSubmit={(event) => event.preventDefault()}
            >
                <Icon
                    icon={Search01Icon}
                    aria-hidden="true"
                    className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-ink-muted"
                />
                <input
                    type="search"
                    autoFocus
                    autoComplete="off"
                    maxLength={SEARCH_MAX_LENGTH}
                    value={text}
                    onChange={(event) => setText(event.target.value)}
                    aria-label="Rechercher dans REGLO"
                    placeholder="Rechercher une action, un justificatif, une formation…"
                    className="h-14 w-full rounded-t-lg bg-transparent pr-4 pl-12 text-base text-ink outline-none placeholder:text-ink-muted"
                />
            </form>
            <DialogDescription
                role="status"
                className={cn(
                    "px-5",
                    total > 0 ? "pt-4 text-xs" : "py-6 text-center",
                )}
            >
                {message}
            </DialogDescription>
            {total > 0 && (
                <div className="flex max-h-[55vh] flex-col gap-4 overflow-y-auto px-2 pt-3 pb-4">
                    {groups.map((group) => (
                        <section
                            key={group.key}
                            aria-labelledby={`${headingId}-${group.key}`}
                        >
                            <h3
                                id={`${headingId}-${group.key}`}
                                className="px-3 pb-1 text-sm font-semibold text-ink"
                            >
                                {group.label}
                            </h3>
                            <ul>
                                {group.hits.map((hit) => (
                                    <li key={hit.id}>
                                        <ResultLink
                                            hit={hit}
                                            group={group.key}
                                            onOpen={onOpenResult}
                                        />
                                    </li>
                                ))}
                            </ul>
                            {group.total > group.hits.length && (
                                <p className="px-3 pt-1 text-xs text-ink-muted">
                                    {group.hits.length} premiers résultats sur{" "}
                                    {group.total}. Précisez votre recherche pour
                                    voir les autres.
                                </p>
                            )}
                        </section>
                    ))}
                </div>
            )}
        </>
    );
}

/**
 * Topbar search: a trigger that looks like a field and opens a search popup
 * near the top of the screen (also with Ctrl+K / Cmd+K). It searches the
 * actions, the evidence documents and the trainings.
 */
export function SearchDialog() {
    const [open, setOpen] = useState(false);
    // Mac users see ⌘K, everyone else Ctrl K. Known only in the browser.
    const [isApple, setIsApple] = useState(false);

    useEffect(() => {
        // eslint-disable-next-line react-hooks/set-state-in-effect -- read once from the browser
        setIsApple(
            /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent),
        );
    }, []);

    useEffect(() => {
        function onKeyDown(event: KeyboardEvent) {
            if (
                event.key.toLowerCase() === "k" &&
                (event.ctrlKey || event.metaKey)
            ) {
                event.preventDefault();
                setOpen(true);
            }
        }
        window.addEventListener("keydown", onKeyDown);
        return () => window.removeEventListener("keydown", onKeyDown);
    }, []);

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button
                    variant="toolbar"
                    size="toolbar"
                    aria-label="Rechercher"
                    aria-keyshortcuts="Control+K Meta+K"
                    className="size-9 justify-center p-0 font-normal text-ink-muted md:h-10 md:w-80 md:justify-start md:rounded-lg md:pr-2 md:pl-3.5"
                >
                    {/* Mobile: same 36px square as the other topbar icons. */}
                    <Icon icon={Search01Icon} className="size-5 md:size-4" />
                    <span className="hidden md:inline">Rechercher…</span>
                    <kbd className="ml-auto hidden items-center gap-0.5 rounded-[6px] bg-ink/6 px-1.5 py-0.5 font-sans text-xs font-medium text-ink-muted md:inline-flex">
                        {isApple ? (
                            <>
                                <Icon
                                    icon={CommandIcon}
                                    aria-label="Commande"
                                    className="size-3!"
                                />
                                K
                            </>
                        ) : (
                            "Ctrl K"
                        )}
                    </kbd>
                </Button>
            </DialogTrigger>
            <DialogContent
                showCloseButton={false}
                // Centred horizontally, slightly towards the top.
                className="top-[15vh] translate-y-0 gap-0 p-0 sm:max-w-xl data-[state=closed]:zoom-out-100 data-[state=open]:zoom-in-100 data-[state=open]:slide-in-from-top-2"
            >
                <DialogTitle className="sr-only">Rechercher</DialogTitle>
                <SearchPanel onOpenResult={() => setOpen(false)} />
            </DialogContent>
        </Dialog>
    );
}
