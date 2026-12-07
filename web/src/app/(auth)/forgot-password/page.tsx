import type { Metadata } from "next";
import Link from "next/link";

import { AuthHeading, AuthLayout } from "@/components/auth/auth-layout";
import { ForgotPasswordForm } from "@/components/auth/forgot-password-form";

export const metadata: Metadata = { title: "Mot de passe oublié" };

/** "Mot de passe oublié ?" of the login page (US-02). */
export default function ForgotPasswordPage() {
    return (
        <AuthLayout>
            <AuthHeading title="Mot de passe oublié">
                Saisissez l&apos;adresse e-mail de votre compte : nous vous
                envoyons un lien pour choisir un nouveau mot de passe.
            </AuthHeading>
            <ForgotPasswordForm />
            <p className="mt-6 text-center text-sm text-ink-muted">
                Vous vous en souvenez ?{" "}
                <Link
                    href="/login"
                    className="link-underline font-medium text-green-700"
                >
                    Se connecter
                </Link>
            </p>
        </AuthLayout>
    );
}
