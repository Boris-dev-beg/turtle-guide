"use client";

import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { z } from "zod";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  documentSchema,
  type DocumentInput,
} from "@/lib/schemas/document.schema";

export type AdminDocumentRow = {
  id: string;
  name: string;
  price: number;
  customizable: boolean;
  legalWarning: string | null;
  contentUrl: string;
  sourceUrl: string | null;
  updatedAt: Date;
  _count: { steps: number; purchases: number };
};

export default function DocumentFormDialog({
  open,
  document,
  pending,
  error,
  onOpenChange,
  onSubmit,
}: {
  open: boolean;
  document: AdminDocumentRow | null;
  pending: boolean;
  error: string;
  onOpenChange: (open: boolean) => void;
  onSubmit: (input: DocumentInput) => Promise<void>;
}) {
  const form = useForm<z.input<typeof documentSchema>, unknown, DocumentInput>({
    resolver: zodResolver(documentSchema),
    defaultValues: document
      ? {
          name: document.name,
          price: document.price,
          customizable: document.customizable,
          legalWarning: document.legalWarning ?? "",
          contentUrl: document.contentUrl,
          sourceUrl: document.sourceUrl ?? "",
        }
      : {
          name: "",
          price: 0,
          customizable: false,
          legalWarning: "",
          contentUrl: "",
          sourceUrl: "",
        },
  });
  const customizable = useWatch({
    control: form.control,
    name: "customizable",
  });
  const fieldClass =
    "mt-1.5 w-full rounded-md border border-input bg-background px-3 py-2.5 text-sm text-brand-ink outline-none focus-visible:ring-2 focus-visible:ring-ring";
  const helpClass = "mt-1 text-xs text-brand-ink-muted";
  return (
    <Dialog
      open={open}
      onOpenChange={(value) => !pending && onOpenChange(value)}
    >
      <DialogContent className="max-h-[90vh] overflow-y-auto p-5! scrollbar-thin sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl! font-bold! text-brand-ink">
            {document ? "Modifier le document" : "Nouveau document"}
          </DialogTitle>
          <DialogDescription>
            Un document est un modèle d&apos;aide que le citoyen peut acheter.
          </DialogDescription>
        </DialogHeader>
        <form
          noValidate
          onSubmit={form.handleSubmit(onSubmit)}
          className="space-y-5"
        >
          <p className="rounded-md bg-muted px-3 py-2 text-sm text-brand-ink-muted">
            Les champs marqués d&apos;un{" "}
            <span className="font-semibold text-destructive">*</span> sont
            obligatoires.
          </p>
          <section className="space-y-4">
            <h3 className="border-b border-border pb-2 font-display text-xl font-semibold text-brand-ink">
              Le document
            </h3>
            <label className="block text-sm font-semibold text-brand-ink">
              Nom du document <span className="text-destructive">*</span>
              <input
                {...form.register("name")}
                placeholder="Ex. Modèle de requête en jugement supplétif d'acte de naissance"
                className={fieldClass}
              />
              {form.formState.errors.name && (
                <span
                  role="alert"
                  className="mt-1 block text-xs text-destructive"
                >
                  {form.formState.errors.name.message}
                </span>
              )}
              <span className={helpClass}>
                Le nom que voit le citoyen avant d&apos;acheter.
              </span>
            </label>
            <label className="block text-sm font-semibold text-brand-ink">
              Prix <span className="text-destructive">*</span>
              <span className="mt-1.5 flex rounded-md border border-input focus-within:ring-2 focus-within:ring-ring">
                <input
                  type="number"
                  min="0"
                  step="1"
                  {...form.register("price", { valueAsNumber: true })}
                  placeholder="Ex. 2000"
                  className="min-w-0 flex-1 rounded-l-md bg-background px-3 py-2.5 text-sm font-normal outline-none"
                />
                <span className="border-l border-input bg-muted px-3 py-2.5 text-sm text-brand-ink-muted">
                  FCFA
                </span>
              </span>
              {form.formState.errors.price && (
                <span
                  role="alert"
                  className="mt-1 block text-xs text-destructive"
                >
                  {form.formState.errors.price.message}
                </span>
              )}
              <span className={helpClass}>
                Tarif TurtleGuide. Les frais officiels se paient à
                l&apos;administration.
              </span>
            </label>
            <label className="flex items-center gap-3 text-sm font-semibold text-brand-ink">
              <input
                type="checkbox"
                {...form.register("customizable")}
                className="size-5 accent-brand-green"
              />
              Personnalisable{" "}
              <span className="font-normal text-brand-ink-muted">
                {customizable ? "Oui" : "Non"}
              </span>
            </label>
            <p className="-mt-3 text-xs text-brand-ink-muted">
              Oui : le document contient des champs à remplir par le citoyen.
              Non : il est fourni tel quel.
            </p>
            <label className="block text-sm font-semibold text-brand-ink">
              Avertissement légal{" "}
              <span className="font-normal text-brand-ink-muted">
                (facultatif)
              </span>
              <textarea
                rows={2}
                {...form.register("legalWarning")}
                placeholder="Ex. Aide à la rédaction, ne garantit pas l'issue devant le tribunal."
                className={fieldClass}
              />
              <span className={helpClass}>
                Phrase de prudence affichée près du document.
              </span>
            </label>
          </section>
          <section className="space-y-4">
            <h3 className="border-b border-border pb-2 font-display text-xl font-semibold text-brand-ink">
              Fichier et source
            </h3>
            <label className="block text-sm font-semibold text-brand-ink">
              Lien du fichier PDF <span className="text-destructive">*</span>
              <input
                {...form.register("contentUrl")}
                placeholder="Ex. /documents/requete-naissance.pdf ou https://..."
                className={fieldClass}
              />
              {form.formState.errors.contentUrl && (
                <span
                  role="alert"
                  className="mt-1 block text-xs text-destructive"
                >
                  {form.formState.errors.contentUrl.message}
                </span>
              )}
              <span className={helpClass}>
                Le fichier doit déjà être en ligne (chemin public ou URL HTTPS).
              </span>
            </label>
            <label className="block text-sm font-semibold text-brand-ink">
              Source officielle{" "}
              <span className="font-normal text-brand-ink-muted">
                (facultatif)
              </span>
              <input
                {...form.register("sourceUrl")}
                placeholder="Ex. https://..."
                className={fieldClass}
              />
              {form.formState.errors.sourceUrl && (
                <span
                  role="alert"
                  className="mt-1 block text-xs text-destructive"
                >
                  {form.formState.errors.sourceUrl.message}
                </span>
              )}
              <span className={helpClass}>
                Lien du texte de loi ou du formulaire officiel sur lequel le
                contenu s&apos;appuie.
              </span>
            </label>
          </section>
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          <div className="flex flex-col-reverse gap-2 border-t border-border pt-4 sm:flex-row">
            <Button
              type="button"
              variant="outline"
              disabled={pending}
              onClick={() => onOpenChange(false)}
            >
              Annuler
            </Button>
            <Button
              type="submit"
              disabled={pending}
              className="bg-brand-green text-white hover:bg-brand-green-dark"
            >
              {pending
                ? "Enregistrement…"
                : document
                  ? "Enregistrer les modifications"
                  : "Créer le document"}
            </Button>
          </div>
          {!document && (
            <p className="text-xs text-brand-ink-muted">
              Une fois créé, vous pourrez le relier à une étape d&apos;une
              démarche.
            </p>
          )}
        </form>
      </DialogContent>
    </Dialog>
  );
}
