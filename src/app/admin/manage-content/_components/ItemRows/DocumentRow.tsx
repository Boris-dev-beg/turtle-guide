import { Button } from "@/components/ui/button";
import { Pencil, Trash2 } from "lucide-react";
import { AdminDocumentRow } from "../Dialogs/DocumentFormDialog";

export default function DocumentRow({
  document,
  openForm,
  setDeleting,
  setError,
}: {
  document: AdminDocumentRow;
  openForm: (doc: AdminDocumentRow | null) => void;
  setDeleting: (doc: AdminDocumentRow | null) => void;
  setError: (val: string) => void;
}) {
  return (
    <tr className="hover:bg-muted/30">
      <td className="px-4 py-4">
        <p className="font-semibold text-brand-ink text-lg">{document.name}</p>
        <p
          className="mt-1 max-w-md truncate text-sm text-brand-ink-muted"
          title={document.contentUrl}
        >
          {document.contentUrl}
        </p>
      </td>
      <td className="whitespace-nowrap px-4 py-4 text-brand-ink text-base font-semibold">
        {new Intl.NumberFormat("fr-FR").format(document.price)} FCFA
      </td>
      <td className="px-4 py-4">
        <span className="rounded-full bg-muted px-2.5 py-1 text-sm">
          {document.customizable ? "Oui" : "Non"}
        </span>
      </td>
      <td className="px-4 py-4 text-brand-ink-muted text-sm text-nowrap">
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
            onClick={() => openForm(document)}
            className="cursor-pointer"
          >
            <Pencil className="mr-0.5 size-4" />
            Modifier
          </Button>
          <Button
            variant="outline"
            size="icon-sm"
            className="cursor-pointer"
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
  );
}
