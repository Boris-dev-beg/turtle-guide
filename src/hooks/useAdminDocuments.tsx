"use client";

import { useMutation } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { deleteAdminDocument, saveAdminDocument } from "@/lib/admin-documents";
import type { DocumentInput } from "@/lib/schemas/document.schema";

export function useAdminDocuments() {
  const router = useRouter();
  
  const save = useMutation({
    mutationFn: async ({
      id,
      input,
    }: {
      id: string | null;
      input: DocumentInput;
    }) => {
      const result = await saveAdminDocument(id, input);
      if (!result.success) throw new Error(result.message);
      return result.message;
    },
    onSuccess: () => router.refresh(),
  });
  const remove = useMutation({
    mutationFn: async (id: string) => {
      const result = await deleteAdminDocument(id);
      if (!result.success) throw new Error(result.message);
      return result.message;
    },
    onSuccess: () => router.refresh(),
  });
  return {
    saveDocument: save.mutateAsync,
    deleteDocument: remove.mutateAsync,
    isSaving: save.isPending,
    isDeleting: remove.isPending,
  };
}
