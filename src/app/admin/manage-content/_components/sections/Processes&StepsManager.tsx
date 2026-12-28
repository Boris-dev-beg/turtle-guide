"use client";

import { useMemo, useState } from "react";
import { ListOrdered, Plus, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAdminProcessesSteps } from "@/hooks/useAdminProcessesSteps";
import type {
  AdminProcessRow,
  AdminStepOptions,
  ProcessInput,
  StepInput,
} from "@/lib/schemas/process-step.schema";
import { SubSectionHeaders } from "../common/SubSectionHeaders";
import ProcessFormDialog from "../Dialogs/ProcessFormDialog";
import StepFormDialog from "../Dialogs/StepFormDialog";
import ProcessRow from "../ItemRows/ProcessRow";
import { DeleteTarget, EditableStep } from "@/app/admin/types/types";
import { formatCount } from "@/utils/functions";
import ProcessAndStepDeleteDialog from "../Dialogs/ProcessAndStepDeleteDialog";
import { useSearchParams } from "next/navigation";

export default function ProcessesAndStepsManager({
  processes,
  options,
}: {
  processes: AdminProcessRow[];
  options: AdminStepOptions;
}) {
  // ! States
  const [query, setQuery] = useState("");
  const [notice, setNotice] = useState("");
  const [processDialogOpen, setProcessDialogOpen] = useState(false);
  const [stepDialogOpen, setStepDialogOpen] = useState(false);
  const [editingProcess, setEditingProcess] = useState<AdminProcessRow | null>(
    null,
  );
  const [stepProcess, setStepProcess] = useState<AdminProcessRow | null>(null);
  const [editingStep, setEditingStep] = useState<EditableStep | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<DeleteTarget | null>(null);
  const [dialogError, setDialogError] = useState("");
  const [deleteError, setDeleteError] = useState("");
  const [formKey, setFormKey] = useState(0);
  const searchParams = useSearchParams();
  const focusedProcessId = searchParams.get("processId");
  const [expanded, setExpanded] = useState(
    () =>
      new Set(
        processes
          .filter((process) => process.id !== focusedProcessId)
          .map((process) => process.id),
      ),
  );
  const mutations = useAdminProcessesSteps();
  const totalSteps = processes.reduce(
    (total, process) => total + process.steps.length,
    0,
  );

  // ! Functions
  const filteredProcesses = useMemo(() => {
    const normalized = query.trim().toLocaleLowerCase("fr-FR");
    if (!normalized) return processes;
    return processes.filter((process) =>
      `${process.title} ${process.description} ${process.steps.map((step) => `${step.title} ${step.description}`).join(" ")}`
        .toLocaleLowerCase("fr-FR")
        .includes(normalized),
    );
  }, [processes, query]);

  const openProcessForm = (process: AdminProcessRow | null) => {
    setEditingProcess(process);
    setDialogError("");
    setFormKey((key) => key + 1);
    setProcessDialogOpen(true);
  };

  const openStepForm = (
    process: AdminProcessRow,
    step: EditableStep | null = null,
  ) => {
    setStepProcess(process);
    setEditingStep(step);
    setDialogError("");
    setFormKey((key) => key + 1);
    setStepDialogOpen(true);
  };

  const saveProcess = async (input: ProcessInput) => {
    setDialogError("");
    try {
      const message = editingProcess
        ? await mutations.updateProcess({ id: editingProcess.id, input })
        : await mutations.createProcess(input);
      setProcessDialogOpen(false);
      setNotice(message);
    } catch (error) {
      setDialogError(
        error instanceof Error
          ? error.message
          : "L'enregistrement de la démarche a échoué.",
      );
    }
  };

  const saveStep = async (input: StepInput) => {
    setDialogError("");
    try {
      const message = editingStep
        ? await mutations.updateStep({ id: editingStep.id, input })
        : await mutations.createStep(input);
      setStepDialogOpen(false);
      setNotice(message);
    } catch (error) {
      setDialogError(
        error instanceof Error
          ? error.message
          : "L'enregistrement de l'étape a échoué.",
      );
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleteError("");
    try {
      const message =
        deleteTarget.type === "process"
          ? await mutations.deleteProcess(deleteTarget.id)
          : await mutations.deleteStep(deleteTarget.id);
      setDeleteTarget(null);
      setNotice(message);
    } catch (error) {
      setDeleteError(
        error instanceof Error ? error.message : "La suppression a échoué.",
      );
    }
  };

  const toggleExpanded = (id: string) => {
    setExpanded((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  // ! Render
  return (
    <div className="space-y-5">
      <SubSectionHeaders
        notice={notice}
        onCreate={() => openProcessForm(null)}
        onDismissNotice={() => setNotice("")}
        label="démarche"
        subLabel="Chaque démarche est un résultat du questionnaire, composé d'étapes que le citoyen peut suivre."
      />

      <section
        aria-label="Liste des démarches et étapes"
        className="overflow-hidden rounded-md border border-border bg-card"
      >
        <div className="flex flex-col gap-3 border-b border-border p-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-display text-lg font-bold text-brand-ink">
              Démarches enregistrées
            </h2>
            <p className="mt-1 text-sm text-brand-ink-muted">
              {formatCount(processes.length)} démarche
              {processes.length === 1 ? "" : "s"} · {formatCount(totalSteps)}{" "}
              étape{totalSteps === 1 ? "" : "s"}
            </p>
          </div>
          <label className="relative block w-full sm:max-w-sm">
            <span className="sr-only">
              Rechercher une démarche ou une étape
            </span>
            <Search
              aria-hidden="true"
              className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-brand-ink-muted"
            />
            <Input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Rechercher une démarche ou une étape"
              className="min-h-10 pl-9"
            />
          </label>
        </div>

        <div className="divide-y divide-border">
          {filteredProcesses.map((process) => (
            <ProcessRow
              key={process.id}
              process={process}
              query={query}
              openStepForm={openStepForm}
              openProcessForm={openProcessForm}
              expanded={expanded}
              toggleExpanded={toggleExpanded}
              setDeleteError={setDeleteError}
              setDeleteTarget={setDeleteTarget}
            />
          ))}

          {filteredProcesses.length === 0 && (
            <div className="px-5 py-12 text-center">
              {processes.length === 0 ? (
                <>
                  <ListOrdered
                    aria-hidden="true"
                    className="mx-auto size-9 text-brand-ink-muted/60"
                  />
                  <h3 className="mt-3 font-display text-lg font-bold text-brand-ink">
                    Aucune démarche pour le moment
                  </h3>
                  <p className="mx-auto mt-1 max-w-md text-sm text-brand-ink-muted">
                    Créez une démarche, puis ajoutez les étapes que le citoyen
                    devra suivre.
                  </p>
                  <Button
                    type="button"
                    onClick={() => openProcessForm(null)}
                    className="mt-4 min-h-10 gap-2 bg-brand-green text-white hover:bg-brand-green-dark"
                  >
                    <Plus aria-hidden="true" className="size-4" />
                    Créer une démarche
                  </Button>
                </>
              ) : (
                <p role="status" className="text-sm text-brand-ink-muted">
                  Aucune démarche ou étape ne correspond à cette recherche.
                </p>
              )}
            </div>
          )}
        </div>
      </section>

      <ProcessFormDialog
        key={`process-${formKey}`}
        open={processDialogOpen}
        process={editingProcess}
        pending={mutations.isSaving}
        error={dialogError}
        onOpenChange={setProcessDialogOpen}
        onSubmit={saveProcess}
      />
      <StepFormDialog
        key={`step-${formKey}`}
        open={stepDialogOpen}
        process={stepProcess}
        step={editingStep}
        options={options}
        pending={mutations.isSaving}
        error={dialogError}
        onOpenChange={setStepDialogOpen}
        onSubmit={saveStep}
      />

      <ProcessAndStepDeleteDialog
        deleteTarget={deleteTarget}
        isDeleting={mutations.isDeleting}
        setDeleteTarget={setDeleteTarget}
        setDeleteError={setDeleteError}
        deleteError={deleteError}
        confirmDelete={confirmDelete}
      />
    </div>
  );
}
