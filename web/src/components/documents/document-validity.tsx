"use client";

import { useId, useState, useTransition } from "react";
import { toast } from "sonner";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { updateDocumentValidity } from "@/lib/documents/actions";
import { validityLabel, validityStatus } from "@/lib/documents/validity";
import { AlertCircleIcon, Calendar03Icon } from "@hugeicons/core-free-icons";
import { Icon } from "@/components/ui/icon";

const BADGE_VARIANTS = {
    expired: "destructive",
    to_renew: "warning",
    valid: "secondary",
} as const;

/** "Expiré le …" in red, "Expire le …" in yellow within 60 days (US-18). */
export function ValidityBadge({
    validUntil,
    today,
}: {
    validUntil: string | null;
    today: string;
}) {
    const status = validityStatus(validUntil, today);
    if (validUntil === null || status === null) return null;
    return (
        <Badge variant={BADGE_VARIANTS[status]}>
            {validityLabel(validUntil, today)}
        </Badge>
    );
}

/**
 * Sets or removes the last valid day of a document: its author or an
 * administrator (checked again by the API).
 */
export function ValidityButton({
    documentId,
    name,
    validUntil,
    save = updateDocumentValidity,
}: {
    documentId: string;
    name: string;
    validUntil: string | null;
    /** Injected in tests; the server action by default. */
    save?: typeof updateDocumentValidity;
}) {
    const [open, setOpen] = useState(false);
    const [value, setValue] = useState(validUntil ?? "");
    const [error, setError] = useState<string | null>(null);
    const [isPending, startTransition] = useTransition();
    const inputId = useId();

    function submit(next: string | null) {
        setError(null);
        startTransition(async () => {
            const result = await save(documentId, next);
            if ("error" in result) {
                setError(result.error);
                return;
            }
            setOpen(false);
            toast.success(
                next === null
                    ? `« ${name} » n'a plus de date de validité.`
                    : `Date de validité de « ${name} » enregistrée.`,
            );
        });
    }

    return (
        <Dialog
            open={open}
            onOpenChange={(next) => {
                setOpen(next);
                if (next) {
                    setValue(validUntil ?? "");
                    setError(null);
                }
            }}
        >
            <DialogTrigger asChild>
                <Button
                    variant="outline"
                    size="row"
                    aria-label={`Date de validité de ${name}`}
                >
                    <Icon icon={Calendar03Icon} aria-hidden="true" />
                    Validité
                </Button>
            </DialogTrigger>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Date de validité</DialogTitle>
                    <DialogDescription>
                        Jusqu&apos;à quand « {name} » est-il valable ? Il
                        apparaîtra dans les justificatifs à renouveler 60 jours
                        avant.
                    </DialogDescription>
                </DialogHeader>
                <form
                    className="flex flex-col gap-4"
                    onSubmit={(event) => {
                        event.preventDefault();
                        submit(value === "" ? null : value);
                    }}
                >
                    <div className="flex flex-col gap-1.5">
                        <label htmlFor={inputId} className="font-medium">
                            Valable jusqu&apos;au
                        </label>
                        <Input
                            id={inputId}
                            type="date"
                            value={value}
                            onChange={(event) => setValue(event.target.value)}
                        />
                    </div>
                    {error && (
                        <Alert variant="destructive">
                            <Icon icon={AlertCircleIcon} aria-hidden="true" />
                            <AlertDescription>{error}</AlertDescription>
                        </Alert>
                    )}
                    <DialogFooter>
                        {validUntil !== null && (
                            <Button
                                type="button"
                                variant="outline"
                                disabled={isPending}
                                onClick={() => submit(null)}
                            >
                                Sans date de validité
                            </Button>
                        )}
                        <Button type="submit" disabled={isPending}>
                            Enregistrer
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
