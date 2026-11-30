"use server";

import { revalidatePath } from "next/cache";
import { getAuthorizedUser } from "@/lib/AuthorizedUser";
import {
  ProcessStepServiceError,
  stepServices,
} from "@/services/steps.service";

const ADMIN_STEPS_PATH = "/admin/manage-content/processes&step";

export async function getAllSteps(processId: string) {
  return stepServices.getAllSteps(processId);
}

export async function getAllStep() {
  return stepServices.getAllStep();
}

export async function getAdminSteps_and_processes() {
  const user = await getAuthorizedUser();
  if (!user)
    return {
      authorized: false as const,
      processes: [],
      options: { administrativeBodies: [], documents: [] },
    };
  const [processes, options] = await Promise.all([
    stepServices.getAllForAdmin(),
    stepServices.getAdminStepOptions(),
  ]);
  return { authorized: true as const, processes, options };
}

export async function createProcess(input: unknown) {
  return mutateProcess("create", input);
}

export async function updateProcess(id: string, input: unknown) {
  return mutateProcess("update", input, id);
}

async function mutateProcess(
  action: "create" | "update",
  input: unknown,
  id?: string,
) {
  const user = await getAuthorizedUser();
  if (!user) return { success: false, message: "Accès administrateur requis." };
  try {
    const values = stepServices.validateProcessInput(input);
    const process =
      action === "create"
        ? await stepServices.createProcess(values, {
            id: user.id,
            name: user.name,
          })
        : await stepServices.updateProcess(id!, values, {
            id: user.id,
            name: user.name,
          });
    revalidateAdminSteps();
    return {
      success: true,
      message:
        action === "create"
          ? `La démarche « ${process.title} » a été créée.`
          : `La démarche « ${process.title} » a été modifiée.`,
    };
  } catch (error) {
    return {
      success: false,
      message: errorMessage(error, "L'enregistrement de la démarche a échoué."),
    };
  }
}

export async function deleteProcess(id: string) {
  const user = await getAuthorizedUser();
  if (!user) return { success: false, message: "Accès administrateur requis." };
  try {
    await stepServices.deleteProcess(id, { id: user.id, name: user.name });
    revalidateAdminSteps();
    return { success: true, message: "La démarche a été supprimée." };
  } catch (error) {
    return {
      success: false,
      message: errorMessage(error, "La suppression de la démarche a échoué."),
    };
  }
}

export async function createStep(input: unknown) {
  return mutateStep("create", input);
}

export async function updateStep(id: string, input: unknown) {
  return mutateStep("update", input, id);
}

async function mutateStep(
  action: "create" | "update",
  input: unknown,
  id?: string,
) {
  const user = await getAuthorizedUser();
  if (!user) return { success: false, message: "Accès administrateur requis." };
  try {
    const values = stepServices.validateStepInput(input);
    const step =
      action === "create"
        ? await stepServices.createStep(values, {
            id: user.id,
            name: user.name,
          })
        : await stepServices.updateStep(id!, values, {
            id: user.id,
            name: user.name,
          });
    revalidateAdminSteps();
    return {
      success: true,
      message:
        action === "create"
          ? `L'étape « ${step.title} » a été ajoutée.`
          : `L'étape « ${step.title} » a été modifiée.`,
    };
  } catch (error) {
    return {
      success: false,
      message: errorMessage(error, "L'enregistrement de l'étape a échoué."),
    };
  }
}

export async function deleteStep(id: string) {
  const user = await getAuthorizedUser();
  if (!user) return { success: false, message: "Accès administrateur requis." };
  try {
    await stepServices.deleteStep(id, { id: user.id, name: user.name });
    revalidateAdminSteps();
    return { success: true, message: "L'étape a été supprimée." };
  } catch (error) {
    return {
      success: false,
      message: errorMessage(error, "La suppression de l'étape a échoué."),
    };
  }
}

function revalidateAdminSteps() {
  revalidatePath("/admin/manage-content");
  revalidatePath(ADMIN_STEPS_PATH);
}

function errorMessage(error: unknown, fallback: string) {
  if (error instanceof ProcessStepServiceError) return error.message;
  if (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === "P2025"
  ) {
    return "Cet élément n'existe plus.";
  }
  return fallback;
}
