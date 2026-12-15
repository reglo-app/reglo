import { execFileSync } from "node:child_process";
import path from "node:path";

import { expect as baseExpect, test, type Page } from "@playwright/test";

// Mandatory onboarding of the first administrator of a new client.
//
// With mock data (default, CI): the mock client has finished its onboarding,
// so a left-over onboarding cookie only sends it back to the dashboard.
//
// The whole journey needs the real API and its e-mails: it runs against the
// Docker stack (`make up`), from the host, with
//   E2E_FULL_STACK=1 E2E_BASE_URL=http://localhost:3000 npx playwright test e2e/onboarding.spec.ts
// It creates the organization with the console command, reads the activation
// e-mail in Mailpit, then goes through the four steps.

// The dev server of the Docker stack compiles each page on first visit.
const expect = process.env.E2E_FULL_STACK
    ? baseExpect.configure({ timeout: 60_000 })
    : baseExpect;

test("a client whose onboarding is over goes back to the dashboard", async ({
    page,
    context,
    baseURL,
}) => {
    test.skip(!!process.env.E2E_FULL_STACK, "Needs the mock data");
    await context.addCookies([
        {
            name: "reglo_onboarding",
            value: "1",
            domain: new URL(baseURL ?? "http://localhost").hostname,
            path: "/",
        },
    ]);

    await page.goto("/actions");

    // proxy → /onboarding → finished → /onboarding/terminer → /dashboard
    await expect(page).toHaveURL(/\/dashboard$/);
    const cookies = await context.cookies();
    expect(cookies.map((cookie) => cookie.name)).not.toContain(
        "reglo_onboarding",
    );
});

const MAILPIT_URL = process.env.E2E_MAILPIT_URL ?? "http://localhost:8025";
const REPO_ROOT = path.resolve(__dirname, "../..");

/** Runs a console command of the API in the Docker stack. */
function runConsole(...args: string[]) {
    execFileSync(
        "docker",
        ["compose", "exec", "-T", "api", "php", "bin/console", ...args],
        { cwd: REPO_ROOT, stdio: "pipe" },
    );
}

/** Path of the activation link in the latest e-mail sent to `email`. */
async function activationPath(email: string): Promise<string> {
    for (let attempt = 0; attempt < 20; attempt++) {
        const search = await fetch(
            `${MAILPIT_URL}/api/v1/search?query=${encodeURIComponent(`to:"${email}"`)}`,
        ).then((response) => response.json());
        const id = search.messages?.[0]?.ID;
        if (id) {
            const message = await fetch(
                `${MAILPIT_URL}/api/v1/message/${id}`,
            ).then((response) => response.json());
            const match = /\/activation\?token=[\w-]+/.exec(message.Text);
            if (match) return match[0];
        }
        await new Promise((resolve) => setTimeout(resolve, 500));
    }
    throw new Error(`No activation e-mail for ${email}`);
}

/** Answers the current question with its first choice. */
async function answerFirstChoice(page: Page) {
    const radios = page.getByRole("radio");
    const checkboxes = page.getByRole("checkbox");
    await expect(radios.or(checkboxes).first()).toBeVisible();
    if ((await radios.count()) > 0) {
        // The styled label covers the native input.
        await radios.first().check({ force: true });
        return;
    }
    // Several choices: "Aucune de ces réponses" is an answer too.
    await page
        .getByRole("checkbox", { name: "Aucune de ces réponses" })
        .check({ force: true });
}

test.describe("first administrator of a new client", () => {
    test.skip(
        !process.env.E2E_FULL_STACK,
        "Needs the Docker stack (see the top of this file)",
    );
    test.use({ storageState: { cookies: [], origins: [] } });
    test.setTimeout(600_000);

    test("goes through the four steps before the app", async ({ page }) => {
        const stamp = Date.now();
        const email = `camille.${stamp}@onboarding.test`;
        const password = "Onboarding-E2E-2026";
        runConsole(
            "app:create-organization",
            `Atelier E2E ${stamp}`,
            email,
            "Camille",
            "Martin",
        );

        // Activation, then login: straight to the onboarding.
        await page.goto(await activationPath(email));
        await page.getByLabel("Mot de passe", { exact: true }).fill(password);
        await page.getByLabel("Confirmez le mot de passe").fill(password);
        await page.getByRole("button", { name: "Activer mon compte" }).click();
        await expect(page).toHaveURL(/\/login\?activated=1$/);
        await page.getByLabel("Adresse e-mail").fill(email);
        await page.getByLabel("Mot de passe", { exact: true }).fill(password);
        await page.getByRole("button", { name: "Se connecter" }).click();

        // Step 1
        await expect(page).toHaveURL(/\/onboarding$/);
        await expect(
            page.getByRole("heading", {
                level: 1,
                name: "Bienvenue sur REGLO, Camille",
            }),
        ).toBeVisible();
        await expect(
            page.getByRole("listitem").filter({ hasText: "Bienvenue" }).first(),
        ).toHaveAttribute("aria-current", "step");

        // Nothing else is reachable meanwhile.
        await page.goto("/dashboard");
        await expect(page).toHaveURL(/\/onboarding$/);

        await page.getByRole("link", { name: "Commencer" }).click();

        // Step 2
        await expect(
            page.getByRole("heading", {
                name: "Parlez-nous de votre organisation",
            }),
        ).toBeVisible();
        await page
            .getByLabel("Nom de l'organisation")
            .fill(`Atelier Martin ${stamp}`);
        await page.getByText("Industrie", { exact: true }).click();
        await page.getByText("10 à 49", { exact: true }).click();
        await page.getByText("1 site", { exact: true }).click();
        await page.getByRole("button", { name: "Continuer" }).click();

        // Step 3: one question per screen, saved at once.
        await expect(page).toHaveURL(/\/onboarding\/diagnostic$/);
        for (;;) {
            await answerFirstChoice(page);
            await expect(page.getByText("Réponse enregistrée")).toBeVisible();
            const review = page.getByRole("button", { name: "Récapitulatif" });
            if (await review.isVisible()) {
                await review.click();
                break;
            }
            await page.getByRole("button", { name: "Suivant" }).click();
        }
        await page
            .getByRole("button", { name: "Valider le diagnostic" })
            .click();

        // Step 4
        await expect(page).toHaveURL(/\/onboarding\/score$/);
        await expect(
            page.getByRole("heading", { name: "Voici votre point de départ" }),
        ).toBeVisible();
        await expect(
            page.getByRole("img", { name: /^Score global : \d+ sur 100$/ }),
        ).toBeVisible();
        await expect(
            page.getByRole("link", {
                name: "Invitez votre équipe à votre organisation",
            }),
        ).toHaveAttribute("href", "/team?inviter=1");

        await page
            .getByRole("link", { name: "Accéder à mon tableau de bord" })
            .click();
        await expect(page).toHaveURL(/\/dashboard$/);
        // The app is open now.
        await page.goto("/actions");
        await expect(page).toHaveURL(/\/actions$/);
    });
});
