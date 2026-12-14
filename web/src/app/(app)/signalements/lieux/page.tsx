import { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { PageHeader } from "@/components/page-header";
import { NewPlaceForm, PlaceList } from "@/components/reports/place-manager";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { api, canEdit } from "@/lib/api";

export const metadata: Metadata = { title: "QR codes et affiches" };

/**
 * Places with a QR code (US-20): administrators manage them, members print
 * the posters, readers have nothing to do here (checked by the API too).
 */
async function PlacesContent() {
    const user = await api.getCurrentUser();
    if (!canEdit(user.role)) redirect("/signalements");
    const places = await api.getReportingPlaces();
    const isAdmin = user.role === "admin";

    return (
        <>
            <PageHeader
                title="QR codes et affiches"
                description={
                    isAdmin
                        ? "Créez un QR code par lieu, imprimez l'affiche et collez-la sur place. Un code perdu ou mal utilisé se désactive ici."
                        : "Imprimez l'affiche d'un lieu et collez-la sur place. Seul un administrateur crée ou désactive un QR code."
                }
            />
            <div className="flex flex-col gap-6">
                {isAdmin && (
                    <Card>
                        <CardContent>
                            <NewPlaceForm />
                        </CardContent>
                    </Card>
                )}
                <section
                    aria-labelledby="places-title"
                    className="flex flex-col gap-3"
                >
                    <h2 id="places-title" className="text-lg font-semibold">
                        Lieux ({places.length})
                    </h2>
                    {places.length === 0 ? (
                        <p className="text-ink-muted">
                            Aucun lieu pour le moment.
                        </p>
                    ) : (
                        <PlaceList places={places} canManage={isAdmin} />
                    )}
                </section>
            </div>
        </>
    );
}

export default function PlacesPage() {
    return (
        <Suspense
            fallback={
                <div className="flex flex-col gap-6" aria-busy="true">
                    <span className="sr-only">Chargement…</span>
                    <Skeleton className="h-10 w-1/3" />
                    <Skeleton className="h-32 rounded-lg" />
                </div>
            }
        >
            <PlacesContent />
        </Suspense>
    );
}
