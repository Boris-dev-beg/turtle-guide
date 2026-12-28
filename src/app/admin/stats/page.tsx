import Link from "next/link";
import { CalendarClock, CreditCard, LayoutDashboard } from "lucide-react";
import Dashboard from "../_components/Sections/Dashboard";
import SectionLayout from "../_components/shared/SectionLayout";
import { getAdminActivityLog, getAdminDashboardData, getAdminTransactionData } from "@/services/admin-dashboard.service";
import ActivityLog from "./_components/ActivityLog";
import TransactionsOverview from "./_components/TransactionsOverview";

const tabs = [
  { id: "overview", label: "Vue d’ensemble", Icon: LayoutDashboard },
  { id: "activity", label: "Activité", Icon: CalendarClock },
  { id: "transactions", label: "Transactions", Icon: CreditCard },
] as const;

type StatsTab = (typeof tabs)[number]["id"];

export default async function AdminStatsPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string; period?: string }>;
}) {
  const params = await searchParams;
  const tab: StatsTab = tabs.some((item) => item.id === params.tab)
    ? (params.tab as StatsTab)
    : "overview";
  const period = params.period === "60" ? 60 : params.period === "90" ? 90 : 30;

  const [dashboard, activity, transactions] = await Promise.all([
    tab === "overview" ? getAdminDashboardData(period) : Promise.resolve(null),
    tab === "activity" ? getAdminActivityLog() : Promise.resolve(null),
    tab === "transactions" ? getAdminTransactionData() : Promise.resolve(null),
  ]);

  const titles = {
    overview: "Vue d’ensemble des statistiques",
    activity: "Activité de la plateforme",
    transactions: "Transactions",
  } satisfies Record<StatsTab, string>;

  return (
    <SectionLayout
      title="Statistiques"
      subtitle="Suivez l’activité de la plateforme, les actions administratives et les paiements."
    >
      <nav
        aria-label="Sections des statistiques"
        className="flex flex-wrap gap-2 border-b border-border pb-3"
      >
        {tabs.map(({ id, label, Icon }) => (
          <Link
            key={id}
            href={`/admin/stats?tab=${id}`}
            aria-current={tab === id ? "page" : undefined}
            className={`inline-flex min-h-10 items-center gap-2 rounded-md px-3 text-sm font-medium transition-colors ${
              tab === id
                ? "bg-brand-green text-white"
                : "border border-border bg-card text-brand-ink-muted hover:bg-muted hover:text-brand-ink"
            }`}
          >
            <Icon className="size-4" aria-hidden="true" />
            {label}
          </Link>
        ))}
      </nav>

      <section aria-labelledby="stats-tab-title" className="space-y-4">
        <h2 id="stats-tab-title" className="font-display text-2xl font-semibold text-brand-ink">
          {titles[tab]}
        </h2>
        {tab === "overview" && dashboard && <Dashboard data={dashboard} period={period} />}
        {tab === "activity" && activity && <ActivityLog items={activity} />}
        {tab === "transactions" && transactions && (
          <TransactionsOverview data={transactions} />
        )}
      </section>
    </SectionLayout>
  );
}
