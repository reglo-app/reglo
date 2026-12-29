import type { Metadata, Viewport } from "next";
import { Outfit } from "next/font/google";
import { ServiceWorkerRegistration } from "@/components/service-worker-registration";
import { Toaster } from "@/components/ui/sonner";
import { APP_THEME_COLOR } from "@/lib/pwa";
import "./globals.css";

const outfit = Outfit({
    variable: "--font-outfit",
    subsets: ["latin"],
});

export const metadata: Metadata = {
    title: {
        template: "%s · REGLO",
        default: "REGLO",
    },
    description:
        "REGLO accompagne les entreprises en Qualité, Hygiène-Santé, Sécurité et Environnement.",
    // Installed on an iPhone or an iPad (see also manifest.ts).
    appleWebApp: { capable: true, title: "REGLO", statusBarStyle: "default" },
};

export const viewport: Viewport = {
    themeColor: APP_THEME_COLOR,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
    return (
        <html lang="fr" className={`${outfit.variable} h-full antialiased`}>
            <body className="flex min-h-full flex-col">
                {children}
                <Toaster />
                <ServiceWorkerRegistration />
            </body>
        </html>
    );
}
