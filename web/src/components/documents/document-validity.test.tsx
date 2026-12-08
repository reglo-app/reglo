import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { ValidityBadge, ValidityButton } from "./document-validity";

const { toastSuccess } = vi.hoisted(() => ({ toastSuccess: vi.fn() }));
vi.mock("sonner", () => ({ toast: { success: toastSuccess } }));
// The real server action cannot run in jsdom: each test injects its own.
vi.mock("@/lib/documents/actions", () => ({
    updateDocumentValidity: vi.fn(),
}));

afterEach(() => {
    vi.clearAllMocks();
});

describe("ValidityBadge", () => {
    it("shows nothing for a document that does not expire", () => {
        const { container } = render(
            <ValidityBadge validUntil={null} today="2026-12-01" />,
        );
        expect(container).toBeEmptyDOMElement();
    });

    it("says when a document has expired", () => {
        render(<ValidityBadge validUntil="2026-11-15" today="2026-12-01" />);
        expect(screen.getByText("Expiré le 15 nov. 2026")).toBeInTheDocument();
    });
});

describe("ValidityButton", () => {
    it("saves the new date", async () => {
        const save = vi.fn().mockResolvedValue({ ok: true });
        render(
            <ValidityButton
                documentId="4"
                name="extincteurs.csv"
                validUntil={null}
                save={save}
            />,
        );

        await userEvent.click(
            screen.getByRole("button", {
                name: "Date de validité de extincteurs.csv",
            }),
        );
        await userEvent.type(
            screen.getByLabelText("Valable jusqu'au"),
            "2027-11-15",
        );
        await userEvent.click(
            screen.getByRole("button", { name: "Enregistrer" }),
        );

        expect(save).toHaveBeenCalledWith("4", "2027-11-15");
        await waitFor(() =>
            expect(toastSuccess).toHaveBeenCalledWith(
                "Date de validité de « extincteurs.csv » enregistrée.",
            ),
        );
    });

    it("removes the date, and shows the refusal of the API", async () => {
        const save = vi.fn().mockResolvedValue({
            error: "Seuls l'auteur du justificatif et les administrateurs peuvent le modifier.",
        });
        render(
            <ValidityButton
                documentId="4"
                name="extincteurs.csv"
                validUntil="2026-11-15"
                save={save}
            />,
        );

        await userEvent.click(
            screen.getByRole("button", {
                name: "Date de validité de extincteurs.csv",
            }),
        );
        await userEvent.click(
            screen.getByRole("button", { name: "Sans date de validité" }),
        );

        expect(save).toHaveBeenCalledWith("4", null);
        expect(await screen.findByRole("alert")).toHaveTextContent(
            "Seuls l'auteur du justificatif",
        );
        expect(toastSuccess).not.toHaveBeenCalled();
    });
});
