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
