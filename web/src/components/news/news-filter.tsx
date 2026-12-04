"use client";

import { useId, useOptimistic, useTransition } from "react";
import { useRouter } from "next/navigation";

import { NativeSelect } from "@/components/ui/native-select";
import { DOMAIN_KEYS, DOMAINS, type DomainKey } from "@/lib/domains";
import { newsFiltersQuery } from "@/lib/news/filters";

/**
 * Pillar filter of the regulatory watch, kept in the URL. A new filter goes
 * back to the first page. The number of texts is read by screen readers.
 */
export function NewsFilter({
    domain,
    total,
}: {
    domain: DomainKey | undefined;
    total: number;
}) {
    const router = useRouter();
    const [, startTransition] = useTransition();
    const [current, setCurrent] = useOptimistic(domain);
    const id = useId();

    function change(value: string) {
        const next = DOMAIN_KEYS.find((key) => key === value);
        startTransition(() => {
            setCurrent(next);
            router.replace(`/news${newsFiltersQuery({ domain: next })}`, {
                scroll: false,
            });
        });
    }

    return (
        <div className="flex flex-col gap-3">
            <div className="flex max-w-xs flex-col gap-1.5">
                <label htmlFor={id} className="text-sm font-medium">
                    Domaine
                </label>
                <NativeSelect
                    id={id}
                    value={current ?? ""}
                    onChange={(event) => change(event.target.value)}
                >
                    <option value="">Tous</option>
                    {DOMAIN_KEYS.map((key) => (
                        <option key={key} value={key}>
                            {DOMAINS[key].label}
                        </option>
                    ))}
                </NativeSelect>
            </div>
            <p role="status" className="text-sm text-ink-muted">
                {total === 0
                    ? "Aucun texte"
                    : `${total} texte${total > 1 ? "s" : ""} officiel${total > 1 ? "s" : ""}`}
            </p>
        </div>
    );
}
