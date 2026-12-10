import {
    HugeiconsIcon,
    type HugeiconsIconProps,
    type IconSvgElement,
} from "@hugeicons/react";

/** SVG data of a Hugeicons icon, e.g. `Search01Icon` from `@hugeicons/core-free-icons`. */
export type IconSvg = IconSvgElement;

type IconProps = Omit<HugeiconsIconProps, "icon"> & {
    icon: IconSvg;
};

/**
 * Renders a Hugeicons icon. Size and colour come from classes (`size-5`, `text-*`):
 * the SVG uses `currentColor`. The stroke defaults to 2 so icons keep the weight
 * of the previous icon set. Icons are decorative unless they get an `aria-label`.
 */
function Icon({ icon, strokeWidth = 2, ...props }: IconProps) {
    const labelled = props["aria-label"] !== undefined;

    return (
        <HugeiconsIcon
            icon={icon}
            strokeWidth={strokeWidth}
            aria-hidden={labelled ? undefined : true}
            focusable="false"
            {...props}
        />
    );
}

export { Icon };
