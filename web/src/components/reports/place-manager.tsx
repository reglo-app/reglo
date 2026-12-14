"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";

import { ConfirmDelete } from "@/components/reports/report-list";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Icon } from "@/components/ui/icon";
import { Input } from "@/components/ui/input";
import type { ReportingPlace } from "@/lib/api/types";
import {
    createPlace,
    deletePlace,
    setPlaceActive,
} from "@/lib/reports/actions";
import { PLACE_NAME_MAX } from "@/lib/reports/labels";
import { PlusSignIcon, PrinterIcon } from "@hugeicons/core-free-icons";

/** Adds a place: its QR code is ready at once. Administrators only. */
export function NewPlaceForm({
    create = createPlace,
}: {
    /** Injected in tests; the server action by default. */
    create?: typeof createPlace;
}) {
    const [name, setName] = useState("");
    const [error, setError] = useState<string | null>(null);
    const [isPending, startTransition] = useTransition();

    return (
        <form
            noValidate
            className="flex flex-col gap-1.5"
            onSubmit={(event) => {
                event.preventDefault();
                setError(null);
                startTransition(async () => {
                    const result = await create(name);
                    if ("error" in result) {
                        setError(result.error);
                    } else {
                        toast.success(`« ${name.trim()} » a son QR code.`);
                        setName("");
                    }
                });
            }}
        >
            <label htmlFor="place-name" className="text-base font-medium">
                Nom du lieu
            </label>
            <div className="flex flex-col gap-3 sm:flex-row">
                <Input
                    id="place-name"
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    maxLength={PLACE_NAME_MAX}
                    autoComplete="off"
                    aria-invalid={error ? true : undefined}
                    aria-describedby={
                        error ? "place-name-error" : "place-name-hint"
                    }
                    className="sm:max-w-sm"
                />
                <Button type="submit" loading={isPending}>
                    <Icon icon={PlusSignIcon} aria-hidden="true" />
                    {isPending ? "Création…" : "Créer le QR code"}
                </Button>
            </div>
            {error ? (
                <p
                    id="place-name-error"
                    role="alert"
                    className="text-sm font-medium text-danger-700"
                >
                    {error}
                </p>
            ) : (
                <p id="place-name-hint" className="text-sm text-ink-muted">
                    Un lieu que tout le monde reconnaît, par exemple « Atelier A
                    » ou « Quai de chargement ».
                </p>
            )}
        </form>
    );
}

export function PlaceList({
    places,
    canManage,
}: {
    places: ReportingPlace[];
    canManage: boolean;
}) {
    return (
        <ul className="flex flex-col gap-3">
            {places.map((place) => (
                <li key={place.id}>
                    <PlaceRow place={place} canManage={canManage} />
                </li>
            ))}
        </ul>
    );
}

function PlaceRow({
    place,
    canManage,
}: {
    place: ReportingPlace;
    canManage: boolean;
}) {
    const [isPending, startTransition] = useTransition();

    return (
        <Card>
            <CardContent className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex min-w-0 flex-wrap items-center gap-3">
                    <h3 className="text-base font-semibold wrap-break-word">
                        {place.name}
                    </h3>
                    <Badge variant={place.active ? "success" : "outline"}>
                        {place.active ? "Actif" : "Désactivé"}
                    </Badge>
                </div>
                <div className="flex flex-wrap gap-2">
                    {place.active && (
                        <Button asChild variant="outline">
                            <a
                                href={`/reporting-posters/${place.id}`}
                                aria-label={`Télécharger l'affiche de ${place.name} (PDF)`}
                            >
                                <Icon icon={PrinterIcon} aria-hidden="true" />
                                Affiche (PDF)
                            </a>
                        </Button>
                    )}
                    {canManage && (
                        <>
                            <Button
                                variant="outline"
                                loading={isPending}
                                aria-label={`${place.active ? "Désactiver" : "Réactiver"} le QR code de ${place.name}`}
                                onClick={() =>
                                    startTransition(async () => {
                                        const result = await setPlaceActive(
                                            place.id,
                                            !place.active,
                                        );
                                        if ("error" in result) {
                                            toast.error(result.error);
                                        } else {
                                            toast.success(
                                                place.active
                                                    ? "Le QR code ne fonctionne plus."
                                                    : "Le QR code fonctionne de nouveau.",
                                            );
                                        }
                                    })
                                }
                            >
                                {place.active ? "Désactiver" : "Réactiver"}
                            </Button>
                            <ConfirmDelete
                                title={`Supprimer « ${place.name} » ?`}
                                description="Les affiches déjà imprimées ne fonctionneront plus. Les signalements reçus sont gardés."
                                triggerLabel={`Supprimer ${place.name}`}
                                remove={() => deletePlace(place.id)}
                                done="Le lieu est supprimé."
                            />
                        </>
                    )}
                </div>
            </CardContent>
        </Card>
    );
}
