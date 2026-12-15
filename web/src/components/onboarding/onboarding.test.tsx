import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { Organization } from "@/lib/api/types";

import { OnboardingFrame } from "./onboarding-frame";
import { OrganizationForm } from "./organization-form";

const segment = vi.hoisted(() => ({ value: null as string | null }));

vi.mock("next/navigation", () => ({
    useSelectedLayoutSegment: () => segment.value,
}));
// Server actions: never called by these tests.
vi.mock("@/lib/auth/actions", () => ({ logout: vi.fn() }));
vi.mock("@/lib/onboarding/actions", () => ({
    saveOrganizationProfile: vi.fn(),
}));

afterEach(() => {
    vi.unstubAllGlobals();
});

function renderFrame(at: string | null) {
    segment.value = at;
    vi.stubGlobal(
        "matchMedia",
        vi.fn().mockReturnValue({
            matches: true,
            addEventListener: vi.fn(),
            removeEventListener: vi.fn(),
        }),
    );
    render(
        <OnboardingFrame footer={<footer>Pied</footer>}>
            <p>Contenu</p>
        </OnboardingFrame>,
    );
}

describe("OnboardingFrame", () => {
    it("announces the current step and marks the done ones in words", () => {
        renderFrame("diagnostic");

        const steps = within(
            screen.getByRole("navigation", {
                name: "Étapes de la mise en route",
            }),
        ).getAllByRole("listitem");

        expect(steps).toHaveLength(4);
        expect(steps[2]).toHaveAttribute("aria-current", "step");
        expect(steps[0]).not.toHaveAttribute("aria-current");
        expect(steps[0]).toHaveTextContent("Bienvenue (terminée)");
        expect(steps[1]).toHaveTextContent("Votre organisation (terminée)");
        expect(steps[3]).toHaveTextContent(/^4Votre score$/);
        expect(screen.getAllByText(/Étape 3 sur 4/)).not.toHaveLength(0);
    });

    it("starts the brand panel on the message of the step", () => {
        renderFrame("organisation");

        const visible = screen
            .getAllByRole("group", { hidden: true })
            .find((slide) => slide.getAttribute("aria-hidden") === "false");
        expect(visible).toHaveTextContent("Un diagnostic à votre mesure");
    });

    it("shows no step on the waiting page of the members", () => {
        renderFrame("attente");

        expect(
            screen.queryByRole("navigation", {
                name: "Étapes de la mise en route",
            }),
        ).not.toBeInTheDocument();
    });
});

const organization: Organization = {
    id: "1",
    name: "Atelier Martin",
    sector: null,
    headcount: null,
    siteCount: null,
    onboardingCompleted: false,
};

describe("OrganizationForm", () => {
    it("groups the choices as radio buttons with a legend", () => {
        render(<OrganizationForm organization={organization} save={vi.fn()} />);

        expect(screen.getByLabelText("Nom de l'organisation")).toHaveValue(
            "Atelier Martin",
        );
        const sector = screen.getByRole("group", {
            name: "Secteur d'activité",
        });
        expect(within(sector).getAllByRole("radio")).toHaveLength(8);
        expect(
            within(
                screen.getByRole("group", { name: /Effectif/ }),
            ).getAllByRole("radio"),
        ).toHaveLength(4);
        expect(
            within(
                screen.getByRole("group", { name: "Nombre de sites" }),
            ).getAllByRole("radio"),
        ).toHaveLength(3);
    });

    it("sends the choices and keeps them when the API refuses one", async () => {
        const save = vi.fn().mockResolvedValue({
            error: "Vérifiez les informations signalées.",
            fields: { name: "Une organisation porte déjà ce nom." },
            values: {
                name: "Globex",
                sector: "services",
                headcount: "10_49",
                siteCount: "1",
            },
        });
        render(<OrganizationForm organization={organization} save={save} />);

        const name = screen.getByLabelText("Nom de l'organisation");
        await userEvent.clear(name);
        await userEvent.type(name, "Globex");
        await userEvent.click(screen.getByRole("radio", { name: "Services" }));
        await userEvent.click(screen.getByRole("radio", { name: "10 à 49" }));
        await userEvent.click(screen.getByRole("radio", { name: "1 site" }));
        await userEvent.click(
            screen.getByRole("button", { name: /Continuer/ }),
        );

        const sent = save.mock.calls[0][1] as FormData;
        expect(Object.fromEntries(sent)).toEqual({
            name: "Globex",
            sector: "services",
            headcount: "10_49",
            siteCount: "1",
        });
        expect(
            await screen.findByText("Une organisation porte déjà ce nom."),
        ).toBeInTheDocument();
        expect(screen.getByLabelText("Nom de l'organisation")).toHaveAttribute(
            "aria-invalid",
            "true",
        );
        expect(screen.getByRole("radio", { name: "Services" })).toBeChecked();
        expect(screen.getByRole("radio", { name: "1 site" })).toBeChecked();
    });
});
