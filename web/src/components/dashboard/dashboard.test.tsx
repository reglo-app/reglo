import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { ComingSoonCard } from "@/components/dashboard/block";
import {
    ActionCountsCard,
    AlertsCard,
    UpcomingActionsCard,
} from "@/components/dashboard/dashboard-lists";
import {
    DashboardTabs,
    DashboardViews,
} from "@/components/dashboard/dashboard-tabs";
import { TabsContent } from "@/components/ui/tabs";
import { parseDashboardView } from "@/lib/dashboard-views";
import {
    ScoreOverview,
    scoreLevel,
} from "@/components/dashboard/score-overview";
import { mockActionsOverview, mockDashboardSummary } from "@/lib/api/mocks";
import { NewsIcon } from "@hugeicons/core-free-icons";

const summary = mockDashboardSummary;
const today = summary.generatedAt;

describe("ScoreOverview", () => {
    it("shows the global score and links each domain to its page", () => {
        render(<ScoreOverview summary={summary} />);
        expect(screen.getByText("Score global")).toBeInTheDocument();
        expect(
            screen.getByRole("img", { name: "Score global : 64 sur 100" }),
        ).toBeInTheDocument();
        expect(screen.getByRole("link", { name: /Sécurité/ })).toHaveAttribute(
            "href",
            "/domains/safety",
        );
        expect(screen.getAllByRole("link")).toHaveLength(4);
        // No diagnostic date in this block.
        expect(screen.queryByText(/oct\. 2026/)).not.toBeInTheDocument();
    });

    it("says the trend in words, not only with colour", () => {
        render(<ScoreOverview summary={summary} />);
        const quality = screen.getByRole("link", { name: /Qualité/ });
        expect(quality).toHaveTextContent(
            "+7 points depuis le diagnostic précédent",
        );
        expect(
            screen.getByRole("link", { name: /Sécurité/ }),
        ).toHaveTextContent("Premier diagnostic");
    });

    it("gives the global score a level in words and its trend", () => {
        render(<ScoreOverview summary={summary} />);
        const hero = screen
            .getByRole("heading", { name: "Score QHSE" })
            .closest("[data-slot=card]");
        expect(hero).toHaveTextContent("Maîtrisé");
        expect(hero).toHaveTextContent(
            "+5 points depuis le diagnostic précédent",
        );
    });

    it("maps scores to the levels of the data service", () => {
        expect(scoreLevel(24)).toBe("Initial");
        expect(scoreLevel(25)).toBe("En structuration");
        expect(scoreLevel(50)).toBe("Maîtrisé");
        expect(scoreLevel(75)).toBe("Exemplaire");
    });

    it("asks for a first diagnostic when there is no score", () => {
        render(
            <ScoreOverview
                summary={{ ...summary, globalScore: null, domains: [] }}
            />,
        );
        expect(screen.getByRole("link", { name: "Commencer" })).toHaveAttribute(
            "href",
            "/diagnostic",
        );
    });
});

describe("ScoreOverview with a diagnostic in progress", () => {
    const noScore = { ...summary, globalScore: null, domains: [] };

    it("invites to go on with it", () => {
        render(<ScoreOverview summary={noScore} hasDraft />);

        expect(
            screen.getByRole("heading", {
                name: "Terminez votre premier diagnostic",
            }),
        ).toBeInTheDocument();
        expect(
            screen.getByRole("link", { name: "Poursuivre" }),
        ).toHaveAttribute("href", "/diagnostic");
        expect(
            screen.queryByRole("link", { name: "Commencer" }),
        ).not.toBeInTheDocument();
    });

    it("keeps showing the score of the previous diagnostic", () => {
        render(<ScoreOverview summary={summary} hasDraft />);

        expect(
            screen.getByRole("img", { name: "Score global : 64 sur 100" }),
        ).toBeInTheDocument();
    });
});

describe("ActionCountsCard", () => {
    it("links each number to the matching list", () => {
        render(<ActionCountsCard counts={mockActionsOverview.counts} />);

        expect(screen.getByRole("link", { name: "1 À faire" })).toHaveAttribute(
            "href",
            "/actions?status=todo",
        );
        expect(
            screen.getByRole("link", { name: "1 En retard" }),
        ).toHaveAttribute("href", "/actions?due=overdue");
        expect(
            screen.getByRole("link", { name: "1 Échéance proche" }),
        ).toHaveAttribute("href", "/actions?due=soon");
        expect(
            screen.getByRole("link", { name: "1 Terminées" }),
        ).toHaveAttribute("href", "/actions?status=done");
    });

    it("only colours the late actions when there are some", () => {
        const { rerender } = render(
            <ActionCountsCard counts={mockActionsOverview.counts} />,
        );
        const number = () =>
            screen.getByRole("link", { name: /En retard/ }).firstElementChild;
        expect(number()).toHaveClass("text-danger-700");

        rerender(
            <ActionCountsCard
                counts={{ ...mockActionsOverview.counts, overdue: 0 }}
            />,
        );
        expect(number()).not.toHaveClass("text-danger-700");
    });
});

