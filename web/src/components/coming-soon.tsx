import { PageHeader } from "@/components/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { ConstructionIcon } from "@hugeicons/core-free-icons";
import { Icon } from "@/components/ui/icon";

/** Placeholder for sections that are not built yet. */
export function ComingSoon({
    title,
    description,
}: {
    title: string;
    description: string;
}) {
    return (
        <>
            <PageHeader title={title} description={description} />
            <Card>
                <CardContent className="flex flex-col items-center gap-3 py-10 text-center">
                    <Icon
                        icon={ConstructionIcon}
                        aria-hidden="true"
                        className="size-8 text-green-700"
                    />
                    <p className="text-lg font-semibold">Bientôt disponible</p>
                    <p className="max-w-md text-ink-muted">
                        Cette section est en cours de construction.
                    </p>
                </CardContent>
            </Card>
        </>
    );
}
