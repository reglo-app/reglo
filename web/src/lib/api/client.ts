import { redirect } from "next/navigation";

import { getSessionToken } from "@/lib/auth/session";
import {
    actionFiltersQuery,
    type ActionFilters,
} from "@/lib/action-plan/filters";
import {
    documentFiltersQuery,
    filterDocuments,
    type DocumentFilters,
} from "@/lib/documents/filters";
import { todayInFrance } from "@/lib/action-plan/labels";
import { buildDomainDetail } from "@/lib/domain/detail";
import type { DomainKey } from "@/lib/domains";
import {
    filterRegulatoryTexts,
    newsFiltersQuery,
    type NewsFilters,
} from "@/lib/news/filters";
import {
    filterTrainings,
    trainingFiltersQuery,
    type TrainingFilters,
} from "@/lib/trainings/filters";

import { API_INTERNAL_URL } from "./internal-url";
import {
    filterMockActions,
    mockActionDetails,
    mockAdminOrganization,
    mockAdminOrganizations,
    mockAdminStatistics,
    mockAdminTeam,
    mockAdminUsers,
    mockActionsOverview,
    mockCurrentDiagnostic,
    mockCurrentUser,
    mockDiagnosticHistory,
    mockDiagnosticResult,
    mockDiagnosticResultById,
    mockDashboardSummary,
    mockDocumentAccesses,
    mockDocuments,
    mockDomainDetails,
    mockInvitations,
    mockMembers,
    mockRegulatoryTexts,
    mockReportingPlaces,
    mockReports,
    mockQuestionnaire,
    mockTrainingDetails,
    mockTrainings,
} from "./mocks";
import type {
    Action,
    ActionDetail,
    ActionsOverview,
    AdminOrganization,
    AdminOrganizationDetail,
    AdminStatistics,
    AdminUser,
    CurrentDiagnostic,
    CurrentUser,
    DashboardSummary,
    DiagnosticHistoryEntry,
    DiagnosticResult,
    DomainDetail,
    DocumentAccess,
    EvidenceDocument,
    IncidentReport,
    Invitation,
    Member,
    Questionnaire,
    RegulatoryTextPage,
    ReportingPlace,
    ReportStatus,
    TrainingDetail,
    TrainingSummary,
} from "./types";

/** Parts of the app that can still run on mock data. */
export const API_FEATURES = [
    "me",
    "team",
    "diagnostic",
    "actions",
    "documents",
    "admin",
    "dashboard",
    "domains",
    "news",
    "trainings",
    "reports",
] as const;
export type ApiFeature = (typeof API_FEATURES)[number];

/**
 * Features whose API endpoints do not exist yet. Their blocks say "Bientôt
 * disponible" instead of showing this data (news, documents to renew).
 */
const DEFAULT_MOCKS: readonly ApiFeature[] = ["dashboard"];

/**
 * Reads API_MOCKS: "all", "none" or a comma-separated list of features
 * (e.g. "dashboard,news"). Unset or empty: DEFAULT_MOCKS. Read by the server
 * at runtime, so it can change without rebuilding the image.
 */
export function parseMocks(value: string | undefined): Set<ApiFeature> {
    const raw = value?.trim() ?? "";
    if (raw === "") return new Set(DEFAULT_MOCKS);
    if (raw === "all") return new Set(API_FEATURES);
    if (raw === "none") return new Set();

    const names = raw.split(",").map((name) => name.trim());
    return new Set(API_FEATURES.filter((feature) => names.includes(feature)));
}

/** Error with the HTTP status. Never show `message` to users (rule 3). */
export class ApiError extends Error {
    constructor(
        readonly status: number,
        message: string,
    ) {
        super(message);
        this.name = "ApiError";
    }
}

