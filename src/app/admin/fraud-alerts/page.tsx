import { Plus } from "lucide-react";
import { prisma } from "@/lib/prisma";
import AlertFrauds from "../_components/Sections/AlertFrauds";
import SectionLayout from "../_components/shared/SectionLayout";

export default async function page() {
  const alerts = await prisma.fraudAlert.findMany({
    select: {
      id: true,
      title: true,
      description: true,
      publicationDate: true,
      status: true,
      step: {
        select: {
          id: true,
          title: true,
          description: true,
          administrativeBody: { select: { name: true } },
          documents: { select: { id: true, name: true } },
          process: { select: { id: true, title: true, description: true } },
        },
      },
    },
    orderBy: { publicationDate: "desc" },
  });
  const moderationHistory = await prisma.adminContentActivity.findMany({
    where: {
      entityType: "fraud_alert",
      entityId: { in: alerts.map((alert) => alert.id) },
    },
    select: {
      id: true,
      entityId: true,
      action: true,
      summary: true,
      actorName: true,
      occurredAt: true,
    },
    orderBy: { occurredAt: "desc" },
  });

  return (
    <SectionLayout
      title="Alertes de fraudes"
      subtitle="Modérez les alertes signalées par les utilisateurs ou détectées par l'équipe"
      action={
        <button className="h-10 gap-1 px-3 text-sm text-brand-ink shadow-sm max-w-40 outline-none turtle-radio">
          <Plus
            className="size-4 shrink-0 text-brand-ink-muted"
            aria-hidden="true"
          />
          s Créer une alerte
        </button>
      }
    >
      <AlertFrauds alerts={alerts} moderationHistory={moderationHistory} />
    </SectionLayout>
  );
}
