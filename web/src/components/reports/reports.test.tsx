import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { ActionForm } from "@/components/action-plan/action-form";
import { mockMembers, mockReportingPlaces, mockReports } from "@/lib/api/mocks";
import { buildNotifications } from "@/lib/notifications";
import { actionDefaultsFromReport } from "@/lib/reports/to-action";

import { NewPlaceForm, PlaceList } from "./place-manager";
import { ReportForm } from "./report-form";
import { DismissButton, ReportList } from "./report-list";

vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

const TOKEN = "0123456789abcdef0123456789abcdef";
const DESCRIPTION = "Flaque d'huile devant la presse 3";

describe("ReportForm", () => {
    const send = vi.fn();

    beforeEach(() => {
        send.mockReset().mockResolvedValue({ ok: true });
        render(<ReportForm token={TOKEN} send={send} />);
    });

    it("asks for the two required answers and focuses the first one", async () => {
        await userEvent.click(
            screen.getByRole("button", { name: "Envoyer le signalement" }),
        );

        expect(send).not.toHaveBeenCalled();
        expect(
            screen.getByText("Choisissez ce que vous signalez."),
        ).toBeInTheDocument();
        expect(
            screen.getByText("Décrivez ce que vous avez vu en quelques mots."),
        ).toBeInTheDocument();
        expect(
            screen.getByRole("radio", { name: /Situation dangereuse/ }),
        ).toHaveFocus();

        // The error leaves with the first letters, the focus stays there
        const text = screen.getByLabelText("Qu'avez-vous vu ?");
        await userEvent.type(text, "Flaque");
        expect(
            screen.queryByText(/Décrivez ce que vous avez vu en/),
        ).not.toBeInTheDocument();
        expect(text).toHaveFocus();
    });

    it("sends an anonymous report, then thanks the person", async () => {
        await userEvent.click(
            screen.getByRole("radio", { name: /Presque-accident/ }),
        );
        await userEvent.type(
            screen.getByLabelText("Qu'avez-vous vu ?"),
            DESCRIPTION,
        );
        await userEvent.click(
            screen.getByRole("button", { name: "Envoyer le signalement" }),
        );

        expect(send).toHaveBeenCalledWith(TOKEN, {
            kind: "near_miss",
            description: DESCRIPTION,
            contact: "",
            photo: null,
        });
        expect(
            await screen.findByRole("heading", {
                name: "Merci, votre signalement est envoyé",
            }),
        ).toHaveFocus();
    });

    it("keeps what was typed when the sending fails", async () => {
        send.mockResolvedValue({ error: "Pas de connexion." });
        await userEvent.click(
            screen.getByRole("radio", { name: /Situation dangereuse/ }),
        );
        const text = screen.getByLabelText("Qu'avez-vous vu ?");
        await userEvent.type(text, DESCRIPTION);
        await userEvent.click(
            screen.getByRole("button", { name: "Envoyer le signalement" }),
        );

        expect(await screen.findByText("Pas de connexion.")).toBeVisible();
        expect(text).toHaveValue(DESCRIPTION);
    });
});

describe("ReportList", () => {
    it("offers to handle a new report, with its contact", () => {
        render(<ReportList reports={mockReports} canHandle canDelete />);
        const [first, converted, dismissed] = screen.getAllByRole("listitem");

        expect(
            within(first).getByRole("link", { name: /Créer une action/ }),
        ).toHaveAttribute("href", "/actions/nouvelle?signalement=1");
        expect(within(first).getByText("Paul, poste 214")).toBeInTheDocument();
        expect(
            within(converted).getByRole("link", { name: /Voir l'action/ }),
        ).toBeInTheDocument();
        expect(
            within(dismissed).getByRole("button", { name: /Rouvrir/ }),
        ).toBeInTheDocument();
        expect(
            within(dismissed).getByText(/Rempli dans la matinée/),
        ).toBeInTheDocument();
    });

    it("gives no way to act to a reader", () => {
        render(
            <ReportList
                reports={mockReports}
                canHandle={false}
                canDelete={false}
            />,
        );

        expect(screen.queryByRole("button")).not.toBeInTheDocument();
        expect(
            screen.queryByRole("link", { name: /Créer une action/ }),
        ).not.toBeInTheDocument();
    });

    it("shows why a report cannot be closed", async () => {
        const dismiss = vi.fn().mockResolvedValue({ error: "Motif requis." });
        render(<DismissButton id="1" label="Danger" dismiss={dismiss} />);

        await userEvent.click(
            screen.getByRole("button", { name: /Classer sans suite/ }),
        );
        await userEvent.click(screen.getByRole("button", { name: "Classer" }));

        expect(dismiss).toHaveBeenCalledWith("1", "");
        expect(await screen.findByText("Motif requis.")).toBeInTheDocument();
    });
});

describe("places", () => {
    it("links to the poster of the active places only", () => {
        render(<PlaceList places={mockReportingPlaces} canManage={false} />);

        expect(
            screen.getByRole("link", { name: /affiche de Atelier A/ }),
        ).toHaveAttribute("href", "/reporting-posters/1");
        expect(screen.getAllByRole("link")).toHaveLength(1);
        expect(screen.queryByRole("button")).not.toBeInTheDocument();
    });

    it("links the refusal to the name of a new place", async () => {
        const create = vi
            .fn()
            .mockResolvedValue({ error: "Un lieu porte déjà ce nom." });
        render(<NewPlaceForm create={create} />);
        const name = screen.getByLabelText("Nom du lieu");

        await userEvent.type(name, "Atelier A");
        await userEvent.click(
            screen.getByRole("button", { name: "Créer le QR code" }),
        );

        expect(await screen.findByRole("alert")).toHaveTextContent(
            "Un lieu porte déjà ce nom.",
        );
        expect(name).toHaveAccessibleDescription("Un lieu porte déjà ce nom.");
    });
});

describe("from a report to an action", () => {
    it("prefills the action without the contact", () => {
        const defaults = actionDefaultsFromReport(mockReports[0]);

        expect(defaults.domain).toBe("safety");
        expect(defaults.type).toBe("corrective");
        expect(defaults.title).toMatch(/^Atelier A : Flaque d'huile/);
        expect(JSON.stringify(defaults)).not.toContain("Paul");
        expect(
            actionDefaultsFromReport({
                ...mockReports[0],
                description: "a".repeat(1000),
            }).title,
        ).toHaveLength(120);
    });

    it("sends the id of the report with the action", async () => {
        const save = vi.fn().mockResolvedValue({});
        render(
            <ActionForm
                members={mockMembers}
                today="2026-10-16"
                defaults={actionDefaultsFromReport(mockReports[0])}
                reportId="1"
                save={save}
            />,
        );
        await userEvent.click(
            screen.getByRole("button", { name: "Créer l'action" }),
        );

        const data = save.mock.calls[0][2] as FormData;
        expect(data.get("reportId")).toBe("1");
    });

    it("puts the reports to handle first in the notifications", () => {
        const [first] = buildNotifications({
            today: "2026-10-16",
            overview: null,
            documentsToRenew: [],
            news: [],
            reports: [mockReports[0]],
        });

        expect(first).toMatchObject({
            id: "report-1",
            kind: "report",
            title: "Situation dangereuse : Atelier A",
            href: "/signalements?statut=new",
            urgent: true,
        });
    });
});
