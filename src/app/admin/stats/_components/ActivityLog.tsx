import { AdminActivityLogItem } from "../../types/types";
import { CalendarClock, FileCheck2, FolderPlus, ShieldAlert, ShieldCheck } from "lucide-react";

const kinds = {
  admin: { label: "Administration", Icon: ShieldCheck, style: "bg-violet-100 text-violet-800" },
  folder: { label: "Dossier", Icon: FolderPlus, style: "bg-emerald-100 text-emerald-800" },
  purchase: { label: "Achat", Icon: FileCheck2, style: "bg-sky-100 text-sky-800" },
  fraud: { label: "Signalement", Icon: ShieldAlert, style: "bg-orange-100 text-orange-800" },
} as const;

function formatDate(value: string) {
  return new Intl.DateTimeFormat("fr-FR", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

export default function ActivityLog({ items }: { items: AdminActivityLogItem[] }) {
  if (items.length === 0) {
    return (
      <div className="rounded-md border border-border bg-card px-5 py-12 text-center">
        <CalendarClock className="mx-auto size-8 text-brand-ink-muted" aria-hidden="true" />
        <p className="mt-3 font-medium text-brand-ink">Aucune activité enregistrée.</p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto rounded-md border border-border bg-card">
      <table className="w-full min-w-180 text-left text-sm">
        <thead className="border-b border-border bg-muted/40 text-xs uppercase tracking-wide text-brand-ink-muted">
          <tr>
            <th className="px-4 py-3">Type</th>
            <th className="px-4 py-3">Activité</th>
            <th className="px-4 py-3">Détail</th>
            <th className="px-4 py-3">Acteur</th>
            <th className="px-4 py-3">Date</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {items.map((item) => {
            const presentation = kinds[item.kind];
            const Icon = presentation.Icon;
            return (
              <tr key={item.id}>
                <td className="whitespace-nowrap px-4 py-3">
                  <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${presentation.style}`}>
                    <Icon className="size-3.5" aria-hidden="true" />
                    {presentation.label}
                  </span>
                </td>
                <td className="px-4 py-3 font-medium text-brand-ink">{item.title}</td>
                <td className="max-w-96 px-4 py-3 text-brand-ink-muted">{item.detail}</td>
                <td className="whitespace-nowrap px-4 py-3 text-brand-ink-muted">{item.actor}</td>
                <td className="whitespace-nowrap px-4 py-3 text-brand-ink-muted">
                  <time dateTime={item.occurredAt}>{formatDate(item.occurredAt)}</time>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
