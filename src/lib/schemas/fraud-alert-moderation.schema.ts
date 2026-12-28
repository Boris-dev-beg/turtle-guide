import { z } from "zod";

export const fraudAlertModerationSchema = z.object({
  alertId: z.string().trim().min(1, "Signalement invalide."),
  status: z.enum(["APPROVED", "REJECTED"]),
});

export type FraudAlertDecision = z.infer<
  typeof fraudAlertModerationSchema
>["status"];
