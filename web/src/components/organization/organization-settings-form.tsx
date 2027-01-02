"use client";

import { useActionState, useEffect } from "react";
import { AlertCircleIcon } from "@hugeicons/core-free-icons";
import { toast } from "sonner";

import { OrganizationFields } from "@/components/organization/organization-fields";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import type { Organization } from "@/lib/api/types";
import { updateOrganizationProfile } from "@/lib/organization/actions";
import type { OrganizationFormState } from "@/lib/organization/profile";

/** Settings of an administrator: the profile given during the onboarding. */
export function OrganizationSettingsForm({
    organization,
    save = updateOrganizationProfile,
}: {
    organization: Organization;
    /** Injected in tests; the server action by default. */
    save?: typeof updateOrganizationProfile;
}) {
    const [state, formAction, pending] = useActionState<
        OrganizationFormState,
        FormData
    >(save, {});

    useEffect(() => {
        if (state.saved) toast.success("Fiche de l'entreprise enregistrée.");
    }, [state]);

    return (
        <form
            action={formAction}
            noValidate
            aria-label="Fiche de l'entreprise"
            className="flex flex-col gap-6"
        >
            {state.error && (
                <Alert variant="destructive">
                    <Icon icon={AlertCircleIcon} aria-hidden="true" />
                    <AlertDescription>{state.error}</AlertDescription>
                </Alert>
            )}

            <OrganizationFields
                // Remounted after each answer, so the default values follow.
                key={JSON.stringify([state, organization])}
                organization={organization}
                state={state}
            />

            <div>
                <Button type="submit" loading={pending}>
                    {pending ? "Enregistrement…" : "Enregistrer"}
                </Button>
            </div>
        </form>
    );
}
