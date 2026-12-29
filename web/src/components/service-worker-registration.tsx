"use client";

import { useEffect } from "react";

/**
 * Registers public/sw.js (offline page of the installed app). Production
 * only: in development it would stay in the browser for every project served
 * on the same port.
 */
export function ServiceWorkerRegistration() {
    useEffect(() => {
        if (
            process.env.NODE_ENV !== "production" ||
            !("serviceWorker" in navigator)
        ) {
            return;
        }

        navigator.serviceWorker
            .register("/sw.js", { scope: "/", updateViaCache: "none" })
            .catch(() => {
                // Refused by the browser (private window, for example): the
                // app works the same, without its offline page.
            });
    }, []);

    return null;
}
