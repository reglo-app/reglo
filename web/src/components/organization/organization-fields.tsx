"use client";

import { AlertCircleIcon, Tick02Icon } from "@hugeicons/core-free-icons";

import { Icon } from "@/components/ui/icon";
import { Input } from "@/components/ui/input";
import type { Organization } from "@/lib/api/types";
import {
    HEADCOUNT_OPTIONS,
    SECTOR_OPTIONS,
    SITE_COUNT_OPTIONS,
} from "@/lib/onboarding/steps";
import type {
    OrganizationField,
    OrganizationFormState,
} from "@/lib/organization/profile";
import { cn } from "@/lib/utils";

/** Keyboard focus of a choice whose native radio is visually hidden. */
const CHOICE_FOCUS =
    "has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-focus-ring";

/**
 * Name, sector, headcount and number of sites, for the onboarding and the
 * settings. Choices are native radio buttons grouped in fieldsets; a selected
 * one is shown by its border, fill and a check, never by the colour alone.
 */
export function OrganizationFields({
    organization,
    state,
}: {
    organization: Organization;
    state: OrganizationFormState;
}) {
    // After a refusal, the form shows what was sent (React resets it).
    const value = (field: OrganizationField) =>
        state.values?.[field] ?? organization[field] ?? "";

    function errorOf(field: OrganizationField) {
        return state.fields?.[field];
    }

    return (
        <>
            <div className="flex flex-col gap-1.5">
                <label htmlFor="name" className="font-medium">
                    Nom de l&apos;organisation
                </label>
                <Input
                    id="name"
                    name="name"
                    defaultValue={value("name")}
                    autoComplete="organization"
                    required
                    maxLength={180}
                    aria-invalid={errorOf("name") ? true : undefined}
                    aria-describedby={
                        errorOf("name") ? "name-error" : undefined
                    }
                />
                <FieldError id="name-error" message={errorOf("name")} />
            </div>

            <Choices
                name="sector"
                legend="Secteur d'activité"
                error={errorOf("sector")}
                className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-3"
            >
                {SECTOR_OPTIONS.map((option) => (
                    <label
                        key={option.value}
                        className={cn(
                            "group relative flex h-21 flex-col items-center justify-center gap-2 rounded-lg border border-border-strong bg-white px-3 text-center text-sm leading-4.5 font-medium text-ink transition-colors hover:bg-green-50 has-checked:border-green-700 has-checked:bg-green-50 has-checked:font-semibold has-checked:ring-1 has-checked:ring-green-700 sm:h-24",
                            CHOICE_FOCUS,
                        )}
                    >
                        <input
                            type="radio"
                            name="sector"
                            value={option.value}
                            defaultChecked={value("sector") === option.value}
                            className="sr-only"
                        />
                        <Icon icon={option.icon} className="size-6" />
                        {option.label}
                        <span className="absolute top-1.5 right-1.5 hidden size-5 items-center justify-center rounded-full bg-green-700 text-white group-has-checked:flex">
                            <Icon
                                icon={Tick02Icon}
                                className="size-3"
                                strokeWidth={3}
                            />
                        </span>
                    </label>
                ))}
            </Choices>

            <Choices
                name="headcount"
                legend="Effectif"
                hint="Nombre de salariés, tous sites confondus."
                error={errorOf("headcount")}
                className="flex flex-wrap gap-2"
            >
                {HEADCOUNT_OPTIONS.map((option) => (
                    <Chip
                        key={option.value}
                        name="headcount"
                        value={option.value}
                        label={option.label}
                        checked={value("headcount") === option.value}
                    />
                ))}
            </Choices>

            <Choices
                name="siteCount"
                legend="Nombre de sites"
                error={errorOf("siteCount")}
                className="flex flex-wrap gap-2"
            >
                {SITE_COUNT_OPTIONS.map((option) => (
                    <Chip
                        key={option.value}
                        name="siteCount"
                        value={option.value}
                        label={option.label}
                        checked={value("siteCount") === option.value}
                    />
                ))}
            </Choices>
        </>
    );
}

function Choices({
    name,
    legend,
    hint,
    error,
    className,
    children,
}: {
    name: OrganizationField;
    legend: string;
    hint?: string;
    error?: string;
    className?: string;
    children: React.ReactNode;
}) {
    const describedBy = [hint && `${name}-hint`, error && `${name}-error`]
        .filter(Boolean)
        .join(" ");

    return (
        <fieldset
            aria-describedby={describedBy || undefined}
            aria-invalid={error ? true : undefined}
            className="flex flex-col gap-2.5"
        >
            <legend className="mb-2.5 font-medium">
                {legend}
                {hint && (
                    <span
                        id={`${name}-hint`}
                        className="mt-0.5 block text-sm font-normal text-ink-muted"
                    >
                        {hint}
                    </span>
                )}
            </legend>
            <div className={className}>{children}</div>
            <FieldError id={`${name}-error`} message={error} />
        </fieldset>
    );
}

/** Short choice: radio shown as a pill, filled with the brand gradient. */
function Chip({
    name,
    value,
    label,
    checked,
}: {
    name: string;
    value: string;
    label: string;
    checked: boolean;
}) {
    return (
        <label
            className={cn(
                "group flex h-10 items-center justify-center gap-1.5 rounded-full border border-border-strong bg-white px-4 text-[0.9375rem] font-medium text-ink transition-colors hover:bg-green-50 has-checked:border-transparent has-checked:bg-brand-gradient has-checked:text-white has-checked:inset-ring-2 has-checked:inset-ring-white/25",
                CHOICE_FOCUS,
            )}
        >
            <input
                type="radio"
                name={name}
                value={value}
                defaultChecked={checked}
                className="sr-only"
            />
            <Icon
                icon={Tick02Icon}
                className="hidden size-4 group-has-checked:block"
            />
            {label}
        </label>
    );
}

function FieldError({ id, message }: { id: string; message?: string }) {
    if (!message) return null;
    return (
        <p id={id} className="flex items-center gap-1.5 text-sm text-danger">
            <Icon icon={AlertCircleIcon} className="size-4 shrink-0" />
            {message}
        </p>
    );
}
