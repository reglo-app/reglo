import {
    Briefcase01Icon,
    ConstructionIcon,
    DeliveryTruck01Icon,
    Factory01Icon,
    HeartCheckIcon,
    MoreHorizontalIcon,
    SpoonAndForkIcon,
    Store01Icon,
} from "@hugeicons/core-free-icons";

import type { IconSvg } from "@/components/ui/icon";
import type {
    OrganizationHeadcount,
    OrganizationSector,
    OrganizationSiteCount,
} from "@/lib/api/types";

/**
 * Mandatory onboarding of the first administrator of a new client (route
 * group (onboarding)): four steps, each with its own page. The segment is
 * the part of the URL after /onboarding (null for the welcome page).
 */
export const ONBOARDING_STEPS = [
    { segment: null, path: "/onboarding", label: "Bienvenue" },
    {
        segment: "organisation",
        path: "/onboarding/organisation",
        label: "Votre organisation",
    },
    {
        segment: "diagnostic",
        path: "/onboarding/diagnostic",
        label: "Diagnostic QHSE",
    },
    { segment: "score", path: "/onboarding/score", label: "Votre score" },
] as const;

export type OnboardingStep = (typeof ONBOARDING_STEPS)[number];

/** Index (0 to 3) of the step shown at this segment; null elsewhere. */
export function stepIndex(segment: string | null): number | null {
    const index = ONBOARDING_STEPS.findIndex(
        (step) => step.segment === segment,
    );
    return index === -1 ? null : index;
}

export type BrandSlide = { title: string; text: string };

/** Messages of the brand panel on the login page. */
export const LOGIN_SLIDES: readonly BrandSlide[] = [
    {
        title: "Toute votre QHSE au même endroit",
        text: "Diagnostic, plan d'actions, justificatifs et formations : pilotez toute votre démarche depuis un seul outil.",
    },
    {
        title: "Sachez exactement où vous en êtes",
        text: "Un autodiagnostic guidé et un score par domaine pour identifier précisément vos actions prioritaires.",
    },
    {
        title: "Gardez toujours un temps d'avance",
        text: "Veille réglementaire et formations adaptées à votre activité : restez conforme sans y passer des heures.",
    },
];

/** Message of each step, in the order of ONBOARDING_STEPS. */
const STEP_SLIDES: readonly BrandSlide[] = [
    LOGIN_SLIDES[0],
    {
        title: "Un diagnostic à votre mesure",
        text: "Votre secteur et votre effectif adaptent les questions, les formations et la veille réglementaire à votre activité.",
    },
    LOGIN_SLIDES[1],
    LOGIN_SLIDES[2],
];

/**
 * Messages of the brand panel at a step: the step's own message first,
 * then the others of the login page (three in all, like at the login).
 */
export function brandSlides(index: number | null): BrandSlide[] {
    const first = index === null ? LOGIN_SLIDES[0] : STEP_SLIDES[index];
    return [first, ...LOGIN_SLIDES.filter((slide) => slide !== first)].slice(
        0,
        LOGIN_SLIDES.length,
    );
}

export const SECTOR_OPTIONS: readonly {
    value: OrganizationSector;
    label: string;
    icon: IconSvg;
}[] = [
    { value: "industry", label: "Industrie", icon: Factory01Icon },
    { value: "construction", label: "BTP", icon: ConstructionIcon },
    { value: "retail", label: "Commerce", icon: Store01Icon },
    { value: "health_social", label: "Santé et social", icon: HeartCheckIcon },
    { value: "food_service", label: "Restauration", icon: SpoonAndForkIcon },
    { value: "services", label: "Services", icon: Briefcase01Icon },
    {
        value: "transport_logistics",
        label: "Transport et logistique",
        icon: DeliveryTruck01Icon,
    },
    { value: "other", label: "Autre", icon: MoreHorizontalIcon },
];

export const HEADCOUNT_OPTIONS: readonly {
    value: OrganizationHeadcount;
    label: string;
}[] = [
    { value: "1_9", label: "1 à 9" },
    { value: "10_49", label: "10 à 49" },
    { value: "50_249", label: "50 à 249" },
    { value: "250_plus", label: "250 et plus" },
];

export const SITE_COUNT_OPTIONS: readonly {
    value: OrganizationSiteCount;
    label: string;
}[] = [
    { value: "1", label: "1 site" },
    { value: "2_5", label: "2 à 5 sites" },
    { value: "6_plus", label: "Plus de 5 sites" },
];

/** "d'Atelier Martin" but "de Globex": French elision before a vowel. */
export function ofName(name: string): string {
    return /^[aeiouyhàâäéèêëîïôöùûü]/i.test(name) ? `d'${name}` : `de ${name}`;
}