export type Api = {
    getCurrentUser(): Promise<CurrentUser>;
    getDashboardSummary(): Promise<DashboardSummary>;
    /**
     * Official texts of the regulatory watch (US-15), latest first. Fails
     * with a 503 when the data service does not answer.
     */
    getRegulatoryTexts(filters?: NewsFilters): Promise<RegulatoryTextPage>;
    getDomainDetail(domain: DomainKey): Promise<DomainDetail>;
    /** Members of the organization of the signed-in user. */
    getMembers(): Promise<Member[]>;
    /** Pending invitations: administrators only (403 otherwise). */
    getInvitations(): Promise<Invitation[]>;
    getQuestionnaire(): Promise<Questionnaire>;
    /** The shared draft of the organization (US-05). */
    getCurrentDiagnostic(): Promise<CurrentDiagnostic>;
    /** Score of the latest submitted diagnostic; null if never (US-06). */
    getLatestResult(): Promise<DiagnosticResult | null>;
    /** The submitted diagnostics, latest first (US-07). */
    getDiagnosticHistory(): Promise<DiagnosticHistoryEntry[]>;
    /** null when the diagnostic does not exist (or is not submitted). */
    getDiagnosticResult(id: string): Promise<DiagnosticResult | null>;
    /** Action plan of the organization, soonest due first by default. */
    getActions(filters?: ActionFilters): Promise<Action[]>;
    /** Counts, urgent and next actions for the dashboard (US-10). */
    getActionsOverview(): Promise<ActionsOverview>;
    /** null when the action does not exist (or is not visible). */
    getAction(id: string): Promise<ActionDetail | null>;
    /**
     * Evidence documents of the organization (US-11), latest first unless
     * sorted, with what they prove (US-12).
     */
    getDocuments(filters?: DocumentFilters): Promise<EvidenceDocument[]>;
    /** Who opened a document, latest first: administrators only (403). */
    getDocumentAccesses(id: string): Promise<DocumentAccess[]>;
    /** Back office, REGLO team only (403 otherwise): every client. */
    getAdminOrganizations(): Promise<AdminOrganization[]>;
    /** null when the organization does not exist. */
    getAdminOrganization(id: string): Promise<AdminOrganizationDetail | null>;
    /** Every account except the REGLO team. */
    getAdminUsers(): Promise<AdminUser[]>;
    /** The REGLO team. */
    getAdminTeam(): Promise<AdminUser[]>;
    /** Usage statistics of the clients: totals only (BI admin). */
    getAdminStatistics(): Promise<AdminStatistics>;
    /** Training catalog with the progress of the user (US-13). */
    getTrainings(filters?: TrainingFilters): Promise<TrainingSummary[]>;
    /** null when the course does not exist. */
    getTraining(id: string): Promise<TrainingDetail | null>;
    /** Reports sent from the QR codes (US-20), latest first. */
    getReports(status?: ReportStatus): Promise<IncidentReport[]>;
    /** null when the report does not exist (or is not visible). */
    getReport(id: string): Promise<IncidentReport | null>;
    /** Places with a QR code: 403 for readers. */
    getReportingPlaces(): Promise<ReportingPlace[]>;
};

export type ApiOptions = {
    mocks: Set<ApiFeature>;
    baseUrl: string;
    /** Access token of the session (HttpOnly cookie). */
    getToken: () => Promise<string | null>;
    /** Called when the API refuses the token: must not return. */
    onUnauthorized: () => never;
    /**
     * Called when the API refuses a page because the onboarding of the
     * organization is unfinished: must not return.
     */
    onOnboardingRequired: () => never;
};

const defaultOptions: ApiOptions = {
    mocks: parseMocks(process.env.API_MOCKS),
    baseUrl: API_INTERNAL_URL,
    getToken: getSessionToken,
    // Forgets the refused token, then shows the login page.
    onUnauthorized: () => redirect("/session-expired"),
    // Sets the cookie of the proxy, then opens the onboarding.
    onOnboardingRequired: () => redirect("/onboarding/reprendre"),
};

