import type { MetadataRoute } from "next";

import { APP_BACKGROUND_COLOR, APP_THEME_COLOR } from "@/lib/pwa";

/** Web app manifest: lets a phone or a computer install REGLO as an app. */
export default function manifest(): MetadataRoute.Manifest {
    return {
        id: "/",
        name: "REGLO",
        short_name: "REGLO",
        description:
            "REGLO accompagne les entreprises en Qualité, Hygiène-Santé, Sécurité et Environnement.",
        lang: "fr",
        // Signed out, proxy.ts sends it to the login page.
        start_url: "/dashboard",
        scope: "/",
        display: "standalone",
        background_color: APP_BACKGROUND_COLOR,
        theme_color: APP_THEME_COLOR,
        icons: [
            {
                src: "/icons/icon-192.png",
                sizes: "192x192",
                type: "image/png",
                purpose: "any",
            },
            {
                src: "/icons/icon-512.png",
                sizes: "512x512",
                type: "image/png",
                purpose: "any",
            },
            // Android cuts it to the shape of the phone: the logo stays in
            // the safe zone (centre circle, 80% of the width).
            {
                src: "/icons/icon-maskable-512.png",
                sizes: "512x512",
                type: "image/png",
                purpose: "maskable",
            },
        ],
    };
}
