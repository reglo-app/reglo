"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { toast } from "sonner";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
    Dialog,
    DialogClose,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog";
import { Icon } from "@/components/ui/icon";
import { personName } from "@/lib/action-plan/labels";
import type { IncidentReport, ReportStatus } from "@/lib/api/types";
import { formatDate } from "@/lib/format";
import {
    deleteReport,
    dismissReport,
    reopenReport,
    type ReportActionResult,
} from "@/lib/reports/actions";
import {
    REPORT_KIND_LABELS,
    REPORT_REASON_MAX,
    REPORT_STATUS_LABELS,
} from "@/lib/reports/labels";
import {
    AlertCircleIcon,
    Delete02Icon,
    Location01Icon,
    PlusSignIcon,
} from "@hugeicons/core-free-icons";

const STATUS_VARIANTS: Record<ReportStatus, "warning" | "success" | "outline"> =
    { new: "warning", converted: "success", dismissed: "outline" };

/** Reports received through the QR codes, with the ways to handle them. */
export function ReportList({
    reports,
    canHandle,
    canDelete,
}: {
    reports: IncidentReport[];
    /** Administrators and members (same rule as the API). */
    canHandle: boolean;
    canDelete: boolean;
}) {
    return (
        <ul className="flex flex-col gap-4">
            {reports.map((report) => (
                <li key={report.id}>
                    <ReportCard
                        report={report}
                        canHandle={canHandle}
                        canDelete={canDelete}
                    />
                </li>
            ))}
        </ul>
    );
}

function ReportCard({
    report,
    canHandle,
    canDelete,
}: {
    report: IncidentReport;
    canHandle: boolean;
    canDelete: boolean;
}) {
    const [isPending, startTransition] = useTransition();
    const label = `${REPORT_KIND_LABELS[report.kind]}, ${report.placeName}`;

    return (
        <Card>
            <CardContent className="flex flex-col gap-4 text-base sm:flex-row">
                <div className="flex min-w-0 flex-1 flex-col gap-3">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
                        <h2 className="text-lg font-semibold">
                            {REPORT_KIND_LABELS[report.kind]}
                        </h2>
                        <Badge variant={STATUS_VARIANTS[report.status]}>
                            {REPORT_STATUS_LABELS[report.status]}
                        </Badge>
                    </div>
                    <p className="flex flex-wrap items-center gap-1.5 text-sm text-ink-muted">
                        <Icon
                            icon={Location01Icon}
                            aria-hidden="true"
                            className="size-4"
                        />
                        {report.placeName} · reçu le{" "}
                        {formatDate(report.createdAt)}
                    </p>
                    <p className="whitespace-pre-line wrap-break-word">
                        {report.description}
                    </p>
                    {report.contact && (
                        <p className="text-sm wrap-break-word">
                            <span className="text-ink-muted">Contact : </span>
                            {report.contact}
                        </p>
                    )}
                    <Outcome report={report} />

                    <div className="flex flex-wrap gap-3">
                        {canHandle && report.status === "new" && (
                            <>
                                <Button asChild>
                                    <Link
                                        href={`/actions/nouvelle?signalement=${report.id}`}
                                        aria-label={`Créer une action : ${label}`}
                                    >
                                        <Icon
                                            icon={PlusSignIcon}
                                            aria-hidden="true"
                                        />
                                        Créer une action
                                    </Link>
                                </Button>
                                <DismissButton id={report.id} label={label} />
                            </>
                        )}
                        {canHandle && report.status === "dismissed" && (
                            <Button
                                variant="outline"
                                loading={isPending}
                                aria-label={`Rouvrir : ${label}`}
                                onClick={() =>
                                    startTransition(async () => {
                                        const result = await reopenReport(
                                            report.id,
                                        );
                                        if ("error" in result) {
                                            toast.error(result.error);
                                        } else {
                                            toast.success(
                                                "Le signalement est de nouveau à traiter.",
                                            );
                                        }
                                    })
                                }
                            >
                                Rouvrir
                            </Button>
                        )}
                        {canDelete && (
                            <DeleteButton id={report.id} label={label} />
                        )}
                    </div>
                </div>
                {report.hasPhoto && (
                    <ReportPhoto
                        id={report.id}
                        label={label}
                        className="sm:w-56"
                    />
                )}
            </CardContent>
        </Card>
    );
}

/** The photo, opened full size in a new tab. */
export function ReportPhoto({
    id,
    label,
    className = "",
}: {
    id: string;
    label: string;
    className?: string;
}) {
    return (
        <a
            href={`/report-photos/${id}`}
            target="_blank"
            rel="noopener noreferrer"
            className={`block shrink-0 self-start overflow-hidden rounded-md ${className}`}
        >
            {/* eslint-disable-next-line @next/next/no-img-element -- private photo, never cached by the image optimiser */}
            <img
                src={`/report-photos/${id}`}
                alt={`Photo du signalement (${label}), ouvrir en grand dans un nouvel onglet`}
                loading="lazy"
                className="max-h-56 w-full bg-surface-subtle object-contain"
            />
        </a>
    );
}

