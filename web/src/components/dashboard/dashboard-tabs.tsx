"use client";

import { useEffect, useState } from "react";

import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
    DASHBOARD_VIEWS,
    parseDashboardView,
    type DashboardView,
} from "@/lib/dashboard-views";

function viewFromLocation(): DashboardView {
    return parseDashboardView(
        new URLSearchParams(window.location.search).get("vue") ?? undefined,
    );
}

/**
 * Wraps the header and the three views of the dashboard. The views are all
 * rendered by the server: a tab only switches the panel, without reloading,
 * and puts the view in the URL (`?vue=…`) so it can be shared. Back and
 * forward in the browser switch it too.
 */
export function DashboardViews({
    initial,
    children,
}: {
    initial: DashboardView;
    children: React.ReactNode;
}) {
    const [view, setView] = useState(initial);

    useEffect(() => {
        const onPopState = () => setView(viewFromLocation());
        window.addEventListener("popstate", onPopState);
        return () => window.removeEventListener("popstate", onPopState);
    }, []);

    function select(value: string) {
        const next = parseDashboardView(value);
        setView(next);
        // A click selects the tab twice (press, then focus): one history
        // entry per real change, or Back would stay on the same view.
        if (next === viewFromLocation()) {
            return;
        }
        const href = DASHBOARD_VIEWS.find((item) => item.key === next)?.href;
        if (href) {
            window.history.pushState(null, "", href);
        }
    }

    return (
        <Tabs value={view} onValueChange={select} className="gap-0">
            {children}
        </Tabs>
    );
}

/** The tabs, in the page header. Same sliding tab as the settings page. */
export function DashboardTabs() {
    return (
        <TabsList
            variant="segmented"
            aria-label="Vues du tableau de bord"
            // Keeps the dashboard's own track fill, not the settings one.
            className="w-fit bg-ink/6"
        >
            {DASHBOARD_VIEWS.map((item) => (
                <TabsTrigger
                    key={item.key}
                    value={item.key}
                    className="h-8 px-3.5 text-sm"
                >
                    {item.label}
                </TabsTrigger>
            ))}
        </TabsList>
    );
}
