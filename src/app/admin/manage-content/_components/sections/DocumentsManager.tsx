"use client";

import { useMemo, useState } from "react";
import { FileText, Plus, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useAdminDocuments } from "@/hooks/useAdminDocuments";
import DocumentFormDialog, {
  type AdminDocumentRow,
} from "../Dialogs/DocumentFormDialog";
import DocumentRow from "../ItemRows/DocumentRow";
import DeleteDocument from "../Dialogs/DeleteDocument";

export default function DocumentsManager({
  documents,
}: {
  documents: AdminDocumentRow[];
}) {
  // ! State
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState<AdminDocumentRow | null>(null);
  const [deleting, setDeleting] = useState<AdminDocumentRow | null>(null);
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const { saveDocument, deleteDocument, isSaving, isDeleting } =
    useAdminDocuments();

  // ! Function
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

  // ! Render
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
                  <DocumentRow
                    key={document.id}
                    setDeleting={setDeleting}
                    setError={setError}
                    openForm={openForm}
                    document={document}
                  />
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
        <DeleteDocument
          deleting={deleting}
          error={error}
          isDeleting={isDeleting}
          setDeleting={setDeleting}
          setError={setError}
          remove={remove}
        />
      )}
    </div>
  );
}
