import { DeleteTarget, EditableStep } from "@/app/admin/types/types";
import { Button } from "@/components/ui/button";
import { AdminProcessRow } from "@/lib/schemas/process-step.schema";
import { formatCount } from "@/utils/functions";
import {
  Building2,
  ChevronDown,
  ChevronRight,
  FileText,
  ListOrdered,
  Plus,
} from "lucide-react";
import ButtonsAction from "../common/ButtonsAction";

export default function ProcessRow({
  process,
  openStepForm,
  expanded,
  toggleExpanded,
  openProcessForm,
  query,
  setDeleteTarget,
  setDeleteError,
}: {
  process: AdminProcessRow;
  openStepForm: (process: AdminProcessRow, step?: EditableStep | null) => void;
  openProcessForm: (process: AdminProcessRow | null) => void;
  expanded: Set<string>;
  toggleExpanded: (id: string) => void;
  query: string;
  setDeleteTarget: (dT: DeleteTarget | null) => void;
  setDeleteError: (val: string) => void;
}) {
  const isExpanded = expanded.has(process.id) || Boolean(query.trim());
  return (
    <article id={`process-${process.id}`} className="scroll-mt-24 p-4 sm:p-5">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        <div className="flex min-w-0 gap-3">
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label={`${!isExpanded ? "Réduire" : "Développer"} les étapes de ${process.title}`}
            onClick={() => toggleExpanded(process.id)}
            className="mt-0.5 shrink-0 text-brand-ink-muted"
          >
            {!isExpanded ? (
              <ChevronDown aria-hidden="true" />
            ) : (
              <ChevronRight aria-hidden="true" />
            )}
          </Button>
          <div className="min-w-0">
            <h3 className="font-display text-xl font-bold text-brand-ink">
              {process.title}
            </h3>
            <p className="mt-1 max-w-4xl text-base leading-6 text-brand-ink-muted">
              {process.description}
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-brand-ink-muted">
              <span className="inline-flex items-center gap-1.5">
                <ListOrdered aria-hidden="true" className="size-4.5" />
                {formatCount(process.steps.length)} étape
                {process.steps.length === 1 ? "" : "s"}
              </span>
              <span>
                {process._count.answerOptions} option
                {process._count.answerOptions === 1 ? "" : "s"} de réponse liée
                {process._count.answerOptions === 1 ? "" : "s"}
              </span>
            </div>
          </div>
        </div>
        <ButtonsAction
          btnAdd
          extraLabelAdd="une étapes"
          onClickAdd={() => openStepForm(process)}
          onClickEdit={() => openProcessForm(process)}
          onClickRemove={() => {
            setDeleteTarget({
              type: "process",
              id: process.id,
              name: process.title,
            });
            setDeleteError("");
          }}
        />
      </div>

      {!isExpanded && (
        <div className="ml-11 mt-4 border-l-2 border-brand-green/20 pl-4 sm:pl-5">
          {process.steps.length === 0 ? (
            <div className="flex flex-col gap-2 rounded-md border border-dashed border-border bg-muted/30 p-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-base text-brand-ink-muted">
                Aucune étape n&apos;a encore été ajoutée à cette démarche.
              </p>
              <Button
                type="button"
                variant="outline"
                onClick={() => openStepForm(process)}
                className="min-h-9 gap-1.5"
              >
                <Plus aria-hidden="true" className="size-5" />
                Ajouter la première étape
              </Button>
            </div>
          ) : (
            <ol className="space-y-3">
              {process.steps.map((step, index) => (
                <li
                  key={step.id}
                  className="relative rounded-md border border-border bg-background p-3 sm:p-4"
                >
                  <span
                    aria-hidden="true"
                    className="absolute left-[-2.1rem] top-4 flex size-6 items-center justify-center rounded-full border border-brand-green/30 bg-background text-sm font-semibold text-brand-green"
                  >
                    {index + 1}
                  </span>
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0">
                      <h4 className="font-semibold text-brand-ink text-lg">
                        {step.title}
                      </h4>
                      <p className="mt-1 text-base leading-6 text-brand-ink-muted">
                        {step.description}
                      </p>
                      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-sm text-brand-ink-muted">
                        {step.administrativeBody && (
                          <span className="inline-flex items-center gap-1.5">
                            <Building2 aria-hidden="true" className="size-4" />
                            {step.administrativeBody.name}
                          </span>
                        )}
                        {step.documents.length > 0 && (
                          <span className="inline-flex items-center gap-1.5">
                            <FileText aria-hidden="true" className="size-4" />
                            {step.documents
                              .map((document) => document.name)
                              .join(", ")}
                          </span>
                        )}
                        {step._count.fraudAlerts > 0 && (
                          <span>
                            {step._count.fraudAlerts} alerte
                            {step._count.fraudAlerts === 1 ? "" : "s"} de fraude
                          </span>
                        )}
                      </div>
                    </div>
                    <ButtonsAction
                      onClickEdit={() => openStepForm(process, step)}
                      onClickRemove={() => {
                        setDeleteTarget({
                          type: "step",
                          id: step.id,
                          name: step.title,
                          processTitle: process.title,
                        });
                        setDeleteError("");
                      }}
                    />
                  </div>
                </li>
              ))}
            </ol>
          )}
        </div>
      )}
    </article>
  );
}
