import { AlertTriangle } from "lucide-react";
import Link from "next/link";
import SectionLayout from "@/app/admin/_components/shared/SectionLayout";
import { getAdminContentQuality } from "@/lib/content-quality";

export default async function ContentQualityPage() {
  const result = await getAdminContentQuality();
  if (!result.authorized)
    return (
      <p
        role="alert"
        className="rounded-md border border-border bg-card p-5 text-brand-ink"
      >
        Connectez-vous pour accéder au contrôle du contenu.
      </p>
    );
  const errors = result.issues.filter(
    (issue) => issue.severity === "error",
  ).length;
  return (
    <SectionLayout
      title="Contrôle du contenu"
      subtitle="Repérez les informations incomplètes ou à vérifier avant leur publication."
      action={
        <span className="inline-flex items-center gap-2 text-sm text-brand-ink-muted">
          <AlertTriangle className="size-4 text-amber-600" aria-hidden="true" />
          {result.issues.length} point{result.issues.length === 1 ? "" : "s"} à
          vérifier
        </span>
      }
    >
      <section className="overflow-hidden rounded-md border border-border bg-card">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-4 sm:px-5">
          <div>
            <h2 className="font-display text-xl font-semibold text-brand-ink">
              Vérifications éditoriales
            </h2>
            <p className="mt-1 text-sm text-brand-ink-muted">
              {errors} anomalie{errors === 1 ? "" : "s"} bloquante
              {errors === 1 ? "" : "s"} · {result.issues.length - errors}{" "}
              avertissement{result.issues.length - errors === 1 ? "" : "s"}
            </p>
          </div>
          <span className="rounded-full bg-brand-green-soft px-3 py-1.5 text-sm font-medium text-brand-green-dark">
            Contrôle automatique
          </span>
        </div>
        {result.issues.length === 0 ? (
          <div className="px-5 py-12 text-center">
            <p className="text-lg font-semibold text-brand-ink">
              Tout est en ordre
            </p>
            <p className="mt-1 text-sm text-brand-ink-muted">
              Aucun problème éditorial détecté dans les contenus actuels.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-border">
            {result.issues.map((issue) => (
              <li
                key={issue.id}
                className="flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5"
              >
                <div className="flex min-w-0 gap-3">
                  <span
                    className={`mt-0.5 size-2.5 shrink-0 rounded-full ${issue.severity === "error" ? "bg-destructive" : "bg-amber-500"}`}
                    aria-hidden="true"
                  />
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-brand-ink">
                      {issue.type} · {issue.title}
                    </p>
                    <p className="mt-1 text-sm text-brand-ink-muted">
                      {issue.detail}
                    </p>
                  </div>
                </div>
                <Link
                  href={issue.href}
                  className="shrink-0 text-sm font-semibold text-brand-green hover:underline"
                >
                  Voir la section →
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </SectionLayout>
  );
}
