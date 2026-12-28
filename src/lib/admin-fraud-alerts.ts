"use server";

import { revalidatePath } from "next/cache";
import { AdminAuthorizationError, requireAdmin } from "@/lib/admin/require-admin";
import { fraudAlertModerationSchema } from "@/lib/schemas/fraud-alert-moderation.schema";
import {
  FraudAlertModerationError,
  fraudAlertsService,
} from "@/services/fraud-alerts.service";

export async function moderateFraudAlert(input: unknown) {
  try {
    const { session } = await requireAdmin();

    const parsed = fraudAlertModerationSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false as const,
        message: parsed.error.issues[0]?.message ?? "Décision invalide.",
      };
    }

    await fraudAlertsService.moderate(parsed.data.alertId, parsed.data.status, {
      id: session.user.id,
      name: session.user.name,
    });
    revalidatePath("/admin/fraud-alerts");

    return {
      success: true as const,
      message:
        parsed.data.status === "APPROVED"
          ? "Le signalement a été approuvé."
          : "Le signalement a été rejeté.",
    };
  } catch (error) {
    return {
      success: false as const,
      message:
        error instanceof AdminAuthorizationError ||
        error instanceof FraudAlertModerationError
          ? error.message
          : "La modération du signalement a échoué. Réessayez.",
    };
  }
}
