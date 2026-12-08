import { requireSession } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { NextRequest, NextResponse } from "next/server";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const session = await requireSession();
  const { id } = await context.params;

  const purchase = await prisma.documentPurchase.findFirst({
    where: {
      documentId: id,
      userId: session.user.id,
      transactions: { some: { status: "SUCCESS" } },
    },
    include: {
      document: { select: { contentUrl: true } },
      personalizedDocument: { select: { imageKitUrl: true } },
    },
  });

  if (!purchase) {
    return NextResponse.json(
      { error: "Ce document n'a pas été acheté." },
      { status: 403 },
    );
  }

  const url =
    purchase.personalizedDocument?.imageKitUrl ?? purchase.document.contentUrl;
  if (!url) {
    return NextResponse.json(
      { error: "Fichier introuvable." },
      { status: 404 },
    );
  }

  return NextResponse.redirect(url);
}
