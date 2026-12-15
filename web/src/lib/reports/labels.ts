import type { ReportKind, ReportStatus } from "@/lib/api/types";
import type { DomainKey } from "@/lib/domains";

/** Same words as the API (ReportKind::label). */
export const REPORT_KIND_LABELS: Record<ReportKind, string> = {
    danger: "Situation dangereuse",
    near_miss: "Presque-accident",
    pollution: "Fuite ou pollution",
    other: "Autre problème",
};

/** Helps someone who never heard of QHSE to choose. */
export const REPORT_KIND_HINTS: Record<ReportKind, string> = {
    danger: "Quelqu'un pourrait se blesser.",
    near_miss: "Personne n'est blessé, mais c'est passé tout près.",
    pollution: "Un produit coule, une odeur, un rejet.",
    other: "Hygiène, qualité, matériel abîmé…",
};

export const REPORT_STATUS_LABELS: Record<ReportStatus, string> = {
    new: "À traiter",
    converted: "Action créée",
    dismissed: "Classé sans suite",
};

/** Pillar proposed for the action; the person who handles it can change it. */
export const REPORT_KIND_DOMAINS: Record<ReportKind, DomainKey | ""> = {
    danger: "safety",
    near_miss: "safety",
    pollution: "environment",
    other: "",
};

/** Same limits as the API (IncidentReport, ReportPhotoStorage). */
export const REPORT_DESCRIPTION_MIN = 10;
export const REPORT_DESCRIPTION_MAX = 1000;
export const REPORT_CONTACT_MAX = 120;
export const REPORT_REASON_MAX = 300;
export const REPORT_PHOTO_MAX_BYTES = 10 * 1024 * 1024;
export const PLACE_NAME_MAX = 80;

/** A token of a QR code (ReportingPlace::$token). */
export const PLACE_TOKEN_PATTERN = /^[0-9a-f]{32}$/;

export const REPORT_UNAVAILABLE =
    "L'envoi est impossible pour le moment. Réessayez dans un instant, ou prévenez directement votre responsable.";
