"use client";

import { useActionState } from "react";
import Link from "next/link";
import {
    AlertCircleIcon,
    ArrowLeft02Icon,
    ArrowRight02Icon,
} from "@hugeicons/core-free-icons";

import { OnboardingNav } from "@/components/onboarding/onboarding-frame";
import { OrganizationFields } from "@/components/organization/organization-fields";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import type { Organization } from "@/lib/api/types";
import { saveOrganizationProfile as saveAction } from "@/lib/onboarding/actions";
import type { OrganizationFormState } from "@/lib/organization/profile";

/** Step 2: name, sector, headcount and number of sites. */
export function OrganizationForm({
    organization,
    save = saveAction,
}: {
    organization: Organization;
    /** Injected in tests; the server action by default. */
    save?: typeof saveAction;
}) {
    const [state, formAction, pending] = useActionState<
        OrganizationFormState,
        FormData
    >(save, {});

    return (
        <form
            // Remounted after each answer, so the default values follow.
            key={JSON.stringify(state)}
            action={formAction}
            noValidate
            className="flex flex-1 flex-col"
        >
            <div className="flex flex-1 flex-col justify-center gap-6">
                <div className="flex flex-col gap-3">
                    <h1 className="text-[1.75rem] leading-tight font-semibold lg:text-4xl lg:leading-11">
                        Parlez-nous de votre organisation
                    </h1>
                    <p className="text-ink-muted lg:text-lg lg:leading-7">
                        Quatre informations sur votre entreprise, avant de
                        passer au diagnostic.
                    </p>
                </div>

                {state.error && (
                    <Alert variant="destructive" id="organization-error">
                        <Icon icon={AlertCircleIcon} />
                        <AlertDescription>{state.error}</AlertDescription>
                    </Alert>
                )}

                <OrganizationFields organization={organization} state={state} />
            </div>

            <OnboardingNav>
                <Button
                    asChild
                    variant="outline"
                    size="lg"
                    className="text-base"
                >
                    <Link href="/onboarding">
                        <Icon icon={ArrowLeft02Icon} />
                        Retour
                    </Link>
                </Button>
                <Button
                    type="submit"
                    size="lg"
                    loading={pending}
                    className="text-base max-lg:flex-1"
                >
                    {pending ? "Enregistrement…" : "Continuer"}
                    <Icon icon={ArrowRight02Icon} />
                </Button>
            </OnboardingNav>
        </form>
    );
}
