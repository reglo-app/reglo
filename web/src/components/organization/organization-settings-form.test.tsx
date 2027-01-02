import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { toast } from "sonner";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { Organization } from "@/lib/api/types";

import { OrganizationSettingsForm } from "./organization-settings-form";

vi.mock("sonner", () => ({ toast: { success: vi.fn() } }));
// Server action: never called by these tests.
vi.mock("@/lib/organization/actions", () => ({
    updateOrganizationProfile: vi.fn(),
}));

const organization: Organization = {
    id: "1",
    name: "Atelier Martin",
    sector: "industry",
    headcount: "10_49",
    siteCount: "1",
    onboardingCompleted: true,
};

beforeEach(() => vi.clearAllMocks());

describe("OrganizationSettingsForm", () => {
    it("starts from the saved profile", () => {
        render(
            <OrganizationSettingsForm
                organization={organization}
                save={vi.fn()}
            />,
        );

        expect(screen.getByLabelText("Nom de l'organisation")).toHaveValue(
            "Atelier Martin",
        );
        expect(screen.getByRole("radio", { name: "Industrie" })).toBeChecked();
        expect(screen.getByRole("radio", { name: "10 à 49" })).toBeChecked();
        expect(screen.getByRole("radio", { name: "1 site" })).toBeChecked();
    });

    it("sends the whole profile and confirms the change", async () => {
        const save = vi.fn().mockResolvedValue({ saved: true });
        render(
            <OrganizationSettingsForm
                organization={organization}
                save={save}
            />,
        );

        await userEvent.click(screen.getByRole("radio", { name: "50 à 249" }));
        await userEvent.click(
            screen.getByRole("button", { name: "Enregistrer" }),
        );

        expect(Object.fromEntries(save.mock.calls[0][1] as FormData)).toEqual({
            name: "Atelier Martin",
            sector: "industry",
            headcount: "50_249",
            siteCount: "1",
        });
        await waitFor(() =>
            expect(toast.success).toHaveBeenCalledWith(
                "Fiche de l'entreprise enregistrée.",
            ),
        );
    });

    it("keeps what was typed and shows why the API refused it", async () => {
        const save = vi.fn().mockResolvedValue({
            error: "Vérifiez les informations signalées.",
            fields: { name: "Une organisation porte déjà ce nom." },
            values: {
                name: "Globex",
                sector: "industry",
                headcount: "10_49",
                siteCount: "1",
            },
        });
        render(
            <OrganizationSettingsForm
                organization={organization}
                save={save}
            />,
        );

        await userEvent.click(
            screen.getByRole("button", { name: "Enregistrer" }),
        );

        expect(await screen.findByRole("alert")).toHaveTextContent(
            "Vérifiez les informations signalées.",
        );
        const name = screen.getByLabelText("Nom de l'organisation");
        expect(name).toHaveValue("Globex");
        expect(name).toHaveAccessibleDescription(
            "Une organisation porte déjà ce nom.",
        );
        expect(toast.success).not.toHaveBeenCalled();
    });
});