export function createApi(overrides: Partial<ApiOptions> = {}): Api {
    const { mocks, baseUrl, getToken, onUnauthorized, onOnboardingRequired } = {
        ...defaultOptions,
        ...overrides,
    };

    async function request<T>(path: string): Promise<T> {
        const token = await getToken();
        if (!token) onUnauthorized();

        const response = await fetch(`${baseUrl}${path}`, {
            headers: {
                Accept: "application/json",
                Authorization: `Bearer ${token}`,
            },
            cache: "no-store",
        });

        if (response.status === 401) onUnauthorized();
        if (response.status === 403 && (await isOnboardingRefusal(response))) {
            onOnboardingRequired();
        }
        if (!response.ok) {
            throw new ApiError(response.status, `GET ${path} failed`);
        }

        return (await response.json()) as T;
    }

    /**
     * Mock data or API call for one feature. The session is always read:
     * private pages then never get prerendered with shared data.
     */
    async function load<T>(
        feature: ApiFeature,
        mock: () => T,
        call: () => Promise<T>,
    ): Promise<T> {
        if (!mocks.has(feature)) return call();
        await getToken();
        // structuredClone: callers can never mutate the shared mock objects.
        return structuredClone(mock());
    }

    return {
        getCurrentUser: () =>
            load(
                "me",
                () => mockCurrentUser,
                () => request<CurrentUser>("/api/auth/me"),
            ),
        getMembers: () =>
            load(
                "team",
                () => mockMembers,
                () => request<Member[]>("/api/users"),
            ),
        getInvitations: () =>
            load(
                "team",
                () => mockInvitations,
                () => request<Invitation[]>("/api/invitations"),
            ),
        getQuestionnaire: () =>
            load(
                "diagnostic",
                () => mockQuestionnaire,
                () => request<Questionnaire>("/api/questionnaire"),
            ),
        getCurrentDiagnostic: () =>
            load(
                "diagnostic",
                () => mockCurrentDiagnostic,
                () => request<CurrentDiagnostic>("/api/diagnostics/current"),
            ),
        getLatestResult: () =>
            load(
                "diagnostic",
                () => mockDiagnosticResult,
                () =>
                    request<DiagnosticResult | null>(
                        "/api/diagnostics/latest/result",
                    ),
            ),
        getDiagnosticHistory: () =>
            load(
                "diagnostic",
                () => mockDiagnosticHistory,
                () => request<DiagnosticHistoryEntry[]>("/api/diagnostics"),
            ),
        getDiagnosticResult: (id) =>
            load(
                "diagnostic",
                () => mockDiagnosticResultById(id),
                () =>
                    orNotFound(
                        request<DiagnosticResult>(
                            `/api/diagnostics/${encodeURIComponent(id)}/result`,
                        ),
                    ),
            ),
        getActions: (filters = {}) =>
            load(
                "actions",
                () => filterMockActions(filters),
                () =>
                    request<Action[]>(
                        `/api/actions${actionFiltersQuery(filters)}`,
                    ),
            ),
        getActionsOverview: () =>
            load(
                "actions",
                () => mockActionsOverview,
                () => request<ActionsOverview>("/api/actions/overview"),
            ),
        getAction: (id) =>
            load(
                "actions",
                () => mockActionDetails.find((a) => a.id === id) ?? null,
                () =>
                    orNotFound(
                        request<ActionDetail>(
                            `/api/actions/${encodeURIComponent(id)}`,
                        ),
                    ),
            ),
        getDocuments: (filters = {}) =>
            load(
                "documents",
                () => filterDocuments(mockDocuments, filters),
                () =>
                    request<EvidenceDocument[]>(
                        `/api/documents${documentFiltersQuery(filters)}`,
                    ),
            ),
        getDocumentAccesses: (id) =>
            load(
                "documents",
                () => mockDocumentAccesses,
                () =>
                    request<DocumentAccess[]>(
                        `/api/documents/${encodeURIComponent(id)}/accesses`,
                    ),
            ),
        getAdminOrganizations: () =>
            load(
                "admin",
                () => mockAdminOrganizations,
                () => request<AdminOrganization[]>("/api/admin/organizations"),
            ),
        getAdminOrganization: (id) =>
            load(
                "admin",
                () => mockAdminOrganization(id),
                () =>
                    orNotFound(
                        request<AdminOrganizationDetail>(
                            `/api/admin/organizations/${encodeURIComponent(id)}`,
                        ),
                    ),
            ),
        getAdminUsers: () =>
            load(
                "admin",
                () => mockAdminUsers,
                () => request<AdminUser[]>("/api/admin/users"),
            ),
        getAdminTeam: () =>
            load(
                "admin",
                () => mockAdminTeam,
                () => request<AdminUser[]>("/api/admin/team"),
            ),
        getAdminStatistics: () =>
            load(
                "admin",
                () => mockAdminStatistics,
                () => request<AdminStatistics>("/api/admin/statistics"),
            ),
        getTrainings: (filters = {}) =>
            load(
                "trainings",
                () => filterTrainings(mockTrainings, filters),
                () =>
                    request<TrainingSummary[]>(
                        `/api/trainings${trainingFiltersQuery(filters)}`,
                    ),
            ),
        getTraining: (id) =>
            load(
                "trainings",
                () => mockTrainingDetails.find((t) => t.id === id) ?? null,
                () =>
                    orNotFound(
                        request<TrainingDetail>(
                            `/api/trainings/${encodeURIComponent(id)}`,
                        ),
                    ),
            ),
        getReports: (status) =>
            load(
                "reports",
                () =>
                    mockReports.filter(
                        (report) => !status || report.status === status,
                    ),
                () =>
                    request<IncidentReport[]>(
                        `/api/reports${status ? `?status=${status}` : ""}`,
                    ),
            ),
        getReport: (id) =>
            load(
                "reports",
                () => mockReports.find((report) => report.id === id) ?? null,
                () =>
                    orNotFound(
                        request<IncidentReport>(
                            `/api/reports/${encodeURIComponent(id)}`,
                        ),
                    ),
            ),
        getReportingPlaces: () =>
            load(
                "reports",
                () => mockReportingPlaces,
                () => request<ReportingPlace[]>("/api/reporting-places"),
            ),
        getDashboardSummary: () =>
            load(
                "dashboard",
                () => mockDashboardSummary,
                () => request<DashboardSummary>("/api/dashboard"),
            ),
        getDomainDetail: (domain) =>
            load(
                "domains",
                () => mockDomainDetails[domain],
                async () => {
                    const [result, questionnaire, actions, documents] =
                        await Promise.all([
                            request<DiagnosticResult | null>(
                                "/api/diagnostics/latest/result",
                            ),
                            request<Questionnaire>("/api/questionnaire"),
                            request<Action[]>(
                                `/api/actions${actionFiltersQuery({ domain })}`,
                            ),
                            // Expired or expiring soon (US-18)
                            request<EvidenceDocument[]>(
                                `/api/documents${documentFiltersQuery({
                                    domain,
                                    validity: "to_renew",
                                    sort: "validity",
                                })}`,
                            ),
                        ]);
                    return buildDomainDetail(
                        domain,
                        result,
                        questionnaire,
                        actions,
                        todayInFrance(),
                        documents,
                    );
                },
            ),
        getRegulatoryTexts: (filters = {}) =>
            load(
                "news",
                () => filterRegulatoryTexts(mockRegulatoryTexts, filters),
                () =>
                    request<RegulatoryTextPage>(
                        `/api/news${newsFiltersQuery(filters)}`,
                    ),
            ),
    };
}

/** 403 of the onboarding gate of the API (OnboardingGateListener). */
export async function isOnboardingRefusal(
    response: Response,
): Promise<boolean> {
    const body = (await response
        .clone()
        .json()
        .catch(() => null)) as { code?: unknown } | null;
    return (
        body?.code === "onboarding_required" ||
        body?.code === "onboarding_pending"
    );
}

/** null instead of a 404: the page shows "not found". */
async function orNotFound<T>(response: Promise<T>): Promise<T | null> {
    try {
        return await response;
    } catch (error) {
        if (error instanceof ApiError && error.status === 404) return null;
        throw error;
    }
}

export const api = createApi();
