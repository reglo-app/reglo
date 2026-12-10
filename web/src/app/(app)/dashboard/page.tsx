import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { ArrowRight, Info, Plus } from "lucide-react";
import { Suspense } from "react";

import {
    ActionCountsCard,
    AlertsCard,
    UpcomingActionsCard,
} from "@/components/dashboard/dashboard-lists";
import { ScoreOverview } from "@/components/dashboard/score-overview";
import { RegulatoryNewsCard } from "@/components/news/regulatory-news";
import { PageHeader } from "@/components/page-header";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { withActionsOverview } from "@/lib/action-plan/overview";
import { api, canEdit } from "@/lib/api";
import { withDiagnosticScore } from "@/lib/diagnostic/result";
import { withDocumentAlerts } from "@/lib/documents/alerts";
import { loadRegulatoryTexts } from "@/lib/news/load";

export const metadata: Metadata = { title: "Tableau de bord" };

/**
 * Home page: blocks that each answer one question (score, state of the
 * action plan, alerts, next actions, regulatory news). Kept short on purpose.
 */
async function DashboardContent() {
    // Rendered for each request: the documents to renew depend on today.
    await connection();
    const [
        user,
        mockedSummary,
        result,
        current,
        overview,
        documentsToRenew,
        news,
    ] = await Promise.all([
        api.getCurrentUser(),
        api.getDashboardSummary(),
        api.getLatestResult(),
        api.getCurrentDiagnostic(),
        api.getActionsOverview(),
        api.getDocuments({ validity: "to_renew", sort: "validity" }),
        loadRegulatoryTexts(),
    ]);
    // Real score of the latest diagnostic (US-06), real actions (US-10),
    // documents to renew (US-18) and regulatory watch (US-15).
    const summary = withDocumentAlerts(
        withActionsOverview(
            withDiagnosticScore(mockedSummary, result),
            overview,
        ),
        documentsToRenew,
    );
    const today = summary.generatedAt;

    return (
        <div className="flex flex-col gap-4">
            {/* The REGLO team: no client data, nothing to change. */}
            {user.organization === null && (
                <Alert variant="info">
                    <Info aria-hidden="true" />
                    <AlertDescription>
                        Votre compte n&apos;appartient à aucune organisation :
                        ce tableau de bord reste vide et vous ne pouvez rien
                        modifier.
                    </AlertDescription>
                </Alert>
            )}
            <ScoreOverview summary={summary} hasDraft={current.draft !== null}>
                <Button asChild variant="highlight">
                    <Link href="/diagnostic/resultat">Voir le résultat</Link>
                </Button>
                {/* Hidden for readers (US-16): they only consult. */}
                {canEdit(user.role) && (
                    <Button
                        asChild
                        variant="ghost"
                        className="border-white/25 text-white hover:bg-white/10"
                    >
                        <Link href="/diagnostic">
                            {current.draft ? (
                                <>
                                    Poursuivre le diagnostic
                                    <ArrowRight aria-hidden="true" />
                                </>
                            ) : (
                                <>
                                    <Plus aria-hidden="true" />
                                    Faire un diagnostic
                                </>
                            )}
                        </Link>
                    </Button>
                )}
            </ScoreOverview>
            <ActionCountsCard counts={overview.counts} />
            <div className="grid gap-4 lg:grid-cols-2">
                <AlertsCard alerts={summary.alerts} today={today} />
                <UpcomingActionsCard
                    actions={summary.upcomingActions}
                    onTimeRate={summary.actionsOnTimeRate}
                    today={today}
                />
            </div>
            <RegulatoryNewsCard
                texts={news?.items ?? null}
                seeAllHref="/news"
                canCreateAction={canEdit(user.role)}
            />
        </div>
    );
}

function DashboardSkeleton() {
    return (
        <div className="flex flex-col gap-4" aria-busy="true">
            <span className="sr-only">Chargement…</span>
            <Skeleton className="h-44 rounded-lg" />
            <Skeleton className="h-36 rounded-lg" />
            <div className="grid gap-4 lg:grid-cols-2">
                <Skeleton className="h-64 rounded-lg" />
                <Skeleton className="h-64 rounded-lg" />
            </div>
            <Skeleton className="h-80 rounded-lg" />
        </div>
    );
}

/** "Bonjour Camille", with the organization in the description. */
async function DashboardHeader() {
    const user = await api.getCurrentUser();
    return (
        <PageHeader
            title={user.firstName ? `Bonjour ${user.firstName}` : "Bonjour"}
            description={
                user.organization
                    ? `Voici où en est ${user.organization.name} sur les quatre domaines QHSE.`
                    : "Votre situation sur les quatre domaines QHSE."
            }
        />
    );
}

export default function DashboardPage() {
    return (
        <>
            <Suspense
                fallback={
                    <PageHeader
                        title="Bonjour"
                        description="Votre situation sur les quatre domaines QHSE."
                    />
                }
            >
                <DashboardHeader />
            </Suspense>
            <Suspense fallback={<DashboardSkeleton />}>
                <DashboardContent />
            </Suspense>
        </>
    );
}
