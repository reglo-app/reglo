import Link from "next/link";

import { Icon } from "@/components/ui/icon";
import { Card, CardContent } from "@/components/ui/card";
import type { DiagnosticResult, Questionnaire } from "@/lib/api";
import {
    DOMAIN_ICON_CLASSES,
    DOMAIN_TINT_CLASSES,
    DOMAINS,
} from "@/lib/domains";
import { formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";

/**
 * Notice on how the score is computed (US-08). It describes the rules of
 * the data service (reglo_data/scoring.py) in plain French. Provisional
 * text until the notice of DATA-01, reviewed by marketing, replaces it;
 * the themes and versions come from the API.
 */

/** Same thresholds as MATURITY_LEVELS in the data service. */
const MATURITY_LEVELS = [
    { range: "Moins de 25", label: "Initial" },
    { range: "De 25 à moins de 50", label: "En structuration" },
    { range: "De 50 à moins de 75", label: "Maîtrisé" },
    { range: "75 et plus", label: "Exemplaire" },
];

/** Grade of each kind of answer (_question_score in the data service). */
const ANSWER_GRADES = [
    { kind: "Oui / En partie / Non", grade: "100 / 50 / 0" },
    {
        kind: "Échelle (plusieurs niveaux, du plus faible au plus fort)",
        grade: "De 0 pour le premier niveau à 100 pour le dernier, par paliers réguliers",
    },
    { kind: "Choix unique", grade: "Les points de la réponse choisie" },
    {
        kind: "Choix multiple",
        grade: "La somme des points des réponses cochées, 100 au maximum",
    },
];

function Section({
    id,
    title,
    children,
}: {
    id: string;
    title: string;
    children: React.ReactNode;
}) {
    return (
        <section aria-labelledby={id} className="flex flex-col gap-3">
            <h2 id={id} className="text-lg font-semibold">
                {title}
            </h2>
            {children}
        </section>
    );
}

export function ScoreMethodology({
    questionnaire,
    result,
}: {
    questionnaire: Questionnaire;
    result: DiagnosticResult | null;
}) {
    return (
        <Card>
            <CardContent className="flex max-w-3xl flex-col gap-8 leading-relaxed">
                <Section id="method-summary" title="En résumé">
                    <p>
                        Chaque réponse reçoit une note de 0 à 100. Les notes
                        sont regroupées par thématique, puis par domaine, puis
                        en un score global sur 100. Les questions les plus
                        importantes comptent davantage. Le calcul est le même
                        pour toutes les entreprises et donne toujours le même
                        résultat pour les mêmes réponses.
                    </p>
                </Section>

                <Section id="method-domains" title="Les quatre domaines QHSE">
                    <p>
                        Le questionnaire couvre les quatre domaines QHSE,
                        découpés en thématiques. Chaque domaine reçoit son
                        propre score, et le score global les réunit.
                    </p>
                    <ul className="grid gap-3 sm:grid-cols-2">
                        {questionnaire.pillars.map((pillar) => {
                            const domain = DOMAINS[pillar.id];
                            return (
                                <li
                                    key={pillar.id}
                                    className="flex flex-col gap-2 rounded-lg border border-border p-4"
                                >
                                    <span
                                        className={cn(
                                            "inline-flex w-fit items-center gap-1.5 rounded-full px-2.5 py-1 text-sm font-medium",
                                            DOMAIN_TINT_CLASSES[pillar.id],
                                        )}
                                    >
                                        <Icon
                                            icon={domain.icon}
                                            aria-hidden="true"
                                            className={cn(
                                                "size-4",
                                                DOMAIN_ICON_CLASSES[pillar.id],
                                            )}
                                        />
                                        {domain.label}
                                    </span>
                                    <ul className="list-disc pl-5 text-ink-muted">
                                        {pillar.themes.map((theme) => (
                                            <li key={theme.id}>
                                                {theme.label}
                                            </li>
                                        ))}
                                    </ul>
                                </li>
                            );
                        })}
                    </ul>
                </Section>

                <Section id="method-answers" title="La note de chaque réponse">
                    <table className="w-full border-collapse text-left">
                        <caption className="sr-only">
                            Note donnée à chaque type de réponse, sur 100
                        </caption>
                        <thead>
                            <tr className="border-b border-border">
                                <th
                                    scope="col"
                                    className="py-2 pr-4 font-semibold"
                                >
                                    Type de question
                                </th>
                                <th scope="col" className="py-2 font-semibold">
                                    Note sur 100
                                </th>
                            </tr>
                        </thead>
                        <tbody>
                            {ANSWER_GRADES.map((row) => (
                                <tr
                                    key={row.kind}
                                    className="border-b border-border last:border-0"
                                >
                                    <th
                                        scope="row"
                                        className="py-2 pr-4 font-normal"
                                    >
                                        {row.kind}
                                    </th>
                                    <td className="py-2">{row.grade}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                    <p>
                        Les questions à réponse libre servent à préciser votre
                        situation : elles ne sont pas notées.
                    </p>
                </Section>

                <Section id="method-weights" title="La pondération">
                    <p>
                        Chaque question a un poids fixé par le questionnaire.
                        Une question qui correspond à une obligation
                        réglementaire importante, comme la mise à jour du
                        document unique d&apos;évaluation des risques, pèse plus
                        qu&apos;une bonne pratique. Les thématiques ont aussi un
                        poids dans leur domaine, et les domaines dans le score
                        global.
                    </p>
                    <p>
                        La note d&apos;une thématique est la moyenne des notes
                        de ses questions, chacune comptée selon son poids. Il en
                        va de même pour les domaines puis pour le score global.
                    </p>
                </Section>

                <Section id="method-proof" title="Les justificatifs">
                    <p>
                        Certaines questions demandent une preuve. Tant
                        qu&apos;aucun justificatif n&apos;y est joint, leur note
                        est limitée à 50, même si votre réponse est « Oui ». Le
                        diagnostic signale ces questions pendant la saisie.
                    </p>
                </Section>

                <Section
                    id="method-unanswered"
                    title="Les questions non répondues ou non concernées"
                >
                    <p>
                        Toutes les questions doivent avoir une réponse pour
                        valider le diagnostic : aucune note n&apos;est donc
                        calculée sur des réponses manquantes.
                    </p>
                    <p>
                        Quand une question ne s&apos;applique pas à votre
                        activité, certaines permettent de répondre « Non
                        concerné ». Elle est alors retirée du calcul, sans bonus
                        ni pénalité. Une thématique dont toutes les questions
                        sont « Non concerné » est retirée de son domaine.
                    </p>
                </Section>

                <Section id="method-maturity" title="Le niveau de maturité">
                    <p>Le score global donne un niveau de maturité :</p>
                    <table className="w-full border-collapse text-left">
                        <caption className="sr-only">
                            Niveau de maturité selon le score global
                        </caption>
                        <thead>
                            <tr className="border-b border-border">
                                <th
                                    scope="col"
                                    className="py-2 pr-4 font-semibold"
                                >
                                    Score global
                                </th>
                                <th scope="col" className="py-2 font-semibold">
                                    Niveau
                                </th>
                            </tr>
                        </thead>
                        <tbody>
                            {MATURITY_LEVELS.map((level) => (
                                <tr
                                    key={level.label}
                                    className="border-b border-border last:border-0"
                                >
                                    <th
                                        scope="row"
                                        className="py-2 pr-4 font-normal"
                                    >
                                        {level.range}
                                    </th>
                                    <td className="py-2">{level.label}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </Section>

                <Section
                    id="method-priorities"
                    title="Les actions prioritaires"
                >
                    <p>
                        Pour chaque question, REGLO calcule combien de points
                        votre score global gagnerait si la réponse atteignait
                        100. Les trois questions qui en feraient gagner le plus
                        sont proposées comme actions prioritaires.
                    </p>
                </Section>

                <Section id="method-limits" title="Ce que le score n'est pas">
                    <p>
                        Le score est un outil de pilotage calculé à partir de
                        vos réponses. Ce n&apos;est ni une certification ni un
                        audit, et il ne garantit pas la conformité réglementaire
                        de votre entreprise.
                    </p>
                </Section>

                <Section id="method-version" title="Version utilisée">
                    {result ? (
                        <p>
                            Votre dernier diagnostic, validé le{" "}
                            {formatDate(result.submittedAt)}, a été calculé avec
                            le questionnaire {result.questionnaireVersion}
                            {result.score.algoVersion &&
                                ` et la méthode de calcul ${result.score.algoVersion}`}
                            . Deux diagnostics ne se comparent vraiment que
                            s&apos;ils utilisent la même version.
                        </p>
                    ) : (
                        <p>
                            Questionnaire en vigueur : {questionnaire.version}.
                            Vous n&apos;avez pas encore validé de diagnostic :{" "}
                            <Link
                                href="/diagnostic"
                                className="link-underline font-medium text-green-700"
                            >
                                commencer le diagnostic
                            </Link>
                            .
                        </p>
                    )}
                </Section>
            </CardContent>
        </Card>
    );
}
