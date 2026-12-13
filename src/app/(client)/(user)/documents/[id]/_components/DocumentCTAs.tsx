"use client";

import { useState } from "react";
import Link from "next/link";
import PurchaseForm from "./forms/PurchaseForm";
import PersonalizationForm from "./forms/PersonalizationForm";
import { useDocumentPreview } from "./DocumentPreviewContext";

export function DocumentCTAs({
  document,
  folderId,
  purchaseId,
  isAuthenticated,
  alreadyPurchased,
  initialPersonalizedDocumentId = null,
  initialBlankDocumentId = null,
  initialBlankDocumentIsPreviewed = false,
}: {
  document: { id: string; name: string; price: number; customizable?: boolean };
  folderId: string | null;
  purchaseId?: string | null;
  isAuthenticated: boolean;
  alreadyPurchased: boolean;
  initialPersonalizedDocumentId?: string | null;
  initialBlankDocumentId?: string | null;
  initialBlankDocumentIsPreviewed?: boolean;
}) {
  const preview = useDocumentPreview();
  const [customizationOpen, setCustomizationOpen] = useState(false);
  const [open, setOpen] = useState(false);
  const [purchaseKind, setPurchaseKind] = useState<
    "blank" | "personalized" | "original"
  >("original");
  const [personalizedDocumentId, setPersonalizedDocumentId] = useState<
    string | undefined
  >(initialPersonalizedDocumentId ?? undefined);
  const [readyToPurchasePersonalized, setReadyToPurchasePersonalized] =
    useState(Boolean(initialPersonalizedDocumentId));
  const [blankDocumentId, setBlankDocumentId] = useState<string | undefined>(
    initialBlankDocumentId ?? undefined,
  );
  const [isBlankPreviewCurrent, setIsBlankPreviewCurrent] = useState(
    initialBlankDocumentIsPreviewed,
  );
  const [blankPreviewNotice, setBlankPreviewNotice] = useState(false);
  const [
    isGeneratingEmptyPersonalization,
    setIsGeneratingEmptyPersonalization,
  ] = useState(false);
  const [generationError, setGenerationError] = useState<string | null>(null);

  if (alreadyPurchased) {
    return (
      <div className="mt-4 space-y-3">
        <p role="status" className="turtle-alert-info text-lg">
          Vous avez déjà acheté ce document.
        </p>
        <a
          href={`/api/purchased-document/${encodeURIComponent(purchaseId ?? "")}?download=1`}
          target="_blank"
          rel="noopener noreferrer"
          className="btn btn-primary min-h-12 w-full text-lg"
        >
          Ouvrir mon document
        </a>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <Link
        href={`/login?callbackUrl=${encodeURIComponent(`/documents/${document.id}`)}`}
        className="btn btn-primary mt-4 min-h-12 w-full text-lg"
      >
        Se connecter pour acheter
      </Link>
    );
  }

  const openPayment = (
    personalizedDocumentId?: string,
    kind: "blank" | "personalized" | "original" = "original",
  ) => {
    setPersonalizedDocumentId(personalizedDocumentId);
    setPurchaseKind(kind);
    setOpen(true);
  };

  /**
   * Lorsque le document est personnalisable, on génère d'abord une version
   * avec les champs vides puis affiche l'aperçu avant de permettre le paiement.
   * Sinon, on achète le document tel quel.
   */
  const handleBuyDocument = async () => {
    if (document.customizable) {
      setGenerationError(null);
      setIsGeneratingEmptyPersonalization(true);
      try {
        if (blankDocumentId) {
          if (!isBlankPreviewCurrent) {
            preview?.setPreviewSrc(
              `/api/personalized-document/${encodeURIComponent(blankDocumentId)}#toolbar=0&navpanes=0&view=FitH`,
            );
            setIsBlankPreviewCurrent(true);
            setBlankPreviewNotice(true);
            return;
          }
          setBlankPreviewNotice(false);
          openPayment(blankDocumentId, "blank");
          return;
        }
        const res = await fetch("/api/generate-pdf", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            mode: "blank",
            docId: document.id,
            ...(folderId ? { folderId } : {}),
          }),
        });
        if (!res.ok) {
          const result = await res.json().catch(() => null);
          setGenerationError(
            result?.error ??
              "Impossible de préparer le document vierge. Aucun paiement n'a été lancé.",
          );
          return;
        }
        const result = await res.json();
        if (!result?.personalizedDocumentId) {
          setGenerationError(
            "La version vierge est introuvable. Aucun paiement n'a été lancé.",
          );
          return;
        }
        setBlankDocumentId(result.personalizedDocumentId);
        preview?.setPreviewSrc(
          `/api/personalized-document/${encodeURIComponent(result.personalizedDocumentId)}#toolbar=0&navpanes=0&view=FitH`,
        );
        setIsBlankPreviewCurrent(true);
        setBlankPreviewNotice(true);
      } catch {
        setGenerationError(
          "Impossible de préparer le document vierge. Vérifiez votre connexion puis réessayez.",
        );
      } finally {
        setIsGeneratingEmptyPersonalization(false);
      }
    } else {
      openPayment();
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={handleBuyDocument}
        disabled={isGeneratingEmptyPersonalization}
        className="btn btn-primary mt-4 min-h-12 w-full text-lg"
      >
        {isGeneratingEmptyPersonalization
          ? "Préparation du document…"
          : document.customizable
            ? "Acheter le document vierge"
            : "Acheter ce document"}
      </button>
      {generationError && (
        <p role="alert" className="mt-2 text-sm text-destructive">
          {generationError}
        </p>
      )}
      {blankPreviewNotice && (
        <p role="status" className="mt-2 text-sm text-brand-ink-muted">
          La version vierge est prête et affichée dans l&apos;aperçu.
          Vérifiez-la, puis cliquez de nouveau sur « Acheter le document vierge
          » pour payer.
        </p>
      )}

      {/* La personnalisation nécessite un dossier pour connaître le motif et les étapes. */}
      {document.customizable && folderId && !readyToPurchasePersonalized && (
        <button
          type="button"
          onClick={() => setCustomizationOpen(true)}
          className="btn btn-outline mt-3 min-h-12 w-full text-base"
        >
          Personnaliser ce document
        </button>
      )}

      {readyToPurchasePersonalized && personalizedDocumentId && (
        <div className="mt-3 space-y-2">
          <p role="status" className="text-sm text-brand-ink-muted">
            Votre document personnalisé est prêt et visible dans l&apos;aperçu.
          </p>
          <button
            type="button"
            onClick={() => openPayment(personalizedDocumentId, "personalized")}
            className="btn btn-primary min-h-12 w-full text-lg"
          >
            Acheter mon document personnalisé
          </button>
        </div>
      )}

      {document.customizable && !folderId && (
        <p role="status" className="mt-3 text-sm text-brand-ink-muted">
          Ouvrez ce document depuis votre dossier pour le personnaliser avec les
          informations de votre démarche.
        </p>
      )}

      <PurchaseForm
        open={open}
        setOpen={setOpen}
        document={document}
        personalizedDocumentId={personalizedDocumentId}
        purchaseKind={purchaseKind}
      />

      {/* Le formulaire reçoit les identifiants du document et du dossier, pas le contexte administratif lui-même. */}
      <PersonalizationForm
        docId={document.id}
        folderId={folderId ?? ""}
        onComplete={(id) => {
          setPersonalizedDocumentId(id);
          setReadyToPurchasePersonalized(true);
          preview?.setPreviewSrc(
            `/api/personalized-document/${encodeURIComponent(id)}#toolbar=0&navpanes=0&view=FitH`,
          );
          setIsBlankPreviewCurrent(false);
          setBlankPreviewNotice(false);
          setCustomizationOpen(false);
        }}
        requiresFiliation={/casier judiciaire/i.test(document.name)}
        customizationOpen={customizationOpen}
        setCustomizationOpen={setCustomizationOpen}
      />
    </>
  );
}
