<?php

namespace App\Demo;

use App\Entity\ActionStatus;
use App\Entity\ActionType;
use App\Entity\OrganizationRole;
use App\Entity\QhsePillar;
use App\Entity\ReportKind;

/**
 * Content of the demo organization: the team, the answers of two
 * diagnostics, the action plan, the documents and the trainings followed.
 * Fictive, taken from the mock data of the web app (lib/api/mocks.ts).
 *
 * Days are counted from today: negative in the past, positive in the
 * future.
 */
final class DemoData
{
    public const ORGANIZATION = 'Atelier Démo';
    public const EMAIL_DOMAIN = 'atelier-demo.test';

    /** Days ago of the two diagnostics: progress between them. */
    public const FIRST_DIAGNOSTIC_DAY = -90;
    public const SECOND_DIAGNOSTIC_DAY = -7;

    /** Day the organization and its accounts were created. */
    public const CREATED_DAY = -95;

    /**
     * key => first name, last name, job title, role, days since last seen
     * (null: never signed in).
     *
     * @var array<string, array{string, string, ?string, OrganizationRole, ?int}>
     */
    public const TEAM = [
        'camille' => ['Camille', 'Martin', 'Responsable QHSE', OrganizationRole::Admin, 0],
        'louis' => ['Louis', 'Garnier', 'Directeur', OrganizationRole::Admin, 3],
        'hugo' => ['Hugo', 'Bernard', "Chef d'atelier", OrganizationRole::Member, 1],
        'julien' => ['Julien', 'Roux', 'Technicien', OrganizationRole::Member, 2],
        'oceane' => ['Océane', 'Mercier', 'Qualiticienne', OrganizationRole::Member, 1],
        'karima' => ['Karima', 'Benali', 'Assistante RH', OrganizationRole::Member, 6],
        'rose' => ['Rose', 'Lambert', 'Infirmière', OrganizationRole::Member, 4],
        'ines' => ['Inès', 'Petit', null, OrganizationRole::Reader, null],
    ];

    /** Who answers the diagnostics and signs the demo in. */
    public const MAIN_USER = 'camille';

    /**
     * Answers of the first diagnostic (3 months ago), then the changes of
     * the second one, after the actions done meanwhile.
     *
     * @var array<string, mixed>
     */
    public const FIRST_ANSWERS = [
        'quality.pilotage.01' => 'partial',
        'quality.pilotage.02' => 1,
        'quality.clients.01' => 1,
        'quality.clients.02' => 'informal',
        'quality.processus.01' => 'no',
        'quality.processus.02' => 'fixed',
        'hygiene.locaux.01' => 'partial',
        'hygiene.locaux.02' => 'yes',
        'hygiene.sante.01' => 'yes',
        'hygiene.sante.02' => 1,
        'hygiene.secours.01' => 'one',
        'hygiene.secours.02' => ['handling'],
        'safety.risques.01' => 'old',
        'safety.risques.02' => 1,
        'safety.equipements.01' => 2,
        'safety.equipements.02' => ['fire'],
        'safety.incendie.01' => 'no',
        'safety.incendie.02' => 1,
        'environment.dechets.01' => 1,
        'environment.dechets.02' => 'partial',
        'environment.energie.01' => 'invoices',
        'environment.energie.02' => ['lighting'],
        'environment.conformite.01' => 1,
        'environment.conformite.02' => 'yes',
    ];

    /** @var array<string, mixed> */
    public const SECOND_ANSWERS_CHANGES = [
        'quality.pilotage.01' => 'yes',
        'quality.pilotage.02' => 2,
        'quality.clients.01' => 3,
        'quality.processus.01' => 'yes',
        'quality.processus.02' => 'analysed',
        'hygiene.secours.01' => 'per_team',
        'safety.risques.01' => 'year',
        'safety.risques.02' => 2,
        'safety.equipements.02' => ['fire', 'electrical'],
        'safety.incendie.01' => 'yes',
        'environment.dechets.01' => 2,
        'environment.dechets.02' => 'yes',
        'environment.conformite.01' => 2,
    ];

