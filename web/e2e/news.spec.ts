import { expect, test } from "@playwright/test";

// Pages use mock data here (see playwright.config.ts): fictitious examples.
// The texts of the data service are covered by the API tests.
test("filters the regulatory watch by pillar", async ({ page }) => {
    await page.goto("/news");
    await expect(
        page.getByRole("heading", { level: 1, name: "Veille réglementaire" }),
    ).toBeVisible();
    await expect(page.getByRole("main").getByRole("status")).toHaveText(
        "4 textes officiels",
    );

    await page
        .getByLabel("Domaine", { exact: true })
        .selectOption("environment");
    await expect(page).toHaveURL(/domain=environment/);
    await expect(page.getByRole("main").getByRole("status")).toHaveText(
        "2 textes officiels",
    );

    // The text itself, not its "Créer une action à partir de : …" link.
    const text = page.getByRole("link", {
        name: /^Arrêté \(exemple fictif\) relatif au tri des déchets/,
    });
    await expect(text).toHaveAttribute("target", "_blank");
    await expect(text).toHaveAttribute("href", /^https:\/\//);
});

test("opens a pillar's watch from its page", async ({ page }) => {
    await page.goto("/domains/quality");
    await page
        .getByRole("link", { name: "Tout voir : veille réglementaire" })
        .click();

    await expect(page).toHaveURL(/\/news\?domain=quality$/);
    await expect(page.getByLabel("Domaine", { exact: true })).toHaveValue(
        "quality",
    );
    await expect(page.getByRole("main").getByRole("status")).toHaveText(
        "1 texte officiel",
    );
});

test("turns a text of the watch into a prefilled action", async ({ page }) => {
    await page.goto("/news?domain=environment");

    await page
        .getByRole("link", {
            name: /Créer une action à partir de : Arrêté \(exemple fictif\) relatif au tri/,
        })
        .click();

    await expect(page).toHaveURL(/\/actions\/nouvelle\?/, { timeout: 30_000 });
    await expect(page.locator("form").getByLabel("Titre")).toHaveValue(
        /^Analyser : Arrêté \(exemple fictif\) relatif au tri/,
    );
    // In the form: Next.js keeps the watch page, hidden, with its own filter.
    const form = page.locator("form");
    await expect(form.getByLabel("Domaine", { exact: true })).toHaveValue(
        "environment",
    );
    await expect(page.getByLabel("Description (facultatif)")).toHaveValue(
        /Texte officiel : https:\/\//,
    );
});
