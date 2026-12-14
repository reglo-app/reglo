import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";

import { PageHeader } from "@/components/page-header";
import { ReportList } from "@/components/reports/report-list";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Icon } from "@/components/ui/icon";
import { Skeleton } from "@/components/ui/skeleton";
import { api, canEdit, REPORT_STATUSES, type ReportStatus } from "@/lib/api";
import { REPORT_STATUS_LABELS } from "@/lib/reports/labels";
import { cn } from "@/lib/utils";
import { QrCodeIcon } from "@hugeicons/core-free-icons";

export const metadata: Metadata = { title: "Signalements" };

type SearchParams = PageProps<"/signalements">["searchParams"];

/** Dangers reported from the shop floor with a QR code (US-20). */
async function ReportsContent({
    searchParams,
}: {
    searchParams: SearchParams;
}) {
    const [user, all, { statut }] = await Promise.all([
        api.getCurrentUser(),
        api.getReports(),
        searchParams,
    ]);
    const status = REPORT_STATUSES.includes(statut as ReportStatus)
        ? (statut as ReportStatus)
        : null;
    const reports = status
        ? all.filter((report) => report.status === status)
        : all;
    const editable = canEdit(user.role);

    return (
        <>
            <PageHeader
                title="Signalements"
                description="Les dangers et presque-accidents signalés sur le terrain avec un QR code, sans compte."
                action={
                    editable && (
                        <Button asChild variant="outline">
                            <Link href="/signalements/lieux">
                                <Icon icon={QrCodeIcon} aria-hidden="true" />
                                QR codes et affiches
                            </Link>
                        </Button>
                    )
                }
            />
            {all.length === 0 ? (
                <Card>
                    <CardContent className="flex flex-col items-center gap-3 py-8 text-center text-base">
                        <h2 className="text-lg font-semibold">
                            Aucun signalement pour le moment
                        </h2>
                        <p className="max-w-lg text-ink-muted">
                            Affichez un QR code dans l&apos;atelier : chacun
                            signale un danger depuis son téléphone, et vous le
                            transformez en action ici.
                        </p>
                    </CardContent>
                </Card>
            ) : (
                <div className="flex flex-col gap-4">
                    <nav aria-label="Filtrer les signalements">
                        <ul className="flex flex-wrap gap-2">
                            {([null, ...REPORT_STATUSES] as const).map(
                                (key) => (
                                    <li key={key ?? "all"}>
                                        <Link
                                            href={
                                                key
                                                    ? `/signalements?statut=${key}`
                                                    : "/signalements"
                                            }
                                            aria-current={
                                                key === status
                                                    ? "page"
                                                    : undefined
                                            }
                                            className={cn(
                                                "flex min-h-10 items-center rounded-md border px-3 text-sm font-medium",
                                                key === status
                                                    ? "border-green-700 bg-green-50"
                                                    : "border-border bg-white hover:bg-green-50",
                                            )}
                                        >
                                            {key
                                                ? REPORT_STATUS_LABELS[key]
                                                : "Tous"}{" "}
                                            (
                                            {key
                                                ? all.filter(
                                                      (report) =>
                                                          report.status === key,
                                                  ).length
                                                : all.length}
                                            )
                                        </Link>
                                    </li>
                                ),
                            )}
                        </ul>
                    </nav>
                    {reports.length === 0 ? (
                        <Card>
                            <CardContent className="py-8 text-center text-ink-muted">
                                Aucun signalement dans cette liste.
                            </CardContent>
                        </Card>
                    ) : (
                        <ReportList
                            reports={reports}
                            canHandle={editable}
                            canDelete={user.role === "admin"}
                        />
                    )}
                </div>
            )}
        </>
    );
}

export default function ReportsPage({
    searchParams,
}: PageProps<"/signalements">) {
    return (
        <Suspense fallback={<ReportsSkeleton />}>
            <ReportsContent searchParams={searchParams} />
        </Suspense>
    );
}

function ReportsSkeleton() {
    return (
        <div className="flex flex-col gap-6" aria-busy="true">
            <span className="sr-only">Chargement…</span>
            <Skeleton className="h-10 w-1/3" />
            <Skeleton className="h-48 rounded-lg" />
            <Skeleton className="h-48 rounded-lg" />
        </div>
    );
}