function Outcome({ report }: { report: IncidentReport }) {
    if (report.status === "new" || report.handledAt === null) return null;
    const by = report.handledBy
        ? personName(report.handledBy)
        : "un ancien membre";

    return (
        <div className="rounded-md bg-surface-subtle px-3 py-2 text-sm">
            {report.status === "dismissed" ? (
                <p className="wrap-break-word">
                    Classé le {formatDate(report.handledAt)} par {by} :{" "}
                    {report.dismissReason}
                </p>
            ) : (
                <p>
                    Traité le {formatDate(report.handledAt)} par {by}.{" "}
                    {report.action ? (
                        <Link
                            href={`/actions/${report.action.id}`}
                            className="font-medium text-green-700 underline underline-offset-2"
                        >
                            Voir l&apos;action : {report.action.title}
                        </Link>
                    ) : (
                        "L'action a été supprimée depuis."
                    )}
                </p>
            )}
        </div>
    );
}

export function DismissButton({
    id,
    label,
    dismiss = dismissReport,
}: {
    id: string;
    label: string;
    /** Injected in tests; the server action by default. */
    dismiss?: typeof dismissReport;
}) {
    const [reason, setReason] = useState("");
    const [error, setError] = useState<string | null>(null);
    const [isPending, startTransition] = useTransition();

    return (
        <Dialog onOpenChange={() => setError(null)}>
            <DialogTrigger asChild>
                <Button
                    variant="outline"
                    aria-label={`Classer sans suite : ${label}`}
                >
                    Classer sans suite
                </Button>
            </DialogTrigger>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>
                        Classer ce signalement sans suite ?
                    </DialogTitle>
                    <DialogDescription>
                        Aucune action ne sera créée. Vous pourrez le rouvrir.
                    </DialogDescription>
                </DialogHeader>
                <form
                    className="flex flex-col gap-4"
                    onSubmit={(event) => {
                        event.preventDefault();
                        setError(null);
                        startTransition(async () => {
                            const result = await dismiss(id, reason);
                            if ("error" in result) setError(result.error);
                            else toast.success("Le signalement est classé.");
                        });
                    }}
                >
                    <div className="flex flex-col gap-1.5">
                        <label
                            htmlFor={`dismiss-${id}`}
                            className="text-base font-medium"
                        >
                            Motif
                        </label>
                        <textarea
                            id={`dismiss-${id}`}
                            value={reason}
                            onChange={(event) => setReason(event.target.value)}
                            maxLength={REPORT_REASON_MAX}
                            rows={3}
                            aria-describedby={`dismiss-${id}-hint`}
                            className="w-full rounded-md border border-border-strong bg-white px-3 py-2 text-base text-ink focus-visible:border-green-600 focus-visible:ring-4 focus-visible:ring-brand-green/20 focus-visible:outline-none"
                        />
                        <p
                            id={`dismiss-${id}-hint`}
                            className="text-sm text-ink-muted"
                        >
                            Visible par toute l&apos;organisation, par exemple «
                            déjà réparé ».
                        </p>
                    </div>
                    {error && <ErrorAlert message={error} />}
                    <DialogFooter>
                        <DialogClose asChild>
                            <Button type="button" variant="outline">
                                Annuler
                            </Button>
                        </DialogClose>
                        <Button type="submit" loading={isPending}>
                            {isPending ? "Enregistrement…" : "Classer"}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}

function DeleteButton({ id, label }: { id: string; label: string }) {
    return (
        <ConfirmDelete
            title="Supprimer ce signalement ?"
            description="Le signalement et sa photo seront supprimés définitivement. L'action créée, s'il y en a une, est gardée."
            triggerLabel={`Supprimer : ${label}`}
            remove={() => deleteReport(id)}
            done="Le signalement est supprimé."
        />
    );
}

/** "Supprimer", confirmed in a dialog. */
export function ConfirmDelete({
    title,
    description,
    triggerLabel,
    remove,
    done,
}: {
    title: string;
    description: string;
    triggerLabel: string;
    remove: () => Promise<ReportActionResult>;
    done: string;
}) {
    const [open, setOpen] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [isPending, startTransition] = useTransition();

    return (
        <Dialog
            open={open}
            onOpenChange={(next) => {
                setError(null);
                setOpen(next);
            }}
        >
            <DialogTrigger asChild>
                <Button variant="destructive-outline" aria-label={triggerLabel}>
                    <Icon icon={Delete02Icon} aria-hidden="true" />
                    Supprimer
                </Button>
            </DialogTrigger>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>{title}</DialogTitle>
                    <DialogDescription>{description}</DialogDescription>
                </DialogHeader>
                {error && <ErrorAlert message={error} />}
                <DialogFooter>
                    <DialogClose asChild>
                        <Button variant="outline" disabled={isPending}>
                            Annuler
                        </Button>
                    </DialogClose>
                    <Button
                        variant="destructive"
                        loading={isPending}
                        onClick={() =>
                            startTransition(async () => {
                                const result = await remove();
                                if ("error" in result) {
                                    setError(result.error);
                                } else {
                                    toast.success(done);
                                    setOpen(false);
                                }
                            })
                        }
                    >
                        {isPending ? "Suppression…" : "Supprimer"}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}

function ErrorAlert({ message }: { message: string }) {
    return (
        <Alert variant="destructive">
            <Icon icon={AlertCircleIcon} aria-hidden="true" />
            <AlertDescription>{message}</AlertDescription>
        </Alert>
    );
}
