import { getSession } from "@/lib/session";
import { documentServices } from "@/services/documents.service";
import { NextRequest, NextResponse } from "next/server";

/** Sert l'aperçu d'une version personnalisée à son propriétaire, même avant achat. */
export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const session = await getSession();
  if (!session?.user) {
    return NextResponse.json({ error: "Connexion requise." }, { status: 401 });
  }

  const { id } = await context.params;
  const personalizedDocument =
    await documentServices.getPersonalizedDocumentForPreview(
      id,
      session.user.id,
    );
  if (!personalizedDocument) {
    return NextResponse.json({ error: "Document introuvable." }, { status: 404 });
  }

  let sourceUrl: URL;
  try {
    sourceUrl = new URL(personalizedDocument.imageKitUrl);
  } catch {
    return NextResponse.json({ error: "Source de fichier invalide." }, { status: 400 });
  }
  if (sourceUrl.protocol !== "https:") {
    return NextResponse.json({ error: "Source de fichier invalide." }, { status: 400 });
  }

  const upstream = await fetch(sourceUrl, { cache: "no-store" });
  if (!upstream.ok) {
    return NextResponse.json(
      { error: "Le fichier est temporairement indisponible." },
      { status: 502 },
    );
  }

  const safeName =
    personalizedDocument.document.name
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-zA-Z0-9_-]+/g, "-")
      .replace(/^-|-$/g, "") || "document";

  return new Response(upstream.body, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="${safeName}-personnalise.pdf"`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
