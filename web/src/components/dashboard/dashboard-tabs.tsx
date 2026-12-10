import Link from "next/link";

import { cn } from "@/lib/utils";

/** Views of the dashboard, in the URL as `?vue=…` (none for the overview). */
export const DASHBOARD_VIEWS = [
    { key: "ensemble", label: "Vue d'ensemble", href: "/dashboard" },
    { key: "domaines", label: "Par domaine", href: "/dashboard?vue=domaines" },
    {
        key: "historique",
        label: "Historique",
        href: "/dashboard?vue=historique",
    },
] as const;

export type DashboardView = (typeof DASHBOARD_VIEWS)[number]["key"];

/** Unknown or missing values fall back to the overview. */
export function parseDashboardView(value: unknown): DashboardView {
    return (
        DASHBOARD_VIEWS.find((view) => view.key === value)?.key ?? "ensemble"
    );
}

/**
 * Segmented links between the views: each view has its own URL, so it can
 * be shared and the browser history works. The current one is raised.
 */
export function DashboardTabs({ current }: { current: DashboardView }) {
    return (
        <nav aria-label="Vues du tableau de bord">
            {/* Outer radius = tab radius (9px) + padding (4px), so both
                corners follow the same curve. */}
            <ul className="flex w-fit max-w-full gap-1 overflow-x-auto rounded-[13px] bg-ink/6 p-1">
                {DASHBOARD_VIEWS.map((view) => {
                    const active = view.key === current;
                    return (
                        <li key={view.key}>
                            <Link
                                href={view.href}
                                aria-current={active ? "page" : undefined}
                                className={cn(
                                    "flex h-8 items-center rounded-[9px] px-3.5 text-sm whitespace-nowrap transition-[background-color,color,box-shadow] duration-200",
                                    active
                                        ? "bg-white font-medium text-ink shadow-[0_1px_3px_rgba(10,61,64,0.14),0_4px_10px_rgba(7,42,43,0.06)]"
                                        : "text-ink-muted hover:bg-white/60 hover:text-ink",
                                )}
                            >
                                {view.label}
                            </Link>
                        </li>
                    );
                })}
            </ul>
        </nav>
    );
}
