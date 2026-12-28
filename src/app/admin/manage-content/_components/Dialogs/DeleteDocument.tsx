import { Button } from "@/components/ui/button";
import { AdminDocumentRow } from "./DocumentFormDialog";

export default function DeleteDocument({
  deleting,
  error,
  isDeleting,
  setDeleting,
  setError,
  remove,
}: {
  deleting: AdminDocumentRow;
  isDeleting: boolean;
  error: string;
  setDeleting: (del: AdminDocumentRow | null) => void;
  setError: (val: string) => void;
  remove: () => Promise<void>;
}) {
  return (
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
  );
}
