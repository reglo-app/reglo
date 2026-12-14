"use client";

import { useEffect, useRef, useState } from "react";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Input } from "@/components/ui/input";
import { REPORT_KINDS, type ReportKind } from "@/lib/api/types";
import {
    REPORT_CONTACT_MAX,
    REPORT_DESCRIPTION_MAX,
    REPORT_DESCRIPTION_MIN,
    REPORT_KIND_HINTS,
    REPORT_KIND_LABELS,
} from "@/lib/reports/labels";
import { sendReport, type ReportField } from "@/lib/reports/send";
import {
    AlertCircleIcon,
    Camera01Icon,
    CheckmarkCircle02Icon,
} from "@hugeicons/core-free-icons";

type Errors = Partial<Record<ReportField, string>>;

const ORDER: ReportField[] = ["kind", "description", "photo", "contact"];

/**
 * The report form of a QR code (US-20): filled on a phone, in a workshop, by
 * someone who may never have seen REGLO. Two required answers, big targets,
 * and nothing lost when the network fails.
 */
export function ReportForm({
    token,
    send = sendReport,
}: {
    token: string;
    /** Injected in tests. */
    send?: typeof sendReport;
}) {
    const [kind, setKind] = useState<ReportKind | "">("");
    const [description, setDescription] = useState("");
    const [contact, setContact] = useState("");
    const [photo, setPhoto] = useState<File | null>(null);
    const [errors, setErrors] = useState<Errors>({});
    const [error, setError] = useState<string | null>(null);
    const [isSending, setIsSending] = useState(false);
    const [isSent, setIsSent] = useState(false);
    const formRef = useRef<HTMLFormElement>(null);
    const sentRef = useRef<HTMLHeadingElement>(null);
    const photoRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        if (isSent) sentRef.current?.focus();
    }, [isSent]);

    function showErrors(next: Errors) {
        setErrors(next);
        const first = ORDER.find((name) => next[name]);
        if (first) {
            formRef.current
                ?.querySelector<HTMLElement>(`[name="${first}"]`)
                ?.focus();
        }
    }

    /** An error leaves as soon as its answer changes. */
    function corrected(name: ReportField) {
        if (errors[name]) setErrors({ ...errors, [name]: undefined });
    }

    async function submit(event: React.FormEvent) {
        event.preventDefault();
        if (isSending) return;

        const missing: Errors = {};
        if (!kind) missing.kind = "Choisissez ce que vous signalez.";
        if (description.trim().length < REPORT_DESCRIPTION_MIN) {
            missing.description =
                "Décrivez ce que vous avez vu en quelques mots.";
        }
        showErrors(missing);
        setError(null);
        if (Object.keys(missing).length > 0) return;

        setIsSending(true);
        const result = await send(token, { kind, description, contact, photo });
        setIsSending(false);

        if ("ok" in result) {
            setIsSent(true);
        } else {
            setError(result.error);
            showErrors(result.fields ?? {});
        }
    }

    if (isSent) {
        return (
            <div className="flex flex-col items-center gap-4 py-8 text-center">
                <Icon
                    icon={CheckmarkCircle02Icon}
                    aria-hidden="true"
                    className="size-14 text-green-700"
                />
                <h2
                    ref={sentRef}
                    tabIndex={-1}
                    className="text-xl font-semibold outline-none"
                >
                    Merci, votre signalement est envoyé
                </h2>
                <p className="text-ink-muted">
                    L&apos;équipe QHSE le reçoit maintenant. Si le danger est
                    toujours là, prévenez aussi les personnes autour de vous.
                </p>
                <Button
                    variant="outline"
                    onClick={() => {
                        setKind("");
                        setDescription("");
                        setPhoto(null);
                        setErrors({});
                        setIsSent(false);
                    }}
                >
                    Faire un autre signalement
                </Button>
            </div>
        );
    }

    const errorText = (name: ReportField) =>
        errors[name] && (
            <p
                id={`report-${name}-error`}
                className="flex items-start gap-1.5 text-sm font-medium text-danger-700"
            >
                <Icon
                    icon={AlertCircleIcon}
                    aria-hidden="true"
                    className="mt-0.5 size-4 shrink-0"
                />
                {errors[name]}
            </p>
        );
    const describedBy = (name: ReportField) =>
        [`report-${name}-hint`, errors[name] ? `report-${name}-error` : null]
            .filter(Boolean)
            .join(" ");

    return (
        <form
            ref={formRef}
            onSubmit={submit}
            noValidate
            className="flex flex-col gap-6"
        >
            {error && (
                <Alert variant="destructive">
                    <Icon icon={AlertCircleIcon} aria-hidden="true" />
                    <AlertDescription>{error}</AlertDescription>
                </Alert>
            )}

            <fieldset
                className="flex flex-col gap-2"
                aria-describedby={errors.kind ? "report-kind-error" : undefined}
            >
                <legend className="mb-2 text-base font-medium">
                    Que signalez-vous ?
                </legend>
                {REPORT_KINDS.map((key) => (
                    <label
                        key={key}
                        className="flex min-h-14 cursor-pointer items-center gap-3 rounded-md border border-border-strong px-4 py-2.5 has-checked:border-green-700 has-checked:bg-green-50 has-focus-visible:ring-4 has-focus-visible:ring-brand-green/20"
                    >
                        <input
                            type="radio"
                            name="kind"
                            value={key}
                            checked={kind === key}
                            onChange={() => {
                                setKind(key);
                                corrected("kind");
                            }}
                            className="size-5 shrink-0 accent-green-700"
                        />
                        <span>
                            <span className="block font-medium">
                                {REPORT_KIND_LABELS[key]}
                            </span>
                            <span className="block text-sm text-ink-muted">
                                {REPORT_KIND_HINTS[key]}
                            </span>
                        </span>
                    </label>
                ))}
                {errorText("kind")}
            </fieldset>

            <div className="flex flex-col gap-1.5">
                <label
                    htmlFor="report-description"
                    className="text-base font-medium"
                >
                    Qu&apos;avez-vous vu ?
                </label>
                <textarea
                    id="report-description"
                    name="description"
                    value={description}
                    onChange={(event) => {
                        setDescription(event.target.value);
                        corrected("description");
                    }}
                    maxLength={REPORT_DESCRIPTION_MAX}
                    rows={4}
                    required
                    aria-invalid={errors.description ? true : undefined}
                    aria-describedby={describedBy("description")}
                    className="min-h-28 w-full min-w-0 rounded-md border border-border-strong bg-white px-3 py-2 text-base text-ink shadow-xs focus-visible:border-green-600 focus-visible:ring-4 focus-visible:ring-brand-green/20 focus-visible:outline-none aria-invalid:border-danger"
                />
                <p
                    id="report-description-hint"
                    className="text-sm text-ink-muted"
                >
                    L&apos;endroit précis et le problème, sans nommer de
                    personne.
                </p>
                {errorText("description")}
            </div>

            <div className="flex flex-col items-start gap-1.5">
                <span id="report-photo-label" className="font-medium text-base">
                    Photo (facultatif)
                </span>
                {photo && <PhotoPreview file={photo} />}
                <div className="flex flex-wrap gap-2">
                    <Button
                        type="button"
                        variant="outline"
                        onClick={() => photoRef.current?.click()}
                        aria-describedby={describedBy("photo")}
                    >
                        <Icon icon={Camera01Icon} aria-hidden="true" />
                        {photo ? "Changer la photo" : "Ajouter une photo"}
                    </Button>
                    {photo && (
                        <Button
                            type="button"
                            variant="ghost"
                            onClick={() => {
                                setPhoto(null);
                                corrected("photo");
                            }}
                        >
                            Retirer la photo
                        </Button>
                    )}
                </div>
                <input
                    ref={photoRef}
                    type="file"
                    accept="image/*"
                    hidden
                    aria-label="Photo du problème"
                    onChange={(event) => {
                        const file = event.target.files?.[0];
                        // The same file can be chosen again
                        event.target.value = "";
                        if (file) {
                            setPhoto(file);
                            corrected("photo");
                        }
                    }}
                />
                <p id="report-photo-hint" className="text-sm text-ink-muted">
                    Montrez le problème, pas les personnes.
                </p>
                {errorText("photo")}
            </div>

            <div className="flex flex-col gap-1.5">
                <label
                    htmlFor="report-contact"
                    className="text-base font-medium"
                >
                    Votre nom ou contact (facultatif)
                </label>
                <Input
                    id="report-contact"
                    name="contact"
                    value={contact}
                    onChange={(event) => {
                        setContact(event.target.value);
                        corrected("contact");
                    }}
                    maxLength={REPORT_CONTACT_MAX}
                    autoComplete="off"
                    aria-invalid={errors.contact ? true : undefined}
                    aria-describedby={describedBy("contact")}
                />
                <p id="report-contact-hint" className="text-sm text-ink-muted">
                    Laissez vide pour rester anonyme. Sinon, il sert seulement à
                    vous recontacter à propos de ce signalement.
                </p>
                {errorText("contact")}
            </div>

            <Button type="submit" size="lg" loading={isSending}>
                {isSending ? "Envoi…" : "Envoyer le signalement"}
            </Button>
        </form>
    );
}

function PhotoPreview({ file }: { file: File }) {
    const [url, setUrl] = useState<string | null>(null);

    useEffect(() => {
        const created = URL.createObjectURL(file);
        // eslint-disable-next-line react-hooks/set-state-in-effect -- the address only lives as long as this preview
        setUrl(created);
        return () => URL.revokeObjectURL(created);
    }, [file]);

    return (
        url && (
            // eslint-disable-next-line @next/next/no-img-element -- local file, nothing to optimise
            <img
                src={url}
                alt="Aperçu de votre photo"
                className="max-h-56 rounded-md border border-border object-contain"
            />
        )
    );
}
