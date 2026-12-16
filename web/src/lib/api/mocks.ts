// Fictitious data used while the API endpoints do not exist yet.
// No real person or company: names are invented.

import type { ActionFilters } from "@/lib/action-plan/filters";
import type { DomainKey } from "@/lib/domains";

import type {
    Action,
    AdminStatistics,
    ActionDetail,
    ActionPerson,
    ActionsOverview,
    ActionSummary,
    AdminOrganization,
    AdminOrganizationDetail,
    AdminUser,
    CurrentDiagnostic,
    DiagnosticHistoryEntry,
    DiagnosticResult,
    DocumentAccess,
    CurrentUser,
    DashboardSummary,
    DomainDetail,
    EvidenceDocument,
    ExpiringDocument,
    IncidentReport,
    Invitation,
    Member,
    PublicReportingPlace,
    Questionnaire,
    RegulatoryText,
    ReportingPlace,
    ThemeScore,
    TrainingDetail,
    TrainingSummary,
} from "./types";

export const mockCurrentUser: CurrentUser = {
    id: "0192f0c4-7a3e-7c3a-9b1e-5d2a1c000001",
    email: "camille.martin@atelier-demo.test",
    firstName: "Camille",
    lastName: "Martin",
    jobTitle: "Responsable QHSE",
    avatarVersion: null,
    role: "admin",
    platformAdmin: false,
    organization: {
        id: "0192f0c4-7a3e-7c3a-9b1e-5d2a1c0000a1",
        name: "Atelier Démo",
        sector: "industry",
        headcount: "10_49",
        siteCount: "1",
        onboardingCompleted: true,
    },
};

/** Back office: two clients and the accounts of the first one. */
export const mockAdminOrganizations: AdminOrganization[] = [
    {
        id: "1",
        name: "Atelier Démo",
        createdAt: "2026-09-01T08:00:00.000Z",
        userCount: 2,
        pendingCount: 1,
    },
    {
        id: "2",
        name: "Boulangerie Fictive",
        createdAt: "2026-10-05T08:00:00.000Z",
        userCount: 1,
        pendingCount: 0,
    },
];

export const mockAdminUsers: AdminUser[] = [
    {
        id: "11",
        email: "camille.martin@atelier-demo.test",
        firstName: "Camille",
        lastName: "Martin",
        role: "admin",
        activated: true,
        joinedAt: "2026-09-01T08:00:00.000Z",
        lastSeenAt: "2026-10-16T07:55:00.000Z",
        organization: { id: "1", name: "Atelier Démo" },
    },
    {
        id: "12",
        email: "hugo.bernard@atelier-demo.test",
        firstName: "Hugo",
        lastName: "Bernard",
        role: "member",
        activated: false,
        joinedAt: null,
        lastSeenAt: null,
        organization: { id: "1", name: "Atelier Démo" },
    },
    {
        id: "13",
        email: "ines.petit@boulangerie-fictive.test",
        firstName: "Inès",
        lastName: "Petit",
        role: "admin",
        activated: true,
        joinedAt: "2026-10-05T09:00:00.000Z",
        lastSeenAt: null,
        organization: { id: "2", name: "Boulangerie Fictive" },
    },
];

/** Back office statistics: fictitious totals for the demos and tests. */
export const mockAdminStatistics: AdminStatistics = {
    generatedAt: "2026-12-01T12:00:00+00:00",
    accounts: {
        total: 24,
        activated: 20,
        pending: 4,
        active7Days: 11,
        active30Days: 16,
        inactive30Days: 4,
        neverSeen: 0,
        new30Days: 6,
    },
    organizations: { total: 8, new30Days: 2 },
    funnel: [
        { key: "created", label: "Organisation créée", count: 8 },
        { key: "admin_activated", label: "Administrateur activé", count: 7 },
        { key: "team", label: "Collègue invité ou ajouté", count: 5 },
        { key: "diagnostic_submitted", label: "Diagnostic soumis", count: 4 },
        { key: "first_action", label: "Première action", count: 4 },
        { key: "first_document", label: "Premier justificatif", count: 2 },
        { key: "first_lesson", label: "Première leçon terminée", count: 1 },
    ],
    content: {
        documents: {
            total: 37,
            totalBytes: 18_350_000,
            organizationsByCount: [
                { label: "0", count: 4 },
                { label: "1-2", count: 1 },
                { label: "3-5", count: 1 },
                { label: "6-10", count: 1 },
                { label: "plus de 10", count: 1 },
            ],
        },
        actionsByStatus: { todo: 12, in_progress: 7, in_review: 2, done: 9 },
        diagnosticsSubmitted: 6,
        lessonsCompleted: 14,
    },
};

