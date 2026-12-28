import { prisma } from "@/lib/prisma";
import {
  documentSchema,
  type DocumentInput,
} from "@/lib/schemas/document.schema";

export class AdminDocumentError extends Error {
  constructor(
    message: string,
    public readonly code: "INVALID_INPUT" | "NOT_FOUND" | "IN_USE",
  ) {
    super(message);
    this.name = "AdminDocumentError";
  }
}

export const adminDocumentService = {
  validate(input: unknown): DocumentInput {
    const parsed = documentSchema.safeParse(input);
    if (!parsed.success)
      throw new AdminDocumentError(
        parsed.error.issues[0]?.message ?? "Document invalide.",
        "INVALID_INPUT",
      );
    return parsed.data;
  },
  async getAll() {
    const rows = await prisma.document.findMany({
      orderBy: { updatedAt: "desc" },
      include: { _count: { select: { steps: true, purchases: true } } },
    });
    return rows.map((row) => ({ ...row, price: Number(row.price) }));
  },
  async create(input: DocumentInput, actor: { id: string; name: string }) {
    return prisma.$transaction(async (db) => {
      const document = await db.document.create({ data: input });
      await db.adminContentActivity.create({
        data: {
          action: "CREATE",
          entityType: "document",
          entityId: document.id,
          entityName: document.name,
          summary: "Document créé",
          actorId: actor.id,
          actorName: actor.name,
        },
      });
      return document;
    });
  },
  async update(
    id: string,
    input: DocumentInput,
    actor: { id: string; name: string },
  ) {
    try {
      return await prisma.$transaction(async (db) => {
        const document = await db.document.update({
          where: { id },
          data: input,
        });
        await db.adminContentActivity.create({
          data: {
            action: "UPDATE",
            entityType: "document",
            entityId: document.id,
            entityName: document.name,
            summary: "Document modifié",
            actorId: actor.id,
            actorName: actor.name,
          },
        });
        return document;
      });
    } catch (error) {
      if (isMissing(error))
        throw new AdminDocumentError("Ce document n'existe plus.", "NOT_FOUND");
      throw error;
    }
  },
  async delete(id: string, actor: { id: string; name: string }) {
    return prisma.$transaction(async (db) => {
      const document = await db.document.findUnique({
        where: { id },
        include: { _count: { select: { steps: true, purchases: true } } },
      });
      if (!document)
        throw new AdminDocumentError("Ce document n'existe plus.", "NOT_FOUND");
      if (document._count.steps || document._count.purchases)
        throw new AdminDocumentError(
          "Ce document est déjà associé à une étape ou à des achats. Retirez ces associations avant de le supprimer.",
          "IN_USE",
        );
      await db.document.delete({ where: { id } });
      await db.adminContentActivity.create({
        data: {
          action: "DELETE",
          entityType: "document",
          entityId: document.id,
          entityName: document.name,
          summary: "Document supprimé",
          actorId: actor.id,
          actorName: actor.name,
        },
      });
      return document;
    });
  },
};

function isMissing(error: unknown) {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === "P2025"
  );
}
