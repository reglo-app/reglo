"use client";

import { useActionState } from "react";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { ResendState } from "@/lib/auth/activation";
import { requestPasswordReset } from "@/lib/auth/password-reset";
import {
    AlertCircleIcon,
    Loading03Icon,
    MailValidation01Icon,
} from "@hugeicons/core-free-icons";
import { Icon } from "@/components/ui/icon";

export type ForgotPasswordFormProps = {
    defaultEmail?: string;
    /** Injected in tests; the server action by default. */
    action?: typeof requestPasswordReset;
};

/** Asks for a link to choose a new password (US-02). */
export function ForgotPasswordForm({
    defaultEmail,
    action = requestPasswordReset,
}: ForgotPasswordFormProps) {
    const [state, formAction, isPending] = useActionState<
        ResendState,
        FormData
    >(action, {});

    if (state.sent) {
        // Same message whether the account exists or not.
        return (
            <Alert variant="success">
                <Icon icon={MailValidation01Icon} aria-hidden="true" />
                <AlertDescription>
                    Si un compte correspond à cette adresse, un lien pour
                    choisir un nouveau mot de passe vient de lui être envoyé. Il
                    est valable 1 heure. Pensez à vérifier vos courriers
                    indésirables.
                </AlertDescription>
            </Alert>
        );
    }

    return (
        <form action={formAction} className="flex flex-col gap-5" noValidate>
            {state.error && (
                <Alert variant="destructive" id="forgot-error">
                    <Icon icon={AlertCircleIcon} aria-hidden="true" />
                    <AlertDescription>{state.error}</AlertDescription>
                </Alert>
            )}

            <div className="flex flex-col gap-1.5">
                <label htmlFor="forgot-email" className="text-base font-medium">
                    Adresse e-mail
                </label>
                <Input
                    id="forgot-email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    inputMode="email"
                    placeholder="vous@entreprise.fr"
                    defaultValue={defaultEmail}
                    required
                    aria-describedby={state.error ? "forgot-error" : undefined}
                />
            </div>

            <Button
                type="submit"
                size="lg"
                disabled={isPending}
                className="text-base transition duration-200"
            >
                {isPending && (
                    <Icon
                        icon={Loading03Icon}
                        aria-hidden="true"
                        className="animate-spin"
                    />
                )}
                {isPending ? "Envoi…" : "Recevoir un lien"}
            </Button>
        </form>
    );
}
