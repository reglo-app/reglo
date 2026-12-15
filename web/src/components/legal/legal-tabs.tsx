import Link from "next/link";

import { Icon } from "@/components/ui/icon";
import { LEGAL_PAGES } from "@/lib/legal";
import { cn } from "@/lib/utils";
import {
    LegalDocument01Icon,
    SecurityLockIcon,
    Agreement02Icon,
} from "@hugeicons/core-free-icons";

const ICONS = {
    "/mentions-legales": LegalDocument01Icon,
    "/confidentialite": SecurityLockIcon,
    "/charte-utilisation": Agreement02Icon,
};

/**
 * The three legal pages as tabs, styled like the back office navigation:
 * on a phone, one column per page with the icon above the name.
 */
export function LegalTabs({ current }: { current: string }) {
    return (
        <nav aria-label="Informations légales">
            <ul className="grid grid-cols-3 gap-1 sm:flex sm:justify-center md:justify-end">
                {LEGAL_PAGES.map(({ href, label }) => {
                    const isCurrent = href === current;
                    return (
                        <li key={href}>
                            <Link
                                href={href}
                                aria-current={isCurrent ? "page" : undefined}
                                className={cn(
                                    "flex min-h-11 flex-col items-center justify-center gap-0.5 rounded-md px-2 text-center text-xs font-medium transition-colors sm:min-h-10 sm:flex-row sm:gap-2 sm:px-3 sm:text-sm sm:whitespace-nowrap lg:text-base",
                                    isCurrent
                                        ? "bg-green-50 text-ink"
                                        : "text-ink-muted hover:bg-surface-subtle hover:text-ink",
                                )}
                            >
                                <Icon
                                    icon={ICONS[href]}
                                    aria-hidden="true"
                                    className={cn(
                                        "size-4 shrink-0",
                                        isCurrent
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
