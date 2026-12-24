import type { NextConfig } from "next";

import {
    commonSecurityHeaders,
    PAGE_SOURCE,
    pageSecurityHeaders,
} from "./src/lib/security-headers";

const dev = process.env.NODE_ENV !== "production";

const nextConfig: NextConfig = {
    output: "standalone",
    // CYB-02: no "X-Powered-By: Next.js" header (do not reveal the stack)
    poweredByHeader: false,
    async headers() {
        return [
            { source: "/:path*", headers: commonSecurityHeaders() },
            { source: PAGE_SOURCE, headers: pageSecurityHeaders(dev) },
        ];
    },
    cacheComponents: true,
    partialPrefetching: true,
    experimental: {
        // Profile photos go through a server action: 5 MB image plus the
        // form overhead (the API checks the real limit).
        serverActions: { bodySizeLimit: "6mb" },
    },
    // The home page is the dashboard.
    async redirects() {
        return [{ source: "/", destination: "/dashboard", permanent: false }];
    },
    turbopack: {
        rules: {
            "*.css": {
                loaders: ["@tailwindcss/turbopack"],
                as: "*.css",
            },
        },
    },
};

export default nextConfig;
