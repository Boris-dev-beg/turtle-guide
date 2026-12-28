"use client";

import { useState } from "react";
import { ArrowDownRight, FolderOpen, LoaderCircle, ShoppingBag, UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { getAdminUserDetail } from "@/lib/admin-users";
import type { AdminUserDetailData } from "@/services/admin-users.service";

function formatDate(value: string) {
  return new Intl.DateTimeFormat("fr-FR", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

const folderStatusLabels: Record<string, string> = {
  CREATED: "Créé",
  PENDING: "En cours",
  ENDED: "Terminé",
  CLOSED: "Fermé",
};

/** Ouvre une fiche utilisateur dans une fenêtre sans placer son identifiant dans l'adresse. */
export default function UserDetailsDialog({
  userId,
}: {
  userId: string;
}) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [data, setData] = useState<AdminUserDetailData | null>(null);

  const openDetails = async () => {
    setOpen(true);
    if (data || loading) return;
    setLoading(true);
    setError("");
    try {
      const result = await getAdminUserDetail({ userId });
      if (result.success && result.data) {
        setData(result.data);
      } else {
        setError(result.success ? "Cet utilisateur n'existe plus." : result.message);
      }
    } catch {
      setError("Le profil utilisateur ne peut pas être chargé pour le moment.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Button type="button" variant="outline" className="h-9" onClick={() => void openDetails()}>
        Voir
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[88vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle className="font-display text-2xl text-brand-ink">Profil utilisateur</DialogTitle>
            <DialogDescription>Informations du compte et aperçu de son activité sur TurtleGuide.</DialogDescription>
          </DialogHeader>

          {loading ? (
            <div role="status" className="flex items-center gap-2 rounded-sm border border-border p-5 text-brand-ink-muted">
              <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
              Chargement du profil…
            </div>
          ) : error ? (
            <section role="alert" className="rounded-sm border border-border p-5">
              <p className="text-brand-ink-muted">{error}</p>
              <Button type="button" variant="outline" className="mt-3" onClick={() => { setData(null); void openDetails(); }}>
                Réessayer
              </Button>
            </section>
          ) : data ? (
            <div className="space-y-5">
              <section className="flex items-start gap-3 rounded-sm border border-border bg-muted/20 p-4">
                <UserRound className="mt-1 size-5 shrink-0 text-brand-green" aria-hidden="true" />
                <div className="min-w-0">
                  <h3 className="font-semibold text-brand-ink">{data.name}</h3>
                  <p className="break-all text-sm text-brand-ink-muted">{data.email}</p>
                  <div className="mt-2 flex flex-wrap gap-2 text-xs">
                    <span className="rounded-full bg-brand-green-soft px-2 py-1 font-medium text-brand-green">{data.role}</span>
                    <span className={`rounded-full px-2 py-1 font-medium ${data.emailVerified ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-900"}`}>
                      {data.emailVerified ? "E-mail vérifié" : "E-mail non vérifié"}
                    </span>
                    <span className={`rounded-full px-2 py-1 font-medium ${data.banned ? "bg-red-100 text-red-800" : "bg-emerald-100 text-emerald-800"}`}>
                      {data.banned ? "Compte suspendu" : "Compte actif"}
                    </span>
                  </div>
                  {data.banned && data.banReason && <p className="mt-2 text-sm text-brand-ink-muted">Motif : {data.banReason}</p>}
                  <p className="mt-2 text-xs text-brand-ink-muted">Inscrit le {formatDate(data.createdAt)}</p>
                </div>
              </section>

              <section aria-label="Résumé de l'activité" className="grid gap-3 sm:grid-cols-3">
                <Metric label="Dossiers" value={data.folderCount} />
                <Metric label="Achats" value={data.successfulPurchaseCount} />
                <Metric label="Dons" value={data.successfulDonationCount} />
              </section>

              <section className="grid gap-5 md:grid-cols-2">
                <div>
                  <h3 className="flex items-center gap-2 font-semibold text-brand-ink">
                    <FolderOpen className="size-4 text-brand-green" aria-hidden="true" />
                    Dossiers récents
                  </h3>
                  {data.recentFolders.length === 0 ? (
                    <p className="mt-3 text-sm text-brand-ink-muted">Aucun dossier créé.</p>
                  ) : (
                    <ul className="mt-2 divide-y divide-border rounded-sm border border-border px-3">
                      {data.recentFolders.map((folder) => (
                        <li key={folder.id} className="py-3">
                          <p className="font-medium text-brand-ink">{folder.name}</p>
                          <p className="text-sm text-brand-ink-muted">{folder.procedureTitle}</p>
                          <p className="mt-1 text-xs text-brand-ink-muted">
                            {folderStatusLabels[folder.status] ?? folder.status} · {formatDate(folder.createdAt)}
                          </p>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div>
                  <h3 className="flex items-center gap-2 font-semibold text-brand-ink">
                    <ShoppingBag className="size-4 text-brand-green" aria-hidden="true" />
                    Documents achetés récemment
                  </h3>
                  {data.recentPurchases.length === 0 ? (
                    <p className="mt-3 text-sm text-brand-ink-muted">Aucun achat confirmé.</p>
                  ) : (
                    <ul className="mt-2 divide-y divide-border rounded-sm border border-border px-3">
                      {data.recentPurchases.map((purchase) => (
                        <li key={purchase.id} className="flex items-start justify-between gap-2 py-3">
                          <span className="font-medium text-brand-ink">{purchase.documentName}</span>
                          <time dateTime={purchase.purchaseDate} className="shrink-0 text-right text-xs text-brand-ink-muted">
                            {formatDate(purchase.purchaseDate)}
                          </time>
                        </li>
                      ))}
                    </ul>
                  )}
                  <p className="mt-2 flex items-start gap-1 text-xs text-brand-ink-muted">
                    <ArrowDownRight className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
                    Seuls les achats confirmés sont affichés.
                  </p>
                </div>
              </section>
            </div>
          ) : null}
        </DialogContent>
      </Dialog>
    </>
  );
}

function Metric({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-sm border border-border bg-card p-3">
      <p className="text-sm text-brand-ink-muted">{label}</p>
      <p className="mt-1 font-display text-2xl font-semibold text-brand-ink">{new Intl.NumberFormat("fr-FR").format(value)}</p>
    </div>
  );
}
