import { FileText } from "lucide-react";
import SectionLayout from "@/app/admin/_components/shared/SectionLayout";
import { getAdminDocuments } from "@/lib/admin-documents";
import DocumentsManager from "../_components/sections/DocumentsManager";

export default async function DocumentsPage() {
  const result = await getAdminDocuments();
  if (!result.authorized)
    return (
      <p
        role="alert"
        className="rounded-md border border-border bg-card p-5 text-brand-ink"
      >
        Connectez-vous pour accéder à la gestion des documents.
      </p>
    );
  return (
    <SectionLayout
      title="Documents"
      subtitle="Gérez les modèles de documents proposés aux citoyens."
      action={
        <span className="hidden items-center gap-2 text-sm text-brand-ink-muted sm:inline-flex">
          <FileText className="size-4" aria-hidden="true" />
          {result.documents.length} document
          {result.documents.length === 1 ? "" : "s"}
        </span>
      }
    >
      <DocumentsManager documents={result.documents} />
    </SectionLayout>
  );
}
