import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { mockRegulatoryTexts } from "@/lib/api/mocks";

import { NewsFilter } from "./news-filter";
import {
    NEWS_UNAVAILABLE,
    RegulatoryNewsCard,
    RegulatoryNewsFeed,
    RegulatoryTextList,
} from "./regulatory-news";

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

    it("can show the latest text in large and the next two with covers", () => {
        const { container } = render(
            <RegulatoryNewsCard
                texts={mockRegulatoryTexts}
                seeAllHref="/news"
                covers
            />,
        );

        expect(screen.getAllByRole("heading", { level: 3 })).toHaveLength(3);
        expect(screen.getAllByRole("article")).toHaveLength(1);
        // One cover behind the latest text, one per text after it.
        expect(container.querySelectorAll("[data-domain]")).toHaveLength(3);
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

describe("creating an action from a text", () => {
    it("is offered to members, with the text in its accessible name", () => {
        render(
            <RegulatoryTextList
                texts={mockRegulatoryTexts}
                canCreateAction
                domain="environment"
            />,
        );

        const link = screen.getByRole("link", {
            name: "Créer une action à partir de : Arrêté (exemple fictif) relatif au tri des déchets des entreprises",
        });
        expect(link.getAttribute("href")).toMatch(
            /^\/actions\/nouvelle\?.*domaine=environment/,
        );
    });

    it("is not offered to readers", () => {
        render(<RegulatoryTextList texts={mockRegulatoryTexts} />);

        expect(
            screen.queryByRole("link", { name: /Créer une action/ }),
        ).toBeNull();
    });
});

describe("RegulatoryNewsFeed", () => {
    it("puts the latest text first and gives each text a cover of its pillar", () => {
        const { container } = render(
            <RegulatoryNewsFeed texts={mockRegulatoryTexts} canCreateAction />,
        );

        const [featured] = screen.getAllByRole("article");
        expect(featured).toHaveTextContent(mockRegulatoryTexts[0].title);
        // The covers are decorative: hidden from screen readers.
        const covers = container.querySelectorAll("[data-domain]");
        expect(covers).toHaveLength(mockRegulatoryTexts.length);
        covers.forEach((cover, index) => {
            expect(cover).toHaveAttribute("aria-hidden", "true");
            expect(cover).toHaveAttribute(
                "data-domain",
                mockRegulatoryTexts[index].domains[0],
            );
        });
        expect(
            screen.getAllByRole("link", { name: /^Créer une action/ }),
        ).toHaveLength(mockRegulatoryTexts.length);
    });

    it("shows nothing without a text", () => {
        const { container } = render(<RegulatoryNewsFeed texts={[]} />);
        expect(container).toBeEmptyDOMElement();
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
