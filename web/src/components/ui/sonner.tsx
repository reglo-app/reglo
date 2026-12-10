"use client";

import { Toaster as Sonner, type ToasterProps } from "sonner";
import {
    Alert02Icon,
    CancelCircleIcon,
    CheckmarkCircle02Icon,
    InformationCircleIcon,
    Loading03Icon,
} from "@hugeicons/core-free-icons";
import { Icon } from "@/components/ui/icon";

// Charter: toast after save, at the bottom, 4 seconds. Use `toast()` from
// "sonner" to show one.
function Toaster(props: ToasterProps) {
    return (
        <Sonner
            theme="light"
            position="bottom-right"
            duration={4000}
            containerAriaLabel="Notifications"
            icons={{
                success: (
                    <Icon
                        icon={CheckmarkCircle02Icon}
                        className="size-5 text-green-700"
                    />
                ),
                info: (
                    <Icon
                        icon={InformationCircleIcon}
                        className="size-5 text-blue-700"
                    />
                ),
                warning: (
                    <Icon
                        icon={Alert02Icon}
                        className="size-5 text-yellow-900"
                    />
                ),
                error: (
                    <Icon
                        icon={CancelCircleIcon}
                        className="size-5 text-danger"
                    />
                ),
                loading: (
                    <Icon
                        icon={Loading03Icon}
                        className="size-5 animate-spin"
                    />
                ),
            }}
            style={
                {
                    "--normal-bg": "var(--color-white)",
                    "--normal-text": "var(--color-ink)",
                    "--normal-border": "var(--color-border)",
                    "--border-radius": "var(--radius-md)",
                    fontFamily: "var(--font-sans)",
                } as React.CSSProperties
            }
            {...props}
        />
    );
}

export { Toaster };
