"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogClose,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { Icon } from "@/components/ui/icon";
import { SecurityCheckIcon } from "@hugeicons/core-free-icons";

export const NOTICE_KEY = "reglo.platformAdminNotice.seen";

/**
 * The REGLO team opens the user interface without an organization: it warns
 * them, once per browser session, that it is empty or shows sample data.
 */
export function PlatformAdminNotice() {
    const [open, setOpen] = useState(false);

    useEffect(() => {
        try {
            if (sessionStorage.getItem(NOTICE_KEY) === "true") return;
            sessionStorage.setItem(NOTICE_KEY, "true");
        } catch {
            // Storage unavailable: shown on each page load.
        }
        // eslint-disable-next-line react-hooks/set-state-in-effect -- opened once, after reading browser storage
        setOpen(true);
    }, []);

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogContent>
                <DialogHeader>
                    <span className="flex size-10 items-center justify-center rounded-full bg-green-50 text-green-700">
                        <Icon
                            icon={SecurityCheckIcon}
                            aria-hidden="true"
                            className="size-5"
                        />
                    </span>
                    <DialogTitle>Vous êtes administrateur REGLO</DialogTitle>
                    <DialogDescription>
                        Votre compte n&apos;appartient à aucune organisation
                        cliente. L&apos;interface utilisateur ne fonctionne donc
                        pas pour vous : les informations affichées sont vides ou
                        fictives et vous ne pouvez rien modifier.
                    </DialogDescription>
                </DialogHeader>
                <p className="text-sm text-ink-muted">
                    Pour gérer les organisations et les comptes, utilisez
                    l&apos;interface administrateur.
                </p>
                <DialogFooter>
                    <DialogClose asChild>
                        <Button variant="outline">Continuer quand même</Button>
                    </DialogClose>
                    <Button asChild>
                        <Link href="/admin" onClick={() => setOpen(false)}>
                            Interface administrateur
                        </Link>
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
