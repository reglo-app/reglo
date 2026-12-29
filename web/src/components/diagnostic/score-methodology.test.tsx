import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { mockDiagnosticResult, mockQuestionnaire } from "@/lib/api/mocks";

import { ScoreMethodology } from "./score-methodology";

describe("ScoreMethodology", () => {
    it("explains each part of the method under its own heading", () => {
        render(
            <ScoreMethodology
                questionnaire={mockQuestionnaire}
                result={mockDiagnosticResult}
            />,
        );

        const headings = screen
            .getAllByRole("heading", { level: 2 })
            .map((heading) => heading.textContent);
        expect(headings).toEqual([
            "En résumé",
            "Les quatre domaines QHSE",
            "La note de chaque réponse",
            "La pondération",
            "Les justificatifs",
            "Les questions non répondues ou non concernées",
            "Le niveau de maturité",
            "Les actions prioritaires",
            "Ce que le score n'est pas",
            "Version utilisée",
        ]);
    });

    it("lists the themes of each domain from the questionnaire", () => {
        render(
            <ScoreMethodology
                questionnaire={mockQuestionnaire}
                result={mockDiagnosticResult}
            />,
        );

        const section = screen
            .getByRole("heading", { name: "Les quatre domaines QHSE" })
            .closest("section") as HTMLElement;
        for (const pillar of mockQuestionnaire.pillars) {
            for (const theme of pillar.themes) {
                expect(
                    within(section).getByText(theme.label),
                ).toBeInTheDocument();
            }
        }
    });

    it("gives the maturity levels and the grades as tables", () => {
        render(
            <ScoreMethodology
                questionnaire={mockQuestionnaire}
                result={mockDiagnosticResult}
            />,
        );

        const maturity = screen.getByRole("table", {
            name: "Niveau de maturité selon le score global",
        });
        expect(within(maturity).getAllByRole("row")).toHaveLength(5);
        expect(maturity).toHaveTextContent("75 et plus");
        expect(maturity).toHaveTextContent("Exemplaire");
        expect(
            screen.getByRole("table", {
                name: "Note donnée à chaque type de réponse, sur 100",
            }),
        ).toHaveTextContent("100 / 50 / 0");
    });

    it("names the versions used for the latest diagnostic", () => {
        render(
            <ScoreMethodology
                questionnaire={mockQuestionnaire}
                result={mockDiagnosticResult}
            />,
        );

        const version = screen
            .getByRole("heading", { name: "Version utilisée" })
            .closest("section") as HTMLElement;
        expect(version).toHaveTextContent(
            `questionnaire ${mockDiagnosticResult.questionnaireVersion}`,
        );
        expect(version).toHaveTextContent("méthode de calcul 1.0.0");
        expect(version).toHaveTextContent("validé le 12 oct. 2026");
    });

    it("invites to start a diagnostic when none was submitted", () => {
        render(
            <ScoreMethodology
                questionnaire={mockQuestionnaire}
                result={null}
            />,
        );

        expect(screen.getByText(/Questionnaire en vigueur/)).toHaveTextContent(
            mockQuestionnaire.version,
        );
        expect(
            screen.getByRole("link", { name: "commencer le diagnostic" }),
        ).toHaveAttribute("href", "/diagnostic");
    });
});
