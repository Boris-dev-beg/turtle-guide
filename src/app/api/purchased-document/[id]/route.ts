import { getSession } from "@/lib/session";
import { documentServices } from "@/services/documents.service";
import { NextRequest, NextResponse } from "next/server";
import { signImageKitUrl } from "@/lib/storage/imagekit";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const session = await getSession();
  if (!session?.user) {
    return NextResponse.json({ error: "Connexion requise." }, { status: 401 });
  }
  const { id } = await context.params;
  const purchase = await documentServices.getPurchasedDocumentByPurchaseId(
    id,
    session.user.id,
  );

  if (!purchase) {
    return NextResponse.json(
      { error: "Ce document n'a pas été acheté." },
      { status: 403 },
    );
  }

  const fileUrl =
    purchase.personalizedDocument?.imageKitUrl ?? purchase.document.contentUrl;
  if (!fileUrl) {
    return NextResponse.json(
      { error: "Fichier introuvable." },
      { status: 404 },
    );
  }

  const sourceUrl = fileUrl.startsWith("/")
    ? new URL(fileUrl, request.nextUrl.origin)
    : new URL(fileUrl);
  if (
    sourceUrl.protocol !== "https:" &&
    sourceUrl.origin !== request.nextUrl.origin
  ) {
    return NextResponse.json(
      { error: "Source de fichier invalide." },
      { status: 400 },
    );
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

  const safeName =
    purchase.document.name
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-zA-Z0-9_-]+/g, "-")
      .replace(/^-|-$/g, "") || "document";
  const isDownload = request.nextUrl.searchParams.get("download") === "1";

  return new Response(upstream.body, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `${isDownload ? "attachment" : "inline"}; filename="${safeName}.pdf"`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
