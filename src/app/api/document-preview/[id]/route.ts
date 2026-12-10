import { prisma } from "@/lib/prisma";
import {
  createFirstPagePreview,
  readPdfSourceLimited,
} from "@/lib/pdf-generation/preview";
import { signImageKitUrl } from "@/lib/storage/imagekit";
import { NextRequest, NextResponse } from "next/server";

const MAX_SOURCE_BYTES = 30 * 1024 * 1024;

/** Sert seulement la première page du modèle public, jamais le PDF source complet. */
export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  const document = await prisma.document.findUnique({
    where: { id },
    select: { id: true, name: true, contentUrl: true },
  });
  if (!document) {
    return NextResponse.json({ error: "Document introuvable." }, { status: 404 });
  }

  let sourceUrl: URL;
  try {
    sourceUrl = document.contentUrl.startsWith("/")
      ? new URL(document.contentUrl, request.nextUrl.origin)
      : new URL(document.contentUrl);
  } catch {
    return NextResponse.json({ error: "Source de fichier invalide." }, { status: 400 });
  }

  const isLocalDocument =
    sourceUrl.origin === request.nextUrl.origin &&
    sourceUrl.pathname.startsWith("/documents/") &&
    !sourceUrl.pathname.split("/").includes("..");
  const isImageKit =
    sourceUrl.protocol === "https:" &&
    sourceUrl.hostname.endsWith(".imagekit.io") &&
    !sourceUrl.username &&
    !sourceUrl.password;
  if (!isLocalDocument && !isImageKit) {
    return NextResponse.json(
      { error: "Le stockage du PDF doit être local ou hébergé sur ImageKit." },
      { status: 400 },
    );
  }

  try {
    const upstream = await fetch(
      isImageKit ? signImageKitUrl(sourceUrl.toString()) : sourceUrl,
      {
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(15_000),
      },
    );
    if (!upstream.ok) {
      return NextResponse.json(
        { error: "L'aperçu est temporairement indisponible." },
        { status: 502 },
      );
    }
    const source = await readPdfSourceLimited(upstream, MAX_SOURCE_BYTES);
    if (!source) {
      return NextResponse.json(
        { error: "Le PDF source dépasse la taille autorisée pour l'aperçu." },
        { status: 413 },
      );
    }
    const preview = await createFirstPagePreview(source);
    const safeName =
      document.name
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^a-zA-Z0-9_-]+/g, "-")
        .replace(/^-|-$/g, "") || "document";
    return new Response(new Uint8Array(preview), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `inline; filename="${safeName}-apercu.pdf"`,
        "Cache-Control": "public, max-age=300, stale-while-revalidate=60",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    console.error("Document preview generation failed", error);
    return NextResponse.json(
      { error: "Impossible de générer l'aperçu de ce PDF." },
      { status: 422 },
    );
  }
}
