"use server";

import { redirect } from "next/navigation";

import type { ActivationState, ResendState } from "./activation";
import { requestPasswordResetLink, submitPasswordReset } from "./api";
import { MIN_PASSWORD_LENGTH } from "./password";

const MESSAGES = {
    tooShort: `Le mot de passe doit contenir au moins ${MIN_PASSWORD_LENGTH} caractères.`,
    mismatch: "Les deux mots de passe ne sont pas identiques.",
    expired: "Ce lien de réinitialisation a expiré ou a déjà été utilisé.",
    missingEmail: "Saisissez votre adresse e-mail.",
    unavailable:
        "L'opération est impossible pour le moment. Réessayez plus tard.",
};

/**
 * "Mot de passe oublié" (US-02): asks for a link. The answer is the same
 * whether an account exists for this address or not.
 */
export async function requestPasswordReset(
    _previous: ResendState,
    formData: FormData,
): Promise<ResendState> {
    const email = String(formData.get("email") ?? "").trim();

    if (!email) {
        return { error: MESSAGES.missingEmail };
    }

    return (await requestPasswordResetLink(email))
        ? { sent: true }
        : { error: MESSAGES.unavailable };
}

/** Sets the new password from the link of the e-mail, then opens the login. */
export async function resetPassword(
    _previous: ActivationState,
    formData: FormData,
): Promise<ActivationState> {
    const token = String(formData.get("token") ?? "");
    const password = String(formData.get("password") ?? "");
    const confirmation = String(formData.get("confirmation") ?? "");

    if ([...password].length < MIN_PASSWORD_LENGTH) {
        return { error: MESSAGES.tooShort, invalidFields: ["password"] };
    }
    if (password !== confirmation) {
        return { error: MESSAGES.mismatch, invalidFields: ["confirmation"] };
    }

    const result = await submitPasswordReset(token, password);

    if (result.status === "invalid") {
        return { error: MESSAGES.expired, linkExpired: true };
    }
    if (result.status === "weak_password") {
        return { error: MESSAGES.tooShort, invalidFields: ["password"] };
    }
    if (result.status !== "success") {
        return { error: MESSAGES.unavailable };
    }

    redirect("/login?reset=1");
}
