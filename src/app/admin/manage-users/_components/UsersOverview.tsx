import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  CircleUserRound,
  ShieldCheck,
  UserPlus,
  UsersRound,
} from "lucide-react";

type UsersOverviewData = {
  totalUsers: number;
  recentUsers: number;
  verifiedUsers: number;
  unverifiedUsers: number;
  administratorCount: number;
  pendingInvitations: number;
};

const numberFormat = new Intl.NumberFormat("fr-FR");

/** Présente les volumes de comptes et des accès vers les sous-sections de gestion. */
export default function UsersOverview({ data }: { data: UsersOverviewData }) {
  const metrics = [
    {
      label: "Comptes utilisateurs",
      value: data.totalUsers,
      detail: "Tous les comptes enregistrés",
      Icon: UsersRound,
    },
    {
      label: "Nouvelles inscriptions",
      value: data.recentUsers,
      detail: "Au cours des 30 derniers jours",
      Icon: UserPlus,
    },
    {
      label: "Adresses vérifiées",
      value: data.verifiedUsers,
      detail: `${numberFormat.format(data.unverifiedUsers)} non vérifiée${data.unverifiedUsers === 1 ? "" : "s"}`,
      Icon: BadgeCheck,
    },
    {
      label: "Administrateurs",
      value: data.administratorCount,
      detail: `${numberFormat.format(data.pendingInvitations)} invitation${data.pendingInvitations === 1 ? "" : "s"} en attente`,
      Icon: ShieldCheck,
    },
  ];

  return (
    <div className="space-y-6">
      <section aria-label="Indicateurs des utilisateurs" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {metrics.map(({ label, value, detail, Icon }) => (
          <article key={label} className="rounded-sm border border-border bg-card p-5">
            <div className="flex items-start justify-between gap-3">
              <p className="text-sm font-medium text-brand-ink-muted">{label}</p>
              <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-sm bg-brand-green-soft text-brand-green">
                <Icon className="size-5" aria-hidden="true" />
              </span>
            </div>
            <p className="mt-3 font-display text-3xl font-semibold text-brand-ink">
              {numberFormat.format(value)}
            </p>
            <p className="mt-1 text-sm text-brand-ink-muted">{detail}</p>
          </article>
        ))}
      </section>

      <section aria-labelledby="user-management-links" className="rounded-sm border border-border bg-card p-5 sm:p-6">
        <div className="mb-4">
          <h2 id="user-management-links" className="font-display text-xl font-semibold text-brand-ink">
            Accéder à une sous-section
          </h2>
          <p className="mt-1 text-sm text-brand-ink-muted">
            Consultez les comptes inscrits ou gérez les accès au back-office.
          </p>
        </div>
        <div className="grid gap-3 md:grid-cols-2">
          <Link
            href="/admin/manage-users?tab=users"
            className="group flex min-h-20 items-center justify-between gap-4 rounded-sm border border-border p-4 transition-colors hover:border-brand-green/40 hover:bg-brand-green-soft/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            <span className="flex items-center gap-3">
              <CircleUserRound className="size-5 shrink-0 text-brand-green" aria-hidden="true" />
              <span>
                <span className="block font-semibold text-brand-ink">Tous les utilisateurs</span>
                <span className="block text-sm text-brand-ink-muted">Rechercher et consulter les comptes</span>
              </span>
            </span>
            <ArrowRight className="size-4 shrink-0 text-brand-ink-muted transition-transform group-hover:translate-x-1" aria-hidden="true" />
          </Link>
          <Link
            href="/admin/manage-users/administrators"
            className="group flex min-h-20 items-center justify-between gap-4 rounded-sm border border-border p-4 transition-colors hover:border-brand-green/40 hover:bg-brand-green-soft/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            <span className="flex items-center gap-3">
              <ShieldCheck className="size-5 shrink-0 text-brand-green" aria-hidden="true" />
              <span>
                <span className="block font-semibold text-brand-ink">Administrateurs</span>
                <span className="block text-sm text-brand-ink-muted">Invitations et accès au back-office</span>
              </span>
            </span>
            <ArrowRight className="size-4 shrink-0 text-brand-ink-muted transition-transform group-hover:translate-x-1" aria-hidden="true" />
          </Link>
        </div>
      </section>
    </div>
  );
}