export const mockAdminTeam: AdminUser[] = [
    {
        id: "21",
        email: "equipe@reglo.test",
        firstName: "Sacha",
        lastName: "Equipe",
        role: "member",
        activated: true,
        joinedAt: "2026-08-20T08:00:00.000Z",
        lastSeenAt: "2026-10-16T08:00:00.000Z",
        organization: null,
    },
];

export function mockAdminOrganization(
    id: string,
): AdminOrganizationDetail | null {
    const organization = mockAdminOrganizations.find((o) => o.id === id);
    return organization
        ? {
              id: organization.id,
              name: organization.name,
              createdAt: organization.createdAt,
              users: mockAdminUsers.filter((u) => u.organization?.id === id),
          }
        : null;
}

/** Members of "Atelier Démo": enough of them for two pages of the table. */
export const mockMembers: Member[] = [
    {
        id: mockCurrentUser.id,
        email: mockCurrentUser.email,
        firstName: mockCurrentUser.firstName,
        lastName: mockCurrentUser.lastName,
        jobTitle: mockCurrentUser.jobTitle,
        avatarVersion: null,
        role: "admin",
        activated: true,
        joinedAt: "2026-09-01T08:00:00.000Z",
        lastSeenAt: "2026-10-16T07:55:00.000Z",
    },
    ...(
        [
            [
                "Hugo",
                "Bernard",
                "Chef d'atelier",
                "member",
                "2026-09-03",
                "2026-10-15",
            ],
            ["Inès", "Petit", null, "reader", "2026-09-10", "2026-10-02"],
            [
                "Julien",
                "Roux",
                "Technicien",
                "member",
                "2026-09-12",
                "2026-10-14",
            ],
            [
                "Karima",
                "Benali",
                "Assistante RH",
                "member",
                "2026-09-15",
                "2026-10-11",
            ],
            [
                "Louis",
                "Garnier",
                "Directeur",
                "admin",
                "2026-09-02",
                "2026-10-09",
            ],
            ["Manon", "Faure", null, "reader", "2026-09-20", null],
            [
                "Nathan",
                "Lefebvre",
                "Magasinier",
                "member",
                "2026-09-22",
                "2026-09-30",
            ],
            [
                "Océane",
                "Mercier",
                "Qualiticienne",
                "member",
                "2026-09-25",
                "2026-10-16",
            ],
            ["Pierre", "Dupuis", null, "reader", "2026-10-01", "2026-10-05"],
            [
                "Rose",
                "Lambert",
                "Infirmière",
                "member",
                "2026-10-03",
                "2026-10-13",
            ],
            ["Samuel", "Girard", null, "member", null, null],
        ] as const
    ).map(([firstName, lastName, jobTitle, role, joined, seen], index) => ({
        id: `0192f0c4-7a3e-7c3a-9b1e-5d2a1c0001${String(index).padStart(2, "0")}`,
        email: `${firstName.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "")}.${lastName.toLowerCase()}@atelier-demo.test`,
        firstName,
        lastName,
        jobTitle,
        avatarVersion: null,
        role,
        activated: joined !== null,
        joinedAt: joined && `${joined}T09:00:00.000Z`,
        lastSeenAt: seen && `${seen}T16:30:00.000Z`,
    })),
];

export const mockInvitations: Invitation[] = [
    {
        id: "1",
        email: "lucas.moreau@atelier-demo.test",
        firstName: "Lucas",
        lastName: "Moreau",
        role: "member",
        invitedBy: "Camille Martin",
        sentAt: "2026-10-14T09:30:00.000Z",
        expiresAt: "2026-10-21T09:30:00.000Z",
        expired: false,
    },
    {
        id: "2",
        email: "nora.lambert@atelier-demo.test",
        firstName: null,
        lastName: null,
        role: "reader",
        invitedBy: "Camille Martin",
        sentAt: "2026-10-01T14:00:00.000Z",
        expiresAt: "2026-10-08T14:00:00.000Z",
        expired: true,
    },
];

