import type { Metadata } from "next";
import Link from "next/link";

import { LegalLayout, LegalSection } from "@/components/legal/legal-layout";
import { CONTACT_EMAIL } from "@/lib/legal";

export const metadata: Metadata = { title: "Mentions légales" };

export default function LegalNoticePage() {
    return (
        <LegalLayout title="Mentions légales" current="/mentions-legales">
            <LegalSection title="Éditeur">
                <p>
                    Réglo est une entreprise fictive, créée dans le cadre
                    d&apos;un projet pédagogique de master (MyDigitalSchool).
                    Elle n&apos;est pas immatriculée et ne vend aucun service.
                </p>
                <p>
                    Publication : l&apos;équipe du projet Réglo. Contact :{" "}
                    <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.
                </p>
            </LegalSection>

            <LegalSection title="Hébergement">
                <p>
                    Amazon Web Services EMEA SARL, 38 avenue John F. Kennedy,
                    L-1855 Luxembourg (registre du commerce de Luxembourg
                    B186284).
                </p>
                <p>
                    Les serveurs et les données de Réglo sont situés en France,
                    dans la région AWS Europe (Paris).
                </p>
                <p>
                    Téléphone : <a href="tel:+33177623003">01 77 62 30 03</a>{" "}
                    (depuis l&apos;étranger : +33 1 77 62 30 03).
                </p>
            </LegalSection>

            <LegalSection title="Contenus">
                <p>
                    Les textes, le logo et l&apos;interface de Réglo
                    appartiennent à l&apos;équipe du projet. Les données saisies
                    sur la plateforme appartiennent à l&apos;entreprise cliente
                    qui les a saisies.
                </p>
                <p>
                    Les textes de la veille réglementaire proviennent de sources
                    publiques officielles (Légifrance, EUR-Lex) : chaque texte
                    renvoie vers sa source.
                </p>
            </LegalSection>

            <LegalSection title="Limites">
                <p>
                    Le score du diagnostic est un outil de pilotage calculé à
                    partir de vos réponses : ce n&apos;est ni une certification
                    ni un audit officiel. La veille réglementaire signale des
                    textes publiés : elle ne constitue pas un conseil juridique.
                </p>
            </LegalSection>

            <LegalSection title="Données personnelles">
                <p>
                    L&apos;usage de vos données est décrit dans la{" "}
                    <Link href="/confidentialite">
                        politique de confidentialité
                    </Link>
                    , et les règles d&apos;usage de la plateforme dans la{" "}
                    <Link href="/charte-utilisation">
                        charte d&apos;utilisation
                    </Link>
                    .
                </p>
            </LegalSection>
        </LegalLayout>
    );
}
