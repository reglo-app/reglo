import { expect, test } from "@playwright/test";

const FORM = "/signaler/0123456789abcdef0123456789abcdef";

// US-20. Pages use mock data here: the sending itself is answered by the
// test, the API tests cover the rest.
test.describe("report from a QR code", () => {
    // A phone on site, without any account
    test.use({
        storageState: { cookies: [], origins: [] },
        viewport: { width: 375, height: 812 },
    });

    test("sends a danger without account", async ({ page }) => {
        await page.route("**/report-files/*", (route) =>
            route.fulfill({ status: 201, json: { received: true } }),
        );
        await page.goto(FORM);

        await expect(
            page.getByRole("heading", { level: 1, name: "Signaler un danger" }),
        ).toBeVisible();
        await expect(page.getByText("Atelier Démo")).toBeVisible();
        await expect(page.getByRole("link", { name: "112" })).toBeVisible();

        await page.getByText("Situation dangereuse").click();
        await page
            .getByLabel("Qu'avez-vous vu ?")
            .fill("Flaque d'huile devant la presse 3.");
        await page
            .getByRole("button", { name: "Envoyer le signalement" })
            .click();

        await expect(
            page.getByRole("heading", {
                name: "Merci, votre signalement est envoyé",
            }),
        ).toBeVisible();
    });

    test("a code that does not exist says what to do", async ({ page }) => {
        await page.goto("/signaler/unknown");

        await expect(
            page.getByText("Ce QR code ne fonctionne plus."),
        ).toBeVisible();
        await expect(page).toHaveURL(/\/signaler\/unknown$/);
    });
});

test("a report becomes a prefilled action", async ({ page }) => {
    await page.goto("/signalements");
    await page
        .getByRole("link", { name: /Créer une action : Situation dangereuse/ })
        .click();

    await expect(page).toHaveURL(/\/actions\/nouvelle\?signalement=1$/);
    await expect(page.getByLabel("Titre")).toHaveValue(/^Atelier A : Flaque/);
    await expect(page.getByLabel("Domaine")).toHaveValue("safety");
    await expect(page.getByLabel("Type")).toHaveValue("corrective");
});