    /**
     * key => title, pillar, type, due day, assignee, status, created day.
     * Actions not done whose due day is past show as late.
     *
     * @var array<string, array{string, QhsePillar, ActionType, int, string, ActionStatus, int}>
     */
    public const ACTIONS = [
        'duerp' => ['Mettre à jour le DUERP', QhsePillar::Safety, ActionType::Corrective, -5, 'camille', ActionStatus::InProgress, -85],
        'extincteurs' => ["Vérifier les extincteurs de l'atelier", QhsePillar::Safety, ActionType::Preventive, 5, 'julien', ActionStatus::Todo, -40],
        'evacuation' => ["Organiser un exercice d'évacuation", QhsePillar::Safety, ActionType::Preventive, -30, 'hugo', ActionStatus::Done, -80],
        'audit' => ["Planifier l'audit interne ISO 9001", QhsePillar::Quality, ActionType::Improvement, 20, 'oceane', ActionStatus::InProgress, -60],
        'reclamations' => ['Analyser les réclamations clients du trimestre', QhsePillar::Quality, ActionType::Corrective, -40, 'oceane', ActionStatus::Done, -85],
        'non-conformites' => ['Rédiger la procédure de traitement des non-conformités', QhsePillar::Quality, ActionType::Improvement, 35, 'oceane', ActionStatus::InReview, -50],
        'vestiaires' => ['Afficher le protocole de nettoyage des vestiaires', QhsePillar::Hygiene, ActionType::Corrective, -3, 'karima', ActionStatus::Todo, -30],
        'sst' => ['Former deux sauveteurs secouristes du travail', QhsePillar::Hygiene, ActionType::Preventive, -20, 'rose', ActionStatus::Done, -80],
        'postures' => ["Former l'équipe aux gestes et postures", QhsePillar::Hygiene, ActionType::Preventive, 45, 'rose', ActionStatus::Todo, -20],
        'tri-metaux' => ['Installer un bac de tri pour les métaux', QhsePillar::Environment, ActionType::Improvement, 12, 'hugo', ActionStatus::InProgress, -45],
        'bordereaux' => ['Classer les bordereaux de suivi des déchets dangereux', QhsePillar::Environment, ActionType::Corrective, -50, 'camille', ActionStatus::Done, -85],
        'compteurs' => ["Relever les compteurs d'énergie chaque mois", QhsePillar::Environment, ActionType::Improvement, 60, 'julien', ActionStatus::Todo, -10],
    ];

    /** @var array<string, string> description of each action */
    public const ACTION_DESCRIPTIONS = [
        'duerp' => 'Intégrer le nouveau magasin et les risques de manutention, puis faire valider la mise à jour par la direction.',
        'extincteurs' => 'Contrôle annuel des 12 extincteurs par le prestataire, et remplacement de ceux qui sont signalés.',
        'evacuation' => "Exercice avec toute l'équipe, chronométré, suivi d'un compte rendu et des points d'amélioration.",
        'audit' => 'Choisir les processus audités, former deux auditeurs internes et fixer la date avec la direction.',
        'reclamations' => 'Classer les réclamations par cause et décider des actions correctives pour les causes récurrentes.',
        'non-conformites' => "Écrire la procédure : enregistrement du défaut, analyse des causes, correction et suivi jusqu'à la clôture.",
        'vestiaires' => 'Afficher le protocole et la fréquence de nettoyage dans les vestiaires et les sanitaires.',
        'sst' => 'Inscrire deux volontaires à la formation de sauveteur secouriste du travail, une personne par équipe.',
        'postures' => "Demi-journée de formation pour l'atelier et le magasin, avec un kinésithérapeute.",
        'tri-metaux' => "Mettre en place un bac dédié aux chutes de métal et l'ajouter au contrat d'enlèvement.",
        'bordereaux' => 'Retrouver et classer les bordereaux de suivi des déchets dangereux de l\'année, puis les déposer comme justificatifs.',
        'compteurs' => "Relever chaque début de mois les compteurs d'électricité et d'eau pour suivre les consommations.",
    ];

