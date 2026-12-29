import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import PrivacyPage from "@/app/(legal)/confidentialite/page";

import { sectionId } from "./legal-layout";

describe("legal page navigation", () => {
    it("shows the three pages as tabs and marks the current one", () => {
        render(<PrivacyPage />);

        const tabs = screen.getByRole("navigation", {
            name: "Informations légales",
        });
        expect(within(tabs).getAllByRole("link")).toHaveLength(3);
        expect(
            within(tabs).getByRole("link", { name: "Confidentialité" }),
        ).toHaveAttribute("aria-current", "page");
    });

    it("lists every section, linked to its anchor", () => {
        render(<PrivacyPage />);

        // One table of contents folded for phones, one on the left
        const [, wide] = screen.getAllByRole("navigation", {
            name: "Sommaire",
        });
        const links = within(wide).getAllByRole("link");
        const sections = screen.getAllByRole("heading", { level: 2 });
        expect(links.map((link) => link.textContent)).toEqual(
            sections.map((heading) => heading.textContent),
        );
        for (const link of links) {
            const id = link.getAttribute("href")!.slice(1);
            expect(document.getElementById(id)?.tagName).toBe("SECTION");
        }
    });

    it("marks the section picked as the current one", async () => {
        render(<PrivacyPage />);
        const [, wide] = screen.getAllByRole("navigation", {
            name: "Sommaire",
        });

        await userEvent.click(
            within(wide).getByRole("link", { name: "Vos droits" }),
        );

        expect(
            within(wide).getByRole("link", { name: "Vos droits" }),
        ).toHaveAttribute("aria-current", "location");
    });

    it("builds readable anchors", () => {
        expect(sectionId("Qui y a accès ?")).toBe("qui-y-a-acces");
        expect(sectionId("Cookies et stockage dans le navigateur")).toBe(
            "cookies-et-stockage-dans-le-navigateur",
        );
    });
});