export const mockDashboardSummary: DashboardSummary = {
    generatedAt: "2026-10-16T08:00:00.000Z",
    globalScore: 64,
    previousGlobalScore: 59,
    domains: [
        { domain: "quality", score: 72, previousScore: 65 },
        { domain: "hygiene", score: 58, previousScore: 60 },
        { domain: "safety", score: 49, previousScore: null },
        { domain: "environment", score: 77, previousScore: 70 },
    ],
    lastDiagnosticAt: "2026-10-01T09:00:00.000Z",
    alerts: [
        {
            id: "alert-1",
            kind: "action_due",
            title: "Mettre à jour le DUERP",
            domain: "safety",
            dueDate: "2026-10-10T00:00:00.000Z",
        },
        {
            id: "alert-2",
            kind: "training_expiring",
            title: "Habilitation électrique de L. Bernard",
            domain: "safety",
            dueDate: "2026-10-28T00:00:00.000Z",
        },
        {
            id: "alert-3",
            kind: "document_expiring",
            title: "Contrat d'enlèvement des déchets",
            domain: "environment",
            dueDate: "2026-11-05T00:00:00.000Z",
        },
        {
            id: "alert-4",
            kind: "action_due",
            title: "Afficher le protocole de nettoyage des vestiaires",
            domain: "hygiene",
            dueDate: "2026-10-14T00:00:00.000Z",
        },
    ],
    upcomingActions: [
        {
            id: "action-1",
            title: "Planifier l'audit interne ISO 9001",
            domain: "quality",
            ownerName: "Camille Martin",
            dueDate: "2026-10-20T00:00:00.000Z",
            status: "in_progress",
        },
        {
            id: "action-2",
            title: "Vérifier les extincteurs de l'atelier",
            domain: "safety",
            ownerName: "Léo Bernard",
            dueDate: "2026-10-24T00:00:00.000Z",
            status: "todo",
        },
        {
            id: "action-3",
            title: "Installer un bac de tri pour les métaux",
            domain: "environment",
            ownerName: "Inès Moreau",
            dueDate: "2026-10-31T00:00:00.000Z",
            status: "todo",
        },
        {
            id: "action-4",
            title: "Former l'équipe aux gestes et postures",
            domain: "hygiene",
            ownerName: "Camille Martin",
            dueDate: "2026-11-12T00:00:00.000Z",
            status: "todo",
        },
    ],
    actionsOnTimeRate: 78,
};

// --- QHSE pillar pages -----------------------------------------------------

/** Diagnostic themes per pillar (from the DATA-01 draft referential). */
const MOCK_THEMES: Record<DomainKey, ThemeScore[]> = {
    quality: [
        { id: "qua.steering", label: "Pilotage et objectifs", score: 80 },
        {
            id: "qua.customers",
            label: "Satisfaction et réclamations clients",
            score: 74,
        },
        {
            id: "qua.nonconformities",
            label: "Non-conformités et actions correctives",
            score: 61,
        },
        { id: "qua.audits", label: "Audits internes", score: 55 },
        { id: "qua.documents", label: "Maîtrise documentaire", score: 88 },
    ],
    hygiene: [
        {
            id: "hyg.premises",
            label: "Hygiène des locaux et des postes",
            score: 70,
        },
        {
            id: "hyg.health",
            label: "Santé au travail et suivi médical",
            score: 52,
        },
        { id: "hyg.ergonomics", label: "Gestes et postures", score: 45 },
        { id: "hyg.psychosocial", label: "Risques psychosociaux", score: 58 },
        { id: "hyg.firstaid", label: "Premiers secours", score: 66 },
    ],
    safety: [
        { id: "saf.duerp", label: "Évaluation des risques (DUERP)", score: 35 },
        { id: "saf.ppe", label: "Équipements de protection", score: 62 },
        { id: "saf.training", label: "Formations et habilitations", score: 48 },
        { id: "saf.fire", label: "Incendie et évacuation", score: 57 },
        { id: "saf.checks", label: "Vérifications périodiques", score: 44 },
    ],
    environment: [
        { id: "env.waste", label: "Déchets et tri", score: 82 },
        { id: "env.energy", label: "Énergie et eau", score: 71 },
        { id: "env.chemicals", label: "Produits dangereux", score: 68 },
        {
            id: "env.compliance",
            label: "Conformité réglementaire",
            score: 79,
        },
        { id: "env.awareness", label: "Sensibilisation", score: 85 },
    ],
};

const MOCK_EXTRA_ACTIONS: ActionSummary[] = [
    {
        id: "action-5",
        title: "Mettre à jour le DUERP",
        domain: "safety",
        ownerName: "Camille Martin",
        dueDate: "2026-10-10T00:00:00.000Z",
        status: "in_progress",
    },
    {
        id: "action-6",
        title: "Afficher le protocole de nettoyage des vestiaires",
        domain: "hygiene",
        ownerName: "Inès Moreau",
        dueDate: "2026-10-14T00:00:00.000Z",
        status: "todo",
    },
    {
        id: "action-7",
        title: "Analyser les 3 réclamations clients de septembre",
        domain: "quality",
        ownerName: "Léo Bernard",
        dueDate: "2026-10-27T00:00:00.000Z",
        status: "todo",
    },
    {
        id: "action-8",
        title: "Relever les compteurs d'eau du site",
        domain: "environment",
        ownerName: "Inès Moreau",
        dueDate: "2026-11-03T00:00:00.000Z",
        status: "todo",
    },
];

