"use client";

import { useId, useState } from "react";

import { Button } from "@/components/ui/button";
import { NativeSelect } from "@/components/ui/native-select";
import { DOMAIN_KEYS, DOMAINS, isDomainKey } from "@/lib/domains";
import { FolderZipIcon } from "@hugeicons/core-free-icons";
import { Icon } from "@/components/ui/icon";

/** The address of the ZIP: the whole organization, or one pillar. */
export function auditDossierHref(domain: string): string {
    return isDomainKey(domain)
        ? `/audit-dossier?${new URLSearchParams({ domain })}`
        : "/audit-dossier";
}

/**
 * "Prêt pour le contrôle" (US-19): a ZIP to give to an auditor, with a PDF
 * summary and the files of the documents. A plain download link: the page
 * stays open. Shown to administrators and members only.
 */
export function AuditDossier() {
    const [domain, setDomain] = useState("");
    const id = useId();

    return (
        <div className="flex flex-col gap-4">
            <p className="text-ink-muted">
                Un dossier à remettre à un auditeur ou à un inspecteur : une
                synthèse PDF (score du dernier diagnostic, actions,
                justificatifs) et les fichiers des justificatifs, rangés par
                domaine. Chaque fichier est noté comme téléchargé par vous.
            </p>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
                <div className="flex min-w-0 flex-col gap-1.5 sm:w-64">
                    <label htmlFor={id} className="text-base font-medium">
                        Domaine du dossier
                    </label>
                    <NativeSelect
                        id={id}
                        value={domain}
                        onChange={(event) => setDomain(event.target.value)}
                    >
                        <option value="">Tous les domaines</option>
                        {DOMAIN_KEYS.map((key) => (
                            <option key={key} value={key}>
                                {DOMAINS[key].label}
                            </option>
                        ))}
                    </NativeSelect>
                </div>
                <Button asChild>
                    <a href={auditDossierHref(domain)} download>
                        <Icon icon={FolderZipIcon} aria-hidden="true" />
                        Télécharger le dossier (ZIP)
                    </a>
                </Button>
            </div>
        </div>
    );
}
