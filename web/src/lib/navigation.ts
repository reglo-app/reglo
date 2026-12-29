import { DOMAIN_KEYS, DOMAINS, type DomainKey } from "@/lib/domains";
import {
    DashboardSquare01Icon,
    FileValidationIcon,
    Mortarboard02Icon,
    Settings01Icon,
    UserGroupIcon,
} from "@hugeicons/core-free-icons";
import { type IconSvg } from "@/components/ui/icon";

/** A sub-page of a nav item: shown under its parent, without icon. */
export type NavChild = {
    href: string;
    label: string;
    /** Breadcrumb label of its detail pages (e.g. `/actions/{id}`). */
    detailLabel?: string;
    /** Breadcrumb labels of fixed sub-pages (e.g. `/actions/nouvelle`). */
    pageLabels?: Record<string, string>;
};

export type NavItem = {
    href: string;
    label: string;
    icon: IconSvg;
    /** QHSE domain of the page, shown with its colour in the sidebar. */
    domain?: DomainKey;
    /** Sub-pages, visible in the sidebar only inside this branch. */
    children?: NavChild[];
    /** Breadcrumb label of its detail pages (e.g. `/trainings/{id}`). */
    detailLabel?: string;
};

export const HOME_ITEM: NavItem = {
    href: "/dashboard",
    label: "Tableau de bord",
    icon: DashboardSquare01Icon,
    children: [
        {
            href: "/diagnostic",
            label: "Diagnostic",
            detailLabel: "Résultat",
            pageLabels: {
                historique: "Historique",
                methode: "Méthode de calcul",
            },
        },
        {
            href: "/actions",
            label: "Plan d'actions",
            detailLabel: "Action",
            pageLabels: { nouvelle: "Nouvelle action" },
        },
        {
            href: "/signalements",
            label: "Signalements",
            pageLabels: { lieux: "QR codes et affiches" },
        },
        {
            href: "/news",
            label: "Veille réglementaire",
        },
    ],
};

export type NavSection = {
    /** Small title above the section; none for the first one. */
    title?: string;
    items: NavItem[];
};

/** Sidebar sections, in order (Paramètres is pinned at the bottom). */
export const NAV_SECTIONS: NavSection[] = [
    {
        items: [
            HOME_ITEM,
            {
                href: "/documents",
                label: "Justificatifs",
                icon: FileValidationIcon,
            },
            {
                href: "/trainings",
                label: "Formations",
                icon: Mortarboard02Icon,
                detailLabel: "Formation",
            },
            { href: "/team", label: "Équipe", icon: UserGroupIcon },
        ],
    },
    {
        title: "Domaines QHSE",
        items: DOMAIN_KEYS.map((key) => ({
            href: `/domains/${key}`,
            label: DOMAINS[key].label,
            icon: DOMAINS[key].icon,
            domain: key,
        })),
    },
];

export const NAV_ITEMS: NavItem[] = NAV_SECTIONS.flatMap((s) => s.items);

export const SETTINGS_ITEM: NavItem = {
    href: "/settings",
    label: "Paramètres",
    icon: Settings01Icon,
};

type Entry = NavChild & { item: NavItem; isChild: boolean };

const ALL_ENTRIES: Entry[] = [...NAV_ITEMS, SETTINGS_ITEM].flatMap((item) => [
    {
        href: item.href,
        label: item.label,
        detailLabel: item.detailLabel,
        item,
        isChild: false,
    },
    ...(item.children ?? []).map((child) => ({
        ...child,
        item,
        isChild: true,
    })),
]);

/** True when `pathname` is the page or one of its sub-pages. */
export function isActive(entry: { href: string }, pathname: string): boolean {
    return pathname === entry.href || pathname.startsWith(`${entry.href}/`);
}

/**
 * Nav entry (item or child) of the current page. The most specific match
 * wins, so `/actions/42` is "Plan d'actions".
 */
export function findNavEntry(pathname: string): Entry | undefined {
    return ALL_ENTRIES.filter((entry) => isActive(entry, pathname)).sort(
        (a, b) => b.href.length - a.href.length,
    )[0];
}

/** The top-level item whose branch holds the current page. */
export function findNavItem(pathname: string): NavItem | undefined {
    return findNavEntry(pathname)?.item;
}

export type Crumb = {
    label: string;
    href: string;
    icon?: IconSvg;
    domain?: DomainKey;
};

/**
 * Breadcrumb for a path: the top-level section, the sub-page if any, then
 * a detail segment. "Tableau de bord" only appears in its own branch
 * (e.g. Tableau de bord / Diagnostic), not before Justificatifs or Qualité.
 * The last crumb is the current page.
 */
export function getBreadcrumb(pathname: string): Crumb[] {
    const entry = findNavEntry(pathname);
    if (!entry) {
        return [HOME_ITEM];
    }

    const crumbs: Crumb[] = [entry.item];
    if (entry.isChild) {
        crumbs.push({ label: entry.label, href: entry.href });
    }

    if (pathname !== entry.href) {
        const detail = pathname.slice(entry.href.length + 1).split("/")[0];
        crumbs.push({
            label:
                entry.pageLabels?.[detail] ??
                entry.detailLabel ??
                decodeURIComponent(detail),
            href: `${entry.href}/${detail}`,
        });
    }

    return crumbs;
}
