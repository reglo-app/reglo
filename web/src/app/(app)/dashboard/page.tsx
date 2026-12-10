import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";

import {
    ActionCountsCard,
    AlertsCard,
    UpcomingActionsCard,
} from "@/components/dashboard/dashboard-lists";
import {
    DashboardTabs,
    DashboardViews,
} from "@/components/dashboard/dashboard-tabs";
import { ScoreOverview } from "@/components/dashboard/score-overview";
import { DiagnosticHistory } from "@/components/diagnostic/diagnostic-history";
import { DomainScoreCard } from "@/components/domain/domain-blocks";
import { RegulatoryNewsCard } from "@/components/news/regulatory-news";
import { PageHeader } from "@/components/page-header";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { TabsContent } from "@/components/ui/tabs";
import { withActionsOverview } from "@/lib/action-plan/overview";
import { parseDashboardView } from "@/lib/dashboard-views";
import { api, canEdit } from "@/lib/api";
import { withDiagnosticScore } from "@/lib/diagnostic/result";
import { withDocumentAlerts } from "@/lib/documents/alerts";
import { DOMAIN_KEYS } from "@/lib/domains";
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
                                    <Icon
                                        icon={ArrowRight02Icon}
                                        aria-hidden="true"
                                    />
                                </>
                            ) : (
                                <>
                                    <Icon
                                        icon={PlusSignIcon}
                                        aria-hidden="true"
                                    />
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
                covers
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

/** "Par domaine": the score of each pillar and its weakest themes. */
async function DomainsView() {
    const details = await Promise.all(
        DOMAIN_KEYS.map((domain) => api.getDomainDetail(domain)),
    );
    return (
        <div className="flex flex-col gap-4">
            {details.map((detail) => (
                <DomainScoreCard
                    key={detail.domain}
                    detail={detail}
                    linkToDomain
                />
            ))}
        </div>
    );
}

/** "Historique": the submitted diagnostics, as on their own page (US-07). */
async function HistoryView() {
    const [user, diagnostics] = await Promise.all([
        api.getCurrentUser(),
        api.getDiagnosticHistory(),
    ]);
    return (
        <DiagnosticHistory
            diagnostics={diagnostics}
            canEdit={canEdit(user.role)}
        />
    );
}

/** "Bonjour Camille", the organization in the description, the views. */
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
            action={<DashboardTabs />}
        />
    );
}

const HEADER_FALLBACK = (
    <PageHeader
        title="Bonjour"
        description="Votre situation sur les quatre domaines QHSE."
        action={<DashboardTabs />}
    />
);

/** Hidden panels stay rendered: switching shows them at once. */
const PANEL = "data-[state=inactive]:hidden";

type SearchParams = PageProps<"/dashboard">["searchParams"];

/**
 * The three views are loaded together; the tabs switch between them
 * without going back to the server (the URL follows, see DashboardViews).
 */
async function Dashboard({ searchParams }: { searchParams: SearchParams }) {
    const initial = parseDashboardView((await searchParams).vue);
    return (
        <DashboardViews initial={initial}>
            <Suspense fallback={HEADER_FALLBACK}>
                <DashboardHeader />
            </Suspense>
            <TabsContent value="ensemble" forceMount className={PANEL}>
                <Suspense fallback={<DashboardSkeleton />}>
                    <DashboardContent />
                </Suspense>
            </TabsContent>
            <TabsContent value="domaines" forceMount className={PANEL}>
                <Suspense fallback={<DashboardSkeleton />}>
                    <DomainsView />
                </Suspense>
            </TabsContent>
            <TabsContent value="historique" forceMount className={PANEL}>
                <Suspense fallback={<DashboardSkeleton />}>
                    <HistoryView />
                </Suspense>
            </TabsContent>
        </DashboardViews>
    );
}

export default function DashboardPage({
    searchParams,
}: PageProps<"/dashboard">) {
    return (
        <Suspense
            fallback={
                <>
                    <PageHeader
                        title="Bonjour"
                        description="Votre situation sur les quatre domaines QHSE."
                    />
                    <DashboardSkeleton />
                </>
            }
        >
            <Dashboard searchParams={searchParams} />
        </Suspense>
    );
}
