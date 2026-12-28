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
} from "@/services/admin-users.service";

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
