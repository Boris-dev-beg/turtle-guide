"use client";

import { useState } from "react";
import Link from "next/link";
import PurchaseForm from "./forms/PurchaseForm";
import PersonalizationForm from "./forms/PersonalizationForm";

export function DocumentCTAs({
  document,
  folderId,
  purchaseId,
  isAuthenticated,
  alreadyPurchased,
}: {
  document: { id: string; name: string; price: number; customizable?: boolean };
  folderId: string | null;
  purchaseId: string | null;
  isAuthenticated: boolean;
  alreadyPurchased: boolean;
}) {
  const [customizationOpen, setCustomizationOpen] = useState(false);
  const [open, setOpen] = useState(false);
  const [personalizedDocumentId, setPersonalizedDocumentId] = useState<
    string | undefined
  >();
  const [readyToPurchasePersonalized, setReadyToPurchasePersonalized] =
    useState(false);
  const [isGeneratingEmptyPersonalization, setIsGeneratingEmptyPersonalization] =
    useState(false);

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

  const openPayment = (personalizedDocumentId?: string) => {
    setPersonalizedDocumentId(personalizedDocumentId);
    setOpen(true);
  };

  /**
   * Lorsque le document est personnalisable, on génère d'abord une version
   * avec les champs vides (espaces) avant d'ouvrir le formulaire de paiement.
   * Sinon, on achète le document tel quel.
   */
  const handleBuyDocument = async () => {
    if (document.customizable && folderId) {
      setIsGeneratingEmptyPersonalization(true);
      try {
        const res = await fetch("/api/generate-pdf", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            docId: document.id,
            folderId,
            data: {
              firstName: " ",
              lastName: " ",
              birthDate: "",
              birthPlace: " ",
              fatherName: " ",
              motherName: " ",
            },
          }),
        });
        if (!res.ok) {
          // Échec (ex: casier judiciaire, dossier sans process) : achat tel quel.
          openPayment();
          return;
        }
        const result = await res.json();
        openPayment(result.personalizedDocumentId);
      } catch {
        openPayment();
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
          : "Acheter ce document"}
      </button>

      {/* La personnalisation nécessite un dossier pour connaître le motif et les étapes. */}
      {document.customizable && folderId && (
        <button
          type="button"
          onClick={() => setCustomizationOpen(true)}
          className="btn btn-outline mt-3 min-h-12 w-full text-base"
        >
          Personnaliser ce document
        </button>
      )}

      {readyToPurchasePersonalized && personalizedDocumentId && (
        <button
          type="button"
          onClick={() => openPayment(personalizedDocumentId)}
          className="btn btn-primary mt-3 min-h-12 w-full text-lg"
        >
          Acheter le document personnalis&eacute;
        </button>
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
      />

      {/* Le formulaire reçoit les identifiants du document et du dossier, pas le contexte administratif lui-même. */}
      <PersonalizationForm
        docId={document.id}
        folderId={folderId ?? ""}
        onComplete={(id) => {
          setPersonalizedDocumentId(id);
          setReadyToPurchasePersonalized(true);
          setCustomizationOpen(false);
        }}
        requiresFiliation={/casier judiciaire/i.test(document.name)}
        customizationOpen={customizationOpen}
        setCustomizationOpen={setCustomizationOpen}
      />
    </>
  );
}
