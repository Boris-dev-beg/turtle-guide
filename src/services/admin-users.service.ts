import "server-only";
import { prisma } from "@/lib/prisma";
import type { AdminUsersFilters } from "@/lib/schemas/admin-users.schema";

export type AdminUserRow = {
  id: string;
  name: string;
  email: string;
  emailVerified: boolean;
  banned: boolean;
  createdAt: string;
  role: "Utilisateur" | "Administrateur";
  folderCount: number;
  successfulPurchaseCount: number;
  successfulDonationCount: number;
};

export type AdminUsersPageData = {
  users: AdminUserRow[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  filters: AdminUsersFilters;
};

/** Recherche les comptes avec une sélection minimale et des compteurs de relations payées. */
export async function getAdminUsersPageData(
  filters: AdminUsersFilters,
): Promise<AdminUsersPageData> {
  const pageSize = 25;

  const where = {
    ...(filters.search
      ? {
          OR: [
            { name: { contains: filters.search, mode: "insensitive" as const } },
            { email: { contains: filters.search, mode: "insensitive" as const } },
          ],
        }
      : {}),
    ...(filters.emailVerified === "verified"
      ? { emailVerified: true }
      : filters.emailVerified === "unverified"
        ? { emailVerified: false }
        : {}),
    ...(filters.role === "administrator"
      ? { administrator: { is: { accessLevel: "ADMIN" } } }
      : filters.role === "user"
        ? { administrator: { is: null } }
        : {}),
  };

  const total = await prisma.user.count({ where });
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const page = Math.min(filters.page, totalPages);
  const users = await prisma.user.findMany({
    where,
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    skip: (page - 1) * pageSize,
    take: pageSize,
    select: {
      id: true,
      name: true,
      email: true,
      emailVerified: true,
      banned: true,
      createdAt: true,
      administrator: { select: { accessLevel: true } },
      _count: { select: { folders: true } },
    },
  });

  const userIds = users.map((user) => user.id);
  const [purchases, donations] = await Promise.all([
    prisma.documentPurchase.groupBy({
      by: ["userId"],
      where: {
        userId: { in: userIds },
        transactions: { some: { status: "SUCCESS" } },
      },
      _count: { _all: true },
    }),
    prisma.donation.groupBy({
      by: ["userId"],
      where: {
        userId: { in: userIds },
        transaction: { some: { status: "SUCCESS" } },
      },
      _count: { _all: true },
    }),
  ]);

  const purchaseCountByUser = new Map(
    purchases.map((purchase) => [purchase.userId, purchase._count?._all ?? 0]),
  );
  const donationCountByUser = new Map(
    donations
      .filter((donation) => donation.userId !== null)
      .map((donation) => [donation.userId as string, donation._count?._all ?? 0]),
  );

  return {
    users: users.map((user) => ({
      id: user.id,
      name: user.name,
      email: user.email,
      emailVerified: user.emailVerified,
      banned: user.banned ?? false,
      createdAt: user.createdAt.toISOString(),
      role: user.administrator?.accessLevel === "ADMIN" ? "Administrateur" : "Utilisateur",
      folderCount: user._count.folders,
      successfulPurchaseCount: purchaseCountByUser.get(user.id) ?? 0,
      successfulDonationCount: donationCountByUser.get(user.id) ?? 0,
    })),
    total,
    page,
    pageSize,
    totalPages,
    filters: { ...filters, page },
  };
}

export type AdminUserDetailData = {
  name: string;
  email: string;
  emailVerified: boolean;
  banned: boolean;
  banReason: string | null;
  createdAt: string;
  role: "Utilisateur" | "Administrateur";
  folderCount: number;
  successfulPurchaseCount: number;
  successfulDonationCount: number;
  recentFolders: Array<{
    id: string;
    name: string;
    procedureTitle: string;
    status: string;
    createdAt: string;
  }>;
  recentPurchases: Array<{
    id: string;
    documentName: string;
    purchaseDate: string;
  }>;
};

/** Charge un profil admin avec des résumés récents sans réponses de dossier ni secrets de compte. */
export async function getAdminUserDetailData(userId: string): Promise<AdminUserDetailData | null> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      name: true,
      email: true,
      emailVerified: true,
      banned: true,
      banReason: true,
      createdAt: true,
      administrator: { select: { accessLevel: true } },
    },
  });
  if (!user) return null;

  const [folderCount, successfulPurchaseCount, successfulDonationCount, recentFolders, recentPurchases] =
    await Promise.all([
      prisma.folder.count({ where: { userId } }),
      prisma.documentPurchase.count({
        where: { userId, transactions: { some: { status: "SUCCESS" } } },
      }),
      prisma.donation.count({
        where: { userId, transaction: { some: { status: "SUCCESS" } } },
      }),
      prisma.folder.findMany({
        where: { userId },
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        take: 5,
        select: {
          id: true,
          name: true,
          status: true,
          createdAt: true,
          procedure: { select: { title: true } },
        },
      }),
      prisma.documentPurchase.findMany({
        where: { userId, transactions: { some: { status: "SUCCESS" } } },
        orderBy: [{ purchaseDate: "desc" }, { id: "desc" }],
        take: 5,
        select: {
          id: true,
          purchaseDate: true,
          document: { select: { name: true } },
        },
      }),
    ]);

  return {
    name: user.name,
    email: user.email,
    emailVerified: user.emailVerified,
    banned: user.banned ?? false,
    banReason: user.banReason,
    createdAt: user.createdAt.toISOString(),
    role: user.administrator?.accessLevel === "ADMIN" ? "Administrateur" : "Utilisateur",
    folderCount,
    successfulPurchaseCount,
    successfulDonationCount,
    recentFolders: recentFolders.map((folder) => ({
      id: folder.id,
      name: folder.name,
      procedureTitle: folder.procedure.title,
      status: folder.status,
      createdAt: folder.createdAt.toISOString(),
    })),
    recentPurchases: recentPurchases.map((purchase) => ({
      id: purchase.id,
      documentName: purchase.document.name,
      purchaseDate: purchase.purchaseDate.toISOString(),
    })),
  };
}

