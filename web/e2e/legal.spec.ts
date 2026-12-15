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

    test("the table of contents leads to a section", async ({ page }) => {
        await page.goto("/confidentialite");
        const toc = page.getByRole("navigation", { name: "Sommaire" });

        await toc.getByRole("link", { name: "Vos droits" }).click();

        await expect(page).toHaveURL(/#vos-droits$/);
        await expect(
            page.getByRole("heading", { level: 2, name: "Vos droits" }),
        ).toBeInViewport();
        await expect(
            toc.getByRole("link", { name: "Vos droits" }),
        ).toHaveAttribute("aria-current", "location");
    });

    test("on a phone, the tabs fit and the table of contents folds", async ({
        page,
    }) => {
        await page.setViewportSize({ width: 375, height: 812 });
        await page.goto("/charte-utilisation");

        const tabs = page.getByRole("navigation", {
            name: "Informations légales",
        });
        for (const label of ["Mentions légales", "Confidentialité"]) {
            await expect(tabs.getByRole("link", { name: label })).toBeVisible();
        }
        expect(
            await page.evaluate(() => document.documentElement.scrollWidth),
        ).toBeLessThanOrEqual(375);

        await page.getByText("Sommaire").click();
        await page
            .getByRole("navigation", { name: "Sommaire" })
            .getByRole("link", { name: "Bon usage" })
            .click();
        await expect(page).toHaveURL(/#bon-usage$/);
        await expect(
            page.getByRole("heading", { level: 2, name: "Bon usage" }),
        ).toBeInViewport();
    });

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
