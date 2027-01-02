import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";

import { OrganizationSettingsForm } from "@/components/organization/organization-settings-form";
import { AvatarForm } from "@/components/profile/avatar-form";
import { DeleteAccountButton } from "@/components/profile/delete-account";
import { EmailForm } from "@/components/profile/email-form";
import { PasswordForm } from "@/components/profile/password-form";
import { ProfileForm } from "@/components/profile/profile-form";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { api, PLATFORM_ROLE_LABEL, ROLE_LABELS } from "@/lib/api";
import { cn } from "@/lib/utils";
import {
    Building03Icon,
    Download01Icon,
    Key01Icon,
    Mail01Icon,
    SecurityCheckIcon,
    UserIcon,
} from "@hugeicons/core-free-icons";
import { Icon } from "@/components/ui/icon";

export const metadata: Metadata = { title: "Paramètres" };

const ROLE_DESCRIPTIONS = {
    admin: "Vous gérez l'organisation, ses membres et toutes ses données.",
    member: "Vous pouvez consulter et modifier les données de l'organisation.",
    reader: "Vous pouvez consulter les données de l'organisation.",
};

/** One block of a tab: title on the left, fields on the right. */
function SettingsSection({
    title,
    description,
    children,
}: {
    title: string;
    description: string;
    children: React.ReactNode;
}) {
    return (
        <section className="grid gap-6 px-5 py-6 sm:px-8 lg:grid-cols-[minmax(0,18rem)_minmax(0,1fr)] lg:gap-12">
            <div className="flex flex-col gap-1">
                <h2 className="text-lg font-semibold">{title}</h2>
                <p className="text-ink-muted">{description}</p>
            </div>
            <div className="max-w-3xl min-w-0">{children}</div>
        </section>
    );
}

const TAB_TRIGGER = "max-sm:px-2 max-sm:text-sm max-sm:[&_svg]:hidden";

/** The content of the chosen tab fades in, slightly rising. */
const TAB_PANEL =
    "duration-300 animate-in fade-in-0 slide-in-from-bottom-1 motion-reduce:animate-none";

