import { Suspense } from "react";
import type { Metadata } from "next";

import { ActivationForm } from "@/components/auth/activation-form";
import { AuthHeading, AuthLayout } from "@/components/auth/auth-layout";
import { ForgotPasswordForm } from "@/components/auth/forgot-password-form";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Skeleton } from "@/components/ui/skeleton";
import { checkPasswordResetToken } from "@/lib/auth/api";
import { resetPassword } from "@/lib/auth/password-reset";
import { AlertCircleIcon } from "@hugeicons/core-free-icons";
import { Icon } from "@/components/ui/icon";

export const metadata: Metadata = {
    title: "Nouveau mot de passe",
    // The URL holds a secret token: never send it to other sites.
    referrer: "no-referrer",
};

type SearchParams = PageProps<"/reset-password">["searchParams"];

/** Link of the "Mot de passe oublié" e-mail (US-02). */
export default function ResetPasswordPage({
    searchParams,
}: {
    searchParams: SearchParams;
}) {
    return (
        <AuthLayout>
            <Suspense fallback={<ResetSkeleton />}>
                <ResetContent searchParams={searchParams} />
            </Suspense>
        </AuthLayout>
    );
}

async function ResetContent({ searchParams }: { searchParams: SearchParams }) {
    const { token } = await searchParams;
    const result =
        typeof token === "string" && token
            ? await checkPasswordResetToken(token)
            : ({ status: "invalid" } as const);

    if (result.status === "unavailable") {
        return (
            <>
                <AuthHeading title="Nouveau mot de passe" />
                <Alert variant="destructive">
                    <Icon icon={AlertCircleIcon} aria-hidden="true" />
                    <AlertDescription>
                        La réinitialisation est impossible pour le moment.
                        Réessayez plus tard.
                    </AlertDescription>
                </Alert>
            </>
        );
    }

    if (result.status === "invalid") {
        return (
            <>
                <AuthHeading title="Lien expiré">
                    Ce lien de réinitialisation a expiré ou a déjà été utilisé.
                    Saisissez votre adresse e-mail pour en recevoir un nouveau.
                </AuthHeading>
                <ForgotPasswordForm />
            </>
        );
    }

    return (
        <>
            <AuthHeading title="Nouveau mot de passe">
                Choisissez le nouveau mot de passe de votre compte{" "}
                <span className="font-medium text-ink">{result.email}</span>.
                Vous serez déconnecté de tous vos appareils.
            </AuthHeading>
            <ActivationForm
                token={token as string}
                email={result.email}
                action={resetPassword}
                submitLabel="Changer mon mot de passe"
                pendingLabel="Enregistrement…"
                expired={<ForgotPasswordForm defaultEmail={result.email} />}
            />
        </>
    );
}

function ResetSkeleton() {
    return (
        <div className="flex flex-col gap-5" aria-busy="true">
            <span className="sr-only">Chargement…</span>
            <Skeleton className="mx-auto h-8 w-2/3" />
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
        </div>
    );
}
