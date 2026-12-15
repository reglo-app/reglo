/**
 * Legal pages, public whether signed in or not (see proxy.ts). Their texts
 * are provisional: the privacy policy and the user charter come from the
 * drafts of the data team (data-service/docs/10 and 11), limited to what
 * the application really does.
 */
export const LEGAL_PAGES = [
    { href: "/mentions-legales", label: "Mentions légales" },
    { href: "/confidentialite", label: "Confidentialité" },
    { href: "/charte-utilisation", label: "Charte d'utilisation" },
] as const;

export const LEGAL_PATHS: readonly string[] = LEGAL_PAGES.map(
    (page) => page.href,
);

/** Address for every question, data requests included. */
export const CONTACT_EMAIL = "contact@reglo.site";

/** Date of the current version of the texts. */
export const LEGAL_VERSION_DATE = "14 décembre 2026";