describe("AlertsCard", () => {
    it("lists alerts with a due label and a domain", () => {
        render(<AlertsCard alerts={summary.alerts} today={today} />);
        const items = screen.getAllByRole("listitem");
        expect(items).toHaveLength(4);
        expect(items[0]).toHaveTextContent("Mettre à jour le DUERP");
        expect(items[0]).toHaveTextContent("En retard de 6 jours");
        expect(items[0]).toHaveTextContent("Sécurité");
    });

    it("never shows more than 5 alerts", () => {
        const many = Array.from({ length: 8 }, (_, i) => ({
            ...summary.alerts[0],
            id: `a${i}`,
        }));
        render(<AlertsCard alerts={many} today={today} />);
        expect(screen.getAllByRole("listitem")).toHaveLength(5);
    });

    it("has a reassuring empty state", () => {
        render(<AlertsCard alerts={[]} today={today} />);
        expect(screen.getByText("Rien d'urgent.")).toBeInTheDocument();
    });
});

describe("UpcomingActionsCard", () => {
    it("shows the on-time rate and the next actions", () => {
        render(
            <UpcomingActionsCard
                actions={summary.upcomingActions}
                onTimeRate={78}
                today={today}
            />,
        );
        expect(screen.getByText("78 % à l'heure")).toBeInTheDocument();
        const first = screen.getAllByRole("listitem")[0];
        expect(first).toHaveTextContent("Planifier l'audit interne ISO 9001");
        expect(first).toHaveTextContent("Qualité");
        expect(first).toHaveTextContent("Dans 4 jours");
    });
});

describe("ComingSoonCard", () => {
    it("says the block is not available instead of showing data", () => {
        render(
            <ComingSoonCard icon={NewsIcon} title="Veille réglementaire">
                Les dernières évolutions réglementaires.
            </ComingSoonCard>,
        );

        expect(
            screen.getByRole("heading", {
                level: 2,
                name: "Veille réglementaire",
            }),
        ).toBeInTheDocument();
        expect(screen.getByText("Bientôt disponible")).toBeVisible();
        expect(screen.queryByRole("link")).toBeNull();
    });
});

describe("DashboardTabs", () => {
    function renderViews() {
        return render(
            <DashboardViews initial="domaines">
                <DashboardTabs />
                <TabsContent value="ensemble">Panneau ensemble</TabsContent>
                <TabsContent value="domaines">Panneau domaines</TabsContent>
                <TabsContent value="historique">Panneau historique</TabsContent>
            </DashboardViews>,
        );
    }

    it("shows the view of the URL and marks its tab", () => {
        renderViews();
        const tabs = screen.getByRole("tablist", {
            name: "Vues du tableau de bord",
        });
        expect(within(tabs).getAllByRole("tab")).toHaveLength(3);
        expect(
            within(tabs).getByRole("tab", { name: "Par domaine" }),
        ).toHaveAttribute("aria-selected", "true");
        expect(screen.getByText("Panneau domaines")).toBeInTheDocument();
        expect(screen.queryByText("Panneau historique")).toBeNull();
    });

    it("switches without reloading and puts the view in the URL", async () => {
        const pushState = vi.spyOn(window.history, "pushState");
        renderViews();

        await userEvent.click(screen.getByRole("tab", { name: "Historique" }));
        expect(screen.getByText("Panneau historique")).toBeInTheDocument();
        expect(pushState).toHaveBeenLastCalledWith(
            null,
            "",
            "/dashboard?vue=historique",
        );

        await userEvent.click(
            screen.getByRole("tab", { name: "Vue d'ensemble" }),
        );
        expect(pushState).toHaveBeenLastCalledWith(null, "", "/dashboard");
        pushState.mockRestore();
    });

    it("falls back to the overview for an unknown view", () => {
        expect(parseDashboardView("historique")).toBe("historique");
        expect(parseDashboardView("finance")).toBe("ensemble");
        expect(parseDashboardView(undefined)).toBe("ensemble");
        expect(parseDashboardView(["domaines"])).toBe("ensemble");
    });
});
