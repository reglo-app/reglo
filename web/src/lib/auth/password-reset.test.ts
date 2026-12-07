import { afterEach, describe, expect, it, vi } from "vitest";

import { checkPasswordResetToken } from "./api";
import { requestPasswordReset, resetPassword } from "./password-reset";

// redirect() never returns: it throws, like in Next.js.
vi.mock("next/navigation", () => ({
    redirect: vi.fn((url: string) => {
        throw new Error(`redirect:${url}`);
    }),
}));

afterEach(() => {
    vi.unstubAllGlobals();
    vi.clearAllMocks();
});

function stubFetch(response: Response | Error) {
    const fetchMock =
        response instanceof Error
            ? vi.fn().mockRejectedValue(response)
            : vi.fn().mockResolvedValue(response);
    vi.stubGlobal("fetch", fetchMock);
    return fetchMock;
}

function formData(fields: Record<string, string>) {
    const data = new FormData();
    for (const [name, value] of Object.entries(fields)) data.set(name, value);
    return data;
}

const PASSWORD = "correct-horse-battery";

describe("requestPasswordReset", () => {
    it("asks the API for a link, whatever the account", async () => {
        const fetchMock = stubFetch(new Response(null, { status: 202 }));

        const state = await requestPasswordReset(
            {},
            formData({ email: " ana@acme.test " }),
        );

        expect(state).toEqual({ sent: true });
        const [url, init] = fetchMock.mock.calls[0];
        expect(String(url)).toMatch(/\/api\/password\/forgot$/);
        expect(JSON.parse(init.body)).toEqual({ email: "ana@acme.test" });
    });

    it("asks for the e-mail, and says when the API cannot be reached", async () => {
        expect(
            await requestPasswordReset({}, formData({ email: " " })),
        ).toEqual({
            error: "Saisissez votre adresse e-mail.",
        });

        stubFetch(new Error("down"));
        expect(
            await requestPasswordReset(
                {},
                formData({ email: "ana@acme.test" }),
            ),
        ).toEqual({
            error: "L'opération est impossible pour le moment. Réessayez plus tard.",
        });
    });
});

describe("resetPassword", () => {
    it("sets the new password, then opens the login with a notice", async () => {
        const fetchMock = stubFetch(new Response(null, { status: 204 }));

        await expect(
            resetPassword(
                {},
                formData({
                    token: "t0k3n",
                    password: PASSWORD,
                    confirmation: PASSWORD,
                }),
            ),
        ).rejects.toThrow("redirect:/login?reset=1");
        const [url, init] = fetchMock.mock.calls[0];
        expect(String(url)).toMatch(/\/api\/password\/reset$/);
        expect(JSON.parse(init.body)).toEqual({
            token: "t0k3n",
            password: PASSWORD,
        });
    });

    it("checks the password before calling the API", async () => {
        const fetchMock = stubFetch(new Response(null, { status: 204 }));

        expect(
            await resetPassword(
                {},
                formData({
                    token: "t",
                    password: "court",
                    confirmation: "court",
                }),
            ),
        ).toMatchObject({ invalidFields: ["password"] });
        expect(
            await resetPassword(
                {},
                formData({
                    token: "t",
                    password: PASSWORD,
                    confirmation: "another-password",
                }),
            ),
        ).toMatchObject({ invalidFields: ["confirmation"] });
        expect(fetchMock).not.toHaveBeenCalled();
    });

    it("offers a new link when the link expired", async () => {
        stubFetch(new Response(null, { status: 410 }));

        expect(
            await resetPassword(
                {},
                formData({
                    token: "t",
                    password: PASSWORD,
                    confirmation: PASSWORD,
                }),
            ),
        ).toEqual({
            error: "Ce lien de réinitialisation a expiré ou a déjà été utilisé.",
            linkExpired: true,
        });
    });
});

describe("checkPasswordResetToken", () => {
    it("gives the e-mail of a valid link, or says it expired", async () => {
        stubFetch(Response.json({ email: "ana@acme.test" }));
        expect(await checkPasswordResetToken("t")).toEqual({
            status: "valid",
            email: "ana@acme.test",
        });

        stubFetch(new Response(null, { status: 410 }));
        expect(await checkPasswordResetToken("t")).toEqual({
            status: "invalid",
        });

        stubFetch(new Error("down"));
        expect(await checkPasswordResetToken("t")).toEqual({
            status: "unavailable",
        });
    });
});
