import "server-only";

import { prisma } from "@/lib/prisma";
import type { FraudAlertDecision } from "@/lib/schemas/fraud-alert-moderation.schema";

export class FraudAlertModerationError extends Error {
  constructor(
    public readonly code: "NOT_FOUND" | "NOT_PENDING",
  ) {
    super(
      code === "NOT_FOUND"
        ? "Ce signalement n’existe plus."
        : "Ce signalement a déjà été modéré.",
    );
    this.name = "FraudAlertModerationError";
  }
}

export const fraudAlertsService = {
  /** Ne fait passer à une décision finale qu'un signalement encore en attente. */
  async moderate(
    alertId: string,
    status: FraudAlertDecision,
    actor: { id: string; name: string },
  ) {
    return prisma.$transaction(async (transaction) => {
      const alert = await transaction.fraudAlert.findUnique({
        where: { id: alertId },
        select: { title: true },
      });
      if (!alert) throw new FraudAlertModerationError("NOT_FOUND");

      const result = await transaction.fraudAlert.updateMany({
        where: { id: alertId, status: "PENDING" },
        data: { status },
      });
      if (result.count !== 1) throw new FraudAlertModerationError("NOT_PENDING");

      await transaction.adminContentActivity.create({
        data: {
          action: "MODERATE",
          entityType: "fraud_alert",
          entityId: alertId,
          entityName: alert.title,
          summary:
            status === "APPROVED"
              ? "Signalement approuvé"
              : "Signalement rejeté",
          actorId: actor.id,
          actorName: actor.name,
        },
      });

      return status;
    });
  },
};