const MOCK_DOCUMENTS: Record<DomainKey, ExpiringDocument[]> = {
    quality: [
        {
            id: "doc-q1",
            title: "Certificat ISO 9001",
            dueDate: "2026-12-01T00:00:00.000Z",
        },
    ],
    hygiene: [
        {
            id: "doc-h1",
            title: "Contrat de dératisation",
            dueDate: "2026-10-30T00:00:00.000Z",
        },
        {
            id: "doc-h2",
            title: "Attestation de formation SST de L. Bernard",
            dueDate: "2026-11-20T00:00:00.000Z",
        },
    ],
    safety: [
        {
            id: "doc-s1",
            title: "Rapport de vérification des extincteurs",
            dueDate: "2026-10-12T00:00:00.000Z",
        },
        {
            id: "doc-s2",
            title: "Habilitation électrique de L. Bernard",
            dueDate: "2026-10-28T00:00:00.000Z",
        },
        {
            id: "doc-s3",
            title: "Rapport de vérification du chariot élévateur",
            dueDate: "2026-12-05T00:00:00.000Z",
        },
    ],
    environment: [
        {
            id: "doc-e1",
            title: "Contrat d'enlèvement des déchets",
            dueDate: "2026-11-05T00:00:00.000Z",
        },
    ],
};

function mockDomainDetail(domain: DomainKey): DomainDetail {
    const score = mockDashboardSummary.domains.find((d) => d.domain === domain);
    const byDue = (a: { dueDate: string }, b: { dueDate: string }) =>
        a.dueDate.localeCompare(b.dueDate);
    return {
        generatedAt: mockDashboardSummary.generatedAt,
        domain,
        score: score?.score ?? null,
        previousScore: score?.previousScore ?? null,
        themes: MOCK_THEMES[domain],
        actions: [
            ...mockDashboardSummary.upcomingActions,
            ...MOCK_EXTRA_ACTIONS,
        ]
            .filter((action) => action.domain === domain)
            .sort(byDue)
            .slice(0, 5),
        expiringDocuments: [...MOCK_DOCUMENTS[domain]].sort(byDue),
    };
}

export const mockDomainDetails: Record<DomainKey, DomainDetail> = {
    quality: mockDomainDetail("quality"),
    hygiene: mockDomainDetail("hygiene"),
    safety: mockDomainDetail("safety"),
    environment: mockDomainDetail("environment"),
};

