import { DeleteTarget } from "@/app/admin/types/types";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export default function ProcessAndStepDeleteDialog({
  deleteTarget,
  isDeleting,
  setDeleteTarget,
  setDeleteError,
  deleteError,
  confirmDelete,
}: {
  confirmDelete: () => Promise<void>;
  deleteError: string;
  isDeleting: boolean;
  deleteTarget: DeleteTarget | null;
  setDeleteTarget: (dT: DeleteTarget | null) => void;
  setDeleteError: (val: string) => void;
}) {
  return (
    <Dialog
      open={Boolean(deleteTarget)}
      onOpenChange={(open) => {
        if (!open && !isDeleting) {
          setDeleteTarget(null);
          setDeleteError("");
        }
      }}
    >
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-display text-xl font-bold text-brand-ink">
            Supprimer{" "}
            {deleteTarget?.type === "step" ? "l'étape" : "la démarche"} ?
          </DialogTitle>
          <DialogDescription>
            « {deleteTarget?.name} » sera supprimé
            {deleteTarget?.type === "step" ? "e" : "e"}.{" "}
            {deleteTarget?.type === "step"
              ? "Une étape liée à une alerte de fraude ne peut pas être supprimée."
              : "Une démarche liée à des étapes, réponses ou dossiers ne peut pas être supprimée."}
          </DialogDescription>
        </DialogHeader>
        {deleteError && (
          <p role="alert" className="text-sm text-destructive">
            {deleteError}
          </p>
        )}
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button
            type="button"
            variant="outline"
            disabled={isDeleting}
            onClick={() => setDeleteTarget(null)}
          >
            Annuler
          </Button>
          <Button
            type="button"
            variant="destructive"
            disabled={isDeleting}
            onClick={confirmDelete}
          >
            {isDeleting ? "Suppression…" : "Supprimer"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
