import "server-only";

import { prisma } from "@/lib/prisma";
import type { FraudAlertDecision } from "@/lib/schemas/fraud-alert-moderation.schema";

export class FraudAlertModerationError extends Error {
  constructor(
    public readonly code: "NOT_FOUND" | "NOT_PENDING" | "NOT_APPROVED",
  ) {
    super(
      code === "NOT_FOUND"
        ? "Ce signalement n’existe plus."
        : code === "NOT_APPROVED"
          ? "Ce signalement n’est plus publié."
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

  /** Corrige une alerte encore publiée et trace la modification avec l'administrateur. */
  async updatePublished(
    input: { alertId: string; title: string; description: string },
    actor: { id: string; name: string },
  ) {
    return prisma.$transaction(async (transaction) => {
      const updated = await transaction.fraudAlert.updateMany({
        where: { id: input.alertId, status: "APPROVED" },
        data: { title: input.title, description: input.description },
      });
      if (updated.count !== 1) {
        const alert = await transaction.fraudAlert.findUnique({
          where: { id: input.alertId },
          select: { id: true },
        });
        if (!alert) throw new FraudAlertModerationError("NOT_FOUND");
        throw new FraudAlertModerationError("NOT_APPROVED");
      }

      await transaction.adminContentActivity.create({
        data: {
          action: "UPDATE",
          entityType: "fraud_alert",
          entityId: input.alertId,
          entityName: input.title,
          summary: "Alerte publiée corrigée après réexamen",
          actorId: actor.id,
          actorName: actor.name,
        },
      });
    });
  },

  /** Retire de la publication une alerte approuvée sans effacer l'historique. */
  async withdrawPublished(alertId: string, actor: { id: string; name: string }) {
    return prisma.$transaction(async (transaction) => {
      const alert = await transaction.fraudAlert.findUnique({
        where: { id: alertId },
        select: { title: true },
      });
      if (!alert) throw new FraudAlertModerationError("NOT_FOUND");

      const withdrawn = await transaction.fraudAlert.updateMany({
        where: { id: alertId, status: "APPROVED" },
        data: { status: "WITHDRAWN" },
      });
      if (withdrawn.count !== 1) {
        throw new FraudAlertModerationError("NOT_APPROVED");
      }

      await transaction.adminContentActivity.create({
        data: {
          action: "MODERATE",
          entityType: "fraud_alert",
          entityId: alertId,
          entityName: alert.title,
          summary: "Publication retirée après réexamen",
          actorId: actor.id,
          actorName: actor.name,
        },
      });
    });
  },
};
