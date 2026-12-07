import { expect, test } from "@playwright/test";

// Path, label of the link, title of the page.
const PAGES = [
    ["/mentions-legales", "Mentions légales", "Mentions légales"],
    ["/confidentialite", "Confidentialité", "Politique de confidentialité"],
    ["/charte-utilisation", "Charte d'utilisation", "Charte d'utilisation"],
] as const;

// Readable by anyone: signed in (default storage state of the tests) or not.
test.describe("legal pages", () => {
    for (const [path, , title] of PAGES) {
        test(`${path} opens with a session`, async ({ page }) => {
            await page.goto(path);

            await expect(page).toHaveURL(new RegExp(`${path}$`));
            await expect(
                page.getByRole("heading", { level: 1, name: title }),
            ).toBeVisible();
        });
    }

    test.describe("signed out", () => {
        test.use({ storageState: { cookies: [], origins: [] } });

        test("the login page leads to every legal page", async ({ page }) => {
            await page.goto("/login");
            const links = page.getByRole("navigation", {
                name: "Liens légaux",
            });

            for (const [path, label, title] of PAGES) {
                await links.getByRole("link", { name: label }).click();
                await expect(page).toHaveURL(new RegExp(`${path}$`));
                await expect(
                    page.getByRole("heading", { level: 1, name: title }),
                ).toBeVisible();
                await page.goto("/login");
            }
        });
    });
});