/** A short questionnaire with every type of question (two per pillar). */
export const mockQuestionnaire: Questionnaire = {
    version: "mock-1",
    pillars: [
        {
            id: "quality",
            label: "Qualité",
            themes: [
                {
                    id: "pilotage",
                    label: "Pilotage et objectifs",
                    questions: [
                        {
                            id: "quality.pilotage.01",
                            label: "Votre entreprise a-t-elle fixé des objectifs qualité mesurables ?",
                            help: "Par exemple : taux de réclamations, délais de livraison.",
                            type: "yes_no",
                        },
                        {
                            id: "quality.pilotage.02",
                            label: "À quelle fréquence la direction fait-elle le point sur ces objectifs ?",
                            type: "scale",
                            levels: [
                                "Jamais",
                                "Une fois par an",
                                "Chaque trimestre",
                                "Chaque mois",
                            ],
                        },
                    ],
                },
            ],
        },
        {
            id: "hygiene",
            label: "Hygiène-Santé",
            themes: [
                {
                    id: "sante",
                    label: "Santé au travail",
                    questions: [
                        {
                            id: "hygiene.sante.01",
                            label: "Tous les salariés sont-ils suivis par un service de prévention et de santé au travail ?",
                            reference: "Code du travail, art. L4624-1",
                            type: "yes_no",
                        },
                        {
                            id: "hygiene.secours.02",
                            label: "Quels aménagements limitent les gestes pénibles sur les postes de travail ?",
                            help: "Plusieurs réponses possibles.",
                            type: "multi_choice",
                            allow_na: true,
                            options: [
                                {
                                    id: "handling",
                                    label: "Aides à la manutention",
                                },
                                {
                                    id: "screens",
                                    label: "Postes sur écran réglables",
                                },
                            ],
                        },
                    ],
                },
            ],
        },
        {
            id: "safety",
            label: "Sécurité",
            themes: [
                {
                    id: "risques",
                    label: "Évaluation des risques",
                    questions: [
                        {
                            id: "safety.risques.01",
                            label: "Votre document unique d'évaluation des risques (DUERP) est-il à jour ?",
                            reference: "Code du travail, art. R4121-1",
                            requires_proof: true,
                            type: "single_choice",
                            options: [
                                { id: "none", label: "Nous n'en avons pas" },
                                { id: "old", label: "Il date de plus d'un an" },
                                {
                                    id: "year",
                                    label: "Il a été mis à jour cette année",
                                },
                            ],
                        },
                        {
                            id: "safety.incendie.01",
                            label: "Un exercice d'évacuation a-t-il eu lieu au cours des 6 derniers mois ?",
                            type: "yes_no",
                        },
                    ],
                },
            ],
        },
        {
            id: "environment",
            label: "Environnement",
            themes: [
                {
                    id: "dechets",
                    label: "Déchets",
                    questions: [
                        {
                            id: "environment.dechets.01",
                            label: "Le tri des déchets est-il organisé ?",
                            type: "scale",
                            levels: ["Non", "Partiellement", "Oui"],
                        },
                        {
                            id: "environment.dechets.02",
                            label: "Conservez-vous les bordereaux de suivi de vos déchets dangereux ?",
                            type: "yes_no",
                            allow_na: true,
                        },
                    ],
                },
            ],
        },
    ],
};

/** No diagnostic started yet: the page opens on its introduction. */
export const mockCurrentDiagnostic: CurrentDiagnostic = {
    draft: null,
    lastSubmittedAt: null,
};

/** Score of a submitted diagnostic, on the questions of mockQuestionnaire. */
export const mockDiagnosticResult: DiagnosticResult = {
    diagnosticId: "1",
    submittedAt: "2026-10-12T09:00:00.000Z",
    questionnaireVersion: "mock-1",
    score: {
        global: 61.9,
        maturity: "Maîtrisé",
        pillars: { quality: 72, hygiene: 58.3, safety: 49.5, environment: 77 },
        themes: { pilotage: 72, sante: 58.3, risques: 49.5, dechets: 77 },
        coverage: 1,
        gaps: [
            {
                question_id: "safety.risques.01",
                label: "Votre document unique d'évaluation des risques (DUERP) est-il à jour ?",
                pillar: "safety",
                theme: "risques",
                score: 30,
                potential_points: 8.75,
                capped_for_proof: false,
            },
            {
                question_id: "hygiene.sante.01",
                label: "Tous les salariés sont-ils suivis par un service de prévention et de santé au travail ?",
                pillar: "hygiene",
                theme: "sante",
                score: 50,
                potential_points: 6.25,
            },
        ],
        algoVersion: "1.0.0",
    },
    previous: {
        submittedAt: "2026-07-01T09:00:00.000Z",
        global: 57,
        pillars: { quality: 65, hygiene: 60, safety: 45, environment: 70 },
    },
};

/** The submitted diagnostics, latest first (US-07). */
export const mockDiagnosticHistory: DiagnosticHistoryEntry[] = [
    {
        id: mockDiagnosticResult.diagnosticId,
        submittedAt: mockDiagnosticResult.submittedAt,
        questionnaireVersion: mockDiagnosticResult.questionnaireVersion,
        global: mockDiagnosticResult.score.global,
        maturity: mockDiagnosticResult.score.maturity,
        pillars: mockDiagnosticResult.score.pillars,
    },
    {
        id: "0",
        submittedAt: "2026-07-01T09:00:00.000Z",
        questionnaireVersion: "mock-1",
        global: 57,
        maturity: "Maîtrisé",
        pillars: { quality: 65, hygiene: 60, safety: 45, environment: 70 },
    },
];

/** The result of one diagnostic of the history; null if unknown. */
export function mockDiagnosticResultById(id: string): DiagnosticResult | null {
    if (id === mockDiagnosticResult.diagnosticId) return mockDiagnosticResult;
    const entry = mockDiagnosticHistory.find(
        (diagnostic) => diagnostic.id === id,
    );
    if (!entry) return null;
    return {
        diagnosticId: entry.id,
        submittedAt: entry.submittedAt,
        questionnaireVersion: entry.questionnaireVersion,
        score: {
            global: entry.global,
            maturity: entry.maturity,
            pillars: entry.pillars,
            themes: {},
            coverage: 1,
            gaps: [],
            algoVersion: "1.0.0",
        },
        previous: null,
    };
}

