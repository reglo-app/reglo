import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { DiagnosticWizard } from "@/components/diagnostic/diagnostic-wizard";
import { api } from "@/lib/api";
import {
    hasCompleteProfile,
    requireOnboardingAdmin,
} from "@/lib/onboarding/guard";

export const metadata: Metadata = { title: "Diagnostic QHSE" };

/**
 * Step 3: the QHSE diagnostic, one question per screen, in the shared
 * draft of the organization (the same wizard as the "Diagnostic" page).
 */
export default async function DiagnosticStepPage() {
    const user = await requireOnboardingAdmin();
    // The API refuses to submit before the profile (step 2).
    if (!hasCompleteProfile(user.organization)) {
        redirect("/onboarding/organisation");
    }

    const [questionnaire, current] = await Promise.all([
        api.getQuestionnaire(),
        api.getCurrentDiagnostic(),
    ]);

    return (
        <DiagnosticWizard
            questionnaire={questionnaire}
            current={current}
            canEdit
            onboarding
        />
    );
}
