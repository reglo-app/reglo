import { expect, test, type Locator, type Page } from "@playwright/test";

// Pages use mock data here (see playwright.config.ts): the answer of the web
// server to the upload is simulated; the checks of the file are covered by
// the API tests.
const PDF = {
    name: "duerp-2026.pdf",
    mimeType: "application/pdf",
    buffer: Buffer.from("%PDF-1.4\n"),
};

/**
 * The page streams: a file chosen before the uploader is hydrated is
 * ignored. Choose it again until the uploader reacts.
 */
async function untilTheUploaderReacts(
    page: Page,
    act: () => Promise<void>,
    reaction: Locator,
) {
    await expect(async () => {
        await act();
        await expect(reaction).toBeVisible({ timeout: 1_000 });
    }).toPass({ timeout: 15_000 });
}

test("deposits a document", async ({ page }) => {
    await page.route("**/document-files", (route) =>
        route.fulfill({ status: 201, json: { id: "9" } }),
    );
    await page.goto("/documents");

    await untilTheUploaderReacts(
        page,
        async () => {
            await page
                .getByLabel("Domaine (facultatif)")
                .selectOption("safety");
            await page.getByLabel("Fichier à déposer").setInputFiles(PDF);
        },
        page.getByText("« duerp-2026.pdf » est déposé."),
    );
    await expect(
        page.getByRole("alert").filter({ hasText: "format" }),
    ).toHaveCount(0);
});

test("refuses a format, and shows why the server refused a file", async ({
    page,
}) => {
    await page.route("**/document-files", (route) =>
        route.fulfill({
            status: 422,
            json: {
                error: "Ce format n'est pas accepté. Déposez un PDF, une image (PNG, JPEG) ou un tableur (XLSX, CSV).",
                code: "invalid_type",
            },
        }),
    );
    await page.goto("/documents");

    // Refused by its extension, nothing is sent.
    let sent = false;
    page.on("request", (request) => {
        if (request.url().endsWith("/document-files")) sent = true;
    });
    const refusal = page.getByRole("alert").filter({ hasText: "format" });
    await untilTheUploaderReacts(
        page,
        () =>
            page.getByLabel("Fichier à déposer").setInputFiles({
                name: "notes.docx",
                mimeType: "application/msword",
                buffer: Buffer.from("x"),
            }),
        refusal,
    );
    expect(sent).toBe(false);

    // Refused by its content: a false PDF.
    await page.getByLabel("Fichier à déposer").setInputFiles(PDF);
    await expect.poll(() => sent).toBe(true);
    await expect(refusal).toBeVisible();
    await expect(page.getByText("est déposé")).toHaveCount(0);
});

test("opens a document with a click on its name", async ({ page }) => {
    await page.goto("/documents");

    await page.getByRole("button", { name: "Voir DUERP-2026.pdf" }).click();
    const dialog = page.getByRole("dialog", { name: "DUERP-2026.pdf" });
    await expect(dialog.getByTitle("Aperçu de DUERP-2026.pdf")).toHaveAttribute(
        "src",
        "/document-files/1?view=1",
    );
    await expect(
        dialog.getByRole("link", { name: "Télécharger" }),
    ).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
});

test("shows a table in the page", async ({ page }) => {
    await page.route("**/document-files/4", (route) =>
        route.fulfill({
            contentType: "text/csv",
            body: "date;contrôle\n2026-09-15;extincteurs\n",
        }),
    );
    await page.goto("/documents");

    await page
        .getByRole("button", { name: "Voir Vérifications-extincteurs.csv" })
        .click();

    await expect(
        page.getByRole("columnheader", { name: "contrôle" }),
    ).toBeVisible();
    await expect(page.getByRole("cell", { name: "extincteurs" })).toBeVisible();
});

test("lists the documents with what identifies them", async ({ page }) => {
    await page.goto("/documents");

    const item = page
        .getByRole("listitem")
        .filter({ hasText: "DUERP-2026.pdf" });
    await expect(item).toContainText("PDF");
    await expect(item).toContainText("2,3 Mo");
    await expect(item).toContainText("Camille Martin");
    await expect(
        item.getByRole("link", { name: "Télécharger DUERP-2026.pdf" }),
    ).toHaveAttribute("href", "/document-files/1");
});

test("finds documents with the filters, and keeps them on reload", async ({
    page,
}) => {
    await page.goto("/documents");

    await page.getByLabel("Format").selectOption("spreadsheet");

    await expect(page).toHaveURL(/\/documents\?format=spreadsheet$/);
    await expect(page.getByRole("main").getByRole("status")).toHaveText(
        "2 justificatifs",
    );
    await expect(
        page.getByRole("button", { name: "Voir DUERP-2026.pdf" }),
    ).toHaveCount(0);

    await page.reload();
    await expect(page.getByLabel("Format")).toHaveValue("spreadsheet");
    await page.getByLabel("Nom").fill("extincteurs");
    await expect(page).toHaveURL(/q=extincteurs/);
    await expect(page.getByRole("main").getByRole("status")).toHaveText(
        "1 justificatif",
    );

    await page.getByRole("button", { name: "Effacer les filtres" }).click();
    await expect(page.getByRole("main").getByRole("status")).toHaveText(
        "4 justificatifs",
    );
});

test("goes from a document to the action it proves, and back", async ({
    page,
}) => {
    await page.goto("/documents");

    await page
        .getByRole("list", { name: "Ce que prouve DUERP-2026.pdf" })
        .getByRole("link", { name: "Mettre à jour le DUERP" })
        .click();

    await expect(page).toHaveURL(/\/actions\/1$/, { timeout: 30_000 });
    const evidence = page.getByRole("heading", { name: "Justificatifs" });
    await expect(evidence).toBeVisible();
    await expect(
        page.getByRole("link", { name: "Télécharger DUERP-2026.pdf" }),
    ).toHaveAttribute("href", "/document-files/1");

    await page.getByRole("button", { name: "Joindre un justificatif" }).click();
    const dialog = page.getByRole("dialog", {
        name: "Joindre un justificatif",
    });
    // Already linked: not offered again.
    await expect(
        dialog.getByRole("button", { name: "Joindre DUERP-2026.pdf" }),
    ).toHaveCount(0);
    await expect(
        dialog.getByRole("button", {
            name: "Joindre Registre des contrôles.xlsx",
        }),
    ).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
});

test("shows and filters the documents to renew", async ({ page }) => {
    await page.goto("/documents");
    await expect(page.getByText(/^Expiré le /).first()).toBeVisible();

    // Exact: the "Date de validité de …" buttons have "Validité" in their name.
    await page.getByLabel("Validité", { exact: true }).selectOption("to_renew");
    await expect(page).toHaveURL(/validity=to_renew/);
    // The mock documents with a past or close expiry only.
    await expect(
        page.getByRole("list", { name: "Justificatifs" }).getByRole("listitem"),
    ).not.toHaveCount(4);
    await expect(
        page.getByLabel("Valable jusqu'au (facultatif)"),
    ).toBeVisible();
});

test("offers the dossier for an auditor, for one pillar", async ({ page }) => {
    await page.goto("/documents");

    await expect(
        page.getByRole("heading", { level: 2, name: "Prêt pour le contrôle" }),
    ).toBeVisible();
    await page.getByLabel("Domaine du dossier").selectOption("environment");
    await expect(
        page.getByRole("link", { name: "Télécharger le dossier (ZIP)" }),
    ).toHaveAttribute("href", "/audit-dossier?domain=environment");
});
