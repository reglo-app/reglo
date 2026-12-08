import type { Metadata } from "next";
import Link from "next/link";

import {
    LegalLayout,
    LegalList,
    LegalSection,
} from "@/components/legal/legal-layout";
import { CONTACT_EMAIL } from "@/lib/legal";

export const metadata: Metadata = { title: "Charte d'utilisation" };

/**
 * From the draft v0 of the data team (data-service/docs/11), with the
 * roles of the application.
 */
export default function UserCharterPage() {
    return (
        <LegalLayout title="Charte d'utilisation" current="/charte-utilisation">
            <LegalSection title="Objet">
                <p>
                    Cette charte fixe les règles d&apos;usage de la plateforme
                    Réglo pour tous ses utilisateurs : équipes QHSE et
                    collaborateurs des entreprises clientes, et équipe Réglo.
                </p>
            </LegalSection>

            <LegalSection title="Votre compte">
                <LegalList>
                    <li>
                        Il est personnel : ne partagez ni votre mot de passe ni
                        votre session.
                    </li>
                    <li>
                        Choisissez un mot de passe robuste (12 caractères au
                        moins) que vous n&apos;utilisez que pour Réglo.
                    </li>
                    <li>
                        Signalez sans délai toute connexion suspecte à{" "}
                        <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.
                    </li>
                </LegalList>
            </LegalSection>

            <LegalSection title="Ce que vous pouvez saisir">
                <LegalList>
                    <li>
                        Des informations utiles à la démarche QHSE de votre
                        entreprise : réponses au diagnostic, actions,
                        justificatifs, suivi des formations.
                    </li>
                    <li>
                        Pas de données sensibles sur des personnes : pas de
                        données de santé nominatives (par exemple le détail de
                        l&apos;accident ou de la maladie d&apos;un salarié
                        identifiable), pas d&apos;opinions politiques ou
                        syndicales, pas de données judiciaires.
                    </li>
                    <li>
                        Justificatifs : PDF, PNG, JPEG, CSV ou XLSX, 20 Mo au
                        maximum, et seulement des fichiers que vous avez le
                        droit de partager.
                    </li>
                </LegalList>
            </LegalSection>

            <LegalSection title="Rôles">
                <LegalList>
                    <li>
                        <strong>Administrateur</strong> : invite ses collègues,
                        choisit leur rôle et accède à toutes les données de
                        l&apos;entreprise.
                    </li>
                    <li>
                        <strong>Membre</strong> : répond au diagnostic, suit les
                        actions, dépose des justificatifs et suit les
                        formations.
                    </li>
                    <li>
                        <strong>Lecteur</strong> : consulte, sans rien modifier.
                    </li>
                    <li>
                        <strong>Équipe Réglo</strong> : crée les organisations
                        et gère les accès ; elle ne voit pas les contenus des
                        entreprises.
                    </li>
                </LegalList>
                <p>
                    Les données d&apos;une entreprise ne sont jamais visibles
                    par une autre entreprise cliente.
                </p>
            </LegalSection>

            <LegalSection title="Scores et veille">
                <p>
                    Le score du diagnostic est un outil de pilotage calculé à
                    partir de vos réponses : ce n&apos;est ni une certification
                    ni un audit officiel. La veille réglementaire signale des
                    textes publiés : elle ne constitue pas un conseil juridique.
                </p>
            </LegalSection>

            <LegalSection title="Bon usage">
                <p>
                    Il est interdit de tenter d&apos;accéder aux données
                    d&apos;une autre entreprise, de contourner les protections,
                    de déposer des fichiers malveillants ou d&apos;extraire
                    massivement des contenus par des moyens automatisés. Réglo
                    peut suspendre un compte en cas de manquement, après en
                    avoir informé un administrateur de l&apos;entreprise.
                </p>
            </LegalSection>

            <LegalSection title="Données personnelles">
                <p>
                    Leur traitement est décrit dans la{" "}
                    <Link href="/confidentialite">
                        politique de confidentialité
                    </Link>
                    .
                </p>
            </LegalSection>

            <LegalSection title="Évolution">
                <p>
                    Réglo peut faire évoluer cette charte ; les changements
                    importants vous sont signalés.
                </p>
            </LegalSection>
        </LegalLayout>
    );
}