const [camille, hugo, , julien] = mockMembers;

function person(member: Member): ActionPerson {
    const { id, firstName, lastName, email } = member;
    return { id, firstName, lastName, email };
}

/** Action plan of "Atelier Démo" (US-09), soonest due first. */
export const mockActions: Action[] = [
    {
        id: "1",
        title: "Mettre à jour le DUERP",
        description:
            "Revoir l'évaluation des risques de l'atelier avec le CSE et ajouter le risque chimique.",
        domain: "safety",
        type: "corrective",
        status: "in_progress",
        dueDate: "2026-10-10",
        isOverdue: true,
        isDueSoon: false,
        assignee: person(camille),
        createdBy: person(camille),
        createdAt: "2026-09-20T08:00:00.000Z",
        updatedAt: "2026-10-01T09:30:00.000Z",
    },
    {
        id: "2",
        title: "Vérifier les extincteurs de l'atelier",
        description: "",
        domain: "safety",
        type: "preventive",
        status: "todo",
        dueDate: "2026-10-22",
        isOverdue: false,
        isDueSoon: true,
        assignee: person(hugo),
        createdBy: person(camille),
        createdAt: "2026-10-02T08:00:00.000Z",
        updatedAt: "2026-10-02T08:00:00.000Z",
    },
    {
        id: "3",
        title: "Planifier l'audit interne ISO 9001",
        description: "Choisir les processus audités et prévenir les équipes.",
        domain: "quality",
        type: "improvement",
        status: "in_review",
        dueDate: "2026-11-15",
        isOverdue: false,
        isDueSoon: false,
        assignee: person(julien),
        createdBy: person(camille),
        createdAt: "2026-09-25T08:00:00.000Z",
        updatedAt: "2026-10-14T15:00:00.000Z",
    },
    {
        id: "4",
        title: "Mettre en place le tri des biodéchets",
        description: "",
        domain: "environment",
        type: "improvement",
        status: "done",
        dueDate: "2026-12-01",
        isOverdue: false,
        isDueSoon: false,
        assignee: null,
        createdBy: person(camille),
        createdAt: "2026-09-10T08:00:00.000Z",
        updatedAt: "2026-10-05T11:00:00.000Z",
    },
];

/** What the API does with the filters of the action plan (US-10). */
export function filterMockActions(filters: ActionFilters): Action[] {
    const { status, domain, type, assignee, due, order } = filters;
    const matchesDue = (action: Action) =>
        due === undefined ||
        (due === "overdue" && action.isOverdue) ||
        (due === "soon" && action.isDueSoon) ||
        (due === "upcoming" && action.status !== "done" && !action.isOverdue);
    const actions = mockActions.filter(
        (action) =>
            (!status || action.status === status) &&
            (!domain || action.domain === domain) &&
            (!type || action.type === type) &&
            (!assignee || action.assignee?.id === assignee) &&
            matchesDue(action),
    );
    return order === "desc" ? actions.reverse() : actions;
}

/** The dashboard view of the same actions, on the day of the mock summary. */
export const mockActionsOverview: ActionsOverview = {
    today: mockDashboardSummary.generatedAt.slice(0, 10),
    counts: {
        todo: 1,
        in_progress: 1,
        in_review: 1,
        done: 1,
        overdue: 1,
        dueSoon: 1,
    },
    urgent: mockActions.filter((a) => a.isOverdue || a.isDueSoon),
    upcoming: mockActions.filter((a) => a.status !== "done" && !a.isOverdue),
};

/**
 * Evidence documents of "Atelier Démo" (US-11), latest first, with what
 * they prove (US-12).
 */
