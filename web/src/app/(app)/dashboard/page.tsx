import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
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
import {
    ArrowRight02Icon,
    InformationCircleIcon,
    PlusSignIcon,
} from "@hugeicons/core-free-icons";
import { Icon } from "@/components/ui/icon";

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
                    <Icon icon={InformationCircleIcon} aria-hidden="true" />
                    <AlertDescription>
                        Votre compte n&apos;appartient à aucune organisation :
                        ce tableau de bord reste vide et vous ne pouvez rien
                        modifier.
                    </AlertDescription>
                </Alert>
            )}
            <ScoreOverview
                summary={summary}
                hasDraft={current.draft !== null}
            />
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

/** Hidden for readers (US-16): they only consult. */
async function DiagnosticAction() {
    const [user, current] = await Promise.all([
        api.getCurrentUser(),
        api.getCurrentDiagnostic(),
    ]);
    if (!canEdit(user.role)) return null;

    return (
        <Button asChild className="transition duration-200">
            <Link href="/diagnostic">
                {current.draft ? (
                    <>
                        Poursuivre le diagnostic
                        <Icon icon={ArrowRight02Icon} aria-hidden="true" />
                    </>
                ) : (
                    <>
                        <Icon icon={PlusSignIcon} aria-hidden="true" />
                        Faire un diagnostic
                    </>
                )}
            </Link>
        </Button>
    );
}

export default function DashboardPage() {
    return (
        <>
            <PageHeader
                title="Tableau de bord"
                description="Votre situation sur les quatre domaines QHSE."
                action={
                    <Suspense fallback={null}>
                        <DiagnosticAction />
                    </Suspense>
                }
            />
            <Suspense fallback={<DashboardSkeleton />}>
                <DashboardContent />
            </Suspense>
        </>
    );
}
