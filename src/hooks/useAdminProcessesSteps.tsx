"use client";

import { useMutation } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import {
  createProcess,
  createStep,
  deleteProcess,
  deleteStep,
  updateProcess,
  updateStep,
} from "@/lib/step.action";
import type {
  ProcessInput,
  StepInput,
} from "@/lib/schemas/process-step.schema";

export function useAdminProcessesSteps() {
  const router = useRouter();
  const refreshPage = () => router.refresh();

  // ! Process Actoins
  const processCreate = useMutation({
    mutationFn: async (input: ProcessInput) =>
      unwrap(await createProcess(input)),
    onSuccess: refreshPage,
  });
  const processUpdate = useMutation({
    mutationFn: async ({ id, input }: { id: string; input: ProcessInput }) =>
      unwrap(await updateProcess(id, input)),
    onSuccess: refreshPage,
  });
  const processDelete = useMutation({
    mutationFn: async (id: string) => unwrap(await deleteProcess(id)),
    onSuccess: refreshPage,
  });

  // ! Step Actions
  const stepCreate = useMutation({
    mutationFn: async (input: StepInput) => unwrap(await createStep(input)),
    onSuccess: refreshPage,
  });
  const stepUpdate = useMutation({
    mutationFn: async ({ id, input }: { id: string; input: StepInput }) =>
      unwrap(await updateStep(id, input)),
    onSuccess: refreshPage,
  });
  const stepDelete = useMutation({
    mutationFn: async (id: string) => unwrap(await deleteStep(id)),
    onSuccess: refreshPage,
  });

  return {
    createProcess: processCreate.mutateAsync,
    updateProcess: processUpdate.mutateAsync,
    deleteProcess: processDelete.mutateAsync,
    createStep: stepCreate.mutateAsync,
    updateStep: stepUpdate.mutateAsync,
    deleteStep: stepDelete.mutateAsync,
    isSaving:
      processCreate.isPending ||
      processUpdate.isPending ||
      stepCreate.isPending ||
      stepUpdate.isPending,
    isDeleting: processDelete.isPending || stepDelete.isPending,
  };
}

function unwrap(result: { success: boolean; message: string }) {
  if (!result.success) throw new Error(result.message);
  return result.message;
}
