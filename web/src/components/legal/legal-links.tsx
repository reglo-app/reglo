import Link from "next/link";

import { cn } from "@/lib/utils";
import { LEGAL_PAGES } from "@/lib/legal";

/** Links to the legal pages, in a footer or at the top of a legal page. */
export function LegalLinks({
    current,
    label = "Liens légaux",
    className,
}: {
    current?: string;
    label?: string;
    className?: string;
}) {
    return (
        <nav aria-label={label} className={className}>
            <ul className="flex flex-wrap items-center justify-center gap-x-1 gap-y-1 text-sm text-ink-muted">
                {LEGAL_PAGES.map((page) => (
                    <li key={page.href}>
                        <Link
                            href={page.href}
                            aria-current={
                                page.href === current ? "page" : undefined
                            }
                            className={cn(
                                "rounded-md px-1 py-1 transition-colors duration-200 hover:text-brand-teal",
                                page.href === current &&
                                    "font-medium text-brand-teal",
                            )}
                        >
                            {page.label}
                        </Link>
                    </li>
                ))}
            </ul>
        </nav>
    );
}
