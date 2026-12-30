import type { Metadata } from "next";
import Link from "next/link";

import {
    LegalLayout,
    LegalList,
    LegalSection,
} from "@/components/legal/legal-layout";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import { CONTACT_EMAIL } from "@/lib/legal";

export const metadata: Metadata = { title: "Politique de confidentialité" };

/**
 * From the draft v1 of the data team (data-service/docs/10), limited to
 * what the platform does: no audience measurement, no marketing, no
 * billing, no location.
 */
const PROCESSINGS = [
    {
        purpose: "Créer et gérer votre compte, contrôler vos accès",
        data: "Prénom, nom, e-mail professionnel, organisation, rôle ; fonction et photo si vous les ajoutez ; date de dernière activité",
        basis: "Contrat",
    },
    {
        purpose: "Faire fonctionner la démarche QHSE de votre entreprise",
        data: "Réponses au diagnostic, actions et leurs responsables, justificatifs et leur auteur, leçons de formation suivies",
        basis: "Contrat, pour le compte de votre employeur",
    },
    {
        purpose: "Tracer les justificatifs et le plan d'actions",
        data: "Qui a consulté ou téléchargé un justificatif, qui a changé le statut d'une action, et quand",
        basis: "Contrat, pour le compte de votre employeur",
    },
    {
        purpose: "Recevoir les signalements faits par QR code",
        data: "Type, description et lieu du problème, photo si vous en ajoutez une, nom ou contact si vous choisissez de le donner. Aucune adresse IP n'est enregistrée avec le signalement",
        basis: "Intérêt légitime (sécurité des personnes), pour le compte de votre employeur",
    },
    {
        purpose: "Vous envoyer les e-mails du service",
        data: "E-mail, prénom : activation, invitation, changement d'adresse ou de mot de passe, action confiée, rappels d'échéance, nouveau signalement",
        basis: "Contrat",
    },
    {
        purpose: "Sécuriser les accès",
        data: "Sessions et liens envoyés par e-mail (enregistrés sous forme chiffrée), nombre de connexions échouées par adresse e-mail (sous forme d'empreinte, effacé après 24 heures), actions de l'équipe Réglo dans son espace d'administration",
        basis: "Intérêt légitime (sécurité)",
    },
] as const;

