"use client";

import { ExternalLink } from "lucide-react";
import { useDocumentPreview } from "./DocumentPreviewContext";

export function DocumentPreview({ documentName }: { documentName: string }) {
  const preview = useDocumentPreview();
  if (!preview) throw new Error("DocumentPreviewProvider is missing.");
  const { previewSrc } = preview;
  return (
    <section aria-label={`Aperçu de ${documentName}`}>
      <iframe
        src={previewSrc}
        title={`Aperçu du document : ${documentName}`}
        className="hidden h-[80vh] w-full rounded-lg border border-border bg-card md:block"
      />
      <div className="rounded-lg border border-border bg-card p-4 md:hidden">
        <p className="text-lg text-brand-ink">
          Consultez l&apos;aperçu du modèle avant de poursuivre.
        </p>
        <a
          href={previewSrc}
          target="_blank"
          rel="noopener noreferrer"
          className="btn btn-outline mt-3 min-h-12 w-full text-lg"
        >
          <ExternalLink className="size-4" />
          Ouvrir l&apos;aperçu PDF
        </a>
      </div>
    </section>
  );
}
