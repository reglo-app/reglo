import { describe, expect, it } from "vitest";

import type { DiagnosticResult } from "@/lib/api/types";

import { domainScores, scoreSummary } from "./score";
import { LOGIN_SLIDES, brandSlides, ofName, stepIndex } from "./steps";

describe("stepIndex", () => {
    it("finds the step of each page of the onboarding", () => {
        expect(stepIndex(null)).toBe(0);
        expect(stepIndex("organisation")).toBe(1);
        expect(stepIndex("diagnostic")).toBe(2);
        expect(stepIndex("score")).toBe(3);
        // The waiting page of the members has no step.
        expect(stepIndex("attente")).toBeNull();
    });
});

describe("brandSlides", () => {
    it("starts on the message of the step, three messages in all", () => {
        expect(brandSlides(0)).toEqual(LOGIN_SLIDES);
        expect(brandSlides(1)[0].title).toBe("Un diagnostic à votre mesure");
        expect(brandSlides(2)[0]).toBe(LOGIN_SLIDES[1]);
        expect(brandSlides(3)[0]).toBe(LOGIN_SLIDES[2]);
        for (const index of [0, 1, 2, 3]) {
            const slides = brandSlides(index);
            expect(slides).toHaveLength(3);
            expect(new Set(slides).size).toBe(3);
        }
    });
});

describe("ofName", () => {
    it("elides before a vowel or a mute h", () => {
        expect(ofName("Atelier Martin")).toBe("d'Atelier Martin");
        expect(ofName("Hôtel du Parc")).toBe("d'Hôtel du Parc");
        expect(ofName("Globex")).toBe("de Globex");
    });
});

function result(pillars: DiagnosticResult["score"]["pillars"]) {
    return {
        diagnosticId: "1",
        submittedAt: "2026-12-15T10:00:00+00:00",
        questionnaireVersion: "1",
        score: { global: 58, pillars },
        previous: null,
    } as unknown as DiagnosticResult;
}

describe("scoreSummary", () => {
    it("names the two weakest domains", () => {
        const domains = domainScores(
            result({ quality: 72, hygiene: 64.4, safety: 38, environment: 55 }),
        );

        expect(domains.map((domain) => domain.score)).toEqual([72, 64, 38, 55]);
        expect(scoreSummary("Maîtrisé", domains)).toBe(
            "Une bonne base. Vos priorités portent sur la Sécurité et l'Environnement.",
        );
    });

    it("names no priority when every domain is exemplary", () => {
        const domains = domainScores(
            result({ quality: 90, hygiene: 80, safety: 76, environment: 75 }),
        );
        expect(scoreSummary("Exemplaire", domains)).toBe(
            "Une démarche déjà solide.",
        );
    });

    it("skips the domains without score", () => {
        const domains = domainScores(
            result({ quality: 90, hygiene: null, safety: 40 }),
        );
        expect(domains.map((domain) => domain.domain)).toEqual([
            "quality",
            "safety",
        ]);
        expect(scoreSummary("En structuration", domains)).toBe(
            "Les premières bases sont posées. Vos priorités portent sur la Sécurité.",
        );
    });
});
