import { revalidatePath } from "next/cache";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { getSessionToken } from "@/lib/auth/session";
import { saveOrganizationProfile } from "@/lib/onboarding/actions";

import { updateOrganizationProfile } from "./actions";

// The session module needs a Next.js request (next/headers).
vi.mock("@/lib/auth/session", () => ({ getSessionToken: vi.fn() }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
// redirect() never returns: it throws, like in Next.js.
vi.mock("next/navigation", () => ({
    redirect: vi.fn((url: string) => {
        throw new Error(`redirect:${url}`);
    }),
}));

const PROFILE = {
    name: "Atelier Martin",
    sector: "services",
    headcount: "10_49",
    siteCount: "1",
};

beforeEach(() => {
    vi.mocked(getSessionToken).mockResolvedValue("session-token");
});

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

describe("updateOrganizationProfile", () => {
    it("sends the profile and refreshes the app", async () => {
        const fetchMock = stubFetch(Response.json({ id: "1", ...PROFILE }));

        await expect(
            updateOrganizationProfile({}, formData(PROFILE)),
        ).resolves.toEqual({ saved: true });

        const [url, init] = fetchMock.mock.calls[0];
        expect(String(url)).toContain("/api/organization");
        expect(init.method).toBe("PATCH");
        expect(JSON.parse(init.body)).toEqual(PROFILE);
        expect(revalidatePath).toHaveBeenCalledWith("/", "layout");
    });

    it("asks for the missing fields without calling the API", async () => {
        const fetchMock = stubFetch(Response.json({}));

        const state = await updateOrganizationProfile(
            {},
            formData({ ...PROFILE, name: "  " }),
        );

        expect(state.fields).toEqual({
            name: "Saisissez le nom de l'organisation.",
        });
        expect(fetchMock).not.toHaveBeenCalled();
    });

    it("shows the refusal of the API and keeps the values", async () => {
        stubFetch(
            Response.json(
                {
                    error: "Une organisation porte déjà ce nom.",
                    code: "invalid_organization",
                    fields: { name: "Une organisation porte déjà ce nom." },
                },
                { status: 422 },
            ),
        );

        const state = await updateOrganizationProfile({}, formData(PROFILE));

        expect(state).toMatchObject({
            error: "Vérifiez les informations signalées.",
            fields: { name: "Une organisation porte déjà ce nom." },
            values: PROFILE,
        });
        expect(revalidatePath).not.toHaveBeenCalled();
    });

    it("gives a clear message when the API does not answer", async () => {
        stubFetch(new TypeError("fetch failed"));

        const state = await updateOrganizationProfile({}, formData(PROFILE));

        expect(state.error).toBe(
            "L'enregistrement est impossible pour le moment. Réessayez dans un instant.",
        );
    });
});

describe("saveOrganizationProfile", () => {
    it("goes on to the diagnostic during the onboarding", async () => {
        stubFetch(Response.json({ id: "1", ...PROFILE }));

        await expect(
            saveOrganizationProfile({}, formData(PROFILE)),
        ).rejects.toThrow("redirect:/onboarding/diagnostic");
    });
});
