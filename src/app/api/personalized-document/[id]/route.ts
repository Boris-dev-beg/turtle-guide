import { getSession } from "@/lib/session";
import { documentServices } from "@/services/documents.service";
import { NextRequest, NextResponse } from "next/server";
import {
  createFirstPagePreview,
  readPdfSourceLimited,
} from "@/lib/pdf-generation/preview";
import { signImageKitUrl } from "@/lib/storage/imagekit";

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

  const upstream = await fetch(signImageKitUrl(sourceUrl.toString()), {
    cache: "no-store",
    redirect: "error",
    signal: AbortSignal.timeout(15_000),
  });
  if (!upstream.ok) {
    return NextResponse.json(
      { error: "Le fichier est temporairement indisponible." },
      { status: 502 },
    );
  }

  const source = await readPdfSourceLimited(upstream, 30 * 1024 * 1024);
  if (!source) {
    return NextResponse.json(
      { error: "Le PDF dépasse la taille autorisée pour l'aperçu." },
      { status: 413 },
    );
  }

  let preview: Buffer;
  try {
    preview = await createFirstPagePreview(source);
  } catch (error) {
    console.error("Personalized document preview generation failed", error);
    return NextResponse.json(
      { error: "Impossible de générer l'aperçu de ce PDF." },
      { status: 422 },
    );
  }

  const safeName =
    personalizedDocument.document.name
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-zA-Z0-9_-]+/g, "-")
      .replace(/^-|-$/g, "") || "document";

  return new Response(new Uint8Array(preview), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="${safeName}-apercu.pdf"`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
