import { Suspense } from "react";
import type { Metadata } from "next";

import { ScoreMethodology } from "@/components/diagnostic/score-methodology";
import { PageHeader } from "@/components/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { api } from "@/lib/api";

export const metadata: Metadata = { title: "Comment est calculé mon score ?" };

/** How the score is computed (US-08), with the versions of the last result. */
async function MethodologyContent() {
    const [questionnaire, result] = await Promise.all([
        api.getQuestionnaire(),
        api.getLatestResult(),
    ]);

    return <ScoreMethodology questionnaire={questionnaire} result={result} />;
}

export default function MethodologyPage() {
    return (
        <>
            <PageHeader
                title="Comment est calculé mon score ?"
                description="La méthode du diagnostic QHSE, pour comprendre votre score et l'expliquer en interne."
            />
            <Suspense
                fallback={
                    <div aria-busy="true">
                        <span className="sr-only">Chargement…</span>
                        <Skeleton className="h-96 rounded-lg" />
                    </div>
                }
            >
                <MethodologyContent />
            </Suspense>
        </>
    );
}
