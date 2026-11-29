"use client";

import { useMemo, useState } from "react";
import {
  Building2,
  ChevronDown,
  ChevronRight,
  FileText,
  ListOrdered,
  Pencil,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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

type EditableStep = AdminProcessRow["steps"][number];
type DeleteTarget =
  | { type: "process"; id: string; name: string }
  | { type: "step"; id: string; name: string; processTitle: string };

function formatCount(value: number) {
  return new Intl.NumberFormat("fr-FR").format(value);
}

export default function ProcessesAndStepsManager({
  processes,
  options,
}: {
  processes: AdminProcessRow[];
  options: AdminStepOptions;
}) {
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
  const [expanded, setExpanded] = useState(
    () => new Set(processes.map((process) => process.id)),
  );
  const mutations = useAdminProcessesSteps();
  const totalSteps = processes.reduce(
    (total, process) => total + process.steps.length,
    0,
  );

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
          {filteredProcesses.map((process) => {
            const isExpanded =
              expanded.has(process.id) || Boolean(query.trim());
            return (
              <article key={process.id} className="p-4 sm:p-5">
                <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                  <div className="flex min-w-0 gap-3">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      aria-label={`${isExpanded ? "Réduire" : "Développer"} les étapes de ${process.title}`}
                      onClick={() => toggleExpanded(process.id)}
                      className="mt-0.5 shrink-0 text-brand-ink-muted"
                    >
                      {isExpanded ? (
                        <ChevronDown aria-hidden="true" />
                      ) : (
                        <ChevronRight aria-hidden="true" />
                      )}
                    </Button>
                    <div className="min-w-0">
                      <h3 className="font-display text-lg font-bold text-brand-ink">
                        {process.title}
                      </h3>
                      <p className="mt-1 max-w-4xl text-sm leading-6 text-brand-ink-muted">
                        {process.description}
                      </p>
                      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-brand-ink-muted">
                        <span className="inline-flex items-center gap-1.5">
                          <ListOrdered aria-hidden="true" className="size-4" />
                          {formatCount(process.steps.length)} étape
                          {process.steps.length === 1 ? "" : "s"}
                        </span>
                        <span>
                          {process._count.answerOptions} option
                          {process._count.answerOptions === 1 ? "" : "s"} de
                          réponse liée
                          {process._count.answerOptions === 1 ? "" : "s"}
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 pl-11 lg:pl-0">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => openStepForm(process)}
                      className="min-h-9 gap-1.5"
                    >
                      <Plus aria-hidden="true" className="size-4" />
                      Ajouter une étape
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => openProcessForm(process)}
                      className="min-h-9 gap-1.5 text-brand-green"
                    >
                      <Pencil aria-hidden="true" className="size-4" />
                      Modifier
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      aria-label={`Supprimer la démarche ${process.title}`}
                      onClick={() => {
                        setDeleteTarget({
                          type: "process",
                          id: process.id,
                          name: process.title,
                        });
                        setDeleteError("");
                      }}
                      className="text-brand-ink-muted hover:bg-brand-danger-bg hover:text-brand-danger"
                    >
                      <Trash2 aria-hidden="true" />
                    </Button>
                  </div>
                </div>

                {isExpanded && (
                  <div className="ml-11 mt-4 border-l-2 border-brand-green/20 pl-4 sm:pl-5">
                    {process.steps.length === 0 ? (
                      <div className="flex flex-col gap-2 rounded-md border border-dashed border-border bg-muted/30 p-4 sm:flex-row sm:items-center sm:justify-between">
                        <p className="text-sm text-brand-ink-muted">
                          Aucune étape n&apos;a encore été ajoutée à cette
                          démarche.
                        </p>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => openStepForm(process)}
                          className="min-h-9 gap-1.5"
                        >
                          <Plus aria-hidden="true" className="size-4" />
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
                              className="absolute left-[-1.9rem] top-4 flex size-6 items-center justify-center rounded-full border border-brand-green/30 bg-background text-xs font-semibold text-brand-green"
                            >
                              {index + 1}
                            </span>
                            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                              <div className="min-w-0">
                                <h4 className="font-semibold text-brand-ink">
                                  {step.title}
                                </h4>
                                <p className="mt-1 text-sm leading-6 text-brand-ink-muted">
                                  {step.description}
                                </p>
                                <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-xs text-brand-ink-muted">
                                  {step.administrativeBody && (
                                    <span className="inline-flex items-center gap-1.5">
                                      <Building2
                                        aria-hidden="true"
                                        className="size-3.5"
                                      />
                                      {step.administrativeBody.name}
                                    </span>
                                  )}
                                  {step.documents.length > 0 && (
                                    <span className="inline-flex items-center gap-1.5">
                                      <FileText
                                        aria-hidden="true"
                                        className="size-3.5"
                                      />
                                      {step.documents
                                        .map((document) => document.name)
                                        .join(", ")}
                                    </span>
                                  )}
                                  {step._count.fraudAlerts > 0 && (
                                    <span>
                                      {step._count.fraudAlerts} alerte
                                      {step._count.fraudAlerts === 1 ? "" : "s"}{" "}
                                      de fraude
                                    </span>
                                  )}
                                </div>
                              </div>
                              <div className="flex shrink-0 items-center gap-1 self-end sm:self-start">
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => openStepForm(process, step)}
                                  className="gap-1.5 text-brand-green"
                                >
                                  <Pencil
                                    aria-hidden="true"
                                    className="size-4"
                                  />
                                  Modifier
                                </Button>
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="icon-sm"
                                  aria-label={`Supprimer l'étape ${step.title}`}
                                  onClick={() => {
                                    setDeleteTarget({
                                      type: "step",
                                      id: step.id,
                                      name: step.title,
                                      processTitle: process.title,
                                    });
                                    setDeleteError("");
                                  }}
                                  className="text-brand-ink-muted hover:bg-brand-danger-bg hover:text-brand-danger"
                                >
                                  <Trash2 aria-hidden="true" />
                                </Button>
                              </div>
                            </div>
                          </li>
                        ))}
                      </ol>
                    )}
                  </div>
                )}
              </article>
            );
          })}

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

      <Dialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open && !mutations.isDeleting) {
            setDeleteTarget(null);
            setDeleteError("");
          }
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-display text-xl font-bold text-brand-ink">
              Supprimer{" "}
              {deleteTarget?.type === "step" ? "l'étape" : "la démarche"} ?
            </DialogTitle>
            <DialogDescription>
              « {deleteTarget?.name} » sera supprimé
              {deleteTarget?.type === "step" ? "e" : "e"}.{" "}
              {deleteTarget?.type === "step"
                ? "Une étape liée à une alerte de fraude ne peut pas être supprimée."
                : "Une démarche liée à des étapes, réponses ou dossiers ne peut pas être supprimée."}
            </DialogDescription>
          </DialogHeader>
          {deleteError && (
            <p role="alert" className="text-sm text-destructive">
              {deleteError}
            </p>
          )}
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button
              type="button"
              variant="outline"
              disabled={mutations.isDeleting}
              onClick={() => setDeleteTarget(null)}
            >
              Annuler
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={mutations.isDeleting}
              onClick={confirmDelete}
            >
              {mutations.isDeleting ? "Suppression…" : "Supprimer"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
