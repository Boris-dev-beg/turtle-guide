import { prisma } from "@/lib/prisma";
import {
  processSchema,
  stepSchema,
  type ProcessInput,
  type StepInput,
} from "@/lib/schemas/process-step.schema";

export class ProcessStepServiceError extends Error {
  constructor(
    message: string,
    public readonly code:
      | "NOT_FOUND"
      | "IN_USE"
      | "HAS_ALERTS"
      | "INVALID_INPUT",
  ) {
    super(message);
    this.name = "ProcessStepServiceError";
  }
}

type ContentActor = { id: string; name: string };

export const stepServices = {
  validateProcessInput(input: unknown): ProcessInput {
    const parsed = processSchema.safeParse(input);
    if (!parsed.success)
      throw new ProcessStepServiceError(
        parsed.error.issues[0]?.message ??
          "Informations de démarche invalides.",
        "INVALID_INPUT",
      );
    return parsed.data;
  },

  validateStepInput(input: unknown): StepInput {
    const parsed = stepSchema.safeParse(input);
    if (!parsed.success)
      throw new ProcessStepServiceError(
        parsed.error.issues[0]?.message ?? "Informations d'étape invalides.",
        "INVALID_INPUT",
      );
    return parsed.data;
  },

  async getAllSteps(processId: string) {
    return prisma.step.findMany({
      where: { processId },
      include: { administrativeBody: true },
      orderBy: [{ createdAt: "asc" }, { id: "asc" }],
    });
  },

  async getAllStep() {
    return prisma.step.findMany({
      select: { id: true, title: true, process: { select: { title: true } } },
      orderBy: { title: "asc" },
    });
  },

  async getAllForAdmin() {
    return prisma.process.findMany({
      include: {
        steps: {
          include: {
            administrativeBody: { select: { id: true, name: true } },
            documents: {
              select: { id: true, name: true },
              orderBy: { name: "asc" },
            },
            _count: { select: { fraudAlerts: true } },
          },
          orderBy: [{ createdAt: "asc" }, { id: "asc" }],
        },
        _count: { select: { steps: true, answerOptions: true, folders: true } },
      },
      orderBy: { title: "asc" },
    });
  },

  async getAdminStepOptions() {
    const [administrativeBodies, documents] = await Promise.all([
      prisma.administrativeBody.findMany({
        select: { id: true, name: true },
        orderBy: { name: "asc" },
      }),
      prisma.document.findMany({
        select: { id: true, name: true },
        orderBy: { name: "asc" },
      }),
    ]);
    return { administrativeBodies, documents };
  },

  async createProcess(input: ProcessInput, actor: ContentActor) {
    return prisma.$transaction(async (transaction) => {
      const process = await transaction.process.create({ data: input });
      await transaction.adminContentActivity.create({
        data: {
          action: "CREATE",
          entityType: "process",
          entityId: process.id,
          entityName: process.title,
          summary: "Démarche créée",
          actorId: actor.id,
          actorName: actor.name,
        },
      });
      return process;
    });
  },

  async updateProcess(id: string, input: ProcessInput, actor: ContentActor) {
    return prisma.$transaction(async (transaction) => {
      const process = await transaction.process.update({
        where: { id },
        data: input,
      });
      await transaction.adminContentActivity.create({
        data: {
          action: "UPDATE",
          entityType: "process",
          entityId: process.id,
          entityName: process.title,
          summary: "Démarche modifiée",
          actorId: actor.id,
          actorName: actor.name,
        },
      });
      return process;
    });
  },

  async deleteProcess(id: string, actor: ContentActor) {
    return prisma.$transaction(async (transaction) => {
      const process = await transaction.process.findUnique({
        where: { id },
        select: {
          id: true,
          title: true,
          _count: {
            select: { steps: true, answerOptions: true, folders: true },
          },
        },
      });
      if (!process)
        throw new ProcessStepServiceError(
          "Cette démarche n'existe plus.",
          "NOT_FOUND",
        );
      if (
        process._count.steps ||
        process._count.answerOptions ||
        process._count.folders
      ) {
        throw new ProcessStepServiceError(
          "Cette démarche est déjà liée à des étapes, des réponses ou des dossiers. Supprimez ou réaffectez ces éléments avant de la supprimer.",
          "IN_USE",
        );
      }
      await transaction.process.delete({ where: { id } });
      await transaction.adminContentActivity.create({
        data: {
          action: "DELETE",
          entityType: "process",
          entityId: process.id,
          entityName: process.title,
          summary: "Démarche supprimée",
          actorId: actor.id,
          actorName: actor.name,
        },
      });
      return process;
    });
  },

  async createStep(input: StepInput, actor: ContentActor) {
    return prisma.$transaction(async (transaction) => {
      const process = await transaction.process.findUnique({
        where: { id: input.processId },
        select: { id: true, title: true },
      });
      if (!process)
        throw new ProcessStepServiceError(
          "La démarche choisie n'existe plus.",
          "NOT_FOUND",
        );
      const step = await transaction.step.create({
        data: {
          title: input.title,
          description: input.description,
          processId: input.processId,
          administrativeBodyId: input.administrativeBodyId || null,
          documents: {
            connect: input.documentIds.map((documentId) => ({
              id: documentId,
            })),
          },
        },
      });
      await transaction.adminContentActivity.create({
        data: {
          action: "CREATE",
          entityType: "step",
          entityId: step.id,
          entityName: step.title,
          summary: `Étape ajoutée à « ${process.title} »`,
          actorId: actor.id,
          actorName: actor.name,
        },
      });
      return step;
    });
  },

  async updateStep(id: string, input: StepInput, actor: ContentActor) {
    return prisma.$transaction(async (transaction) => {
      const process = await transaction.process.findUnique({
        where: { id: input.processId },
        select: { id: true, title: true },
      });
      if (!process)
        throw new ProcessStepServiceError(
          "La démarche choisie n'existe plus.",
          "NOT_FOUND",
        );
      const step = await transaction.step.update({
        where: { id },
        data: {
          title: input.title,
          description: input.description,
          process: { connect: { id: input.processId } },
          administrativeBody: input.administrativeBodyId
            ? { connect: { id: input.administrativeBodyId } }
            : { disconnect: true },
          documents: {
            set: input.documentIds.map((documentId) => ({ id: documentId })),
          },
        },
      });
      await transaction.adminContentActivity.create({
        data: {
          action: "UPDATE",
          entityType: "step",
          entityId: step.id,
          entityName: step.title,
          summary: `Étape modifiée dans « ${process.title} »`,
          actorId: actor.id,
          actorName: actor.name,
        },
      });
      return step;
    });
  },

  async deleteStep(id: string, actor: ContentActor) {
    return prisma.$transaction(async (transaction) => {
      const step = await transaction.step.findUnique({
        where: { id },
        select: {
          id: true,
          title: true,
          process: { select: { title: true } },
          _count: { select: { fraudAlerts: true } },
        },
      });
      if (!step)
        throw new ProcessStepServiceError(
          "Cette étape n'existe plus.",
          "NOT_FOUND",
        );
      if (step._count.fraudAlerts)
        throw new ProcessStepServiceError(
          "Cette étape est liée à une ou plusieurs alertes de fraude et ne peut pas être supprimée.",
          "HAS_ALERTS",
        );
      await transaction.step.delete({ where: { id } });
      await transaction.adminContentActivity.create({
        data: {
          action: "DELETE",
          entityType: "step",
          entityId: step.id,
          entityName: step.title,
          summary: `Étape supprimée de « ${step.process.title} »`,
          actorId: actor.id,
          actorName: actor.name,
        },
      });
      return step;
    });
  },
};
