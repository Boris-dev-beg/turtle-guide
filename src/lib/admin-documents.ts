"use server";

import { revalidatePath } from "next/cache";
import { getAuthorizedUser } from "@/lib/AuthorizedUser";
import {
  AdminDocumentError,
  adminDocumentService,
} from "@/services/admin-documents.service";
import type { DocumentInput } from "@/lib/schemas/document.schema";

export async function getAdminDocuments() {
  const user = await getAuthorizedUser();
  if (!user) return { authorized: false as const, documents: [] };
  return {
    authorized: true as const,
    documents: await adminDocumentService.getAll(),
  };
}

export async function saveAdminDocument(
  id: string | null,
  input: DocumentInput,
) {
  const user = await getAuthorizedUser();
  if (!user) return { success: false, message: "Accès administrateur requis." };
  try {
    const data = adminDocumentService.validate(input);
    const actor = { id: user.id, name: user.name };
    const result = id
      ? await adminDocumentService.update(id, data, actor)
      : await adminDocumentService.create(data, actor);
    revalidateAdminDocuments();
    return {
      success: true,
      message: `Le document « ${result.name} » a été ${id ? "modifié" : "créé"}.`,
    };
  } catch (error) {
    return {
      success: false,
      message:
        error instanceof AdminDocumentError
          ? error.message
          : "L'enregistrement du document a échoué.",
    };
  }
}

export async function deleteAdminDocument(id: string) {
  const user = await getAuthorizedUser();
  if (!user) return { success: false, message: "Accès administrateur requis." };
  try {
    await adminDocumentService.delete(id, { id: user.id, name: user.name });
    revalidateAdminDocuments();
    return { success: true, message: "Le document a été supprimé." };
  } catch (error) {
    return {
      success: false,
      message:
        error instanceof AdminDocumentError
          ? error.message
          : "La suppression du document a échoué.",
    };
  }
}

function revalidateAdminDocuments() {
  revalidatePath("/admin/manage-content/documents");
  revalidatePath("/admin/manage-content/quality");
  revalidatePath("/admin/manage-content/processes&step");
  revalidatePath("/documents", "layout");
}
