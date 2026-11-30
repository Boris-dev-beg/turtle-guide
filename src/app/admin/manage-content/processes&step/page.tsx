import { Files } from "lucide-react";
import SectionLayout from "../../_components/shared/SectionLayout";
import { getAdminSteps_and_processes } from "@/lib/step.action";
import ProcessesAndStepsManager from "../_components/sections/Processes&StepsManager";
import type { AdminProcessRow } from "@/lib/schemas/process-step.schema";

export default async function page() {
  const result = await getAdminSteps_and_processes();
  if (!result.authorized) {
    return (
      <p
        role="alert"
        className="rounded-md border border-border bg-card p-5 text-brand-ink"
      >
        Connectez-vous pour accéder à la gestion des démarches et des étapes.
      </p>
    );
  }

  const processes = result.processes;
  const stepCount = processes.reduce(
    (count: number, process: AdminProcessRow) => count + process.steps.length,
    0,
  );
  return (
    <SectionLayout
      title="Démarches et étapes"
      subtitle="Regroupement de vos démarches et étapes"
      action={
        <span className="hidden items-center gap-2 text-base text-brand-ink-muted sm:inline-flex">
          <Files className="size-5" strokeWidth={2} aria-hidden="true" />
          {processes.length} démarche{processes.length === 1 ? "" : "s"} ·{" "}
          {stepCount} étape{stepCount === 1 ? "" : "s"}
        </span>
      }
    >
      <ProcessesAndStepsManager
        processes={processes}
        options={result.options}
      />
    </SectionLayout>
  );
}