export const mockDocuments: EvidenceDocument[] = [
    {
        id: "1",
        name: "DUERP-2026.pdf",
        mimeType: "application/pdf",
        size: 2_457_600,
        domain: "safety",
        uploadedBy: person(camille),
        createdAt: "2026-10-12T09:30:00.000Z",
        validUntil: null,
        actions: [{ id: "1", title: "Mettre à jour le DUERP" }],
        questions: [
            {
                id: "safety.risques.01",
                label: "Votre document unique d'évaluation des risques (DUERP) est-il à jour ?",
            },
        ],
    },
    {
        id: "2",
        name: "Registre des contrôles.xlsx",
        mimeType:
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        size: 48_300,
        domain: null,
        uploadedBy: person(hugo),
        createdAt: "2026-10-05T14:10:00.000Z",
        validUntil: "2026-12-20",
        actions: [],
        questions: [],
    },
    {
        id: "3",
        name: "Certificat-tri-dechets.jpg",
        mimeType: "image/jpeg",
        size: 830,
        domain: "environment",
        uploadedBy: null,
        createdAt: "2026-09-20T08:00:00.000Z",
        validUntil: "2027-09-20",
        actions: [{ id: "4", title: "Mettre en place le tri des biodéchets" }],
        questions: [],
    },
    {
        id: "4",
        name: "Vérifications-extincteurs.csv",
        mimeType: "text/csv",
        size: 640,
        domain: "safety",
        uploadedBy: person(hugo),
        createdAt: "2026-09-15T10:00:00.000Z",
        validUntil: "2026-11-15",
        actions: [{ id: "2", title: "Vérifier les extincteurs de l'atelier" }],
        questions: [],
    },
];

/** The same actions with their history and their evidence. */
export const mockActionDetails: ActionDetail[] = mockActions.map((action) => {
    const steps = ["todo", "in_progress", "in_review", "done"] as const;
    const reached = steps.slice(0, steps.indexOf(action.status) + 1);
    return {
        ...action,
        history: reached.map((to, index) => ({
            from: index === 0 ? null : reached[index - 1],
            to,
            by: index === 0 ? action.createdBy : action.assignee,
            at: index === 0 ? action.createdAt : action.updatedAt,
        })),
        documents: mockDocuments.filter((document) =>
            document.actions.some((linked) => linked.id === action.id),
        ),
        report: null,
    };
});

/** Reports sent from the QR codes (US-20): one of each status. */
export const mockReports: IncidentReport[] = [
    {
        id: "1",
        placeName: "Atelier A",
        kind: "danger",
        description:
            "Flaque d'huile devant la presse 3, quelqu'un a failli glisser.",
        contact: "Paul, poste 214",
        hasPhoto: false,
        status: "new",
        createdAt: "2026-10-15T07:40:00.000Z",
        handledAt: null,
        handledBy: null,
        dismissReason: null,
        action: null,
    },
    {
        id: "2",
        placeName: "Quai de chargement",
        kind: "near_miss",
        description: "Un chariot a reculé sans voir un piéton.",
        contact: null,
        hasPhoto: false,
        status: "converted",
        createdAt: "2026-10-12T13:05:00.000Z",
        handledAt: "2026-10-12T15:20:00.000Z",
        handledBy: person(camille),
        dismissReason: null,
        action: { id: mockActions[0].id, title: mockActions[0].title },
    },
    {
        id: "3",
        placeName: "Atelier A",
        kind: "other",
        description: "Le distributeur de gants est vide.",
        contact: null,
        hasPhoto: false,
        status: "dismissed",
        createdAt: "2026-10-09T09:00:00.000Z",
        handledAt: "2026-10-09T10:00:00.000Z",
        handledBy: person(hugo),
        dismissReason: "Rempli dans la matinée.",
        action: null,
    },
];

export const mockReportingPlaces: ReportingPlace[] = [
    {
        id: "1",
        name: "Atelier A",
        active: true,
        url: "http://localhost:3000/signaler/0123456789abcdef0123456789abcdef",
        createdAt: "2026-10-01T08:00:00.000Z",
    },
    {
        id: "2",
        name: "Quai de chargement",
        active: false,
        url: "http://localhost:3000/signaler/fedcba9876543210fedcba9876543210",
        createdAt: "2026-10-01T08:05:00.000Z",
    },
];

export const mockPublicPlace: PublicReportingPlace = {
    placeName: "Atelier A",
    organizationName: "Atelier Démo",
};

/** Who opened a document (US-12): the same lines for every document. */
export const mockDocumentAccesses: DocumentAccess[] = [
    {
        by: person(hugo),
        kind: "download",
        at: "2026-11-20T08:15:00.000Z",
    },
    {
        by: person(camille),
        kind: "view",
        at: "2026-11-18T16:40:00.000Z",
    },
    { by: null, kind: "download", at: "2026-10-30T10:05:00.000Z" },
];

