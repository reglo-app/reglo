import Image from "next/image";
import Link from "next/link";
import {
    ArrowRight02Icon,
    Building03Icon,
    CheckmarkCircle02Icon,
    Clock01Icon,
    DashboardSpeed02Icon,
    InformationCircleIcon,
    TaskDone01Icon,
} from "@hugeicons/core-free-icons";

import { OnboardingNav } from "@/components/onboarding/onboarding-frame";
import { Pill } from "@/components/onboarding/pill";
import { Button } from "@/components/ui/button";
import { Icon, type IconSvg } from "@/components/ui/icon";
import { api } from "@/lib/api";
import { questionSteps } from "@/lib/diagnostic/questionnaire";
import {
    hasCompleteProfile,
    requireOnboardingAdmin,
} from "@/lib/onboarding/guard";
import { ofName } from "@/lib/onboarding/steps";

/** Step 1: what is coming, and why it is mandatory. */
export default async function WelcomePage() {
    const user = await requireOnboardingAdmin();
    const questionnaire = await api.getQuestionnaire();
    const questionCount = questionSteps(questionnaire).length;
    const minutes = Math.max(5, Math.round(questionCount * 0.4));
    // Back after a first visit: straight to where the user stopped.
    const resume = hasCompleteProfile(user.organization);

    const upcoming: {
        icon: IconSvg;
        title: string;
        text: string;
        duration: string;
    }[] = [
        {
            icon: Building03Icon,
            title: "Votre organisation",
            text: "Secteur d'activité, effectif et nombre de sites.",
            duration: "1 min",
        },
        {
            icon: TaskDone01Icon,
            title: "Le diagnostic QHSE",
            text: `${questionCount} questions sur la Qualité, l'Hygiène-Santé, la Sécurité et l'Environnement.`,
            duration: `${minutes} à ${minutes + 5} min`,
        },
        {
            icon: DashboardSpeed02Icon,
            title: "Votre score",
            text: "Un score par domaine et vos premières actions prioritaires.",
            duration: "Immédiat",
        },
    ];

    return (
        <>
            <div className="flex flex-1 flex-col justify-center gap-6">
                <div className="flex flex-col items-start gap-3">
                    <Pill icon={CheckmarkCircle02Icon}>Compte activé</Pill>
                    <h1 className="flex flex-wrap items-center gap-x-2.5 text-[1.75rem] leading-tight font-semibold lg:text-4xl lg:leading-11">
                        <span>Bienvenue sur</span>
                        {/* Decorative: the name is written next to it. */}
                        <Image
                            src="/brand/reglo-symbol.png"
                            alt=""
                            width={39}
                            height={30}
                            className="h-6 w-auto lg:h-7.5"
                        />
                        <span>
                            REGLO{user.firstName ? `, ${user.firstName}` : ""}
                        </span>
                    </h1>
                    <p className="text-ink-muted lg:text-lg lg:leading-7">
                        Avant d&apos;accéder à votre espace, faisons le point
                        sur la situation QHSE {ofName(user.organization.name)}.
                        Cette étape est obligatoire : elle calcule votre score
                        et prépare votre premier plan d&apos;actions.
                    </p>
                </div>

                <ol className="flex flex-col gap-3">
                    {upcoming.map((step) => (
                        <li
                            key={step.title}
                            className="flex items-start gap-4 rounded-lg border border-border bg-white py-4 pr-5 pl-4 sm:items-center"
                        >
                            <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-green-50 text-green-700">
                                <Icon icon={step.icon} className="size-5.5" />
                            </span>
                            <span className="flex flex-1 flex-col gap-0.5 sm:flex-row sm:items-center sm:gap-4">
                                <span className="flex flex-1 flex-col gap-0.5">
                                    <span className="font-semibold text-ink">
                                        {step.title}
                                    </span>
                                    <span className="text-sm leading-5 text-ink-muted">
                                        {step.text}
                                    </span>
                                </span>
                                <span className="flex items-center gap-1.5 text-[0.8125rem] font-medium whitespace-nowrap text-ink-muted">
                                    <Icon
                                        icon={Clock01Icon}
                                        className="size-4"
                                    />
                                    <span className="sr-only">Durée : </span>
                                    {step.duration}
                                </span>
                            </span>
                        </li>
                    ))}
                </ol>

                <p className="flex gap-2.5 rounded-md bg-surface-subtle px-4 py-3 text-sm leading-5 text-ink-muted">
                    <Icon
                        icon={InformationCircleIcon}
                        className="mt-px size-4.5 shrink-0"
                    />
                    Vos réponses sont enregistrées au fur et à mesure : vous
                    pouvez vous arrêter et reprendre plus tard. Vos collègues
                    invités pourront accéder à REGLO une fois le diagnostic
                    terminé.
                </p>
            </div>

            <OnboardingNav className="lg:justify-end">
                <Button asChild size="lg" className="text-base max-lg:flex-1">
                    <Link
                        href={
                            resume
                                ? "/onboarding/diagnostic"
                                : "/onboarding/organisation"
                        }
                    >
                        {resume ? "Reprendre" : "Commencer"}
                        <Icon icon={ArrowRight02Icon} />
                    </Link>
                </Button>
            </OnboardingNav>
        </>
    );
}
