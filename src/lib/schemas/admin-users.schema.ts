import { z } from "zod";

/** Valide les filtres de la liste, avec des limites pour garder les requêtes prévisibles. */
export const adminUsersFiltersSchema = z
  .object({
    search: z.string().trim().max(100).default(""),
    emailVerified: z.enum(["all", "verified", "unverified"]).default("all"),
    role: z.enum(["all", "user", "administrator"]).default("all"),
    page: z.coerce.number().int().min(1).max(1_000_000).default(1),
  })
  .strict();

/** Valide la cible avant de révéler son identifiant et d'enregistrer la consultation. */
export const revealAdminUserIdentifierSchema = z
  .object({ userId: z.string().trim().min(1).max(191) })
  .strict();

export type AdminUsersFiltersInput = z.input<typeof adminUsersFiltersSchema>;
export type AdminUsersFilters = z.output<typeof adminUsersFiltersSchema>;