export default function PrivacyPage() {
    return (
        <LegalLayout
            title="Politique de confidentialité"
            current="/confidentialite"
        >
            <LegalSection title="Qui décide de l'usage de vos données ?">
                <LegalList>
                    <li>
                        <strong>Votre compte</strong> (nom, e-mail, mot de
                        passe) : Réglo en est responsable.
                    </li>
                    <li>
                        <strong>Les données de la démarche QHSE</strong>{" "}
                        (diagnostic, actions, justificatifs, formations) :
                        c&apos;est votre employeur qui décide de leur usage.
                        Réglo les traite pour son compte, selon ses
                        instructions. Pour exercer vos droits sur ces données,
                        adressez-vous d&apos;abord à votre employeur ; nous
                        l&apos;aiderons à vous répondre.
                    </li>
                </LegalList>
            </LegalSection>

            <LegalSection title="Quelles données, et pourquoi ?">
                <div className="overflow-x-auto rounded-lg border border-border">
                    <Table>
                        <caption className="sr-only">
                            Données traitées par la plateforme Réglo, avec leur
                            finalité et leur base légale
                        </caption>
                        <TableHeader>
                            <TableRow>
                                <TableHead scope="col">Pourquoi</TableHead>
                                <TableHead scope="col">
                                    Quelles données
                                </TableHead>
                                <TableHead scope="col">Base légale</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {PROCESSINGS.map((row) => (
                                <TableRow key={row.purpose}>
                                    <TableCell className="min-w-44 align-top whitespace-normal font-medium">
                                        {row.purpose}
                                    </TableCell>
                                    <TableCell className="min-w-56 align-top whitespace-normal">
                                        {row.data}
                                    </TableCell>
                                    <TableCell className="min-w-36 align-top whitespace-normal">
                                        {row.basis}
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </div>
                <p>
                    La veille réglementaire ne traite aucune donnée personnelle.
                </p>
            </LegalSection>

            <LegalSection title="Combien de temps ?">
                <p>
                    Votre compte et ses données sont conservés tant que le
                    compte existe. Quand vous supprimez votre compte, vos nom,
                    e-mail, mot de passe, photo et sessions sont effacés ; votre
                    entreprise garde ce que vous avez fait sur la plateforme
                    (actions, justificatifs, réponses), sans votre nom. Quand
                    une organisation est supprimée, tous ses comptes, ses
                    données et ses fichiers sont effacés.
                </p>
                <p>
                    À la fin du contrat, cet effacement n&apos;est pas
                    automatique : l&apos;équipe Réglo le fait à la demande de
                    votre entreprise. D&apos;ici là, les données sont
                    conservées.
                </p>
            </LegalSection>

            <LegalSection title="Ce que nous ne faisons pas">
                <LegalList>
                    <li>
                        Nous ne vendons pas vos données et ne les utilisons pas
                        pour de la publicité.
                    </li>
                    <li>
                        Nous ne mesurons pas l&apos;audience et ne déposons
                        aucun traceur publicitaire.
                    </li>
                    <li>
                        Nous n&apos;utilisons pas d&apos;intelligence
                        artificielle pour évaluer ou noter des personnes.
                    </li>
                </LegalList>
            </LegalSection>

            <LegalSection title="Qui y a accès ?">
                <LegalList>
                    <li>
                        Dans votre entreprise : vos collègues, selon le rôle que
                        leur donne un administrateur (administrateur, membre ou
                        lecteur). Les autres entreprises clientes ne voient
                        jamais vos données.
                    </li>
                    <li>
                        L&apos;équipe Réglo : elle gère les comptes et les
                        organisations, mais ne voit pas les contenus de votre
                        démarche QHSE.
                    </li>
                    <li>
                        Nos prestataires techniques, uniquement pour faire
                        fonctionner le service : l&apos;hébergeur LWS (serveurs
                        en France) et Brevo, société française, pour
                        l&apos;envoi des e-mails.
                    </li>
                </LegalList>
            </LegalSection>

            <LegalSection title="Comment les protégeons-nous ?">
                <LegalList>
                    <li>Échanges chiffrés (HTTPS).</li>
                    <li>
                        Cloisonnement strict entre les entreprises clientes,
                        vérifié par des tests automatiques.
                    </li>
                    <li>
                        Mots de passe d&apos;au moins 12 caractères, jamais
                        stockés en clair ; sessions limitées à 1 heure ; liens
                        envoyés par e-mail à usage unique.
                    </li>
                    <li>
                        Connexion bloquée quelques minutes après 5 mots de passe
                        faux.
                    </li>
                    <li>
                        Justificatifs contrôlés (type réel du fichier, 20 Mo au
                        maximum), stockés hors de l&apos;espace public du
                        serveur et téléchargeables seulement par les personnes
                        connectées de l&apos;entreprise.
                    </li>
                </LegalList>
            </LegalSection>

            <LegalSection title="Vos droits">
                <p>
                    Vous pouvez demander l&apos;accès à vos données, leur
                    rectification, leur effacement, la limitation du traitement
                    et leur portabilité, et vous opposer à un traitement fondé
                    sur l&apos;intérêt légitime.
                </p>
                <p>
                    Depuis <Link href="/settings">Mon profil</Link>, onglet «
                    Mes données », vous pouvez télécharger vos données et
                    supprimer votre compte vous-même. Pour toute autre demande,
                    écrivez à{" "}
                    <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.
                    Nous répondons sous un mois. Vous pouvez aussi saisir la
                    CNIL (<a href="https://www.cnil.fr">www.cnil.fr</a>
                    ).
                </p>
            </LegalSection>

            <LegalSection title="Cookies et stockage dans le navigateur">
                <p>
                    Réglo ne dépose que ce qui est nécessaire au service : il
                    n&apos;y a donc pas de bandeau de consentement.
                </p>
                <LegalList>
                    <li>
                        Un cookie de session, illisible par les scripts de la
                        page, valable 1 heure, effacé à la déconnexion.
                    </li>
                    <li>
                        Votre e-mail, seulement si vous cochez « Se souvenir de
                        moi » à la connexion.
                    </li>
                    <li>L&apos;état du menu latéral (ouvert ou réduit).</li>
                </LegalList>
            </LegalSection>
        </LegalLayout>
    );
}
