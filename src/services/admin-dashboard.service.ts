import {
  AdminActivityLogItem,
  AdminDashboardData,
  AdminTransactionData,
  DashboardActivity,
  DashboardPeriod,
} from "@/app/admin/types/types";
import { prisma } from "@/lib/prisma";

/** Retourne minuit UTC pour agréger les événements sur des journées cohérentes entre serveurs. */
function utcStartOfDay(date: Date) {
  return new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()),
  );
}

/** Décale une date d'un nombre entier de jours sans dépendre du fuseau horaire du serveur. */
function addUtcDays(date: Date, days: number) {
  return new Date(date.getTime() + days * 24 * 60 * 60 * 1000);
}

/** Calcule l'évolution relative de la période sélectionnée par rapport à la période précédente. */
function calculateChange(current: number, previous: number) {
  if (previous === 0) return current === 0 ? 0 : 100;
  return Math.round(((current - previous) / previous) * 100);
}

/** Produit les indicateurs, tendances et listes agrégées du tableau de bord sans charger de données personnelles. */
export async function getAdminDashboardData(
  period: DashboardPeriod,
  referenceDate = new Date(),
): Promise<AdminDashboardData> {
  const today = utcStartOfDay(referenceDate);
  const periodStart = addUtcDays(today, -(period - 1));
  const previousPeriodStart = addUtcDays(periodStart, -period);
  const previousPeriodEnd = periodStart;
  const currentPeriodEnd = new Date(referenceDate);

  const currentDateFilter = { gte: periodStart, lt: currentPeriodEnd };
  const previousDateFilter = {
    gte: previousPeriodStart,
    lt: previousPeriodEnd,
  };
  const successfulPurchaseFilter = {
    transactions: { some: { status: "SUCCESS" as const } },
  };

  const [
    totalUsers,
    currentUsers,
    previousUsers,
    totalFolders,
    currentFolders,
    previousFolders,
    totalPurchases,
    currentPurchases,
    previousPurchases,
    totalFraudAlerts,
    currentFraudAlerts,
    previousFraudAlerts,
    periodUsers,
    periodFolders,
    procedureGroups,
    cityGroups,
    latestFolders,
    latestFraudAlerts,
    latestPurchases,
  ] = await Promise.all([
    prisma.user.count(),
    prisma.user.count({ where: { createdAt: currentDateFilter } }),
    prisma.user.count({ where: { createdAt: previousDateFilter } }),
    prisma.folder.count(),
    prisma.folder.count({ where: { createdAt: currentDateFilter } }),
    prisma.folder.count({ where: { createdAt: previousDateFilter } }),
    prisma.documentPurchase.count({ where: successfulPurchaseFilter }),
    prisma.documentPurchase.count({
      where: {
        ...successfulPurchaseFilter,
        purchaseDate: currentDateFilter,
      },
    }),
    prisma.documentPurchase.count({
      where: {
        ...successfulPurchaseFilter,
        purchaseDate: previousDateFilter,
      },
    }),
    prisma.fraudAlert.count(),
    prisma.fraudAlert.count({ where: { publicationDate: currentDateFilter } }),
    prisma.fraudAlert.count({ where: { publicationDate: previousDateFilter } }),
    prisma.user.findMany({
      where: { createdAt: currentDateFilter },
      select: { createdAt: true },
    }),
    prisma.folder.findMany({
      where: { createdAt: currentDateFilter },
      select: { createdAt: true },
    }),
    prisma.folder.groupBy({
      by: ["procedureId"],
      where: { createdAt: currentDateFilter },
      _count: { _all: true },
      orderBy: { _count: { procedureId: "desc" } },
      take: 5,
    }),
    prisma.folder.groupBy({
      by: ["locationId"],
      where: { createdAt: currentDateFilter, locationId: { not: null } },
      _count: { _all: true },
      orderBy: { _count: { locationId: "desc" } },
      take: 5,
    }),
    prisma.folder.findMany({
      orderBy: { createdAt: "desc" },
      take: 4,
      select: {
        id: true,
        createdAt: true,
        procedure: { select: { title: true } },
      },
    }),
    prisma.fraudAlert.findMany({
      orderBy: { publicationDate: "desc" },
      take: 4,
      select: {
        id: true,
        title: true,
        publicationDate: true,
        step: { select: { title: true } },
      },
    }),
    prisma.documentPurchase.findMany({
      where: successfulPurchaseFilter,
      orderBy: { purchaseDate: "desc" },
      take: 4,
      select: {
        id: true,
        purchaseDate: true,
        document: { select: { name: true } },
      },
    }),
  ]);

  const [locations, procedures] = await Promise.all([
    prisma.location.findMany({
      where: {
        id: {
          in: cityGroups
            .map((group) => group.locationId)
            .filter((id): id is string => id !== null),
        },
      },
      select: { id: true, city: true },
    }),
    prisma.procedure.findMany({
      where: { id: { in: procedureGroups.map((group) => group.procedureId) } },
      select: { id: true, title: true },
    }),
  ]);

  const procedureNameById = new Map(
    procedures.map((procedure) => [procedure.id, procedure.title]),
  );
  const locationNameById = new Map(
    locations.map((location) => [location.id, location.city]),
  );
  const topProcedures = procedureGroups.map((group) => ({
    label: procedureNameById.get(group.procedureId) ?? "Démarche inconnue",
    count: group._count._all,
  }));
  const topCities = cityGroups.map((group) => ({
    label: group.locationId
      ? locationNameById.get(group.locationId) || "Ville non renseignée"
      : "Ville non renseignée",
    count: group._count._all,
  }));

  const usersByDay = new Map<string, number>();
  for (const user of periodUsers) {
    const dateKey = user.createdAt.toISOString().slice(0, 10);
    usersByDay.set(dateKey, (usersByDay.get(dateKey) ?? 0) + 1);
  }

  const foldersByDay = new Map<string, number>();
  for (const folder of periodFolders) {
    const dateKey = folder.createdAt.toISOString().slice(0, 10);
    foldersByDay.set(dateKey, (foldersByDay.get(dateKey) ?? 0) + 1);
  }

  const activity = Array.from({ length: period }, (_, index) => {
    const date = addUtcDays(periodStart, index);
    const dateKey = date.toISOString().slice(0, 10);
    return {
      date: dateKey,
      label: new Intl.DateTimeFormat("fr-FR", {
        day: "numeric",
        month: "short",
        timeZone: "UTC",
      }).format(date),
      users: usersByDay.get(dateKey) ?? 0,
      folders: foldersByDay.get(dateKey) ?? 0,
    };
  });

  const recentActivity: DashboardActivity[] = [
    ...latestFolders.map((folder) => ({
      id: `folder-${folder.id}`,
      kind: "folder" as const,
      title: "Nouveau dossier créé",
      detail: folder.procedure.title,
      occurredAt: folder.createdAt.toISOString(),
    })),
    ...latestFraudAlerts.map((alert) => ({
      id: `fraud-${alert.id}`,
      kind: "fraud" as const,
      title: "Signalement de fraude reçu",
      detail: `${alert.title} · ${alert.step.title}`,
      occurredAt: alert.publicationDate.toISOString(),
    })),
    ...latestPurchases.map((purchase) => ({
      id: `purchase-${purchase.id}`,
      kind: "purchase" as const,
      title: "Document acheté",
      detail: purchase.document.name,
      occurredAt: purchase.purchaseDate.toISOString(),
    })),
  ]
    .sort(
      (first, second) =>
        new Date(second.occurredAt).getTime() -
        new Date(first.occurredAt).getTime(),
    )
    .slice(0, 6);

  return {
    metrics: [
      {
        key: "users",
        label: "Utilisateurs inscrits",
        value: totalUsers,
        periodChange: calculateChange(currentUsers, previousUsers),
        previousPeriodValue: previousUsers,
      },
      {
        key: "folders",
        label: "Dossiers créés",
        value: totalFolders,
        periodChange: calculateChange(currentFolders, previousFolders),
        previousPeriodValue: previousFolders,
      },
      {
        key: "purchases",
        label: "Documents achetés",
        value: totalPurchases,
        periodChange: calculateChange(currentPurchases, previousPurchases),
        previousPeriodValue: previousPurchases,
      },
      {
        key: "fraud",
        label: "Alertes de fraude",
        value: totalFraudAlerts,
        periodChange: calculateChange(currentFraudAlerts, previousFraudAlerts),
        previousPeriodValue: previousFraudAlerts,
      },
    ],
    activity,
    topProcedures,
    topCities,
    recentActivity,
  };
}