    /**
     * file name => title, pillar, uploaded by, added day, valid until day
     * (null: no end), question it proves, action it belongs to, text.
     * A .csv file holds the lines of the text.
     *
     * @var array<string, array{string, QhsePillar, string, int, ?int, ?string, ?string, list<string>}>
     */
    public const DOCUMENTS = [
        'duerp-2026.pdf' => ["Document unique d'évaluation des risques 2026", QhsePillar::Safety, 'camille', -6, 365, 'safety.risques.01', 'duerp', [
            "Unités de travail : atelier d'usinage, magasin, bureaux.",
            'Risques principaux : coupure et projection (usinage), manutention (magasin), travail sur écran (bureaux).',
            'Mise à jour en cours après le réaménagement du magasin.',
        ]],
        'rapport-verification-electrique.pdf' => ['Rapport de vérification des installations électriques', QhsePillar::Safety, 'julien', -60, 20, 'safety.equipements.02', null, [
            "Vérification périodique annuelle des installations électriques de l'atelier.",
            'Deux observations mineures, levées le jour même.',
        ]],
        'verification-extincteurs.pdf' => ['Vérification des extincteurs', QhsePillar::Safety, 'julien', -300, -10, null, 'extincteurs', [
            'Contrôle annuel des 12 extincteurs du site.',
            'Prochain contrôle à planifier.',
        ]],
        'compte-rendu-exercice-evacuation.pdf' => ["Compte rendu de l'exercice d'évacuation", QhsePillar::Safety, 'hugo', -32, null, null, 'evacuation', [
            'Évacuation complète en 3 minutes 40.',
            "Point d'amélioration : un guide-file supplémentaire pour le magasin.",
        ]],
        'procedure-non-conformites.pdf' => ['Procédure de traitement des non-conformités', QhsePillar::Quality, 'oceane', -15, null, 'quality.processus.01', 'non-conformites', [
            "Chaque défaut est enregistré, analysé avec la méthode des 5 pourquoi, puis suivi jusqu'à sa correction.",
        ]],
        'attestations-sst.pdf' => ['Attestations de formation SST', QhsePillar::Hygiene, 'rose', -25, 700, null, 'sst', [
            'Deux salariés formés au sauvetage secourisme du travail.',
            'Recyclage à prévoir dans 24 mois.',
        ]],
        'plan-nettoyage-locaux.pdf' => ['Plan de nettoyage des locaux', QhsePillar::Hygiene, 'karima', -70, null, null, null, [
            'Fréquence de nettoyage par zone : quotidienne pour les sanitaires et les vestiaires, hebdomadaire pour le magasin.',
        ]],
        'contrat-enlevement-dechets.pdf' => ["Contrat d'enlèvement des déchets", QhsePillar::Environment, 'camille', -120, 15, null, null, [
            'Enlèvement mensuel des déchets industriels banals et trimestriel des déchets dangereux.',
        ]],
        'bordereaux-dechets-dangereux.csv' => ['Bordereaux de suivi des déchets dangereux', QhsePillar::Environment, 'camille', -50, null, 'environment.dechets.02', 'bordereaux', [
            'date;dechet;quantite_kg;bordereau',
            '2026-07-02;huiles usagees;120;BSD-0412',
            '2026-10-01;chiffons souilles;45;BSD-0533',
        ]],
    ];

    /**
     * Lessons completed: user => course id => lesson ids (free courses of
     * config/trainings/catalog.json; unknown ids are skipped).
     *
     * @var array<string, array<string, list<string>>>
     */
    public const LESSONS = [
        'camille' => ['initiation-duerp' => ['role', 'evaluer', 'faire-vivre']],
        'hugo' => ['initiation-duerp' => ['role', 'evaluer']],
        'oceane' => ['bases-iso-9001' => ['principes', 'pdca', 'premiers-pas']],
        'karima' => ['gestion-dechets' => ['responsabilite']],
    ];

    /** Who opened which document: user, file name, kind ("view" or "download"), day. */
    public const ACCESSES = [
        ['louis', 'duerp-2026.pdf', 'view', -5],
        ['hugo', 'duerp-2026.pdf', 'download', -4],
        ['oceane', 'procedure-non-conformites.pdf', 'view', -14],
        ['ines', 'contrat-enlevement-dechets.pdf', 'view', -2],
    ];

    /** Places with a QR code (US-20). */
    public const PLACES = ['Atelier', 'Magasin', 'Vestiaires'];

    /**
     * Reports sent from the QR codes (US-20): place, kind, description,
     * contact, received day, then key of the action made from it or reason
     * why it was closed. Both null: still to handle.
     *
     * @var list<array{string, ReportKind, string, ?string, int, ?string, ?string}>
     */
    public const REPORTS = [
        ['Atelier', ReportKind::Danger, "Flaque d'huile devant la presse 3 : on glisse facilement en passant avec une caisse.", null, 0, null, null],
        ['Magasin', ReportKind::NearMiss, "Le chariot élévateur a reculé sans voir quelqu'un qui sortait de l'allée B. Personne n'est blessé.", 'Équipe du matin, poste 12', -1, null, null],
        ['Vestiaires', ReportKind::Other, 'Le distributeur de savon est vide depuis deux jours.', null, -6, null, 'Rempli le jour même, et ajouté à la tournée de nettoyage.'],
        ['Atelier', ReportKind::Pollution, 'Les chutes de métal partent avec les déchets ordinaires, il manque un bac.', null, -46, 'tri-metaux', null],
    ];
}
