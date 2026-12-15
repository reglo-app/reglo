import { unstable_rethrow } from "next/navigation";

import { NotificationsMenu } from "@/components/shell/notifications-menu";
import { api, canEdit } from "@/lib/api";
import { loadRegulatoryTexts } from "@/lib/news/load";
import { buildNotifications, type AppNotification } from "@/lib/notifications";

async function loadNotifications(): Promise<AppNotification[]> {
    const user = await api.getCurrentUser();
    // The REGLO team has no organization: nothing to follow.
    if (user.organization === null) return [];

    const [overview, documentsToRenew, news, reports] = await Promise.all([
        api.getActionsOverview(),
        api.getDocuments({ validity: "to_renew", sort: "validity" }),
        loadRegulatoryTexts(),
        // Readers cannot handle a report: nothing to tell them.
        canEdit(user.role) ? api.getReports("new") : [],
    ]);
    return buildNotifications({
        today: overview.today,
        overview,
        documentsToRenew,
        news: news?.items ?? [],
        reports,
    });
}

/** Loads the notifications of the signed-in user for the topbar bell. */
export async function CurrentNotifications() {
    let notifications: AppNotification[] = [];
    try {
        notifications = await loadNotifications();
    } catch (error) {
        // Redirects (expired session) go through; any other failure only
        // empties the bell, the page itself still works.
        unstable_rethrow(error);
    }
    return <NotificationsMenu notifications={notifications} />;
}
