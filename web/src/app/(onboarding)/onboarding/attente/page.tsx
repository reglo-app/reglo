import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Clock01Icon, RefreshIcon } from "@hugeicons/core-free-icons";

import { OnboardingNav } from "@/components/onboarding/onboarding-frame";
import { Pill } from "@/components/onboarding/pill";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { api } from "@/lib/api";

export const metadata: Metadata = { title: "Mise en route en cours" };

/**
 * Members and readers of a client whose onboarding is unfinished: they get
 * access once an administrator has submitted the first diagnostic (the API
 * refuses everything else meanwhile, except their own account).
 */
export default async function WaitingPage() {
    const user = await api.getCurrentUser();
    const organization = user.organization;

    if (organization === null) redirect("/dashboard");
    if (organization.onboardingCompleted) redirect("/onboarding/terminer");
    if (user.role === "admin") redirect("/onboarding");

    return (
        <>
            <div className="flex flex-1 flex-col justify-center gap-3">
                <div className="flex flex-col items-start gap-3">
                    <Pill icon={Clock01Icon}>Mise en route en cours</Pill>
                    <h1 className="text-[1.75rem] leading-tight font-semibold lg:text-4xl lg:leading-11">
                        Votre espace sera bientôt prêt
                    </h1>
                    <p className="text-ink-muted lg:text-lg lg:leading-7">
                        Un administrateur de {organization.name} remplit le
                        diagnostic QHSE de votre organisation. Vous aurez accès
                        à REGLO dès qu&apos;il sera validé.
                    </p>
                </div>
            </div>

            <OnboardingNav className="lg:justify-end">
                <Button
                    asChild
                    variant="outline"
                    size="lg"
                    className="text-base max-lg:flex-1"
                >
                    <Link href="/onboarding/attente" prefetch={false}>
                        <Icon icon={RefreshIcon} />
                        Vérifier à nouveau
                    </Link>
                </Button>
            </OnboardingNav>
        </>
    );
}
