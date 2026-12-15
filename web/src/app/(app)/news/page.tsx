import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";

import {
    NEWS_UNAVAILABLE,
    RegulatoryNewsFeed,
} from "@/components/news/regulatory-news";
import { NewsFilter } from "@/components/news/news-filter";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
    newsFiltersQuery,
    pageCount,
    parseNewsFilters,
} from "@/lib/news/filters";
import { api, canEdit } from "@/lib/api";
import { loadRegulatoryTexts } from "@/lib/news/load";
import { ArrowLeft02Icon, ArrowRight02Icon } from "@hugeicons/core-free-icons";
import { Icon } from "@/components/ui/icon";

export const metadata: Metadata = { title: "Veille réglementaire" };

type SearchParams = PageProps<"/news">["searchParams"];

/** Official texts by QHSE pillar (US-15), latest first, 20 per page. */
async function NewsContent({ searchParams }: { searchParams: SearchParams }) {
    const filters = parseNewsFilters(await searchParams);
    const [user, texts] = await Promise.all([
        api.getCurrentUser(),
        loadRegulatoryTexts(filters),
    ]);

    if (texts === null) {
        return (
            <Card>
                <CardContent className="py-8 text-center text-ink-muted">
                    {NEWS_UNAVAILABLE}
                </CardContent>
            </Card>
        );
    }

    const pages = pageCount(texts);

    return (
        <section
            aria-labelledby="news-list-title"
            className="flex flex-col gap-4"
        >
            <h2 id="news-list-title" className="sr-only">
                Textes officiels
            </h2>
            <NewsFilter domain={filters.domain} total={texts.total} />
            {texts.items.length === 0 ? (
                <Card>
                    <CardContent>
                        <p className="py-6 text-center text-ink-muted">
                            Aucune actualité pour ce thème pour le moment.
                        </p>
                    </CardContent>
                </Card>
            ) : (
                <RegulatoryNewsFeed
                    texts={texts.items}
                    canCreateAction={canEdit(user.role)}
                    domain={filters.domain}
                />
            )}
            {pages > 1 && (
                <nav
                    aria-label="Pages de la veille"
                    className="flex flex-wrap items-center justify-between gap-3"
                >
                    {texts.page > 1 ? (
                        <Button asChild variant="outline">
                            <Link
                                href={`/news${newsFiltersQuery({ ...filters, page: texts.page - 1 })}`}
                            >
                                <Icon
                                    icon={ArrowLeft02Icon}
                                    aria-hidden="true"
                                />
                                Textes plus récents
                            </Link>
                        </Button>
                    ) : (
                        <span />
                    )}
                    <p className="text-sm text-ink-muted">
                        Page {texts.page} sur {pages}
                    </p>
                    {texts.page < pages ? (
                        <Button asChild variant="outline">
                            <Link
                                href={`/news${newsFiltersQuery({ ...filters, page: texts.page + 1 })}`}
                            >
                                Textes plus anciens
                                <Icon
                                    icon={ArrowRight02Icon}
                                    aria-hidden="true"
                                />
                            </Link>
                        </Button>
                    ) : (
                        <span />
                    )}
                </nav>
            )}
            <p className="text-sm text-ink-muted">
                Textes publiés au Journal officiel et sur EUR-Lex ces 90
                derniers jours, classés automatiquement par domaine. Seul le
                texte officiel fait foi.
            </p>
        </section>
    );
}

function NewsSkeleton() {
    return (
        <div className="flex flex-col gap-4" aria-busy="true">
            <span className="sr-only">Chargement…</span>
            <Skeleton className="h-16 w-full max-w-xs" />
            <div className="grid gap-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
                <Skeleton className="h-[28rem] rounded-xl" />
                <Skeleton className="h-[28rem] rounded-xl" />
            </div>
        </div>
    );
}

export default function NewsPage({ searchParams }: PageProps<"/news">) {
    return (
        <>
            <PageHeader
                title="Veille réglementaire"
                description="Les nouveaux textes officiels qui concernent la qualité, l'hygiène-santé, la sécurité et l'environnement."
            />
            {/* Reading the URL inside Suspense keeps navigation instant. */}
            <Suspense fallback={<NewsSkeleton />}>
                <NewsContent searchParams={searchParams} />
            </Suspense>
        </>
    );
}
