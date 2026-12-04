import { expect, test } from "@playwright/test";

// US-02, forgotten password. Without the API (mocks), only the pages and
// the way between them are checked; the API tests cover the link itself.
test.describe("forgotten password", () => {
    test.describe("signed out", () => {
        test.use({ storageState: { cookies: [], origins: [] } });

        test("the login page leads to the forgotten password page", async ({
            page,
        }) => {
            await page.goto("/login");
            await page
                .getByRole("link", { name: "Mot de passe oublié ?" })
                .click();

            await expect(page).toHaveURL(/\/forgot-password$/);
            await expect(
                page.getByRole("heading", {
                    level: 1,
                    name: "Mot de passe oublié",
                }),
            ).toBeVisible();
            await expect(page.getByLabel("Adresse e-mail")).toBeVisible();
            await expect(
                page.getByRole("button", { name: "Recevoir un lien" }),
            ).toBeVisible();
        });

        test("a link without token offers a new link", async ({ page }) => {
            await page.goto("/reset-password");

            await expect(page).toHaveURL(/\/reset-password$/);
            await expect(
                page.getByRole("heading", { level: 1, name: "Lien expiré" }),
            ).toBeVisible();
            await expect(
                page.getByRole("button", { name: "Recevoir un lien" }),
            ).toBeVisible();
        });
    });

    // The link of the e-mail opens even when someone is signed in on the
    // browser (default storage state of the tests).
    test("the reset page opens with a session", async ({ page }) => {
        await page.goto("/reset-password");

        await expect(page).toHaveURL(/\/reset-password$/);
        await expect(
            page.getByRole("heading", { level: 1, name: "Lien expiré" }),
        ).toBeVisible();
    });
});
