"use client";

import { zodResolver } from "@hookform/resolvers/zod";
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
  processSchema,
  type ProcessInput,
} from "@/lib/schemas/process-step.schema";
import type { AdminProcessRow } from "@/lib/schemas/process-step.schema";

export default function ProcessFormDialog({
  open,
  process,
  pending,
  error,
  onOpenChange,
  onSubmit,
}: {
  open: boolean;
  process: AdminProcessRow | null;
  pending: boolean;
  error: string;
  onOpenChange: (open: boolean) => void;
  onSubmit: (input: ProcessInput) => Promise<void>;
}) {
  const form = useForm<ProcessInput>({
    resolver: zodResolver(processSchema),
    defaultValues: process
      ? { title: process.title, description: process.description }
      : { title: "", description: "" },
  });

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => !pending && onOpenChange(nextOpen)}
    >
      <DialogContent className="max-h-[90vh] overflow-y-auto p-5! scrollbar-thin sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl! font-bold! text-brand-ink">
            {process ? "Modifier la démarche" : "Nouvelle démarche"}
          </DialogTitle>
          <DialogDescription>
            Une démarche est le résultat que le citoyen obtient à la fin
            d&apos;un questionnaire.
          </DialogDescription>
        </DialogHeader>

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
            <Label htmlFor="process-title" className="font-semibold">
              Titre de la démarche
              <span aria-hidden="true" className="ml-1 text-red-600">
                *
              </span>
            </Label>
            <Input
              id="process-title"
              required
              maxLength={150}
              {...form.register("title")}
              aria-invalid={Boolean(form.formState.errors.title)}
              aria-describedby={
                form.formState.errors.title
                  ? "process-title-error"
                  : "process-title-help"
              }
              placeholder="Ex. Déclaration tardive par réquisition du Procureur"
              className="min-h-11 rounded-md"
            />
            <p id="process-title-help" className="text-xs text-brand-ink-muted">
              Le résultat final que voit le citoyen. Commencez par une
              majuscule.
            </p>
            {form.formState.errors.title && (
              <p
                id="process-title-error"
                role="alert"
                className="text-sm text-destructive"
              >
                {form.formState.errors.title.message}
              </p>
            )}
          </div>
          <div className="space-y-2">
            <Label htmlFor="process-description" className="font-semibold">
              Description
              <span aria-hidden="true" className="ml-1 text-red-600">
                *
              </span>
            </Label>
            <Textarea
              id="process-description"
              required
              maxLength={1000}
              rows={4}
              {...form.register("description")}
              aria-invalid={Boolean(form.formState.errors.description)}
              aria-describedby={
                form.formState.errors.description
                  ? "process-description-error"
                  : "process-description-help"
              }
              placeholder="Ex. Pour une naissance non déclarée dans le délai légal : l'enregistrement se fait sur réquisition du Procureur de la République."
              className="rounded-md"
            />
            <p
              id="process-description-help"
              className="text-xs text-brand-ink-muted"
            >
              Une ou deux phrases qui indiquent à qui s&apos;adresse cette
              démarche.
            </p>
            {form.formState.errors.description && (
              <p
                id="process-description-error"
                role="alert"
                className="text-sm text-destructive"
              >
                {form.formState.errors.description.message}
              </p>
            )}
          </div>
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          <div className="flex flex-col-reverse gap-2 border-t border-border pt-4 sm:flex-row sm:justify-start">
            <Button
              type="submit"
              disabled={pending}
              className="min-h-11 bg-brand-green px-5 text-white hover:bg-brand-green-dark"
            >
              {pending
                ? "Enregistrement…"
                : process
                  ? "Enregistrer les modifications"
                  : "Créer la démarche"}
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
          {!process && (
            <p className="text-xs leading-5 text-brand-ink-muted">
              Après la création, vous pourrez ajouter les étapes de cette
              démarche. Une démarche est reliée à une procédure depuis une
              option de réponse du questionnaire.
            </p>
          )}
        </form>
      </DialogContent>
    </Dialog>
  );
}