/** Training catalog (US-13): one course per kind of lesson, and a paid one. */
export const mockTrainingDetails: TrainingDetail[] = [
    {
        id: "initiation-duerp",
        title: "Initiation au DUERP",
        summary:
            "Comprendre le document unique d'évaluation des risques professionnels.",
        domain: "safety",
        level: "beginner",
        free: true,
        durationMinutes: 18,
        lessonCount: 3,
        completedCount: 1,
        lessons: [
            {
                id: "role",
                title: "À quoi sert le document unique ?",
                type: "text",
                durationMinutes: 5,
                completed: true,
                paragraphs: [
                    "Le document unique rassemble les risques de chaque unité de travail.",
                    "C'est le point de départ de la prévention.",
                ],
                keyPoints: ["Une obligation de l'employeur."],
                videoUrl: null,
                transcript: [],
                pdfUrl: null,
            },
            {
                id: "video",
                title: "Évaluer les risques en vidéo",
                type: "video",
                durationMinutes: 8,
                completed: false,
                paragraphs: [],
                keyPoints: [],
                videoUrl: "https://www.youtube-nocookie.com/embed/demo",
                transcript: [
                    "Bonjour, dans cette vidéo nous découpons l'atelier en unités de travail.",
                ],
                pdfUrl: null,
            },
            {
                id: "guide",
                title: "Guide à télécharger",
                type: "pdf",
                durationMinutes: 5,
                completed: false,
                paragraphs: ["Un guide pas à pas pour votre premier DUERP."],
                keyPoints: [],
                videoUrl: null,
                transcript: [],
                pdfUrl: "https://example.com/guide-duerp.pdf",
            },
        ],
    },
    {
        id: "bases-iso-9001",
        title: "Les bases de l'ISO 9001",
        summary: "Découvrir les principes du management de la qualité.",
        domain: "quality",
        level: "beginner",
        free: true,
        durationMinutes: 6,
        lessonCount: 1,
        completedCount: 0,
        lessons: [
            {
                id: "principes",
                title: "Les principes du management de la qualité",
                type: "text",
                durationMinutes: 6,
                completed: false,
                paragraphs: [
                    "L'ISO 9001 décrit un système de management de la qualité.",
                ],
                keyPoints: [],
                videoUrl: null,
                transcript: [],
                pdfUrl: null,
            },
        ],
    },
    {
        id: "hygiene-haccp",
        title: "Hygiène alimentaire : la méthode HACCP",
        summary: "Maîtriser les dangers sanitaires en restauration.",
        domain: "hygiene",
        level: "intermediate",
        free: false,
        durationMinutes: 37,
        lessonCount: 2,
        completedCount: 0,
        lessons: [
            {
                id: "dangers",
                title: "Les dangers sanitaires",
                type: "text",
                durationMinutes: 10,
                completed: false,
            },
            {
                id: "points-critiques",
                title: "Identifier les points critiques",
                type: "text",
                durationMinutes: 27,
                completed: false,
            },
        ],
    },
];

export const mockTrainings: TrainingSummary[] = mockTrainingDetails.map(
    (training) => {
        // The catalog does not send the lessons.
        const summary: Partial<TrainingDetail> = { ...training };
        delete summary.lessons;
        return summary as TrainingSummary;
    },
);

/**
 * Regulatory watch (US-15): fictitious examples, never real texts. The API
 * gives the official texts collected by the data service.
 */
export const mockRegulatoryTexts: RegulatoryText[] = [
    {
        id: "demo-1",
        title: "Décret (exemple fictif) relatif à la prévention des risques professionnels",
        nature: "DECRET",
        authority: "Ministère du travail",
        source: "JORF",
        reference: "DEMO0001",
        publishedAt: "2026-11-24",
        url: "https://www.legifrance.gouv.fr/",
        domains: ["hygiene", "safety"],
    },
    {
        id: "demo-2",
        title: "Arrêté (exemple fictif) relatif au tri des déchets des entreprises",
        nature: "ARRETE",
        authority: "Ministère de la transition écologique",
        source: "JORF",
        reference: "DEMO0002",
        publishedAt: "2026-11-20",
        url: "https://www.legifrance.gouv.fr/",
        domains: ["environment"],
    },
    {
        id: "demo-3",
        title: "Règlement (exemple fictif) sur les exigences de durabilité des produits",
        nature: "Règlement",
        authority: "Union européenne",
        source: "EUR-Lex",
        reference: "DEMO0003",
        publishedAt: "2026-11-14",
        url: "https://eur-lex.europa.eu/",
        domains: ["environment"],
    },
    {
        id: "demo-4",
        title: "Ordonnance (exemple fictif) relative à l'information des entreprises",
        nature: "ORDONNANCE",
        authority: "Ministère de l'économie",
        source: "JORF",
        reference: "DEMO0004",
        publishedAt: "2026-11-02",
        url: "https://www.legifrance.gouv.fr/",
        domains: ["quality"],
    },
];
