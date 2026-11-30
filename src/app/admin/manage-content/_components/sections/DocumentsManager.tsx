"use client";

import { useMemo, useState } from "react";
import { FileText, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useAdminDocuments } from "@/hooks/useAdminDocuments";
import DocumentFormDialog, {
  type AdminDocumentRow,
} from "../Dialogs/DocumentFormDialog";

export default function DocumentsManager({
  documents,
}: {
  documents: AdminDocumentRow[];
}) {
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState<AdminDocumentRow | null>(null);
  const [deleting, setDeleting] = useState<AdminDocumentRow | null>(null);
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const { saveDocument, deleteDocument, isSaving, isDeleting } =
    useAdminDocuments();
  const filtered = useMemo(
    () =>
      documents.filter((document) =>
        document.name
          .toLocaleLowerCase("fr")
          .includes(query.toLocaleLowerCase("fr")),
      ),
    [documents, query],
  );
  const openForm = (document: AdminDocumentRow | null) => {
    setEditing(document);
    setError("");
    setOpen(true);
  };
  const save = async (input: Parameters<typeof saveDocument>[0]["input"]) => {
    setError("");
    try {
      setNotice(await saveDocument({ id: editing?.id ?? null, input }));
      setOpen(false);
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "L'enregistrement a échoué.",
      );
    }
  };
  const remove = async () => {
    if (!deleting) return;
    try {
      setNotice(await deleteDocument(deleting.id));
      setDeleting(null);
      setError("");
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "La suppression a échoué.",
      );
    }
  };
  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="font-display text-xl font-semibold text-brand-ink">
            Catalogue de documents
          </h2>
          <p className="mt-1 text-sm text-brand-ink-muted">
            Créez les modèles PDF disponibles à l&apos;achat et associez-les
            ensuite aux étapes.
          </p>
        </div>
        <Button
          onClick={() => openForm(null)}
          className="bg-brand-green text-white hover:bg-brand-green-dark"
        >
          <Plus className="mr-2 size-4" />
          Nouveau document
        </Button>
      </div>
      {notice && (
        <div
          role="status"
          className="flex items-center justify-between rounded-md border border-brand-green/30 bg-brand-green-soft px-4 py-3 text-sm text-brand-green-dark"
        >
          {notice}
          <button
            type="button"
            onClick={() => setNotice("")}
            aria-label="Fermer"
          >
            ×
          </button>
        </div>
      )}
      {error && !open && (
        <p
          role="alert"
          className="rounded-md border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive"
        >
          {error}
          <button className="ml-3 underline" onClick={() => setError("")}>
            Fermer
          </button>
        </p>
      )}
      <Card className="overflow-hidden rounded-md gap-0 shadow-none ring-border">
        <div className="flex flex-col gap-3 border-b border-border p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full sm:max-w-sm">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-brand-ink-muted" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Rechercher un document"
              aria-label="Rechercher un document"
              className="w-full rounded-md border border-input bg-background py-2 pl-9 pr-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </div>
          <span className="text-sm text-brand-ink-muted">
            {filtered.length} résultat{filtered.length === 1 ? "" : "s"} sur{" "}
            {documents.length}
          </span>
        </div>
        {filtered.length === 0 ? (
          <div className="px-5 py-12 text-center">
            <FileText className="mx-auto size-9 text-brand-ink-muted" />
            <p className="mt-3 font-medium text-brand-ink">
              {documents.length
                ? "Aucun document ne correspond à cette recherche."
                : "Aucun document enregistré."}
            </p>
            <p className="mt-1 text-sm text-brand-ink-muted">
              {documents.length
                ? "Essayez un autre nom."
                : "Ajoutez un modèle PDF pour le relier à une étape."}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-185 text-left text-sm">
              <thead className="bg-muted/60 text-xs uppercase tracking-wide text-brand-ink-muted">
                <tr>
                  <th className="px-4 py-3 font-semibold">Document</th>
                  <th className="px-4 py-3 font-semibold">Prix</th>
                  <th className="px-4 py-3 font-semibold">Personnalisable</th>
                  <th className="px-4 py-3 font-semibold">Associations</th>
                  <th className="px-4 py-3 text-right font-semibold">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filtered.map((document) => (
                  <tr key={document.id} className="hover:bg-muted/30">
                    <td className="px-4 py-4">
                      <p className="font-semibold text-brand-ink">
                        {document.name}
                      </p>
                      <p
                        className="mt-1 max-w-md truncate text-xs text-brand-ink-muted"
                        title={document.contentUrl}
                      >
                        {document.contentUrl}
                      </p>
                    </td>
                    <td className="whitespace-nowrap px-4 py-4 text-brand-ink">
                      {new Intl.NumberFormat("fr-FR").format(document.price)}{" "}
                      FCFA
                    </td>
                    <td className="px-4 py-4">
                      <span className="rounded-full bg-muted px-2.5 py-1 text-xs">
                        {document.customizable ? "Oui" : "Non"}
                      </span>
                    </td>
                    <td className="px-4 py-4 text-brand-ink-muted">
                      {document._count.steps} étape
                      {document._count.steps === 1 ? "" : "s"}
                      <span className="mx-1">·</span>
                      {document._count.purchases} achat
                      {document._count.purchases === 1 ? "" : "s"}
                    </td>
                    <td className="px-4 py-4">
                      <div className="flex justify-end gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => openForm(document)}
                        >
                          <Pencil className="mr-1.5 size-3.5" />
                          Modifier
                        </Button>
                        <Button
                          variant="outline"
                          size="icon-sm"
                          aria-label={`Supprimer ${document.name}`}
                          title={
                            document._count.steps || document._count.purchases
                              ? "Document associé, suppression indisponible"
                              : "Supprimer"
                          }
                          disabled={Boolean(
                            document._count.steps || document._count.purchases,
                          )}
                          onClick={() => {
                            setDeleting(document);
                            setError("");
                          }}
                        >
                          <Trash2 className="size-4 text-destructive" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
      <DocumentFormDialog
        key={editing?.id ?? "new"}
        open={open}
        document={editing}
        pending={isSaving}
        error={error}
        onOpenChange={setOpen}
        onSubmit={save}
      />
      {deleting && (
        <div
          className="fixed inset-0 z-50 grid place-items-center bg-black/40 p-4"
          role="presentation"
        >
          <section
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="delete-document-title"
            className="w-full max-w-md rounded-lg border border-border bg-card p-5 shadow-xl"
          >
            <h2
              id="delete-document-title"
              className="text-lg font-semibold text-brand-ink"
            >
              Supprimer le document ?
            </h2>
            <p className="mt-2 text-sm text-brand-ink-muted">
              « {deleting.name} » sera définitivement supprimé. Cette action est
              irréversible.
            </p>
            {error && (
              <p role="alert" className="mt-3 text-sm text-destructive">
                {error}
              </p>
            )}
            <div className="mt-5 flex justify-end gap-2">
              <Button
                variant="outline"
                disabled={isDeleting}
                onClick={() => {
                  setDeleting(null);
                  setError("");
                }}
              >
                Annuler
              </Button>
              <Button
                disabled={isDeleting}
                onClick={remove}
                className="bg-destructive text-white hover:bg-destructive/90"
              >
                {isDeleting ? "Suppression…" : "Supprimer"}
              </Button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
