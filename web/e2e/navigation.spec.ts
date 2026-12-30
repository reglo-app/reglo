import { expect, test } from "@playwright/test";

test.describe("app navigation", () => {
    test("moves between sections with the sidebar and the breadcrumb", async ({
        page,
    }) => {
        await page.goto("/dashboard");
        const sidebar = page.getByRole("navigation", {
            name: "Navigation principale",
        });

        await sidebar.getByRole("link", { name: "Plan d'actions" }).click();

        await expect(page).toHaveURL(/\/actions$/);
        await expect(
            page.getByRole("heading", { level: 1, name: "Plan d'actions" }),
        ).toBeVisible();
        await expect(
            sidebar.getByRole("link", { name: "Plan d'actions" }),
        ).toHaveAttribute("aria-current", "page");

        await page
            .getByRole("navigation", { name: "Fil d'Ariane" })
            .getByRole("link", { name: "Tableau de bord" })
            .click();
        await expect(page).toHaveURL(/\/dashboard$/);
    });

    test("uses a drawer on mobile", async ({ page }) => {
        await page.setViewportSize({ width: 375, height: 812 });
        await page.goto("/dashboard");

        await page.getByRole("button", { name: "Ouvrir le menu" }).click();
        const drawer = page.getByRole("dialog", { name: "Menu" });
        await drawer.getByRole("link", { name: "Formations" }).click();

        await expect(page).toHaveURL(/\/trainings$/);
        await expect(drawer).toBeHidden();
    });
});

test("opens the search popup from the topbar", async ({ page }) => {
    await page.goto("/dashboard");
    await page.getByRole("button", { name: "Rechercher" }).click();
    await expect(
        page.getByRole("dialog", { name: "Rechercher" }),
    ).toBeVisible();
    await expect(
        page.getByRole("searchbox", { name: "Rechercher dans REGLO" }),
    ).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toBeHidden();
});

test("searches the content and opens a result", async ({ page }) => {
    await page.goto("/dashboard");
    await page.getByRole("button", { name: "Rechercher" }).click();
    const dialog = page.getByRole("dialog", { name: "Rechercher" });
    const field = dialog.getByRole("searchbox");

    await field.fill("licorne");
    await expect(dialog.getByRole("status")).toHaveText(
        "Aucun résultat pour « licorne ».",
    );

    // Without accents nor capitals: an action, a document and a training.
    await field.fill("duerp");
    for (const title of ["Plan d'actions", "Justificatifs", "Formations"]) {
        await expect(
            dialog.getByRole("heading", { name: title }),
        ).toBeVisible();
    }
    await dialog.getByRole("link", { name: /^Mettre à jour le DUERP/ }).click();
    await expect(page).toHaveURL(/\/actions\/1$/);
    await expect(dialog).toBeHidden();
});

test("a document found from the documents page filters the list", async ({
    page,
}) => {
    await page.goto("/documents");
    await page.getByRole("button", { name: "Rechercher" }).click();
    const dialog = page.getByRole("dialog", { name: "Rechercher" });

    await dialog.getByRole("searchbox").fill("verifications");
    await dialog
        .getByRole("link", { name: /^Vérifications-extincteurs\.csv/ })
        .click();

    await expect(page).toHaveURL(/\/documents\?q=/);
    await expect(page.getByRole("searchbox", { name: "Nom" })).toHaveValue(
        "Vérifications-extincteurs.csv",
    );
});
