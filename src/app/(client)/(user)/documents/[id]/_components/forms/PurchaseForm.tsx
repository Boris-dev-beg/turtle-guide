import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { formatPrice, PAYMENT_METHODS } from "../Constantes/Globalconsts";
import { Lock } from "lucide-react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  CheckoutRequest,
  checkoutRequestSchema,
} from "@/lib/payment/checkout-schema";
import { startDocumentPurchase } from "@/lib/documents";
import { useEffect } from "react";

export default function PurchaseForm({
  open,
  setOpen,
  document,
  personalizedDocumentId,
  purchaseKind,
}: {
  open: boolean;
  setOpen: (open: boolean) => void;
  document: { id: string; name: string; price: number };
  personalizedDocumentId?: string;
  purchaseKind: "blank" | "personalized" | "original";
}) {
  const form = useForm<CheckoutRequest>({
    resolver: zodResolver(checkoutRequestSchema),
    defaultValues: {
      documentId: document.id,
      method: "card",
      personalizedDocumentId,
      personalizedDocumentKind:
        purchaseKind === "original" ? undefined : purchaseKind,
    },
  });

  // Le formulaire reste monté pendant la personnalisation : synchronise l'ID
  // fraîchement généré avant l'envoi du paiement.
  useEffect(() => {
    form.setValue("documentId", document.id);
    form.setValue("personalizedDocumentId", personalizedDocumentId);
    form.setValue(
      "personalizedDocumentKind",
      purchaseKind === "original" ? undefined : purchaseKind,
    );
  }, [document.id, form, personalizedDocumentId, purchaseKind]);

  const pending = form.formState.isSubmitting;
  const method = useWatch({ control: form.control, name: "method" });
  const price = formatPrice(document.price);

  const handlePay = form.handleSubmit(async (values) => {
    try {
      const result = await startDocumentPurchase(values);
      window.location.assign(result.checkoutUrl);
    } catch {
      form.setError("root", {
        message:
          "Impossible de démarrer le paiement. Vérifiez la configuration puis réessayez.",
      });
    }
  });

  const handleDialogChange = (value: boolean) => {
    if (!pending) setOpen(value);
  };
  return (
    <Dialog open={open} onOpenChange={handleDialogChange}>
      <DialogContent className="min-h-[90vh] overflow-y-auto sm:max-w-lg w-[99vw] py-6 scrollbar-thin">
        <DialogHeader>
          <DialogTitle className="text-2xl text-brand-ink">
            {purchaseKind === "blank"
              ? "Acheter le document vierge"
              : purchaseKind === "personalized"
                ? "Acheter mon document personnalisé"
                : "Acheter ce document"}
          </DialogTitle>
          <DialogDescription className="text-base text-brand-ink-muted">
            {purchaseKind === "blank"
              ? "Vous achetez le modèle vierge affiché dans l'aperçu."
              : purchaseKind === "personalized"
                ? "Vous achetez la version personnalisée affichée dans l'aperçu."
                : "Choisissez un mode de paiement pour continuer."}
          </DialogDescription>
        </DialogHeader>

        <div className="flex items-start justify-between gap-4 rounded-md border border-border bg-muted p-3 text-base">
          <p className="min-w-0 font-medium text-brand-ink">{document.name}</p>
          <p className="shrink-0 font-semibold text-brand-ink">{price}</p>
        </div>

        <form onSubmit={handlePay} className="space-y-4">
          <input type="hidden" {...form.register("documentId")} />

          <fieldset disabled={pending} className="space-y-3">
            <legend className="mb-2 text-lg font-semibold text-brand-ink">
              Moyen de paiement
            </legend>
            {PAYMENT_METHODS.map(({ id, label, description, Icon }) => {
              const selected = method === id;
              return (
                <label
                  key={id}
                  className={`turtle-radio has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring gap-2 ${
                    selected ? "turtle-radio-active" : ""
                  }`}
                >
                  <input
                    type="radio"
                    value={id}
                    {...form.register("method")}
                    className="sr-only"
                  />
                  <Icon
                    className="size-10 min-size-16 shrink-0 text-brand-green"
                    aria-hidden
                  />
                  <span className="flex-1">
                    <span className="block text-lg font-medium text-brand-ink">
                      {label}
                    </span>
                    <span className="block text-sm leading-6 text-brand-ink-muted">
                      {description}
                    </span>
                  </span>
                </label>
              );
            })}
          </fieldset>

          {form.formState.errors.root && (
            <p role="alert" className="text-lg text-destructive">
              {form.formState.errors.root.message}
            </p>
          )}

          <p className="flex items-start gap-2 text-base leading-6 text-brand-ink-muted">
            <Lock className="mt-0.5 size-5 shrink-0" aria-hidden />
            <span className="text-sm">
              Les informations de paiement sont saisies sur la page sécurisée du
              prestataire choisi, pas sur TurtleGuide.
            </span>
          </p>

          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={() => setOpen(false)}
              disabled={pending}
              className="btn btn-outline min-h-12 text-lg"
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={pending}
              className="btn btn-primary min-h-12 text-lg"
            >
              {pending ? "Préparation du paiement…" : `Payer (${price})`}
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
