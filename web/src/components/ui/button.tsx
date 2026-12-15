import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { Slot } from "radix-ui";

import { cn } from "@/lib/utils";

/**
 * Light white edge inside the filled buttons, always shown. Drawn as an
 * inset ring (a box-shadow), not an outline: the outline stays free for the
 * keyboard focus ring. No border: the transparent one of the base would
 * leave a 1px gap outside the ring.
 */
const FILLED_EDGE = "border-0 inset-ring-2 inset-ring-white/25";

const buttonVariants = cva(
    "inline-flex shrink-0 items-center justify-center gap-2 rounded-md border border-transparent text-base font-medium whitespace-nowrap transition-[color,background-color,border-color,filter] duration-200 select-none disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-5",
    {
        variants: {
            variant: {
                // Primary action: one per page header.
                default: `bg-brand-gradient text-white hover:brightness-90 ${FILLED_EDGE}`,
                // Highlight action (charter: yellow fill with teal text).
                highlight: `bg-brand-yellow text-brand-teal hover:bg-brand-yellow/85 ${FILLED_EDGE}`,
                secondary: "bg-teal-50 text-ink hover:bg-green-50",
                // Bordered at rest, very light green on hover (no border
                // change on hover, anywhere: only the fill or the shadow).
                outline: "border-border bg-white text-ink hover:bg-green-50",
                ghost: "text-ink hover:bg-green-50",
                destructive: `bg-danger text-white hover:bg-danger-700 ${FILLED_EDGE}`,
                // Secondary destructive action in a list (cancel, remove).
                "destructive-outline":
                    "border-danger bg-white text-danger hover:bg-danger-50",
                link: "link-underline h-auto px-0 text-green-700",
                // Topbar controls (menu toggle, search, notifications):
                // compact, light border and small shadow. The topbar is
                // light green: on hover the white only darkens slightly,
                // still lighter than the bar.
                toolbar:
                    "rounded-(--radius-toolbar) border border-border bg-white text-sm font-semibold text-ink shadow-xs hover:brightness-98",
                // Links of the dashboard blocks: same fill as the tiles of
                // "Suivi des actions", a stronger green on hover.
                seeAll: "rounded-(--radius-control) bg-surface-subtle text-sm font-semibold text-ink hover:bg-green-100",
            },
            size: {
                // Charter: interactive controls are at least 40px high.
                default: "h-10 px-4",
                lg: "h-11 px-5 text-lg",
                icon: "size-10",
                // Actions in the rows of a list, next to a NativeSelect of
                // the same height.
                row: "h-[38px] px-3.5",
                // Topbar: 7px vertical / 12px horizontal padding, 36px high.
                toolbar:
                    "px-3 py-[7px] leading-5 [&_svg:not([class*='size-'])]:size-4",
                "toolbar-icon": "p-[7px] [&_svg:not([class*='size-'])]:size-5",
                seeAll: "px-3 py-[5px] leading-5 [&_svg:not([class*='size-'])]:size-4",
            },
        },
        defaultVariants: {
            variant: "default",
            size: "default",
        },
    },
);

function Button({
    className,
    variant = "default",
    size = "default",
    asChild = false,
    loading = false,
    disabled,
    children,
    ...props
}: React.ComponentProps<"button"> &
    VariantProps<typeof buttonVariants> & {
        asChild?: boolean;
        /**
         * Action in progress: the button is disabled without fading and a
         * band of light crosses it. The label says what happens
         * ("Connexion…"), so there is no spinner. Not for asChild links.
         */
        loading?: boolean;
    }) {
    const Comp = asChild ? Slot.Root : "button";
    const showShimmer = loading && !asChild;

    return (
        <Comp
            data-slot="button"
            data-variant={variant}
            data-size={size}
            data-loading={showShimmer || undefined}
            aria-busy={showShimmer || undefined}
            disabled={disabled || showShimmer}
            className={cn(
                buttonVariants({ variant, size }),
                showShimmer &&
                    "relative isolate cursor-progress overflow-hidden disabled:opacity-100",
                className,
            )}
            {...props}
        >
            {showShimmer ? (
                <>
                    {/* Under the label (negative z inside the isolated button),
                        hidden when the user asks for reduced motion. */}
                    <span
                        aria-hidden="true"
                        className={cn(
                            "pointer-events-none absolute inset-y-0 -left-1/2 -z-10 w-1/2 animate-button-shimmer bg-linear-to-r from-transparent to-transparent motion-reduce:hidden",
                            SHIMMER_CLASSES[variant ?? "default"],
                        )}
                    />
                    {children}
                </>
            ) : (
                children
            )}
        </Comp>
    );
}

/** Light of the loading band: white on dark fills, green on light ones. */
const SHIMMER_CLASSES: Record<
    NonNullable<VariantProps<typeof buttonVariants>["variant"]>,
    string
> = {
    default: "via-white/35",
    highlight: "via-white/60",
    destructive: "via-white/35",
    secondary: "via-brand-green/20",
    outline: "via-brand-green/15",
    ghost: "via-brand-green/15",
    "destructive-outline": "via-danger/10",
    link: "",
    toolbar: "via-brand-green/15",
    seeAll: "via-brand-green/20",
};

export { Button, buttonVariants };