/** Combine les événements de la plateforme avec les actions enregistrées dans le journal d'audit admin. */
export async function getAdminActivityLog(): Promise<AdminActivityLogItem[]> {
  const [audit, folders, alerts, purchases] = await Promise.all([
    prisma.adminContentActivity.findMany({
      orderBy: { occurredAt: "desc" },
      take: 100,
      select: {
        id: true,
        action: true,
        entityType: true,
        entityName: true,
        summary: true,
        actorName: true,
        occurredAt: true,
      },
    }),
    prisma.folder.findMany({
      orderBy: { createdAt: "desc" },
      take: 100,
      select: {
        id: true,
        createdAt: true,
        user: { select: { name: true } },
        procedure: { select: { title: true } },
      },
    }),
    prisma.fraudAlert.findMany({
      orderBy: { publicationDate: "desc" },
      take: 100,
      select: {
        id: true,
        title: true,
        publicationDate: true,
        step: { select: { title: true } },
      },
    }),
    prisma.documentPurchase.findMany({
      where: { transactions: { some: { status: "SUCCESS" } } },
      orderBy: { purchaseDate: "desc" },
      take: 100,
      select: {
        id: true,
        purchaseDate: true,
        user: { select: { name: true } },
        document: { select: { name: true } },
      },
    }),
  ]);

  const actionLabels = {
    CREATE: "Ajout",
    UPDATE: "Modification",
    DELETE: "Suppression",
    MODERATE: "Modération",
  } as const;
  const contentTypeLabels: Record<string, string> = {
    category: "Catégorie",
    procedure: "Procédure",
    process: "Démarche",
    step: "Étape",
    question: "Question",
    answerOption: "Option de réponse",
    document: "Document",
    fraud_alert: "Signalement",
    user_account: "Compte utilisateur",
  };

  return [
    ...audit.map((entry) => ({
      id: `admin-${entry.id}`,
      kind: "admin" as const,
      title:
        entry.entityType === "user_identifier"
          ? "Consultation · Identifiant utilisateur"
          : `${actionLabels[entry.action]} · ${contentTypeLabels[entry.entityType] ?? entry.entityType}`,
      detail: `${entry.entityName}${entry.summary ? ` · ${entry.summary}` : ""}`,
      actor: entry.actorName,
      occurredAt: entry.occurredAt.toISOString(),
    })),
    ...folders.map((folder) => ({
      id: `folder-${folder.id}`,
      kind: "folder" as const,
      title: "Dossier créé",
      detail: folder.procedure.title,
      actor: folder.user.name,
      occurredAt: folder.createdAt.toISOString(),
    })),
    ...alerts.map((alert) => ({
      id: `fraud-${alert.id}`,
      kind: "fraud" as const,
      title: "Signalement reçu",
      detail: `${alert.title} · Étape : ${alert.step.title}`,
      actor: "Utilisateur",
      occurredAt: alert.publicationDate.toISOString(),
    })),
    ...purchases.map((purchase) => ({
      id: `purchase-${purchase.id}`,
      kind: "purchase" as const,
      title: "Achat confirmé",
      detail: purchase.document.name,
      actor: purchase.user.name,
      occurredAt: purchase.purchaseDate.toISOString(),
    })),
  ]
    .sort((first, second) => second.occurredAt.localeCompare(first.occurredAt))
    .slice(0, 200);
}

