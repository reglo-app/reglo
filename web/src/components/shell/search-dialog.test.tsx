import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { searchContent } = vi.hoisted(() => ({ searchContent: vi.fn() }));
vi.mock("@/lib/search/actions", () => ({ searchContent }));

import { SearchDialog } from "@/components/shell/search-dialog";
import type { SearchAnswer } from "@/lib/search/actions";

const ANSWER: SearchAnswer = {
    groups: [
        {
            key: "actions",
            label: "Plan d'actions",
            total: 7,
            hits: [
                {
                    id: "1",
                    label: "Mettre à jour le DUERP",
                    detail: "En cours",
                    domain: "safety",
                    href: "/actions/1",
                },
            ],
        },
        {
            key: "documents",
            label: "Justificatifs",
            total: 1,
            hits: [
                {
                    id: "2",
                    label: "DUERP-2026.pdf",
                    detail: null,
                    domain: null,
                    href: "/documents?q=DUERP-2026.pdf",
                },
            ],
        },
    ],
};

async function search(text: string) {
    const user = userEvent.setup();
    render(<SearchDialog />);
    await user.click(screen.getByRole("button", { name: "Rechercher" }));
    await user.type(screen.getByRole("searchbox"), text);
    return user;
}

describe("SearchDialog", () => {
    beforeEach(() => {
        searchContent.mockReset();
        searchContent.mockResolvedValue(ANSWER);
    });

    it("opens a search popup with a focused field on click", async () => {
        const user = userEvent.setup();
        render(<SearchDialog />);

        await user.click(screen.getByRole("button", { name: "Rechercher" }));

        expect(
            screen.getByRole("dialog", { name: "Rechercher" }),
        ).toBeInTheDocument();
        expect(
            screen.getByRole("searchbox", { name: "Rechercher dans REGLO" }),
        ).toHaveFocus();
    });

    it("shows Ctrl K on Windows and ⌘K on Mac", () => {
        const { unmount } = render(<SearchDialog />);
        expect(screen.getByText("Ctrl K")).toBeInTheDocument();
        unmount();

        vi.spyOn(navigator, "platform", "get").mockReturnValue("MacIntel");
        render(<SearchDialog />);
        expect(screen.getByLabelText("Commande")).toBeInTheDocument();
        expect(screen.queryByText("Ctrl K")).not.toBeInTheDocument();
        vi.restoreAllMocks();
    });

    it("opens with Ctrl+K and closes with Escape", async () => {
        const user = userEvent.setup();
        render(<SearchDialog />);

        await user.keyboard("{Control>}k{/Control}");
        expect(screen.getByRole("dialog")).toBeInTheDocument();

        await user.keyboard("{Escape}");
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });

    it("shows the results by kind once typing pauses", async () => {
        await search("duerp");

        expect(
            await screen.findByRole("link", {
                name: /^Mettre à jour le DUERP\s*,\s*Sécurité\s*,\s*En cours$/,
            }),
        ).toHaveAttribute("href", "/actions/1");
        expect(
            screen.getByRole("link", { name: "DUERP-2026.pdf" }),
        ).toHaveAttribute("href", "/documents?q=DUERP-2026.pdf");
        expect(
            screen.getByRole("heading", { name: "Plan d'actions" }),
        ).toBeInTheDocument();
        expect(screen.getByRole("status")).toHaveTextContent("8 résultats");
        expect(
            screen.getByText(/1 premiers? résultats? sur 7/),
        ).toBeInTheDocument();
        // One search for the word, not one per letter.
        expect(searchContent).toHaveBeenCalledTimes(1);
        expect(searchContent).toHaveBeenCalledWith("duerp");
    });

    it("waits for a second letter", async () => {
        await search("d");
        await new Promise((resolve) => setTimeout(resolve, 400));

        expect(searchContent).not.toHaveBeenCalled();
        expect(screen.getByRole("status")).toHaveTextContent(/Cherchez dans/);
    });

    it("says when nothing matches", async () => {
        searchContent.mockResolvedValue({ groups: [] });
        await search("licorne");

        expect(
            await screen.findByText("Aucun résultat pour « licorne »."),
        ).toBeInTheDocument();
    });

    it("says when the search fails, even without network", async () => {
        searchContent.mockRejectedValue(new TypeError("Failed to fetch"));
        await search("duerp");

        expect(
            await screen.findByText(/La recherche est indisponible/),
        ).toBeInTheDocument();
        expect(screen.queryByText(/Failed to fetch/)).not.toBeInTheDocument();
    });

    it("never shows a late answer to an older search", async () => {
        let answerFirst: (answer: SearchAnswer) => void = () => {};
        searchContent.mockImplementationOnce(
            () => new Promise((resolve) => (answerFirst = resolve)),
        );
        searchContent.mockResolvedValueOnce({ groups: [] });
        const user = await search("duerp");
        await vi.waitFor(() => expect(searchContent).toHaveBeenCalledOnce());

        await user.type(screen.getByRole("searchbox"), "x");
        await screen.findByText("Aucun résultat pour « duerpx ».");
        await act(async () => answerFirst(ANSWER));

        expect(screen.queryByRole("link")).not.toBeInTheDocument();
    });
});
