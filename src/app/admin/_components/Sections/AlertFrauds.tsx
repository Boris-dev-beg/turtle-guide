"use client";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import Link from "next/link";
import {
  ArrowUpRight,
  Building2,
  CircleCheck,
  FileText,
  Search,
  ShieldAlert,
} from "lucide-react";
import { useState } from "react";

type AlertForModeration = {
  id: string;
  title: string;
  description: string;
  publicationDate: Date;
  status: "PENDING" | "APPROVED";
  step: {
    id: string;
    title: string;
    description: string;
    administrativeBody: { name: string } | null;
    documents: { id: string; name: string }[];
    process: { id: string; title: string; description: string };
  };
};

export default function AlertFrauds({
  alerts,
}: {
  alerts: AlertForModeration[];
}) {
  const [statusFilter, setStatusFilter] = useState<"all" | "pending" | "approved">("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedAlert, setSelectedAlert] = useState<AlertForModeration | null>(
    null,
  );
  const pendingCount = alerts.filter((alert) => alert.status === "PENDING").length;
  const approvedCount = alerts.filter((alert) => alert.status === "APPROVED").length;
  const filteredAlerts = alerts.filter((alert) => {
    const matchesStatus =
      statusFilter === "all" ||
      (statusFilter === "pending" && alert.status === "PENDING") ||
      (statusFilter === "approved" && alert.status === "APPROVED");
    if (!matchesStatus) return false;

    const normalizedQuery = searchQuery
      .trim()
      .toLocaleLowerCase("fr")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "");
    if (!normalizedQuery) return true;

    const searchableContent = [
      alert.title,
      alert.description,
      alert.step.title,
      alert.step.process.title,
    ]
      .join(" ")
      .toLocaleLowerCase("fr")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "");

    return searchableContent.includes(normalizedQuery);
  });
  return (
    <>
      {/* Filtres */}
      <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="space-y-1">
          <Tabs value={statusFilter} onValueChange={setStatusFilter}>
            <TabsList className="h-15! gap-3 rounded-sm border border-border bg-card p-3">
              <TabsTrigger
                value="all"
                className={`p-2 text-base ${statusFilter == "all" ? "turtle-radio-active font-semibold " : "turtle-radio"}`}
              >
                Tous ({alerts.length})
              </TabsTrigger>

              <TabsTrigger
                value="pending"
                className={`p-2 text-base ${statusFilter === "pending" ? "turtle-radio-active font-semibold " : "turtle-radio"}`}
              >
                En attente ({pendingCount})
              </TabsTrigger>

              <TabsTrigger
                value="approved"
                className={`p-2 text-base ${statusFilter === "approved" ? "turtle-radio-active font-semibold " : "turtle-radio"}`}
              >
                Approuvées ({approvedCount})
              </TabsTrigger>
            </TabsList>
          </Tabs>
        </div>
        <label className="relative block w-full lg:max-w-sm">
          <span className="sr-only">Rechercher dans les signalements</span>
          <Search
            className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-brand-ink-muted"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
            placeholder="Rechercher un signalement…"
            className="h-11 w-full rounded-md border border-border bg-card py-2 pl-9 pr-3 text-sm text-brand-ink outline-none transition focus:border-brand-green focus:ring-2 focus:ring-brand-green/20"
          />
        </label>
      </div>
      <div className="overflow-x-auto rounded-md border border-border bg-card">
      <table className="w-full min-w-3xl">
        <thead className="*:h-15 *:border-b-2 *:border-border font-black text-left text-base">
          <tr>
            <th className="px-4">Signalement</th>
            <th className="px-4">Étape concernée</th>
            <th className="px-4">Date de signalement</th>
            <th className="px-4">Détail</th>
          </tr>
        </thead>
        <tbody>
          {filteredAlerts.length === 0 ? (
            <tr>
              <td
                colSpan={4}
                className="p-6 text-center text-base text-brand-ink-muted"
              >
                {alerts.length === 0
                  ? "Aucun signalement pour le moment."
                  : searchQuery.trim()
                    ? "Aucun signalement ne correspond à votre recherche."
                    : `Aucun signalement ${statusFilter === "pending" ? "en attente" : "approuvé"}.`}
              </td>
            </tr>
          ) : (
            filteredAlerts.map((alert) => (
                <tr key={alert.id} className="border-b border-border">
                  <td className="px-4 py-3 align-top">
                    <div className="flex max-w-md flex-col">
                      <h2 className="font-semibold text-brand-ink">
                        {alert.title}
                      </h2>
                      <p className="mt-1 line-clamp-3 whitespace-pre-wrap text-sm leading-6 text-brand-ink-muted">
                        {alert.description}
                      </p>
                    </div>
                  </td>
                  <td className="px-4 py-3 align-top">
                    <span className="flex max-w-sm flex-col gap-1 text-sm">
                      <p>{alert.step.process.title}</p>
                      <p className="text-brand-ink-muted">Étape : {alert.step.title}</p>
                    </span>
                  </td>
                  <td className="px-4 py-3 align-top text-sm text-brand-ink-muted">
                    {new Intl.DateTimeFormat("fr-FR", {
                      dateStyle: "medium",
                      timeStyle: "short",
                    }).format(alert.publicationDate)}
                  </td>
                  <td className="px-4 py-3 align-top">
                    <button
                      type="button"
                      onClick={() => setSelectedAlert(alert)}
                      className="btn btn-outline min-h-10 gap-2 text-sm"
                    >
                      <Search className="size-4" aria-hidden="true" />
                      Consulter
                    </button>
                  </td>
                </tr>
            ))
          )}
        </tbody>
      </table>
      </div>

      <Dialog
        open={selectedAlert !== null}
        onOpenChange={(open) => !open && setSelectedAlert(null)}
      >
        {selectedAlert && (
          <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
            <DialogHeader>
              <DialogTitle className="font-display text-2xl text-brand-ink">
                Détail du signalement
              </DialogTitle>
              <DialogDescription>
                Consultez le signalement et les informations de l’étape avant
                de prendre une décision de modération.
              </DialogDescription>
            </DialogHeader>

            <section className="space-y-2 rounded-md border border-border bg-muted/40 p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-brand-ink-muted">
                Signalement
              </p>
              <h2 className="text-lg font-semibold text-brand-ink">
                {selectedAlert.title}
              </h2>
              <p className="whitespace-pre-wrap text-sm leading-6 text-brand-ink-muted">
                {selectedAlert.description}
              </p>
              <p className="pt-1 text-xs text-brand-ink-muted">
                Reçu le{" "}
                {new Intl.DateTimeFormat("fr-FR", {
                  dateStyle: "long",
                  timeStyle: "short",
                }).format(selectedAlert.publicationDate)}
              </p>
            </section>

            <section className="space-y-3 rounded-md border border-border p-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-brand-ink-muted">
                  Démarche
                </p>
                <h3 className="mt-1 font-semibold text-brand-ink">
                  {selectedAlert.step.process.title}
                </h3>
                <p className="mt-1 text-sm leading-6 text-brand-ink-muted">
                  {selectedAlert.step.process.description}
                </p>
              </div>
              <div className="border-t border-border pt-3">
                <p className="text-xs font-semibold uppercase tracking-wide text-brand-ink-muted">
                  Étape signalée
                </p>
                <h4 className="mt-1 font-semibold text-brand-ink">
                  {selectedAlert.step.title}
                </h4>
                <p className="mt-1 text-sm leading-6 text-brand-ink-muted">
                  {selectedAlert.step.description}
                </p>
              </div>
              {selectedAlert.step.administrativeBody && (
                <p className="flex items-center gap-2 border-t border-border pt-3 text-sm text-brand-ink-muted">
                  <Building2 className="size-4 shrink-0" aria-hidden="true" />
                  {selectedAlert.step.administrativeBody.name}
                </p>
              )}
              {selectedAlert.step.documents.length > 0 && (
                <div className="border-t border-border pt-3">
                  <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-brand-ink-muted">
                    Documents liés à l’étape
                  </p>
                  <ul className="space-y-1">
                    {selectedAlert.step.documents.map((document) => (
                      <li
                        key={document.id}
                        className="flex items-center gap-2 text-sm text-brand-ink"
                      >
                        <FileText className="size-4 text-brand-green" aria-hidden="true" />
                        {document.name}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </section>

            <section
              aria-labelledby="fraud-review-guidance-title"
              className="space-y-3 rounded-md border border-brand-green/30 bg-brand-green/5 p-4"
            >
              <div className="flex items-center gap-2">
                <CircleCheck
                  className="size-5 shrink-0 text-brand-green"
                  aria-hidden="true"
                />
                <h3
                  id="fraud-review-guidance-title"
                  className="font-semibold text-brand-ink"
                >
                  Vérifications avant modération
                </h3>
              </div>
              <ul className="space-y-2 text-sm leading-6 text-brand-ink-muted">
                <li className="flex gap-2">
                  <span className="font-semibold text-brand-ink">1.</span>
                  <span>
                    Vérifiez que le signalement décrit un fait concret et
                    compréhensible, avec assez de contexte pour être examiné.
                  </span>
                </li>
                <li className="flex gap-2">
                  <span className="font-semibold text-brand-ink">2.</span>
                  <span>
                    Comparez le problème signalé au contenu de l’étape et de sa
                    démarche pour confirmer que le lien est pertinent.
                  </span>
                </li>
                <li className="flex gap-2">
                  <span className="font-semibold text-brand-ink">3.</span>
                  <span>
                    Distinguez les éléments vérifiables des suppositions ou des
                    désaccords qui ne démontrent pas une fraude.
                  </span>
                </li>
              </ul>
              <p className="flex gap-2 border-t border-brand-green/20 pt-3 text-sm leading-6 text-brand-ink-muted">
                <ShieldAlert
                  className="mt-0.5 size-4 shrink-0 text-brand-green"
                  aria-hidden="true"
                />
                <span>
                  Protégez les personnes concernées : évitez de reprendre ou de
                  diffuser des noms, coordonnées, numéros d’identité ou autres
                  données personnelles qui ne sont pas nécessaires à l’examen.
                </span>
              </p>
            </section>

            <Link
              href={`/admin/manage-content/processes&step?processId=${encodeURIComponent(selectedAlert.step.process.id)}#process-${encodeURIComponent(selectedAlert.step.process.id)}`}
              className="btn btn-outline min-h-11 w-fit gap-2"
              onClick={() => setSelectedAlert(null)}
            >
              Ouvrir la démarche complète
              <ArrowUpRight className="size-4" aria-hidden="true" />
            </Link>
          </DialogContent>
        )}
      </Dialog>
    </>
  );
}
