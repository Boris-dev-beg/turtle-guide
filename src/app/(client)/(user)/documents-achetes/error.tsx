"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";

/** Présente une erreur de chargement distincte de la liste vide et permet de relancer la requête serveur. */
export default function PurchasedDocumentsError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Échec du chargement des documents achetés.", error);
  }, [error]);

  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6">
      <section role="alert" className="rounded-sm border border-brand-danger/30 bg-card p-6">
        <h1 className="font-display text-2xl font-semibold text-brand-ink">
          Documents temporairement indisponibles
        </h1>
        <p className="mt-2 text-sm text-brand-ink-muted">
          Votre bibliothèque n&apos;a pas pu être chargée. Réessayez dans un instant.
        </p>
        <Button type="button" onClick={reset} className="btn btn-primary mt-4 min-h-11">
          Réessayer
        </Button>
      </section>
    </main>
  );
}
