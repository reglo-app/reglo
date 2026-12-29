import { expect, test } from "@playwright/test";

test("opens a QHSE domain page from the sidebar", async ({ page }) => {
    await page.goto("/dashboard");
    const sidebar = page.getByRole("navigation", {
        name: "Navigation principale",
    });

    await sidebar.getByRole("link", { name: "Sécurité" }).click();

    await expect(page).toHaveURL(/\/domains\/safety$/);
    await expect(
        page.getByRole("heading", { level: 1, name: "Sécurité" }),
    ).toBeVisible();
    await expect(
        sidebar.getByRole("link", { name: "Sécurité" }),
    ).toHaveAttribute("aria-current", "page");
    // A pillar is not under Tableau de bord: the breadcrumb is just "Sécurité".
    await expect(
        page
            .getByRole("navigation", { name: "Fil d'Ariane" })
            .getByRole("link", { name: "Tableau de bord" }),
    ).toHaveCount(0);
});

test("shows a French not found page for an unknown domain", async ({
    page,
}) => {
    await page.goto("/domains/finance");
    await expect(
        page.getByRole("heading", { level: 1, name: "Page introuvable" }),
    ).toBeVisible();
});

test("shows a French not found page for an unknown url", async ({ page }) => {
    const response = await page.goto("/does-not-exist");
    expect(response?.status()).toBe(404);
    await expect(
        page.getByRole("heading", { level: 1, name: "Page introuvable" }),
    ).toBeVisible();
});

test("home page shows the four blocks", async ({ page }) => {
    await page.goto("/dashboard");
    for (const title of [
        "Score QHSE",
        "Suivi des actions",
        "Alertes",
        "Prochaines actions",
        "Veille réglementaire",
    ]) {
        await expect(
            page.getByRole("heading", { level: 2, name: title }),
        ).toBeVisible();
    }
    // The pillar tile: "Environnement 77 sur 100 …".
    await page
        .getByRole("main")
        .getByRole("link", { name: /^Environnement \d+ sur 100/ })
        .click();
    await expect(page).toHaveURL(/\/domains\/environment$/);
});

for (const width of [768, 1024, 1280]) {
    test(`the level of the score is not cut at ${width}px`, async ({
        page,
    }) => {
        await page.setViewportSize({ width, height: 900 });
        await page.goto("/dashboard");
        const ring = page.getByRole("img", {
            name: "Score global : 62 sur 100",
        });
        await expect(ring).toBeVisible();

        // Longest level: the widest text this card has to hold.
        const overflow = await page
            .getByText("Maîtrisé", { exact: true })
            .first()
            .evaluate((level) => {
                level.textContent = "En structuration";
                const card = level.closest("[data-slot=card]")!;
                const text = document.createRange();
                text.selectNodeContents(level);
                return (
                    text.getBoundingClientRect().right -
                    card.getBoundingClientRect().right
                );
            });
        expect(overflow).toBeLessThan(0);
    });
}

test("home page counts the late actions and opens them", async ({ page }) => {
    await page.goto("/dashboard");
    await page
        .getByRole("main")
        .getByRole("link", { name: "1 En retard" })
        .click();

    await expect(page).toHaveURL(/\/actions\?due=overdue$/);
    await expect(page.getByLabel("Échéance", { exact: true })).toHaveValue(
        "overdue",
    );
    await expect(
        page.getByRole("link", { name: /Mettre à jour le DUERP/ }),
    ).toBeVisible();
});

test("Diagnostic appears in the sidebar only in its branch", async ({
    page,
}) => {
    const sidebar = page.getByRole("navigation", {
        name: "Navigation principale",
    });
    await page.goto("/documents");
    await expect(sidebar.getByRole("link", { name: "Diagnostic" })).toHaveCount(
        0,
    );

    await sidebar.getByRole("link", { name: "Tableau de bord" }).click();
    await sidebar.getByRole("link", { name: "Diagnostic" }).click();
    await expect(page).toHaveURL(/\/diagnostic$/);
    await expect(
        sidebar.getByRole("link", { name: "Diagnostic" }),
    ).toHaveAttribute("aria-current", "page");
});

test("goes from the dashboard to the regulatory watch", async ({ page }) => {
    await page.goto("/dashboard");
    const block = page
        .getByRole("heading", { level: 2, name: "Veille réglementaire" })
        .locator("xpath=ancestor::*[@data-slot='card'][1]");
    // The texts open on their official source, in a new tab.
    await expect(
        block.getByRole("link", { name: /exemple fictif.*nouvel onglet/ }),
    ).toHaveCount(3);
    await block.getByRole("link", { name: /Tout voir/ }).click();
    await expect(page).toHaveURL(/\/news$/);
});

test("a pillar page shows its five blocks", async ({ page }) => {
    await page.goto("/domains/safety");
    await expect(
        page.getByRole("img", { name: "Score Sécurité : 49 sur 100" }),
    ).toBeVisible();
    for (const title of [
        "Score Sécurité",
        "Actions en cours",
        "Justificatifs à renouveler",
        "Veille réglementaire",
    ]) {
        await expect(
            page.getByRole("heading", { level: 2, name: title }),
        ).toBeVisible();
    }
    await expect(page.getByText("Score par thème")).toBeVisible();
    // Nothing fictitious: every block has its data.
    await expect(page.getByText("Bientôt disponible")).toHaveCount(0);
    await expect(
        // The text itself, not its "Créer une action à partir de : …" link.
        page.getByRole("link", {
            name: /^Décret \(exemple fictif\) relatif à la prévention des risques/,
        }),
    ).toBeVisible();
});

test("switches between the views of the home page", async ({ page }) => {
    await page.goto("/dashboard");
    const views = page.getByRole("tablist", {
        name: "Vues du tableau de bord",
    });

    await views.getByRole("tab", { name: "Par domaine" }).click();
    await expect(page).toHaveURL(/\/dashboard\?vue=domaines$/);
    await expect(
        views.getByRole("tab", { name: "Par domaine" }),
    ).toHaveAttribute("aria-selected", "true");
    for (const pillar of [
        "Qualité",
        "Hygiène-Santé",
        "Sécurité",
        "Environnement",
    ]) {
        await expect(
            page
                .getByRole("main")
                .getByText(new RegExp(`Score ${pillar}`))
                .first(),
        ).toBeVisible();
    }

    await views.getByRole("tab", { name: "Historique" }).click();
    await expect(page).toHaveURL(/\/dashboard\?vue=historique$/);

    // Back in the browser returns to the previous view.
    await page.goBack();
    await expect(page).toHaveURL(/\/dashboard\?vue=domaines$/);
    await expect(
        views.getByRole("tab", { name: "Par domaine" }),
    ).toHaveAttribute("aria-selected", "true");

    await views.getByRole("tab", { name: "Vue d'ensemble" }).click();
    await expect(
        page.getByRole("heading", { level: 2, name: "Suivi des actions" }),
    ).toBeVisible();
});

test("opens a view from its URL", async ({ page }) => {
    await page.goto("/dashboard?vue=historique");
    await expect(
        page
            .getByRole("tablist", { name: "Vues du tableau de bord" })
            .getByRole("tab", { name: "Historique" }),
    ).toHaveAttribute("aria-selected", "true");
    await expect(
        page.getByRole("heading", { level: 2, name: "Suivi des actions" }),
    ).toBeHidden();
});
