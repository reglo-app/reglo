import { expect, test, type BrowserContext, type Page } from "@playwright/test";

// Installed app (PWA). The app only registers its service worker in
// production and these tests may run on the dev server: they register it
// themselves.
async function startServiceWorker(page: Page) {
    await page.evaluate(async () => {
        await navigator.serviceWorker.register("/sw.js");
        await navigator.serviceWorker.ready;
        if (!navigator.serviceWorker.controller) {
            await new Promise((resolve) =>
                navigator.serviceWorker.addEventListener(
                    "controllerchange",
                    resolve,
                    { once: true },
                ),
            );
        }
    });
}

// Playwright cuts the network of the page and of the service worker apart,
// and says nothing when the second one fails: the worker would then load the
// real page. Tries again until the worker itself has no network.
async function goOffline(context: BrowserContext) {
    await expect(async () => {
        await context.setOffline(false);
        await context.setOffline(true);
        const worker = context.serviceWorkers().at(-1);
        expect(worker).toBeDefined();
        const online = await worker!.evaluate(() =>
            fetch("/offline.html", { cache: "no-store" }).then(
                () => true,
                () => false,
            ),
        );
        expect(online).toBe(false);
    }).toPass({ timeout: 15_000 });
}

test("offline, a page is replaced by a clear message", async ({
    page,
    context,
}) => {
    await page.goto("/actions");
    await startServiceWorker(page);

    await goOffline(context);
    await page.goto("/documents");
    await expect(
        page.getByRole("heading", { name: "Vous êtes hors connexion" }),
    ).toBeVisible();
    // The logo is stored too.
    await expect
        .poll(() =>
            page
                .getByRole("img", { name: "REGLO" })
                .evaluate((image: HTMLImageElement) => image.naturalWidth),
        )
        .toBeGreaterThan(0);

    // Back online: the button opens the page the user asked for.
    await context.setOffline(false);
    await page.getByRole("link", { name: "Réessayer" }).click();
    await expect(page).toHaveURL(/\/documents$/);
    await expect(page.locator("#main-content")).toBeVisible();
});

test("no page or data of the organization is kept on the device", async ({
    page,
}) => {
    await page.goto("/dashboard");
    await startServiceWorker(page);
    await page.goto("/documents");
    await expect(page.locator("#main-content")).toBeVisible();

    const stored = await page.evaluate(async () => {
        const paths: string[] = [];
        for (const name of await caches.keys()) {
            const cache = await caches.open(name);
            for (const request of await cache.keys()) {
                paths.push(new URL(request.url).pathname);
            }
        }
        return paths.sort();
    });

    expect(stored).toEqual(["/brand/reglo-symbol.png", "/offline.html"]);
});

test.describe("signed out", () => {
    test.use({ storageState: { cookies: [], origins: [] } });

    test("the app can be installed from the login page", async ({
        page,
        request,
    }) => {
        await page.goto("/login");
        const href = await page
            .locator('link[rel="manifest"]')
            .getAttribute("href");

        const response = await request.get(href!);
        expect(response.ok()).toBe(true);
        const manifest = await response.json();
        expect(manifest.display).toBe("standalone");

        // None of these files may be sent to the login page.
        const files = [
            "/sw.js",
            "/offline.html",
            ...manifest.icons.map((icon: { src: string }) => icon.src),
        ];
        for (const file of files) {
            const answer = await request.get(file, { maxRedirects: 0 });
            expect(answer.status(), file).toBe(200);
        }
    });
});
