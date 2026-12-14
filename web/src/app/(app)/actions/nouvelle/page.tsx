import { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";

import { ActionForm } from "@/components/action-plan/action-form";
import { ActionFormSkeleton } from "@/components/action-plan/skeletons";
import { PageHeader } from "@/components/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { todayInFrance } from "@/lib/action-plan/labels";
import { ACTION_TYPES, api, canEdit, type ActionType } from "@/lib/api";
import { DOMAIN_KEYS, type DomainKey } from "@/lib/domains";
import { actionDefaultsFromReport } from "@/lib/reports/to-action";

export const metadata: Metadata = { title: "Nouvelle action" };

type SearchParams = PageProps<"/actions/nouvelle">["searchParams"];

function single(value: string | string[] | undefined): string {
    return typeof value === "string" ? value : "";
}

/**
 * New action. "?domaine=safety&titre=…&type=…&description=…" prefills it,
 * e.g. from a priority action of the diagnostic result or from a text of the
 * regulatory watch (US-17). "?signalement=12" answers a report of a QR code
 * (US-20): only its id is in the address, never its text.
 */
async function NewActionContent({
    searchParams,
}: {
    searchParams: SearchParams;
}) {
    const [user, members, params] = await Promise.all([
        api.getCurrentUser(),
        api.getMembers(),
        searchParams,
    ]);
    if (!canEdit(user.role)) redirect("/actions");
    // Today's date: rendered for each request.
    await connection();

    const reportId = single(params.signalement);
    if (reportId) {
        const report = await api.getReport(reportId);
        if (report?.status !== "new") redirect("/signalements");
        return (
            <ActionForm
                members={members}
                today={todayInFrance()}
                defaults={actionDefaultsFromReport(report)}
                reportId={report.id}
            />
        );
    }

    const domain = single(params.domaine);
    const type = single(params.type);
    return (
        <ActionForm
            members={members}
            today={todayInFrance()}
            defaults={{
                title: single(params.titre).slice(0, 120),
                description: single(params.description).slice(0, 2000),
                type: ACTION_TYPES.includes(type as ActionType)
                    ? (type as ActionType)
                    : "",
                domain: DOMAIN_KEYS.includes(domain as DomainKey)
                    ? (domain as DomainKey)
                    : "",
            }}
        />
    );
}

export default function NewActionPage({
    searchParams,
}: PageProps<"/actions/nouvelle">) {
    return (
        <>
            <PageHeader
                title="Nouvelle action"
                description="Le responsable reçoit un e-mail et suit l'action jusqu'à ce qu'elle soit terminée."
            />
            <Card className="max-w-3xl">
                <CardContent>
                    <Suspense fallback={<ActionFormSkeleton />}>
                        <NewActionContent searchParams={searchParams} />
                    </Suspense>
                </CardContent>
            </Card>
        </>
    );
}