/** Retourne les transactions et les totaux par état pour l'onglet statistique dédié. */
export async function getAdminTransactionData(): Promise<AdminTransactionData> {
  const [transactions, grouped] = await Promise.all([
    prisma.transaction.findMany({
      orderBy: { date: "desc" },
      take: 200,
      select: {
        id: true,
        reference: true,
        amount: true,
        paymentMethod: true,
        status: true,
        date: true,
        documentPurchase: {
          select: {
            user: { select: { name: true } },
            document: { select: { name: true } },
          },
        },
        donation: { select: { user: { select: { name: true } } } },
      },
    }),
    prisma.transaction.groupBy({
      by: ["status"],
      _count: { _all: true },
      _sum: { amount: true },
    }),
  ]);

  const byStatus = new Map(grouped.map((row) => [row.status, row]));
  const totalAmount = grouped.reduce(
    (sum, row) => sum + Number(row._sum.amount ?? 0),
    0,
  );

  return {
    rows: transactions.map((transaction) => {
      const purchase = transaction.documentPurchase;
      const donation = transaction.donation;
      return {
        id: transaction.id,
        reference: transaction.reference,
        amount: Number(transaction.amount),
        paymentMethod: transaction.paymentMethod,
        status: transaction.status,
        date: transaction.date.toISOString(),
        kind: purchase ? ("Achat de document" as const) : ("Don" as const),
        description: purchase?.document.name ?? "Don à TurtleGuide",
        customer:
          purchase?.user.name ?? donation?.user?.name ?? "Utilisateur anonyme",
      };
    }),
    totals: {
      count: grouped.reduce((sum, row) => sum + row._count._all, 0),
      amount: totalAmount,
      successCount: byStatus.get("SUCCESS")?._count._all ?? 0,
      pendingCount:
        (byStatus.get("INITIATED")?._count._all ?? 0) +
        (byStatus.get("PENDING")?._count._all ?? 0),
      failedCount: byStatus.get("FAILED")?._count._all ?? 0,
    },
  };
}
