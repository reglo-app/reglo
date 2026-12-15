import type { Metadata } from "next";

import { AuthFooter } from "@/components/auth/auth-layout";
import { OnboardingFrame } from "@/components/onboarding/onboarding-frame";

export const metadata: Metadata = { title: "Mise en route" };

/**
 * Mandatory onboarding of a new client (see lib/onboarding): nothing else
 * of the app is reachable until the first diagnostic is submitted (proxy,
 * (app) layout and API).
 */
export default function OnboardingLayout({
    children,
}: LayoutProps<"/onboarding">) {
    return (
        <OnboardingFrame footer={<AuthFooter />}>{children}</OnboardingFrame>
    );
}
