/** Affiche un état de chargement pendant la lecture des compteurs ou de la liste. */
export default function ManageUsersLoading() {
  return (
    <div role="status" aria-live="polite" className="space-y-5">
      <div className="h-10 w-72 animate-pulse rounded-sm bg-muted" />
      <div className="h-5 w-96 max-w-full animate-pulse rounded-sm bg-muted" />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }, (_, index) => (
          <div key={index} className="h-32 animate-pulse rounded-sm border border-border bg-card" />
        ))}
      </div>
      <span className="sr-only">Chargement de la gestion des utilisateurs…</span>
    </div>
  );
}
