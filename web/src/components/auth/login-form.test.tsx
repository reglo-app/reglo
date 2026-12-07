import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import {
    ACTIVATED_NOTICE,
    DELETED_NOTICE,
    LoginForm,
    REMEMBERED_EMAIL_KEY,
    RESET_NOTICE,
} from "./login-form";
import { ACTIVATED_EMAIL_KEY } from "@/lib/auth/activated-email";

describe("LoginForm", () => {
    it("has labelled fields with the right autocomplete", () => {
        render(<LoginForm action={vi.fn()} />);

        expect(screen.getByLabelText("Adresse e-mail")).toHaveAttribute(
            "autocomplete",
            "username",
        );
        expect(screen.getByLabelText("Mot de passe")).toHaveAttribute(
            "autocomplete",
            "current-password",
        );
    });

    it("sends the credentials and the target page", async () => {
        const action = vi.fn().mockResolvedValue({});
        render(<LoginForm next="/actions" action={action} />);

        await userEvent.type(
            screen.getByLabelText("Adresse e-mail"),
            "ana@demo.test",
        );
        await userEvent.type(screen.getByLabelText("Mot de passe"), "secret");
        await userEvent.click(
            screen.getByRole("button", { name: "Se connecter" }),
        );

        expect(action).toHaveBeenCalledOnce();
        const formData = action.mock.calls[0][1] as FormData;
        expect(formData.get("email")).toBe("ana@demo.test");
        expect(formData.get("password")).toBe("secret");
        expect(formData.get("next")).toBe("/actions");
    });

    it("shows the error, keeps the e-mail and marks the fields invalid", async () => {
        const action = vi.fn().mockResolvedValue({
            error: "Identifiants incorrects",
            invalidFields: ["email", "password"],
            email: "ana@demo.test",
        });
        render(<LoginForm action={action} />);

        await userEvent.type(
            screen.getByLabelText("Adresse e-mail"),
            "ana@demo.test",
        );
        await userEvent.type(screen.getByLabelText("Mot de passe"), "wrong");
        await userEvent.click(
            screen.getByRole("button", { name: "Se connecter" }),
        );

        expect(await screen.findByRole("alert")).toHaveTextContent(
            "Identifiants incorrects",
        );
        const email = screen.getByLabelText("Adresse e-mail");
        expect(email).toHaveValue("ana@demo.test");
        expect(email).toHaveAttribute("aria-invalid", "true");
        expect(email).toHaveAccessibleDescription("Identifiants incorrects");
    });

    describe("clearing the error", () => {
        async function submitWithError(state: object) {
            render(<LoginForm action={vi.fn().mockResolvedValue(state)} />);
            await userEvent.click(
                screen.getByRole("button", { name: "Se connecter" }),
            );
            await screen.findByRole("alert");
        }

        const wrongCredentials = {
            error: "Identifiants incorrects",
            invalidFields: ["email", "password"],
            email: "ana@demo.test",
        };

        it("clears the red border of a field as soon as the user types in it", async () => {
            await submitWithError(wrongCredentials);

            await userEvent.type(screen.getByLabelText("Mot de passe"), "n");

            expect(screen.getByLabelText("Mot de passe")).not.toHaveAttribute(
                "aria-invalid",
            );
            expect(screen.getByLabelText("Adresse e-mail")).toHaveAttribute(
                "aria-invalid",
                "true",
            );
            expect(screen.getByRole("alert")).toBeInTheDocument();
        });

        it("hides the message once every field in error was typed in", async () => {
            await submitWithError(wrongCredentials);

            await userEvent.type(screen.getByLabelText("Mot de passe"), "n");
            await userEvent.type(screen.getByLabelText("Adresse e-mail"), "a");

            expect(screen.queryByRole("alert")).not.toBeInTheDocument();
            expect(screen.getByLabelText("Adresse e-mail")).not.toHaveAttribute(
                "aria-invalid",
            );
        });

        it("only marks the missing field", async () => {
            await submitWithError({
                error: "Saisissez vos identifiants.",
                invalidFields: ["password"],
                email: "ana@demo.test",
            });

            expect(screen.getByLabelText("Adresse e-mail")).not.toHaveAttribute(
                "aria-invalid",
            );
            await userEvent.type(screen.getByLabelText("Mot de passe"), "n");

            expect(screen.queryByRole("alert")).not.toBeInTheDocument();
        });

        it("keeps a message that is not about the fields until the next submit", async () => {
            await submitWithError({
                error: "La connexion est impossible pour le moment. Réessayez plus tard.",
                email: "ana@demo.test",
            });

            expect(screen.getByLabelText("Adresse e-mail")).not.toHaveAttribute(
                "aria-invalid",
            );
            await userEvent.type(screen.getByLabelText("Mot de passe"), "n");
            await userEvent.type(screen.getByLabelText("Adresse e-mail"), "a");

            expect(screen.getByRole("alert")).toBeInTheDocument();
        });
    });

    it("shows the activation notice until an error replaces it", async () => {
        const action = vi
            .fn()
            .mockResolvedValue({ error: "Identifiants incorrects" });
        render(<LoginForm action={action} activated />);

        expect(screen.getByRole("alert")).toHaveTextContent(ACTIVATED_NOTICE);

        await userEvent.click(
            screen.getByRole("button", { name: "Se connecter" }),
        );

        // Another alert is already there: wait for the error itself.
        await screen.findByText("Identifiants incorrects");
        expect(screen.getByRole("alert")).toHaveTextContent(
            "Identifiants incorrects",
        );
        expect(screen.queryByText(ACTIVATED_NOTICE)).not.toBeInTheDocument();
    });

    it("shows and hides the password", async () => {
        render(<LoginForm action={vi.fn()} />);
        const password = screen.getByLabelText("Mot de passe");
        const toggle = screen.getByRole("button", {
            name: "Afficher le mot de passe",
        });

        expect(password).toHaveAttribute("type", "password");
        await userEvent.click(toggle);
        expect(password).toHaveAttribute("type", "text");
        expect(toggle).toHaveAttribute("aria-pressed", "true");
    });

    describe("remember me", () => {
        afterEach(() => localStorage.clear());

        async function submit(email: string, remember: boolean) {
            render(<LoginForm action={vi.fn().mockResolvedValue({})} />);
            await userEvent.type(
                screen.getByLabelText("Adresse e-mail"),
                email,
            );
            await userEvent.type(screen.getByLabelText("Mot de passe"), "x");
            if (remember) {
                await userEvent.click(
                    screen.getByLabelText("Se souvenir de moi"),
                );
            }
            await userEvent.click(
                screen.getByRole("button", { name: "Se connecter" }),
            );
        }

        it("stores the e-mail when checked", async () => {
            await submit("ana@demo.test", true);
            expect(localStorage.getItem(REMEMBERED_EMAIL_KEY)).toBe(
                "ana@demo.test",
            );
        });

        it("forgets the e-mail when unchecked", async () => {
            localStorage.setItem(REMEMBERED_EMAIL_KEY, "old@demo.test");
            render(<LoginForm action={vi.fn().mockResolvedValue({})} />);
            await userEvent.click(screen.getByLabelText("Se souvenir de moi"));
            await userEvent.type(screen.getByLabelText("Mot de passe"), "x");
            await userEvent.click(
                screen.getByRole("button", { name: "Se connecter" }),
            );
            expect(localStorage.getItem(REMEMBERED_EMAIL_KEY)).toBeNull();
        });

        it("prefills the remembered e-mail and checks the box", () => {
            localStorage.setItem(REMEMBERED_EMAIL_KEY, "ana@demo.test");
            render(<LoginForm action={vi.fn()} />);
            expect(screen.getByLabelText("Adresse e-mail")).toHaveValue(
                "ana@demo.test",
            );
            expect(screen.getByLabelText("Se souvenir de moi")).toBeChecked();
        });

        it("forgets the remembered e-mail after the deletion of the account (US-04)", () => {
            localStorage.setItem(REMEMBERED_EMAIL_KEY, "ana@demo.test");
            render(<LoginForm action={vi.fn()} deleted />);

            expect(screen.getByRole("alert")).toHaveTextContent(DELETED_NOTICE);
            expect(screen.getByLabelText("Adresse e-mail")).toHaveValue("");
            expect(
                screen.getByLabelText("Se souvenir de moi"),
            ).not.toBeChecked();
            expect(localStorage.getItem(REMEMBERED_EMAIL_KEY)).toBeNull();
        });

        describe("after an activation", () => {
            afterEach(() => sessionStorage.clear());

            it("prefills the activated e-mail, never the remembered one", () => {
                localStorage.setItem(REMEMBERED_EMAIL_KEY, "ana@demo.test");
                sessionStorage.setItem(ACTIVATED_EMAIL_KEY, "claire@acme.test");
                render(<LoginForm action={vi.fn()} activated />);

                expect(screen.getByLabelText("Adresse e-mail")).toHaveValue(
                    "claire@acme.test",
                );
                expect(
                    screen.getByLabelText("Se souvenir de moi"),
                ).not.toBeChecked();
            });

            it("leaves the e-mail empty when none was stored", () => {
                localStorage.setItem(REMEMBERED_EMAIL_KEY, "ana@demo.test");
                render(<LoginForm action={vi.fn()} activated />);

                expect(screen.getByLabelText("Adresse e-mail")).toHaveValue("");
            });

            it("forgets the activated e-mail once the form is sent", async () => {
                sessionStorage.setItem(ACTIVATED_EMAIL_KEY, "claire@acme.test");
                render(
                    <LoginForm
                        action={vi.fn().mockResolvedValue({})}
                        activated
                    />,
                );
                await userEvent.click(
                    screen.getByRole("button", { name: "Se connecter" }),
                );

                expect(sessionStorage.getItem(ACTIVATED_EMAIL_KEY)).toBeNull();
            });
        });

        it("does not send the checkbox to the server", async () => {
            const action = vi.fn().mockResolvedValue({});
            render(<LoginForm action={action} />);
            await userEvent.click(screen.getByLabelText("Se souvenir de moi"));
            await userEvent.click(
                screen.getByRole("button", { name: "Se connecter" }),
            );
            const formData = action.mock.calls[0][1] as FormData;
            expect([...formData.keys()]).toEqual(["email", "password"]);
        });
    });

    it("opens the forgotten password page", () => {
        render(<LoginForm action={vi.fn()} />);

        expect(
            screen.getByRole("link", { name: "Mot de passe oublié ?" }),
        ).toHaveAttribute("href", "/forgot-password");
    });

    it("confirms a new password", () => {
        render(<LoginForm reset action={vi.fn()} />);

        expect(screen.getByText(RESET_NOTICE)).toBeInTheDocument();
    });
});
