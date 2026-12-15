import { Skeleton } from "@/components/ui/skeleton";

export default function OnboardingLoading() {
    return (
        <div aria-busy="true" className="flex flex-1 flex-col gap-4 py-8">
            <span className="sr-only">Chargement…</span>
            <Skeleton className="h-8 w-40 rounded-full" />
            <Skeleton className="h-12 w-3/4" />
            <Skeleton className="h-48 w-full" />
        </div>
    );
}
