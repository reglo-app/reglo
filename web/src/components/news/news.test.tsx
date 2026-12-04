import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { mockRegulatoryTexts } from "@/lib/api/mocks";

import { NewsFilter } from "./news-filter";
import { NEWS_UNAVAILABLE, RegulatoryNewsCard } from "./regulatory-news";

const { routerReplace } = vi.hoisted(() => ({ routerReplace: vi.fn() }));
vi.mock("next/navigation", () => ({
    useRouter: () => ({ replace: routerReplace }),
}));

describe("RegulatoryNewsCard", () => {
    it("shows the three latest texts with their official source", () => {
        render(
            <RegulatoryNewsCard
                texts={mockRegulatoryTexts}
                seeAllHref="/news"
            />,
        );

        expect(screen.getAllByRole("listitem")).toHaveLength(3);
        const link = screen.getByRole("link", {
            name: /prévention des risques professionnels \(sur Légifrance, nouvel onglet\)/,
        });
        expect(link).toHaveAttribute("target", "_blank");
        expect(link).toHaveAttribute("rel", "noopener noreferrer");
        expect(screen.getByText("· Décret")).toBeInTheDocument();
        expect(screen.getByText("24 nov. 2026")).toBeInTheDocument();
        // Both pillars of the first text.
        expect(screen.getAllByText("Hygiène-Santé").length).toBeGreaterThan(0);
    });

    it("says when there is no text, or when the watch does not answer", () => {
        const { rerender } = render(
            <RegulatoryNewsCard texts={[]} seeAllHref="/news" />,
        );
        expect(
            screen.getByText("Aucune actualité pour ce thème pour le moment."),
        ).toBeInTheDocument();

        rerender(<RegulatoryNewsCard texts={null} seeAllHref="/news" />);
        expect(screen.getByText(NEWS_UNAVAILABLE)).toBeInTheDocument();
    });
});

describe("NewsFilter", () => {
    it("keeps the pillar in the URL and goes back to the first page", async () => {
        render(<NewsFilter domain={undefined} total={4} />);

        expect(screen.getByRole("status")).toHaveTextContent(
            "4 textes officiels",
        );
        await userEvent.selectOptions(
            screen.getByLabelText("Domaine"),
            "safety",
        );

        expect(routerReplace).toHaveBeenCalledWith("/news?domain=safety", {
            scroll: false,
        });
    });
});
