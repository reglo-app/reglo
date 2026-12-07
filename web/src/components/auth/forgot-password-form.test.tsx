import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { ActivationForm } from "./activation-form";
import { ForgotPasswordForm } from "./forgot-password-form";

// The real server actions cannot run in jsdom: each test injects its own.
vi.mock("@/lib/auth/password-reset", () => ({
    requestPasswordReset: vi.fn(),
    resetPassword: vi.fn(),
}));

describe("ForgotPasswordForm", () => {
    it("confirms without telling whether the account exists", async () => {
        const action = vi.fn().mockResolvedValue({ sent: true });
        render(<ForgotPasswordForm action={action} />);

        await userEvent.type(
            screen.getByLabelText("Adresse e-mail"),
            "ana@acme.test",
        );
        await userEvent.click(
            screen.getByRole("button", { name: "Recevoir un lien" }),
        );

        expect(action).toHaveBeenCalled();
        expect(
            await screen.findByText(/Si un compte correspond à cette adresse/),
        ).toBeInTheDocument();
    });

    it("shows the error linked to the field", async () => {
        const action = vi
            .fn()
            .mockResolvedValue({ error: "Saisissez votre adresse e-mail." });
        render(<ForgotPasswordForm action={action} />);

        await userEvent.click(
            screen.getByRole("button", { name: "Recevoir un lien" }),
        );

        expect(await screen.findByRole("alert")).toHaveTextContent(
            "Saisissez votre adresse e-mail.",
        );
        expect(screen.getByLabelText("Adresse e-mail")).toHaveAttribute(
            "aria-describedby",
            "forgot-error",
        );
    });
});

describe("ActivationForm for a new password", () => {
    it("uses its own wording and its own fallback when the link expired", async () => {
        const action = vi.fn().mockResolvedValue({
            error: "Ce lien de réinitialisation a expiré ou a déjà été utilisé.",
            linkExpired: true,
        });
        render(
            <ActivationForm
                token="t"
                email="ana@acme.test"
                action={action}
                submitLabel="Changer mon mot de passe"
                pendingLabel="Enregistrement…"
                expired={<p>Demander un nouveau lien</p>}
            />,
        );

        await userEvent.type(
            screen.getByLabelText("Mot de passe"),
            "correct-horse-battery",
        );
        await userEvent.type(
            screen.getByLabelText("Confirmez le mot de passe"),
            "correct-horse-battery",
        );
        await userEvent.click(
            screen.getByRole("button", { name: "Changer mon mot de passe" }),
        );

        expect(
            await screen.findByText("Demander un nouveau lien"),
        ).toBeInTheDocument();
        expect(screen.queryByText("Recevoir un nouveau lien")).toBeNull();
    });
});
