import { notFound } from "next/navigation";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { DocumentCTAs } from "./_components/DocumentCTAs";
import { getSession } from "@/lib/session";
import { findPurchase, getUserDocumentVersions } from "@/lib/documents";
import { formatPrice } from "./_components/Constantes/Globalconsts";
import { DocumentPreviewProvider } from "./_components/DocumentPreviewContext";
import { DocumentPreview } from "./_components/DocumentPreview";

export default async function DocumentPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ from?: string; payment?: string; folderId?: string }>;
}) {
  const { id } = await params;
  const { from, payment, folderId: folderIdParam } = await searchParams;
  // ? Le fallback permet de garder les anciens liens qui ne contiennent que `from=/folders/:id`.
  const folderId =
    folderIdParam ?? from?.match(/^\/folders\/([^/]+)/)?.[1] ?? null;

  const doc = await prisma.document.findUnique({ where: { id } });
  if (!doc) notFound();

  const session = await getSession();
  const [purchase, versions] = session
    ? await Promise.all([
        findPurchase(session.user.id, doc.id),
        getUserDocumentVersions(session.user.id, doc.id),
      ])
    : [
        null,
        {
          latestPreviewId: null,
          latestCustomizationId: null,
          latestBlankId: null,
        },
      ];
  const alreadyPurchased = Boolean(purchase);

  const backHref =
    from?.startsWith("/") && !from.startsWith("//") ? from : "/folders";

  // Les visiteurs voient le modèle avant achat; après achat, l'aperçu passe par la route qui vérifie la commande.
  const previewSrc = purchase
    ? `/api/purchased-document/${encodeURIComponent(purchase.id)}#toolbar=0&navpanes=0&view=FitH`
    : versions.latestPreviewId
      ? `/api/personalized-document/${encodeURIComponent(versions.latestPreviewId)}#toolbar=0&navpanes=0&view=FitH`
      : `/api/document-preview/${encodeURIComponent(doc.id)}#toolbar=0&navpanes=0&view=FitH`;

  return (
    <main className="mx-auto max-w-6xl px-4 py-6">
      <Link
        href={backHref}
        className="text-lg font-medium text-brand-green underline"
      >
        Retour à mon dossier
      </Link>

      {payment === "cancelled" && (
        <p role="status" className="turtle-alert-info mt-4 text-lg">
          Le paiement a été annulé. Vous pouvez réessayer quand vous le
          souhaitez.
        </p>
      )}
      {payment === "success" && (
        <p role="status" className="turtle-alert-info mt-4 text-lg">
          Paiement reçu. La confirmation sécurisée est en cours; actualisez
          cette page dans quelques instants.
        </p>
      )}
      {payment === "kpay_pending" && (
        <p role="status" className="turtle-alert-info mt-4 text-lg">
          Retour KPay reçu. Le document sera indiqué comme acheté après
          confirmation du paiement par KPay.
        </p>
      )}

      <DocumentPreviewProvider initialSrc={previewSrc}>
      <div className="mt-4 grid gap-6 lg:grid-cols-[1fr_320px]">
        <aside className="order-first lg:order-last">
          <div className="rounded-lg border border-border bg-card p-4 lg:sticky lg:top-24">
            <p className="text-lg font-semibold text-brand-ink">{doc.name}</p>
            <p className="mt-3 text-2xl font-semibold text-brand-ink">
              {formatPrice(Number(doc.price))}
            </p>

            <DocumentCTAs
              document={{
                id: doc.id,
                name: doc.name,
                price: Number(doc.price),
                customizable: doc.customizable,
              }}
              folderId={folderId}
              purchaseId={purchase?.id ?? null}
              isAuthenticated={!!session}
              alreadyPurchased={alreadyPurchased}
              initialPersonalizedDocumentId={versions.latestCustomizationId}
              initialBlankDocumentId={versions.latestBlankId}
              initialBlankDocumentIsPreviewed={
                !purchase && versions.latestBlankId === versions.latestPreviewId
              }
            />

            {doc.legalWarning && (
              <p className="mt-3 text-sm leading-5 text-brand-ink-muted">
                {doc.legalWarning}
              </p>
            )}
          </div>
        </aside>

        <DocumentPreview documentName={doc.name} />
      </div>
      </DocumentPreviewProvider>
    </main>
  );
}
