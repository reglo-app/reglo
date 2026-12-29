/*
 * Service worker of the installed app (PWA). It only shows a clear page when
 * the phone has no network.
 *
 * It must NEVER cache a page, a document or an API answer: they hold the data
 * of one organization and would stay on the device after the user signs out.
 * Only the public files listed below are stored.
 *
 * Change the version when one of these files changes.
 */
const CACHE = "reglo-offline-v1";
const OFFLINE_PAGE = "/offline.html";
const FILES = [OFFLINE_PAGE, "/brand/reglo-symbol.png"];

self.addEventListener("install", (event) => {
    event.waitUntil(
        caches
            .open(CACHE)
            .then((cache) =>
                cache.addAll(
                    FILES.map((file) => new Request(file, { cache: "reload" })),
                ),
            )
            .then(() => self.skipWaiting()),
    );
});

self.addEventListener("activate", (event) => {
    event.waitUntil(
        caches
            .keys()
            .then((names) =>
                Promise.all(
                    names
                        .filter((name) => name !== CACHE)
                        .map((name) => caches.delete(name)),
                ),
            )
            .then(() => self.clients.claim()),
    );
});

self.addEventListener("fetch", (event) => {
    const { request } = event;

    // Opening or reloading a page: always the network, never a stored copy.
    // "document" leaves out the PDF previews, which are frames.
    if (
        request.method === "GET" &&
        request.mode === "navigate" &&
        request.destination === "document"
    ) {
        event.respondWith(
            fetch(request).catch(async () => {
                const offline = await caches.match(OFFLINE_PAGE);
                return offline ?? Response.error();
            }),
        );
        return;
    }

    // The logo of the offline page. Everything else goes to the network as if
    // there were no service worker.
    if (new URL(request.url).pathname === FILES[1]) {
        event.respondWith(
            fetch(request).catch(async () => {
                const file = await caches.match(FILES[1]);
                return file ?? Response.error();
            }),
        );
    }
});
