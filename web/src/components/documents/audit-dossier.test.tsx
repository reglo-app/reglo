import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { AuditDossier, auditDossierHref } from "./audit-dossier";

describe("AuditDossier", () => {
    it("downloads the dossier of the whole organization by default", () => {
        render(<AuditDossier />);

        const link = screen.getByRole("link", {
            name: "Télécharger le dossier (ZIP)",
        });
        expect(link).toHaveAttribute("href", "/audit-dossier");
        expect(link).toHaveAttribute("download");
    });

    it("downloads the dossier of the chosen pillar", async () => {
        render(<AuditDossier />);

        await userEvent.selectOptions(
            screen.getByLabelText("Domaine du dossier"),
            "safety",
        );

        expect(
            screen.getByRole("link", { name: "Télécharger le dossier (ZIP)" }),
        ).toHaveAttribute("href", "/audit-dossier?domain=safety");
    });

    it("builds the address of the dossier", () => {
        expect(auditDossierHref("")).toBe("/audit-dossier");
        expect(auditDossierHref("quality")).toBe(
            "/audit-dossier?domain=quality",
        );
        expect(auditDossierHref("javascript:alert(1)")).toBe("/audit-dossier");
    });
});
