import { AdminTransactionData } from "../../types/types";
import { Card } from "@/components/ui/card";

const statusPresentation = {
  INITIATED: { label: "Initiée", style: "bg-slate-100 text-slate-800" },
  PENDING: { label: "En attente", style: "bg-amber-100 text-amber-900" },
  SUCCESS: { label: "Réussie", style: "bg-emerald-100 text-emerald-900" },
  FAILED: { label: "Échouée", style: "bg-rose-100 text-rose-900" },
} as const;

function formatAmount(amount: number) {
  return `${new Intl.NumberFormat("fr-FR").format(amount)} FCFA`;
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("fr-FR", {
    dateStyle: "medium",
  }).format(new Date(value));
}

function formatTime(value: string) {
  return new Intl.DateTimeFormat("fr-FR", {
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
}

export default function TransactionsOverview({ data }: { data: AdminTransactionData }) {
  const metrics = [
    { label: "Transactions", value: new Intl.NumberFormat("fr-FR").format(data.totals.count) },
    { label: "Montant cumulé", value: formatAmount(data.totals.amount) },
    { label: "Réussies", value: new Intl.NumberFormat("fr-FR").format(data.totals.successCount) },
    { label: "En attente", value: new Intl.NumberFormat("fr-FR").format(data.totals.pendingCount) },
    { label: "Échouées", value: new Intl.NumberFormat("fr-FR").format(data.totals.failedCount) },
  ];

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        {metrics.map((metric) => (
          <Card key={metric.label} className="gap-2 rounded-md p-4 shadow-none ring-border">
            <p className="text-sm text-brand-ink-muted">{metric.label}</p>
            <p className="font-display text-2xl font-semibold text-brand-ink">{metric.value}</p>
          </Card>
        ))}
      </div>

      <div className="overflow-x-auto rounded-md border border-border bg-card">
        {data.rows.length === 0 ? (
          <p className="px-5 py-12 text-center text-brand-ink-muted">Aucune transaction enregistrée.</p>
        ) : (
          <table className="w-full min-w-220 text-left text-sm">
            <thead className="border-b border-border bg-muted/40 text-xs uppercase tracking-wide text-brand-ink-muted">
              <tr>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Référence</th>
                <th className="px-4 py-3">Type / objet</th>
                <th className="px-4 py-3">Client</th>
                <th className="px-4 py-3">Montant</th>
                <th className="px-4 py-3">Paiement</th>
                <th className="px-4 py-3">Statut</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {data.rows.map((transaction) => {
                const status = statusPresentation[transaction.status];
                return (
                  <tr key={transaction.id}>
                    <td className="whitespace-nowrap px-4 py-3 text-brand-ink-muted">
                      <time dateTime={transaction.date} className="block">{formatDate(transaction.date)}</time>
                      <span className="mt-0.5 block text-xs">{formatTime(transaction.date)}</span>
                    </td>
                    <td className="max-w-36 px-4 py-3 font-mono text-xs leading-4 text-brand-ink">
                      <span className="line-clamp-2 block break-all" title={transaction.reference}>
                        {transaction.reference}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span className="block font-medium text-brand-ink">{transaction.kind}</span>
                      <span className="text-brand-ink-muted">{transaction.description}</span>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-brand-ink-muted">{transaction.customer}</td>
                    <td className="whitespace-nowrap px-4 py-3 font-semibold text-brand-ink">{formatAmount(transaction.amount)}</td>
                    <td className="whitespace-nowrap px-4 py-3 text-brand-ink-muted">{transaction.paymentMethod ?? "Non renseigné"}</td>
                    <td className="px-4 py-3">
                      <span className={`whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium ${status.style}`}>{status.label}</span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