/** "Mon profil": every user changes their own account here. */
async function SettingsContent() {
    const user = await api.getCurrentUser();
    const fullName =
        [user.firstName, user.lastName].filter(Boolean).join(" ") || user.email;
    const organization = user.organization;
    const roleLabel = user.platformAdmin
        ? PLATFORM_ROLE_LABEL
        : ROLE_LABELS[user.role];

    return (
        <div className="flex flex-col gap-6">
            <div className="overflow-hidden rounded-lg border border-border bg-white">
                <div
                    aria-hidden="true"
                    className="h-28 bg-profile-banner sm:h-40"
                />
                <div className="px-5 pb-6 sm:px-8">
                    <AvatarForm user={user} fullName={fullName}>
                        <div className="flex min-w-0 flex-1 flex-col gap-5 sm:pt-6 lg:flex-row lg:items-start lg:justify-between">
                            <div className="flex min-w-0 flex-col gap-1">
                                <h1 className="font-display text-xl font-extrabold tracking-wide wrap-break-word text-ink uppercase sm:text-2xl">
                                    {fullName}
                                </h1>
                                {user.jobTitle && (
                                    <p className="font-medium">
                                        {user.jobTitle}
                                    </p>
                                )}
                                <p className="wrap-break-word text-ink-muted">
                                    {user.email}
                                </p>
                            </div>
                            <div className="flex items-center gap-3">
                                <span
                                    aria-hidden="true"
                                    className="flex size-12 shrink-0 items-center justify-center rounded-lg bg-teal-50 text-brand-teal"
                                >
                                    <Icon
                                        icon={Building03Icon}
                                        className="size-6"
                                    />
                                </span>
                                <div className="flex min-w-0 flex-col items-start gap-1">
                                    {organization && (
                                        <p className="text-lg leading-tight font-semibold wrap-break-word">
                                            <span className="sr-only">
                                                Organisation :{" "}
                                            </span>
                                            {organization.name}
                                        </p>
                                    )}
                                    <Badge variant="secondary">
                                        <span className="sr-only">Rôle : </span>
                                        {roleLabel}
                                    </Badge>
                                </div>
                            </div>
                        </div>
                    </AvatarForm>
                </div>
            </div>

            <Card className="gap-0 py-0">
                <Tabs defaultValue="profile" className="gap-0">
                    <div className="px-5 pt-5 sm:px-8 sm:pt-6">
                        <TabsList
                            variant="segmented"
                            aria-label="Paramètres du compte"
                        >
                            <TabsTrigger
                                value="profile"
                                className={TAB_TRIGGER}
                            >
                                <Icon icon={UserIcon} aria-hidden="true" />
                                Profil
                            </TabsTrigger>
                            <TabsTrigger value="email" className={TAB_TRIGGER}>
                                <Icon icon={Mail01Icon} aria-hidden="true" />
                                Adresse e-mail
                            </TabsTrigger>
                            <TabsTrigger
                                value="password"
                                className={TAB_TRIGGER}
                            >
                                <Icon icon={Key01Icon} aria-hidden="true" />
                                Mot de passe
                            </TabsTrigger>
                            <TabsTrigger value="data" className={TAB_TRIGGER}>
                                <Icon
                                    icon={SecurityCheckIcon}
                                    aria-hidden="true"
                                />
                                Mes données
                            </TabsTrigger>
                        </TabsList>
                    </div>

                    <TabsContent
                        value="profile"
                        className={cn(TAB_PANEL, "divide-y divide-border")}
                    >
                        <SettingsSection
                            title="Informations personnelles"
                            description="Visibles par les membres de votre organisation."
                        >
                            <ProfileForm user={user} />
                        </SettingsSection>
                        {!user.platformAdmin && (
                            <SettingsSection
                                title="Organisation"
                                description="Seul un administrateur peut modifier les rôles."
                            >
                                <dl className="grid gap-5 text-base sm:grid-cols-2">
                                    <div className="flex flex-col gap-1">
                                        <dt className="font-medium">
                                            Entreprise
                                        </dt>
                                        <dd className="text-ink-muted">
                                            {user.organization?.name ?? "—"}
                                        </dd>
                                    </div>
                                    <div className="flex flex-col gap-1">
                                        <dt className="font-medium">
                                            Votre rôle
                                        </dt>
                                        <dd className="text-ink-muted">
                                            {ROLE_LABELS[user.role]}.{" "}
                                            {ROLE_DESCRIPTIONS[user.role]}
                                        </dd>
                                    </div>
                                </dl>
                            </SettingsSection>
                        )}
                        {/* Only hides the form: the API checks the role. */}
                        {user.role === "admin" && organization && (
                            <SettingsSection
                                title="Fiche de l'entreprise"
                                description="Les informations données à l'inscription. Seul un administrateur peut les modifier."
                            >
                                <OrganizationSettingsForm
                                    organization={organization}
                                />
                            </SettingsSection>
                        )}
                    </TabsContent>

                    <TabsContent value="email" className={TAB_PANEL}>
                        <SettingsSection
                            title="Adresse e-mail"
                            description="Celle avec laquelle vous vous connectez et recevez nos e-mails. La nouvelle adresse est confirmée par un lien."
                        >
                            <EmailForm currentEmail={user.email} />
                        </SettingsSection>
                    </TabsContent>

                    <TabsContent value="password" className={TAB_PANEL}>
                        <SettingsSection
                            title="Mot de passe"
                            description="Vos autres sessions seront déconnectées."
                        >
                            <PasswordForm email={user.email} />
                        </SettingsSection>
                    </TabsContent>

                    <TabsContent
                        value="data"
                        className={cn(TAB_PANEL, "divide-y divide-border")}
                    >
                        <SettingsSection
                            title="Exporter mes données"
                            description="Un fichier JSON avec votre profil, votre organisation et ce que vous avez fait dans Réglo : actions, justificatifs déposés, réponses au diagnostic."
                        >
                            <Button asChild variant="outline" className="w-fit">
                                {/* An attachment: the page stays open. */}
                                <a href="/account-data">
                                    <Icon
                                        icon={Download01Icon}
                                        aria-hidden="true"
                                    />
                                    Exporter mes données
                                </a>
                            </Button>
                        </SettingsSection>
                        <SettingsSection
                            title="Supprimer mon compte"
                            description="Votre mot de passe est demandé, puis une confirmation. Un e-mail vous confirme la suppression."
                        >
                            {user.platformAdmin ? (
                                <p className="text-ink-muted">
                                    Un compte de l&apos;équipe Réglo se supprime
                                    depuis le back office, par un autre membre
                                    de l&apos;équipe.
                                </p>
                            ) : (
                                <div className="flex flex-col gap-3">
                                    {user.role === "admin" && (
                                        <p className="text-ink-muted">
                                            Si vous êtes le seul administrateur
                                            de votre organisation, nommez
                                            d&apos;abord un autre administrateur
                                            depuis la page Équipe.
                                        </p>
                                    )}
                                    <DeleteAccountButton email={user.email} />
                                </div>
                            )}
                        </SettingsSection>
                        <SettingsSection
                            title="Vos droits"
                            description="Ce que Réglo fait de vos données, et comment exercer vos autres droits."
                        >
                            <Link
                                href="/confidentialite"
                                className="font-medium text-brand-teal underline underline-offset-2"
                            >
                                Lire la politique de confidentialité
                            </Link>
                        </SettingsSection>
                    </TabsContent>
                </Tabs>
            </Card>
        </div>
    );
}

function SettingsSkeleton() {
    return (
        <div className="flex flex-col gap-6" aria-busy="true">
            <span className="sr-only">Chargement…</span>
            <Skeleton className="h-80 rounded-lg" />
            <Skeleton className="h-96 rounded-lg" />
        </div>
    );
}

export default function SettingsPage() {
    return (
        <Suspense fallback={<SettingsSkeleton />}>
            <SettingsContent />
        </Suspense>
    );
}
