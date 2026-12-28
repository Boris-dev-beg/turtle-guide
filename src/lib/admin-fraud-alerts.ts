"use server";

import { revalidatePath } from "next/cache";
import { AdminAuthorizationError, requireAdmin } from "@/lib/admin/require-admin";
import { fraudAlertModerationSchema } from "@/lib/schemas/fraud-alert-moderation.schema";
import { fraudAlertReviewSchema } from "@/lib/schemas/fraud-alert-review.schema";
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

export async function updatePublishedFraudAlert(input: unknown) {
  try {
    const { session } = await requireAdmin();
    const parsed = fraudAlertReviewSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false as const,
        message: parsed.error.issues[0]?.message ?? "Contenu invalide.",
      };
    }

    await fraudAlertsService.updatePublished(parsed.data, {
      id: session.user.id,
      name: session.user.name,
    });
    revalidatePath("/admin/fraud-alerts");
    revalidatePath("/admin/stats");
    return { success: true as const, message: "L’alerte publiée a été corrigée." };
  } catch (error) {
    return {
      success: false as const,
      message:
        error instanceof AdminAuthorizationError ||
        error instanceof FraudAlertModerationError
          ? error.message
          : "La correction de l’alerte a échoué. Réessayez.",
    };
  }
}

export async function withdrawPublishedFraudAlert(input: unknown) {
  try {
    const { session } = await requireAdmin();
    const parsed = fraudAlertModerationSchema.shape.alertId.safeParse(
      typeof input === "object" && input !== null && "alertId" in input
        ? (input as { alertId: unknown }).alertId
        : input,
    );
    if (!parsed.success) {
      return {
        success: false as const,
        message: parsed.error.issues[0]?.message ?? "Signalement invalide.",
      };
    }

    await fraudAlertsService.withdrawPublished(parsed.data, {
      id: session.user.id,
      name: session.user.name,
    });
    revalidatePath("/admin/fraud-alerts");
    revalidatePath("/admin/stats");
    return {
      success: true as const,
      message: "La publication de l’alerte a été retirée.",
    };
  } catch (error) {
    return {
      success: false as const,
      message:
        error instanceof AdminAuthorizationError ||
        error instanceof FraudAlertModerationError
          ? error.message
          : "Le retrait de la publication a échoué. Réessayez.",
    };
  }
}
