import type { ReactNode } from "react";

import { Icon, type IconSvg } from "@/components/ui/icon";

/** Small green status above the title of a step ("Compte activé"). */
export function Pill({
    icon,
    children,
}: {
    icon: IconSvg;
    children: ReactNode;
}) {
    return (
        <p className="inline-flex items-center gap-1.5 rounded-full bg-green-50 py-1.25 pr-3 pl-2.5 text-sm font-semibold text-green-700">
            <Icon icon={icon} className="size-4" />
            {children}
        </p>
    );
}
