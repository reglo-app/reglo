import { Suspense } from "react";
import type { Metadata } from "next";

import {
    AdoptionFunnel,
    ContentFigures,
    KeyFigures,
} from "@/components/admin/statistics";
import { PageHeader } from "@/components/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { orNotFoundWhenRefused } from "@/lib/admin/access";
import { api } from "@/lib/api";
import { formatDate } from "@/lib/format";

export const metadata: Metadata = { title: "Statistiques" };

async function StatisticsContent() {
    const statistics = await orNotFoundWhenRefused(api.getAdminStatistics());

    return (
        <div className="flex flex-col gap-4">
            <KeyFigures statistics={statistics} />
            <AdoptionFunnel statistics={statistics} />
            <ContentFigures statistics={statistics} />
            <p className="text-sm text-ink-muted">
                Calculé le {formatDate(statistics.generatedAt)}. L&apos;activité
                d&apos;un compte est sa dernière action dans Réglo : les
                sessions, pages vues et erreurs ne sont pas encore collectées.
            </p>
        </div>
    );
}

/** Usage of the platform by the clients (BI admin, phase 1). */
export default function StatisticsPage() {
    return (
        <>
            <PageHeader
                title="Statistiques"
                description="Comment les clients utilisent Réglo. Uniquement des totaux : aucune donnée d'une organisation ni d'une personne."
            />
            <Suspense
                fallback={
                    <div aria-busy="true" className="flex flex-col gap-4">
                        <span className="sr-only">Chargement…</span>
                        <Skeleton className="h-48 rounded-lg" />
                        <Skeleton className="h-72 rounded-lg" />
                        <Skeleton className="h-72 rounded-lg" />
                    </div>
                }
            >
                <StatisticsContent />
            </Suspense>
        </>
    );
}
