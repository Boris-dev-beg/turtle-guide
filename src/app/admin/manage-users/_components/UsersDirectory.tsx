import Link from "next/link";
import { Search, UserRoundX } from "lucide-react";
import type { AdminUsersFilters } from "@/lib/schemas/admin-users.schema";
import type { AdminUsersPageData } from "@/services/admin-users.service";
import UserIdentifierReveal from "./UserIdentifierReveal";
import UserDetailsDialog from "./UserDetailsDialog";
import UserAccountStatusControl from "./UserAccountStatusControl";

function formatDate(value: string) {
  return new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium" }).format(new Date(value));
}

function pageHref(filters: AdminUsersFilters, page: number) {
  const params = new URLSearchParams({ tab: "users", page: String(page) });
  if (filters.search) params.set("search", filters.search);
  if (filters.emailVerified !== "all") params.set("emailVerified", filters.emailVerified);
  if (filters.role !== "all") params.set("role", filters.role);
  return `/admin/manage-users?${params.toString()}`;
}

/** Affiche les filtres, résultats paginés et états vides ou d'erreur de l'annuaire. */
export default function UsersDirectory({
  result,
}: {
  result:
    | { success: true; data: AdminUsersPageData }
    | { success: false; message: string };
}) {
  if (!result.success) {
    return (
      <section role="alert" className="rounded-sm border border-border bg-card p-6">
        <h2 className="font-display text-xl font-semibold text-brand-ink">Liste indisponible</h2>
        <p className="mt-2 text-brand-ink-muted">{result.message}</p>
        <Link href="/admin/manage-users?tab=users" className="mt-4 inline-flex min-h-10 items-center rounded-sm border border-border px-4 font-medium text-brand-ink hover:bg-muted">
          Réessayer
        </Link>
      </section>
    );
  }

  const { data } = result;
  const start = data.total === 0 ? 0 : (data.page - 1) * data.pageSize + 1;
  const end = Math.min(data.page * data.pageSize, data.total);

  return (
    <div className="space-y-5">
      <section aria-labelledby="users-filters-title" className="rounded-sm border border-border bg-card p-4 sm:p-5">
        <h2 id="users-filters-title" className="font-display text-lg font-semibold text-brand-ink">Rechercher et filtrer</h2>
        <form action="/admin/manage-users" method="get" className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <input type="hidden" name="tab" value="users" />
          <label className="space-y-1.5 xl:col-span-2">
            <span className="text-sm font-medium text-brand-ink">Nom ou adresse e-mail</span>
            <span className="relative block">
              <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-brand-ink-muted" aria-hidden="true" />
              <input
                name="search"
                defaultValue={data.filters.search}
                maxLength={100}
                placeholder="Rechercher un compte"
                className="min-h-10 w-full rounded-sm border border-input bg-background pl-9 pr-3 text-sm text-brand-ink outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
            </span>
          </label>
          <label className="space-y-1.5">
            <span className="text-sm font-medium text-brand-ink">Vérification e-mail</span>
            <select name="emailVerified" defaultValue={data.filters.emailVerified} className="min-h-10 w-full rounded-sm border border-input bg-background px-3 text-sm text-brand-ink outline-none focus-visible:ring-2 focus-visible:ring-ring">
              <option value="all">Tous</option>
              <option value="verified">Vérifiée</option>
              <option value="unverified">Non vérifiée</option>
            </select>
          </label>
          <label className="space-y-1.5">
            <span className="text-sm font-medium text-brand-ink">Rôle</span>
            <select name="role" defaultValue={data.filters.role} className="min-h-10 w-full rounded-sm border border-input bg-background px-3 text-sm text-brand-ink outline-none focus-visible:ring-2 focus-visible:ring-ring">
              <option value="all">Tous</option>
              <option value="user">Utilisateur</option>
              <option value="administrator">Administrateur</option>
            </select>
          </label>
          <div className="flex items-end gap-2 sm:col-span-2 xl:col-span-4">
            <button type="submit" className="inline-flex min-h-10 items-center justify-center rounded-sm bg-brand-green px-4 font-semibold text-primary-foreground hover:bg-brand-green-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
              Appliquer les filtres
            </button>
            <Link href="/admin/manage-users?tab=users" className="inline-flex min-h-10 items-center justify-center rounded-sm border border-border px-4 font-medium text-brand-ink hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
              Effacer
            </Link>
          </div>
        </form>
      </section>

      <section aria-labelledby="users-list-title" className="overflow-hidden rounded-sm border border-border bg-card">
        <div className="flex flex-col gap-2 border-b border-border px-4 py-4 sm:flex-row sm:items-end sm:justify-between sm:px-5">
          <div>
            <h2 id="users-list-title" className="font-display text-xl font-semibold text-brand-ink">Tous les utilisateurs</h2>
            <p className="mt-1 text-sm text-brand-ink-muted">{data.total === 0 ? "Aucun compte trouvé" : `Résultats ${start} à ${end} sur ${data.total}`}</p>
          </div>
          <p className="text-xs text-brand-ink-muted">Les identifiants restent masqués jusqu’à leur consultation auditée.</p>
        </div>

        {data.users.length === 0 ? (
          <div className="px-5 py-12 text-center">
            <UserRoundX className="mx-auto size-8 text-brand-ink-muted" aria-hidden="true" />
            <p className="mt-3 font-semibold text-brand-ink">Aucun utilisateur ne correspond à ces critères.</p>
            <p className="mt-1 text-sm text-brand-ink-muted">Modifiez la recherche ou effacez les filtres.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-260 text-left text-sm">
              <thead className="border-b border-border bg-muted/40 text-xs uppercase tracking-wide text-brand-ink-muted">
                <tr>
                  <th scope="col" className="px-4 py-3">Utilisateur</th>
                  <th scope="col" className="px-4 py-3">Identifiant</th>
                  <th scope="col" className="px-4 py-3">Rôle</th>
                  <th scope="col" className="px-4 py-3">Inscription</th>
                  <th scope="col" className="px-4 py-3">Dossiers</th>
                  <th scope="col" className="px-4 py-3">Achats</th>
                  <th scope="col" className="px-4 py-3">Dons</th>
                  <th scope="col" className="px-4 py-3">Profil</th>
                  <th scope="col" className="px-4 py-3">État du compte</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {data.users.map((user) => (
                  <tr key={user.id} className="align-middle">
                    <td className="min-w-56 px-4 py-3">
                      <p className="font-semibold text-brand-ink">{user.name}</p>
                      <p className="mt-0.5 break-all text-brand-ink-muted">{user.email}</p>
                      <span className={`mt-1 inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${user.emailVerified ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-900"}`}>
                        {user.emailVerified ? "E-mail vérifié" : "E-mail non vérifié"}
                      </span>
                      {user.banned && <span className="ml-1 mt-1 inline-flex rounded-full bg-red-100 px-2 py-0.5 text-xs font-medium text-red-800">Suspendu</span>}
                    </td>
                    <td className="px-4 py-3"><UserIdentifierReveal userId={user.id} userName={user.name} /></td>
                    <td className="whitespace-nowrap px-4 py-3 text-brand-ink">{user.role}</td>
                    <td className="whitespace-nowrap px-4 py-3 text-brand-ink-muted">{formatDate(user.createdAt)}</td>
                    <td className="px-4 py-3 text-brand-ink">{user.folderCount}</td>
                    <td className="px-4 py-3 text-brand-ink">{user.successfulPurchaseCount}</td>
                    <td className="px-4 py-3 text-brand-ink">{user.successfulDonationCount}</td>
                    <td className="px-4 py-3">
                      <UserDetailsDialog userId={user.id} />
                    </td>
                    <td className="px-4 py-3">
                      {user.role === "Administrateur" ? (
                        <span className="text-xs text-brand-ink-muted">Gestion dans Administrateurs</span>
                      ) : (
                        <UserAccountStatusControl userId={user.id} userName={user.name} suspended={user.banned} />
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {data.totalPages > 1 && (
          <nav aria-label="Pagination des utilisateurs" className="flex items-center justify-between gap-3 border-t border-border px-4 py-3 sm:px-5">
            <Link
              href={pageHref(data.filters, Math.max(1, data.page - 1))}
              aria-disabled={data.page <= 1}
              tabIndex={data.page <= 1 ? -1 : undefined}
              className={`inline-flex min-h-9 items-center rounded-sm border border-border px-3 text-sm font-medium ${data.page <= 1 ? "pointer-events-none opacity-50" : "hover:bg-muted"}`}
            >
              Précédent
            </Link>
            <span className="text-sm text-brand-ink-muted">Page {data.page} sur {data.totalPages}</span>
            <Link
              href={pageHref(data.filters, Math.min(data.totalPages, data.page + 1))}
              aria-disabled={data.page >= data.totalPages}
              tabIndex={data.page >= data.totalPages ? -1 : undefined}
              className={`inline-flex min-h-9 items-center rounded-sm border border-border px-3 text-sm font-medium ${data.page >= data.totalPages ? "pointer-events-none opacity-50" : "hover:bg-muted"}`}
            >
              Suivant
            </Link>
          </nav>
        )}
      </section>
    </div>
  );
}
