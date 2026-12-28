"use server";

import { AdminAuthorizationError, requireAdmin } from "@/lib/admin/require-admin";
import {
  adminUsersFiltersSchema,
  revealAdminUserIdentifierSchema,
} from "@/lib/schemas/admin-users.schema";
import {
  auditAndRevealAdminUserIdentifier,
  getAdminUserDetailData,
  getAdminUsersPageData,
  setAdminUserSuspendedState,
} from "@/services/admin-users.service";
import { z } from "zod";
import { revalidatePath } from "next/cache";

const changeUserStatusSchema = z.object({
  userId: z.string().trim().min(1).max(191),
  suspended: z.boolean(),
  reason: z.string().trim().max(500).optional(),
}).strict().superRefine((value, context) => {
  if (value.suspended && !value.reason) {
    context.addIssue({ code: "custom", path: ["reason"], message: "Indiquez le motif de suspension." });
  }
});

/** Charge une page de comptes après validation des filtres et vérification de l'accès admin. */
export async function getAdminUsersPage(input: unknown) {
  const parsed = adminUsersFiltersSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false as const,
      message: parsed.error.issues[0]?.message ?? "Filtres de recherche invalides.",
    };
  }

  try {
    await requireAdmin();
    return { success: true as const, data: await getAdminUsersPageData(parsed.data) };
  } catch (error) {
    return {
      success: false as const,
      message:
        error instanceof AdminAuthorizationError
          ? error.message
          : "La liste des utilisateurs ne peut pas être chargée pour le moment.",
    };
  }
}

/** Charge le détail autorisé d'un utilisateur sans exposer ses données d'authentification. */
export async function getAdminUserDetail(input: unknown) {
  const parsed = revealAdminUserIdentifierSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false as const, message: "Utilisateur introuvable." };
  }

  try {
    await requireAdmin();
    return {
      success: true as const,
      data: await getAdminUserDetailData(parsed.data.userId),
    };
  } catch (error) {
    return {
      success: false as const,
      message:
        error instanceof AdminAuthorizationError
          ? error.message
          : "Le profil utilisateur ne peut pas être chargé pour le moment.",
    };
  }
}

/** Enregistre la consultation de l'identifiant puis le renvoie seulement après succès du journal. */
export async function revealAdminUserIdentifier(input: unknown) {
  const parsed = revealAdminUserIdentifierSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false as const, message: "Identifiant utilisateur invalide." };
  }

  try {
    const { session } = await requireAdmin();
    const identifier = await auditAndRevealAdminUserIdentifier(parsed.data.userId, {
      id: session.user.id,
      name: session.user.name,
    });
    if (!identifier) {
      return { success: false as const, message: "Cet utilisateur n'existe plus." };
    }
    return { success: true as const, identifier };
  } catch (error) {
    return {
      success: false as const,
      message:
        error instanceof AdminAuthorizationError
          ? error.message
          : "La consultation n'a pas pu être enregistrée. Réessayez.",
    };
  }
}

/** Suspend un compte ou le réactive après vérification du rôle administrateur. */
export async function changeAdminUserStatus(input: unknown) {
  const parsed = changeUserStatusSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false as const, message: parsed.error.issues[0]?.message ?? "Action invalide." };
  }

  try {
    const { session } = await requireAdmin();
    const result = await setAdminUserSuspendedState({
      targetUserId: parsed.data.userId,
      suspended: parsed.data.suspended,
      reason: parsed.data.reason,
      actor: { id: session.user.id, name: session.user.name },
    });
    if (!result.ok) {
      const messages = {
        NOT_FOUND: "Cet utilisateur n'existe plus.",
        SELF_ACTION: "Vous ne pouvez pas suspendre votre propre compte.",
        ADMIN_ACCOUNT: "Gérez les accès administrateur depuis la section dédiée.",
        ALREADY_SET: "Le compte possède déjà cet état.",
      } as const;
      return { success: false as const, message: messages[result.code] };
    }

    revalidatePath("/admin/manage-users");
    revalidatePath("/admin/stats");
    return {
      success: true as const,
      message: parsed.data.suspended ? "Compte suspendu avec succès." : "Compte réactivé avec succès.",
    };
  } catch (error) {
    return {
      success: false as const,
      message: error instanceof AdminAuthorizationError
        ? error.message
        : "Le statut du compte n'a pas pu être modifié. Réessayez.",
    };
  }
}