/** Suspend ou réactive un compte et journalise l'action dans la même transaction. */
export async function setAdminUserSuspendedState(input: {
  targetUserId: string;
  actor: { id: string; name: string };
  suspended: boolean;
  reason?: string;
}) {
  return prisma.$transaction(async (transaction) => {
    const target = await transaction.user.findUnique({
      where: { id: input.targetUserId },
      select: { id: true, name: true, banned: true, administrator: { select: { id: true } } },
    });
    if (!target) return { ok: false as const, code: "NOT_FOUND" as const };
    if (target.id === input.actor.id) return { ok: false as const, code: "SELF_ACTION" as const };
    if (target.administrator) return { ok: false as const, code: "ADMIN_ACCOUNT" as const };
    if ((target.banned ?? false) === input.suspended) {
      return { ok: false as const, code: "ALREADY_SET" as const };
    }

    await transaction.user.update({
      where: { id: target.id },
      data: {
        banned: input.suspended,
        banReason: input.suspended ? input.reason ?? null : null,
        banExpires: null,
      },
    });
    if (input.suspended) {
      await transaction.session.deleteMany({ where: { userId: target.id } });
    }
    await transaction.adminContentActivity.create({
      data: {
        action: "MODERATE",
        entityType: "user_account",
        entityId: target.id,
        entityName: target.name,
        summary: input.suspended ? "Compte suspendu" : "Compte réactivé",
        actorId: input.actor.id,
        actorName: input.actor.name,
      },
    });
    return { ok: true as const };
  });
}

/** Journalise l'identifiant consulté avant de permettre à l'action serveur de le retourner. */
export async function auditAndRevealAdminUserIdentifier(
  targetUserId: string,
  actor: { id: string; name: string },
) {
  return prisma.$transaction(async (transaction) => {
    const target = await transaction.user.findUnique({
      where: { id: targetUserId },
      select: { id: true, name: true },
    });
    if (!target) return null;

    await transaction.adminContentActivity.create({
      data: {
        action: "MODERATE",
        entityType: "user_identifier",
        entityId: target.id,
        entityName: target.name,
        summary: "Identifiant utilisateur consulté",
        actorId: actor.id,
        actorName: actor.name,
      },
    });

    return target.id;
  });
}

/** Retourne uniquement les compteurs de synthèse utiles à l'accueil de la gestion des utilisateurs. */
export async function getAdminUsersOverviewData(referenceDate = new Date()) {
  const recentRegistrationStart = new Date(
    referenceDate.getTime() - 30 * 24 * 60 * 60 * 1000,
  );

  const [totalUsers, recentUsers, verifiedUsers, administratorCount, pendingInvitations] =
    await Promise.all([
      prisma.user.count(),
      prisma.user.count({ where: { createdAt: { gte: recentRegistrationStart } } }),
      prisma.user.count({ where: { emailVerified: true } }),
      prisma.administrator.count({ where: { accessLevel: "ADMIN" } }),
      prisma.adminInvitation.count({
        where: { status: "PENDING", expiresAt: { gt: referenceDate } },
      }),
    ]);

  return {
    totalUsers,
    recentUsers,
    verifiedUsers,
    unverifiedUsers: totalUsers - verifiedUsers,
    administratorCount,
    pendingInvitations,
  };
}
