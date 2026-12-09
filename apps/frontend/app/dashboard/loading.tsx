import { Skeleton, CardsSkeleton } from "@/components/ui";

export default function DashboardLoading() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Chargement du tableau de bord">
      <Skeleton className="h-28 w-full rounded-2xl" />
      <CardsSkeleton count={4} />
      <div className="grid gap-6 xl:grid-cols-3">
        <Skeleton className="h-72 w-full rounded-2xl xl:col-span-2" />
        <div className="flex flex-col gap-6">
          <Skeleton className="h-40 w-full rounded-2xl" />
          <Skeleton className="h-56 w-full rounded-2xl" />
        </div>
      </div>
      <Skeleton className="h-24 w-full rounded-2xl" />
      <span className="sr-only">Chargement en cours…</span>
    </div>
  );
}
