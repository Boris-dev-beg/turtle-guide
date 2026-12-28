import { z } from "zod";

export const fraudAlertReviewSchema = z.object({
  alertId: z.string().trim().min(1, "Signalement invalide."),
  title: z
    .string()
    .trim()
    .min(5, "Le titre doit contenir au moins 5 caractères.")
    .max(160, "Le titre ne peut pas dépasser 160 caractères."),
  description: z
    .string()
    .trim()
    .min(10, "La description doit contenir au moins 10 caractères.")
    .max(2000, "La description ne peut pas dépasser 2 000 caractères."),
});

export type FraudAlertReviewInput = z.infer<typeof fraudAlertReviewSchema>;
