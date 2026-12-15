import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";

import {
    NotificationsMenu,
    READ_KEY,
} from "@/components/shell/notifications-menu";
import {
    NOTICE_KEY,
    PlatformAdminNotice,
} from "@/components/shell/platform-admin-notice";
import type { AppNotification } from "@/lib/notifications";

const notifications: AppNotification[] = [
    {
        id: "action-1-late",
        kind: "action",
        title: "Mettre à jour le DUERP",
        detail: "En retard de 3 jours",
        href: "/actions/1",
        external: false,
        urgent: true,
    },
    {
        id: "news-demo-1",
        kind: "news",
        title: "Décret relatif à la prévention",
        detail: "Publié le 24 nov. 2026",
        href: "https://www.legifrance.gouv.fr/",
        external: true,
        urgent: false,
    },
];

beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
});

describe("NotificationsMenu", () => {
    it("counts the unread notifications on the bell", async () => {
        render(<NotificationsMenu notifications={notifications} />);
        expect(
            await screen.findByRole("button", {
                name: "Notifications, 2 non lues",
            }),
        ).toBeInTheDocument();
    });

    it("lists the notifications with their links", async () => {
        const user = userEvent.setup();
        render(<NotificationsMenu notifications={notifications} />);
        await user.click(
            await screen.findByRole("button", { name: /Notifications, 2/ }),
        );
        expect(
            screen.getByRole("menuitem", { name: /Mettre à jour le DUERP/ }),
        ).toHaveAttribute("href", "/actions/1");
        const news = screen.getByRole("menuitem", { name: /Décret/ });
        expect(news).toHaveAttribute("target", "_blank");
        expect(news).toHaveAttribute("rel", "noopener noreferrer");
    });

    it("marks everything as read and remembers it", async () => {
        const user = userEvent.setup();
        const { unmount } = render(
            <NotificationsMenu notifications={notifications} />,
        );
        await user.click(
            await screen.findByRole("button", { name: /Notifications, 2/ }),
        );
        await user.click(
            screen.getByRole("button", { name: "Tout marquer comme lu" }),
        );
        expect(JSON.parse(localStorage.getItem(READ_KEY) ?? "[]")).toEqual([
            "action-1-late",
            "news-demo-1",
        ]);
        unmount();

        render(<NotificationsMenu notifications={notifications} />);
        expect(
            await screen.findByRole("button", { name: "Notifications" }),
        ).toBeInTheDocument();
    });

    it("shows a new notification as unread", async () => {
        localStorage.setItem(READ_KEY, JSON.stringify(["action-1-late"]));
        render(<NotificationsMenu notifications={notifications} />);
        expect(
            await screen.findByRole("button", {
                name: "Notifications, 1 non lue",
            }),
        ).toBeInTheDocument();
    });

    it("says when there is nothing", async () => {
        const user = userEvent.setup();
        render(<NotificationsMenu notifications={[]} />);
        await user.click(screen.getByRole("button", { name: "Notifications" }));
        expect(
            screen.getByText("Aucune notification pour le moment."),
        ).toBeInTheDocument();
    });
});

describe("PlatformAdminNotice", () => {
    it("warns the REGLO team once per browser session", async () => {
        const user = userEvent.setup();
        const { unmount } = render(<PlatformAdminNotice />);
        expect(
            await screen.findByRole("dialog", {
                name: "Vous êtes administrateur REGLO",
            }),
        ).toBeInTheDocument();
        expect(
            screen.getByRole("link", { name: "Interface administrateur" }),
        ).toHaveAttribute("href", "/admin");

        await user.click(
            screen.getByRole("button", { name: "Continuer quand même" }),
        );
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
        expect(sessionStorage.getItem(NOTICE_KEY)).toBe("true");
        unmount();

        render(<PlatformAdminNotice />);
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
});
