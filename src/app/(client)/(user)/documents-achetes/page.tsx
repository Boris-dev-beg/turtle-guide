import Link from "next/link";
import { Download, FileText, ArrowLeft } from "lucide-react";
import {
  confirmStripePurchaseFromReturn,
  getPurchasedDocuments,
} from "@/lib/documents";
import { getSession } from "@/lib/session";
import { PurchasedDocumentsRefresh } from "./PurchasedDocumentsRefresh";

/** Formate un montant XAF sans décimales pour la liste des achats confirmés. */
function formatPurchaseAmount(amount: number) {
  return `${new Intl.NumberFormat("fr-FR").format(amount)} FCFA`;
}

/** Formate la date d'achat selon la locale française. */
function formatPurchaseDate(date: Date) {
  return new Intl.DateTimeFormat("fr-FR", {
    dateStyle: "medium",
  }).format(date);
}

/** Affiche les achats dont le paiement est confirmé et fournit leur téléchargement sécurisé. */
export default async function PurchasedDocumentsPage({
  searchParams,
}: {
  searchParams: Promise<{ session_id?: string; payment?: string }>;
}) {
  const { session_id: stripeSessionId, payment } = await searchParams;
  const session = await getSession();
  if (stripeSessionId && session?.user) {
    await confirmStripePurchaseFromReturn(stripeSessionId, session.user.id);
  }
  const purchases = await getPurchasedDocuments();
  const hasPendingPurchases = purchases.some(
    (purchase) =>
      purchase.paymentStatus === "PENDING" ||
      purchase.paymentStatus === "INITIATED",
  );
  const hasFailedPurchases = purchases.some(
    (purchase) => purchase.paymentStatus === "FAILED",
  );

  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6">
      <Link
        href="/profile"
        className="inline-flex min-h-11 items-center gap-2 text-sm font-medium text-brand-green hover:text-brand-green-dark"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        Mon profil
      </Link>

      <header className="mt-5 border-b border-border pb-5">
        <h1 className="font-display text-3xl font-semibold text-brand-ink">
          Mes documents achetés
        </h1>
        <p className="mt-2 text-base text-brand-ink-muted">
          Retrouvez et téléchargez les documents dont le paiement a été
          confirmé.
        </p>
      </header>

      {payment === "pending" && (
        <p role="status" className="turtle-alert-info mt-5 text-sm">
          KPay traite votre paiement. La liste se mettra à jour dès sa
          confirmation.
        </p>
      )}
      {hasPendingPurchases && (
        <>
          <PurchasedDocumentsRefresh pending />
          <p role="status" className="turtle-alert-info mt-5 text-sm">
            Un paiement est en attente de confirmation. Cette page se met à jour
            automatiquement ; le téléchargement sera disponible après
            confirmation.
          </p>
        </>
      )}
      {hasFailedPurchases && (
        <p role="status" className="turtle-alert-info mt-5 text-sm">
          Certains paiements n&apos;ont pas été confirmés. Vous pouvez réessayer
          depuis la page du document concerné.
        </p>
      )}

      {purchases.length === 0 ? (
        <div className="mt-6 rounded-sm border border-border bg-card px-5 py-12 text-center">
          <FileText
            className="mx-auto size-8 text-brand-ink-muted"
            aria-hidden="true"
          />
          <h2 className="mt-3 font-display text-xl font-semibold text-brand-ink">
            Aucun document acheté
          </h2>
          <p className="mt-2 text-sm text-brand-ink-muted">
            Les documents apparaîtront ici après confirmation du paiement.
          </p>
          <Link href="/folders" className="btn btn-primary mt-5 min-h-11">
            Parcourir mes dossiers
          </Link>
        </div>
      ) : (
        <ul className="mt-5 divide-y divide-border border-y border-border">
          {purchases.map((purchase) => (
            <li key={purchase.id} className="py-4 sm:py-5">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex min-w-0 items-start gap-3">
                  <span className="mt-0.5 flex size-10 shrink-0 items-center justify-center rounded-sm bg-brand-green-soft text-brand-green-dark">
                    <FileText className="size-5" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <h2 className="truncate text-base font-semibold text-brand-ink">
                      {purchase.document.name}
                    </h2>
                    <p className="mt-1 text-sm text-brand-ink-muted">
                      {purchase.paymentStatus === "SUCCESS"
                        ? `Acheté le ${formatPurchaseDate(purchase.purchaseDate)}${purchase.personalizedDocument ? " · Version personnalisée" : ""}`
                        : purchase.paymentStatus === "FAILED"
                          ? "Paiement non confirmé"
                          : "Paiement en attente de confirmation"}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-4 sm:justify-end">
                  <span className="text-sm font-semibold tabular-nums text-brand-ink">
                    {formatPurchaseAmount(Number(purchase.amount))}
                  </span>
                  {purchase.paymentStatus === "SUCCESS" ? (
                    <a
                      href={`/api/purchased-document/${encodeURIComponent(purchase.id)}?download=1`}
                      aria-label={`Télécharger ${purchase.document.name}`}
                      title="Télécharger le document"
                      className="inline-flex size-11 shrink-0 items-center justify-center rounded-sm border border-border bg-card text-brand-green transition-colors hover:bg-brand-green-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                    >
                      <Download className="size-5" aria-hidden="true" />
                    </a>
                  ) : purchase.paymentStatus === "FAILED" ? (
                    <Link
                      href={`/documents/${encodeURIComponent(purchase.document.id)}?from=%2Fdocuments-achetes`}
                      className="text-sm font-medium text-brand-green underline"
                    >
                      Réessayer
                    </Link>
                  ) : (
                    <span className="text-xs text-brand-ink-muted">
                      Confirmation en cours
                    </span>
                  )}
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
