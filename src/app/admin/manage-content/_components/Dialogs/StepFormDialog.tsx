"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useWatch } from "react-hook-form";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  stepSchema,
  type AdminProcessRow,
  type AdminStepOptions,
  type StepInput,
} from "@/lib/schemas/process-step.schema";

type EditableStep = AdminProcessRow["steps"][number];

export default function StepFormDialog({
  open,
  process,
  step,
  options,
  pending,
  error,
  onOpenChange,
  onSubmit,
}: {
  open: boolean;
  process: AdminProcessRow | null;
  step: EditableStep | null;
  options: AdminStepOptions;
  pending: boolean;
  error: string;
  onOpenChange: (open: boolean) => void;
  onSubmit: (input: StepInput) => Promise<void>;
}) {
  const form = useForm<StepInput>({
    resolver: zodResolver(stepSchema),
    defaultValues: {
      processId: process?.id ?? "",
      title: step?.title ?? "",
      description: step?.description ?? "",
      administrativeBodyId: step?.administrativeBody?.id ?? "",
      documentIds: step?.documents.map((document) => document.id) ?? [],
    },
  });
  const documentIds =
    useWatch({ control: form.control, name: "documentIds" }) ?? [];

  const toggleDocument = (id: string, checked: boolean) => {
    const next = checked
      ? [...new Set([...documentIds, id])]
      : documentIds.filter((documentId) => documentId !== id);
    form.setValue("documentIds", next, {
      shouldDirty: true,
      shouldValidate: true,
    });
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => !pending && onOpenChange(nextOpen)}
    >
      <DialogContent className="max-h-[90vh] overflow-y-auto p-5! scrollbar-thin sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl! font-bold! text-brand-ink">
            {step ? "Modifier l'étape" : "Ajouter une étape"}
          </DialogTitle>
          <DialogDescription>
            Une étape est une action précise que le citoyen doit accomplir.
          </DialogDescription>
        </DialogHeader>

        <div className="rounded-md border border-border bg-secondary/40 px-4 py-3">
          <p className="text-xs text-brand-ink-muted">Démarche</p>
          <p className="font-display font-bold text-brand-ink">
            {process?.title ?? "Démarche introuvable"}
          </p>
        </div>

        <form
          onSubmit={form.handleSubmit(onSubmit)}
          noValidate
          className="space-y-5"
        >
          <p className="text-xs text-brand-ink-muted">
            Les champs marqués d&apos;un{" "}
            <span className="font-semibold text-red-600">*</span> sont
            obligatoires.
          </p>
          <div className="space-y-2">
            <Label htmlFor="step-title" className="font-semibold">
              Titre de l&apos;étape
              <span aria-hidden="true" className="ml-1 text-red-600">
                *
              </span>
            </Label>
            <Input
              id="step-title"
              required
              maxLength={150}
              {...form.register("title")}
              aria-invalid={Boolean(form.formState.errors.title)}
              aria-describedby={
                form.formState.errors.title
                  ? "step-title-error"
                  : "step-title-help"
              }
              placeholder="Ex. Déposer la requête en jugement supplétif"
              className="min-h-11 rounded-md"
            />
            <p id="step-title-help" className="text-xs text-brand-ink-muted">
              Commencez par un verbe d&apos;action : déposer, obtenir, retirer…
            </p>
            {form.formState.errors.title && (
              <p
                id="step-title-error"
                role="alert"
                className="text-sm text-destructive"
              >
                {form.formState.errors.title.message}
              </p>
            )}
          </div>
          <div className="space-y-2">
            <Label htmlFor="step-description" className="font-semibold">
              Description
              <span aria-hidden="true" className="ml-1 text-red-600">
                *
              </span>
            </Label>
            <Textarea
              id="step-description"
              required
              maxLength={1000}
              rows={3}
              {...form.register("description")}
              aria-invalid={Boolean(form.formState.errors.description)}
              aria-describedby={
                form.formState.errors.description
                  ? "step-description-error"
                  : "step-description-help"
              }
              placeholder="Ex. La requête est déposée devant le Tribunal de Première Instance du ressort du centre d'état civil."
              className="rounded-md"
            />
            <p
              id="step-description-help"
              className="text-xs text-brand-ink-muted"
            >
              Expliquez quoi faire et avec quelles pièces, en une à trois
              phrases.
            </p>
            {form.formState.errors.description && (
              <p
                id="step-description-error"
                role="alert"
                className="text-sm text-destructive"
              >
                {form.formState.errors.description.message}
              </p>
            )}
          </div>
          <div className="space-y-2">
            <Label htmlFor="step-body" className="font-semibold">
              Corps administratif{" "}
              <span className="font-normal text-brand-ink-muted">
                (facultatif)
              </span>
            </Label>
            <select
              id="step-body"
              {...form.register("administrativeBodyId")}
              className="min-h-11 w-full rounded-md border border-input bg-background px-3 text-base text-brand-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              <option value="">Aucun corps administratif</option>
              {options.administrativeBodies.map((body) => (
                <option key={body.id} value={body.id}>
                  {body.name}
                </option>
              ))}
            </select>
            <p className="text-xs leading-5 text-brand-ink-muted">
              L&apos;institution à contacter. L&apos;antenne la plus proche du
              citoyen est trouvée automatiquement. Laissez vide si l&apos;étape
              se fait sans guichet.
            </p>
          </div>
          <fieldset className="space-y-2">
            <legend className="font-semibold">
              Documents d&apos;aide{" "}
              <span className="font-normal text-brand-ink-muted">
                (facultatif)
              </span>
            </legend>
            {options.documents.length === 0 ? (
              <p
                role="status"
                className="rounded-md border border-dashed border-border px-3 py-4 text-sm text-brand-ink-muted"
              >
                Aucun document n&apos;est disponible. Vous pourrez les associer
                depuis cette étape après leur création.
              </p>
            ) : (
              <div className="max-h-44 space-y-1 overflow-y-auto rounded-md border border-border p-2">
                {options.documents.map((document) => (
                  <label
                    key={document.id}
                    className="flex cursor-pointer items-start gap-3 rounded-sm px-2 py-2 text-sm hover:bg-muted/60"
                  >
                    <input
                      type="checkbox"
                      checked={documentIds.includes(document.id)}
                      onChange={(event) =>
                        toggleDocument(document.id, event.target.checked)
                      }
                      className="mt-0.5 size-4 accent-brand-green"
                    />
                    <span>{document.name}</span>
                  </label>
                ))}
              </div>
            )}
            <p className="text-xs text-brand-ink-muted">
              Documents proposés au citoyen pour cette étape.
            </p>
          </fieldset>
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          <div className="flex flex-col-reverse gap-2 border-t border-border pt-4 sm:flex-row sm:justify-start">
            <Button
              type="submit"
              disabled={pending || !process}
              className="min-h-11 bg-brand-green px-5 text-white hover:bg-brand-green-dark"
            >
              {pending
                ? "Enregistrement…"
                : step
                  ? "Enregistrer l'étape"
                  : "Ajouter l'étape"}
            </Button>
            <Button
              type="button"
              variant="outline"
              disabled={pending}
              onClick={() => onOpenChange(false)}
              className="min-h-11 px-5"
            >
              Annuler
            </Button>
          </div>
          {!step && (
            <p className="text-xs leading-5 text-brand-ink-muted">
              L&apos;étape sera ajoutée à la fin de la liste. Vous pourrez la
              modifier ensuite.
            </p>
          )}
        </form>
      </DialogContent>
    </Dialog>
  );
}
