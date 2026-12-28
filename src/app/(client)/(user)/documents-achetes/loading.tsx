import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

/** Affiche des lignes squelettes pendant le chargement de la bibliothèque d'achats. */
export default function PurchasedDocumentsLoading() {
  return (
    <main
      className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6"
      aria-busy="true"
    >
      <Skeleton className="h-5 w-28 animate-pulse rounded-sm bg-muted" />
      <div className="mt-6 border-b border-border pb-5">
        <Skeleton className="h-9 w-72 max-w-full animate-pulse rounded-sm bg-muted" />
        <Skeleton className="mt-3 h-5 w-full max-w-md animate-pulse rounded-sm bg-muted" />
      </div>
      <div className="mt-5 divide-y divide-border border-y border-border">
        {[0, 1, 2].map((row) => (
          <Card
            key={row}
            className="my-2 h-20 animate-pulse rounded-sm bg-muted shadow-none ring-0"
          />
        ))}
      </div>
    </main>
  );
}
