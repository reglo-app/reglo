"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Icon, type IconSvg } from "@/components/ui/icon";
import type { AppNotification, NotificationKind } from "@/lib/notifications";
import { cn } from "@/lib/utils";
import {
    CheckListIcon,
    File02Icon,
    LinkSquare02Icon,
    Megaphone01Icon,
    News01Icon,
    Notification01Icon,
} from "@hugeicons/core-free-icons";

export const READ_KEY = "reglo.notifications.read";

const KINDS: Record<NotificationKind, { label: string; icon: IconSvg }> = {
    report: { label: "Signalement", icon: Megaphone01Icon },
    action: { label: "Action", icon: CheckListIcon },
    document: { label: "Justificatif", icon: File02Icon },
    news: { label: "Veille réglementaire", icon: News01Icon },
};

function readStored(): string[] {
    try {
        const value: unknown = JSON.parse(
            localStorage.getItem(READ_KEY) ?? "[]",
        );
        return Array.isArray(value)
            ? value.filter((id) => typeof id === "string")
            : [];
    } catch {
        return [];
    }
}

/**
 * The bell of the topbar: late actions, documents to renew and new
 * regulatory texts. What has been read is kept in this browser.
 */
export function NotificationsMenu({
    notifications,
}: {
    notifications: AppNotification[];
}) {
    const [read, setRead] = useState<string[] | null>(null);

    useEffect(() => {
        // eslint-disable-next-line react-hooks/set-state-in-effect -- read once from browser storage
        setRead(readStored());
    }, []);

    function save(ids: string[]) {
        // Only the current notifications: the list does not grow forever.
        const kept = ids.filter((id) =>
            notifications.some((item) => item.id === id),
        );
        setRead(kept);
        try {
            localStorage.setItem(READ_KEY, JSON.stringify(kept));
        } catch {
            // Storage unavailable: read for this page only.
        }
    }

    // Before the storage is read, nothing counts as unread (no flash).
    const isRead = (id: string) => read === null || read.includes(id);
    const unread = notifications.filter((item) => !isRead(item.id)).length;

    return (
        <DropdownMenu modal={false}>
            <DropdownMenuTrigger asChild>
                <Button
                    variant="toolbar"
                    size="toolbar-icon"
                    className="relative aria-expanded:brightness-98"
                    aria-label={
                        unread > 0
                            ? `Notifications, ${unread} non lue${unread > 1 ? "s" : ""}`
                            : "Notifications"
                    }
                >
                    <Icon icon={Notification01Icon} />
                    {unread > 0 && (
                        <span
                            aria-hidden="true"
                            className="absolute -top-1.5 -right-1.5 flex min-w-5 items-center justify-center rounded-full bg-danger px-1 text-[0.6875rem] leading-5 font-semibold text-white ring-2 ring-white"
                        >
                            {unread > 9 ? "9+" : unread}
                        </span>
                    )}
                </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent
                align="end"
                className="w-[min(24rem,calc(100vw-2rem))] p-0"
            >
                <div className="flex items-center justify-between gap-2 border-b border-border px-3 py-2.5">
                    <h2 className="text-sm font-semibold text-ink">
                        Notifications
                    </h2>
                    {unread > 0 && (
                        <button
                            type="button"
                            onClick={() =>
                                save(notifications.map((item) => item.id))
                            }
                            className="rounded-sm px-1 text-xs font-medium text-green-800 underline-offset-2 hover:underline"
                        >
                            Tout marquer comme lu
                        </button>
                    )}
                </div>
                {notifications.length === 0 ? (
                    <p className="px-3 py-6 text-center text-sm text-ink-muted">
                        Aucune notification pour le moment.
                    </p>
                ) : (
                    <ul className="max-h-[min(28rem,70vh)] overflow-y-auto p-1">
                        {notifications.map((item) => {
                            const { label, icon } = KINDS[item.kind];
                            const unreadItem = !isRead(item.id);
                            const content = (
                                <>
                                    <span
                                        className={cn(
                                            "mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full",
                                            item.urgent
                                                ? "bg-danger-50 text-danger-700"
                                                : "bg-surface-subtle text-green-800",
                                        )}
                                    >
                                        <Icon
                                            icon={icon}
                                            aria-hidden="true"
                                            className="size-4"
                                        />
                                    </span>
                                    <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                                        <span className="text-xs text-ink-muted">
                                            {label}
                                            {unreadItem && (
                                                <span className="sr-only">
                                                    , non lue
                                                </span>
                                            )}
                                        </span>
                                        <span
                                            className={cn(
                                                "line-clamp-2 text-sm text-ink",
                                                unreadItem && "font-medium",
                                            )}
                                        >
                                            {item.title}
                                        </span>
                                        <span
                                            className={cn(
                                                "text-xs",
                                                item.urgent
                                                    ? "text-danger-700"
                                                    : "text-ink-muted",
                                            )}
                                        >
                                            {item.detail}
                                        </span>
                                    </span>
                                    {item.external && (
                                        <Icon
                                            icon={LinkSquare02Icon}
                                            aria-label="(nouvel onglet)"
                                            className="mt-1 size-4 shrink-0 text-ink-muted"
                                        />
                                    )}
                                    {unreadItem && (
                                        <span
                                            aria-hidden="true"
                                            className="mt-2 size-2 shrink-0 rounded-full bg-brand-green"
                                        />
                                    )}
                                </>
                            );
                            const className =
                                "flex cursor-pointer items-start gap-3 rounded-md px-2 py-2.5";
                            const markRead = () =>
                                save([...(read ?? []), item.id]);
                            return (
                                <li key={item.id}>
                                    <DropdownMenuItem asChild>
                                        {item.external ? (
                                            <a
                                                href={item.href}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className={className}
                                                onClick={markRead}
                                            >
                                                {content}
                                            </a>
                                        ) : (
                                            <Link
                                                href={item.href}
                                                className={className}
                                                onClick={markRead}
                                            >
                                                {content}
                                            </Link>
                                        )}
                                    </DropdownMenuItem>
                                </li>
                            );
                        })}
                    </ul>
                )}
            </DropdownMenuContent>
        </DropdownMenu>
    );
}

/** While the notifications load: the bell, without a count. */
export function NotificationsMenuSkeleton() {
    return (
        <Button
            variant="toolbar"
            size="toolbar-icon"
            aria-label="Notifications"
            disabled
        >
            <Icon icon={Notification01Icon} />
        </Button>
    );
}
