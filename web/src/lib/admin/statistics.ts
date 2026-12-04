import type { FunnelStep } from "@/lib/api/types";

/** Whole percentage of `part` in `total`; 0 when there is nothing. */
export function percent(part: number, total: number): number {
    return total === 0 ? 0 : Math.round((part / total) * 100);
}

export type FunnelRow = FunnelStep & {
    /** Share of the organizations created that reached this step. */
    percentOfTotal: number;
    /** Organizations lost since the step before; null for the first one. */
    lostFromPrevious: number | null;
};

/**
 * The adoption funnel with the share of every step and the loss from one
 * step to the next, as in the BI mockup of the data team.
 */
export function funnelRows(steps: FunnelStep[]): FunnelRow[] {
    const total = steps[0]?.count ?? 0;
    return steps.map((step, index) => ({
        ...step,
        percentOfTotal: percent(step.count, total),
        lostFromPrevious:
            index === 0 ? null : steps[index - 1].count - step.count,
    }));
}
