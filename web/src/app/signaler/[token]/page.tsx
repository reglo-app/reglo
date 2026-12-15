import { Suspense } from "react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";

import { ReportForm } from "@/components/reports/report-form";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Icon } from "@/components/ui/icon";
import { Skeleton } from "@/components/ui/skeleton";
import { getPublicPlace } from "@/lib/reports/public";
import { AlertCircleIcon, Call02Icon } from "@hugeicons/core-free-icons";

export const metadata: Metadata = {
    title: "Signaler un danger",
    // The address is only on the poster: not for search engines nor sites.
    robots: { index: false, follow: false },
    referrer: "no-referrer",
};

type Params = PageProps<"/signaler/[token]">["params"];

/** Opened by the QR code of a place (US-20), on any phone, without account. */
export default function ReportPage({ params }: PageProps<"/signaler/[token]">) {
    return (
        <div className="flex min-h-full flex-1 flex-col bg-white">
            <header className="border-b border-border">
                <div className="mx-auto flex w-full max-w-xl items-center gap-3 px-4 py-3">
                    <Image
                        src="/brand/reglo-symbol.png"
                        alt="REGLO"
                        width={30}
                        height={23}
                    />
                    <span
                        aria-hidden="true"
                        className="font-display text-xl font-extrabold text-brand-teal"
                    >
                        REGLO
                    </span>
                </div>
            </header>
            <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-6 px-4 py-6">
                <h1 className="text-2xl font-semibold">Signaler un danger</h1>
                <Suspense fallback={<ReportSkeleton />}>
                    <ReportContent params={params} />
                </Suspense>
            </main>
            <footer className="px-4 py-6 text-center text-sm text-ink-muted">
                <Link href="/confidentialite" className="underline">
                    Confidentialité
                </Link>
            </footer>
        </div>
    );
}

async function ReportContent({ params }: { params: Params }) {
    const { token } = await params;
    const result = await getPublicPlace(token);

    if (result.status !== "found") {
        return (
            <>
                <Emergency />
                <Alert variant="destructive">
                    <Icon icon={AlertCircleIcon} aria-hidden="true" />
                    <AlertDescription>
                        {result.status === "unknown"
                            ? "Ce QR code ne fonctionne plus. Prévenez directement votre responsable."
                            : "Le formulaire est indisponible pour le moment. Prévenez directement votre responsable."}
                    </AlertDescription>
                </Alert>
            </>
        );
    }

    return (
        <>
            <p className="text-lg">
                <span className="font-semibold">{result.place.placeName}</span>
                <span className="block text-base text-ink-muted">
                    {result.place.organizationName}
                </span>
            </p>
            <Emergency />
            <ReportForm token={token} />
        </>
    );
}

function Emergency() {
    const link = "font-semibold underline underline-offset-2";
    return (
        <p className="flex items-start gap-3 rounded-lg bg-danger-50 px-4 py-3 text-danger-700">
            <Icon
                icon={Call02Icon}
                aria-hidden="true"
                className="mt-0.5 size-5 shrink-0"
            />
            <span>
                Urgence ou blessé ? Appelez d&apos;abord le{" "}
                <a href="tel:15" className={link}>
                    15
                </a>
                , le{" "}
                <a href="tel:18" className={link}>
                    18
                </a>{" "}
                ou le{" "}
                <a href="tel:112" className={link}>
                    112
                </a>
                .
            </span>
        </p>
    );
}

function ReportSkeleton() {
    return (
        <div className="flex flex-col gap-5" aria-busy="true">
            <span className="sr-only">Chargement…</span>
            <Skeleton className="h-12 w-2/3" />
            <Skeleton className="h-64 w-full" />
            <Skeleton className="h-11 w-full" />
        </div>
    );
}
