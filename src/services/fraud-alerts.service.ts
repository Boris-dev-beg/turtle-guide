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
  async moderate(alertId: string, status: FraudAlertDecision) {
    const result = await prisma.fraudAlert.updateMany({
      where: { id: alertId, status: "PENDING" },
      data: { status },
    });

    if (result.count === 1) return status;

    const alert = await prisma.fraudAlert.findUnique({
      where: { id: alertId },
      select: { status: true },
    });
    if (!alert) throw new FraudAlertModerationError("NOT_FOUND");
    throw new FraudAlertModerationError("NOT_PENDING");
  },
};
