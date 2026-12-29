/**
 * Security headers of the web app (CYB-02), set by next.config.ts on every
 * response. The API sets its own (api/src/Security/SecurityHeadersListener).
 */

/** Hosts of the training videos (VIDEO_HOSTS in the API's TrainingCatalog). */
const VIDEO_HOSTS = [
    "https://www.youtube-nocookie.com",
    "https://player.vimeo.com",
];

/**
 * Content-Security-Policy of the pages. Scripts and styles may be inline:
 * Next.js writes its own inline scripts, and a nonce would make every page
 * dynamic (no more prerendering). Everything else only comes from the app
 * itself, and no other site may frame it.
 */
export function contentSecurityPolicy(dev: boolean): string {
    const directives: Record<string, string[]> = {
        "default-src": ["'self'"],
        // Development only: React Refresh evaluates code.
        "script-src": [
            "'self'",
            "'unsafe-inline'",
            ...(dev ? ["'unsafe-eval'"] : []),
        ],
        "style-src": ["'self'", "'unsafe-inline'"],
        "img-src": ["'self'", "data:", "blob:"],
        "font-src": ["'self'"],
        // Development only: hot reload over a WebSocket.
        "connect-src": ["'self'", ...(dev ? ["ws:"] : [])],
        // PDF previews (same origin) and training videos.
        "frame-src": ["'self'", ...VIDEO_HOSTS],
        "media-src": ["'self'"],
        "object-src": ["'none'"],
        "base-uri": ["'self'"],
        "form-action": ["'self'"],
        "frame-ancestors": ["'self'"],
    };

    return Object.entries(directives)
        .map(([name, values]) => `${name} ${values.join(" ")}`)
        .join("; ");
}

type Header = { key: string; value: string };

/** Headers for every response, files included. */
export function commonSecurityHeaders(): Header[] {
    return [
        // Browsers ignore it over plain HTTP (local development).
        {
            key: "Strict-Transport-Security",
            value: "max-age=31536000; includeSubDomains",
        },
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
        },
    ];
}

/**
 * Headers for the pages only. The file routes (document-files,
 * report-files) pass on the stricter policy set by the API for each file.
 */
export function pageSecurityHeaders(dev: boolean): Header[] {
    return [
        { key: "Content-Security-Policy", value: contentSecurityPolicy(dev) },
        // SAMEORIGIN, not DENY: the app frames its own PDF previews.
        { key: "X-Frame-Options", value: "SAMEORIGIN" },
    ];
}

/** Paths of the pages: everything except the file routes. */
export const PAGE_SOURCE = "/((?!document-files|report-files).*)";
