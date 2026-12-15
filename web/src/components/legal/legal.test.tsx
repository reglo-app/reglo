import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import CharterPage from "@/app/(legal)/charte-utilisation/page";
import PrivacyPage from "@/app/(legal)/confidentialite/page";
import LegalNoticePage from "@/app/(legal)/mentions-legales/page";
import { LegalLinks } from "./legal-links";

describe("LegalLinks", () => {
    it("links the three pages and marks the current one", () => {
        render(<LegalLinks current="/confidentialite" />);

        const nav = screen.getByRole("navigation", { name: "Liens légaux" });
        const links = within(nav).getAllByRole("link");
        expect(links.map((link) => link.getAttribute("href"))).toEqual([
            "/mentions-legales",
            "/confidentialite",
            "/charte-utilisation",
        ]);
        expect(
            within(nav).getByRole("link", { name: "Confidentialité" }),
        ).toHaveAttribute("aria-current", "page");
        expect(
            within(nav).getByRole("link", { name: "Mentions légales" }),
        ).not.toHaveAttribute("aria-current");
    });
});

describe("legal pages", () => {
    it.each([
        [LegalNoticePage, "Mentions légales"],
        [PrivacyPage, "Politique de confidentialité"],
        [CharterPage, "Charte d'utilisation"],
    ])("say they are provisional and fictive", (Page, title) => {
        render(<Page />);

        expect(
            screen.getByRole("heading", { level: 1, name: title }),
        ).toBeInTheDocument();
        expect(screen.getByText(/Version provisoire du/)).toHaveTextContent(
            "Réglo est une entreprise fictive",
        );
    });

    it("show what the team still has to give", () => {
        render(<PrivacyPage />);

        expect(
            screen.getByText(/À compléter : service d'envoi des e-mails/),
        ).toBeInTheDocument();
    });

    it("name the hosting provider and where the data is", () => {
        render(<LegalNoticePage />);

        expect(
            screen.getByText(/Amazon Web Services EMEA SARL/),
        ).toHaveTextContent("L-1855 Luxembourg");
        expect(screen.getByText(/situés en France/)).toHaveTextContent(
            "région AWS Europe (Paris)",
        );
        expect(
            screen.getByRole("link", { name: "01 77 62 30 03" }),
        ).toHaveAttribute("href", "tel:+33177623003");
    });

    it("lead to the self-service export and erasure", () => {
        render(<PrivacyPage />);

        expect(
            screen.getByRole("link", { name: "Mon profil" }),
        ).toHaveAttribute("href", "/settings");
        expect(
            screen.getByRole("link", { name: "contact@reglo.site" }),
        ).toHaveAttribute("href", "mailto:contact@reglo.site");
        // The table of processings has a text name for screen readers.
        expect(
            screen.getByRole("table", { name: /Données traitées/ }),
        ).toBeInTheDocument();
    });
});
