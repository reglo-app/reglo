"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";

import { cn } from "@/lib/utils";
import {
    Analytics01Icon,
    Building03Icon,
    UserGroupIcon,
    UserShield01Icon,
} from "@hugeicons/core-free-icons";
import { Icon } from "@/components/ui/icon";

const LINKS = [
    { href: "/admin", label: "Organisations", icon: Building03Icon },
    { href: "/admin/utilisateurs", label: "Utilisateurs", icon: UserGroupIcon },
    { href: "/admin/equipe", label: "Équipe Réglo", icon: UserShield01Icon },
    {
        href: "/admin/statistiques",
        label: "Statistiques",
        icon: Analytics01Icon,
    },
];

/** The page of an organization belongs to "Organisations". */
function isCurrent(href: string, pathname: string | null): boolean {
    if (pathname === null) return false;
    return href === "/admin"
        ? pathname === "/admin" || pathname.startsWith("/admin/organisations")
        : pathname === href;
}

function AdminNavView({ pathname }: { pathname: string | null }) {
    return (
        <nav aria-label="Navigation du back office">
            {/* On a phone, one column per link with the icon above the name. */}
            <ul className="grid grid-cols-4 gap-1 sm:flex sm:justify-center">
                {LINKS.map(({ href, label, icon: itemIcon }) => {
                    const current = isCurrent(href, pathname);
                    return (
                        <li key={href}>
                            <Link
                                href={href}
                                aria-current={current ? "page" : undefined}
                                className={cn(
                                    "flex min-h-11 flex-col items-center justify-center gap-0.5 rounded-md px-2 text-xs font-medium transition-colors sm:min-h-10 sm:flex-row sm:gap-2 sm:px-3 sm:text-sm sm:whitespace-nowrap lg:text-base",
                                    current
                                        ? "bg-green-50 text-ink"
                                        : "text-ink-muted hover:bg-surface-subtle hover:text-ink",
                                )}
                            >
                                <Icon
                                    icon={itemIcon}
                                    aria-hidden="true"
                                    className={cn(
                                        "size-4 shrink-0",
                                        current
                                            ? "text-green-700"
                                            : "text-ink-muted",
                                    )}
                                />
                                {label}
                            </Link>
                        </li>
                    );
                })}
            </ul>
        </nav>
    );
}

function AdminNavWithPathname() {
    return <AdminNavView pathname={usePathname()} />;
}

/** The URL is read inside Suspense, like the main navigation. */
export function AdminNav() {
    return (
        <Suspense fallback={<AdminNavView pathname={null} />}>
            <AdminNavWithPathname />
        </Suspense>
    );
}
