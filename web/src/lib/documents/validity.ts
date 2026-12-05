import { daysUntil, formatDate } from "@/lib/format";

/** Same window as the API (Document::RENEWAL_DAYS). */
export const RENEWAL_DAYS = 60;

export type ValidityStatus = "expired" | "to_renew" | "valid";

/**
 * Where a document stands against today (US-18). null: it does not expire.
 * The last valid day is still valid.
 */
export function validityStatus(
    validUntil: string | null,
    today: string,
): ValidityStatus | null {
    if (validUntil === null) return null;
    const days = daysUntil(validUntil, today);
    if (days < 0) return "expired";
    return days <= RENEWAL_DAYS ? "to_renew" : "valid";
}

/** "Expiré le 30 nov. 2026", "Expire le 15 déc. 2026", "Valable jusqu'au …". */
export function validityLabel(validUntil: string, today: string): string {
    const date = formatDate(validUntil);
    switch (validityStatus(validUntil, today)) {
        case "expired":
            return `Expiré le ${date}`;
        case "to_renew":
            return `Expire le ${date}`;
        default:
            return `Valable jusqu'au ${date}`;
    }
}
