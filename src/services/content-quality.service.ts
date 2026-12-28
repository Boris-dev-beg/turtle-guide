import { prisma } from "@/lib/prisma";

export type ContentIssue = { id: string; type: string; title: string; detail: string; href: string; severity: "error" | "warning" };

export const contentQualityService = {
  async getIssues(): Promise<ContentIssue[]> {
    const [procedures, processes, steps, documents] = await Promise.all([
      prisma.procedure.findMany({ select: { id: true, title: true, image: true, legalBasis: true, description: true, isActive: true, _count: { select: { questions: true } } } }),
      prisma.process.findMany({ select: { id: true, title: true, _count: { select: { steps: true } } } }),
      prisma.step.findMany({ select: { id: true, title: true, administrativeBodyId: true, processId: true, _count: { select: { documents: true } } } }),
      prisma.document.findMany({ select: { id: true, name: true, contentUrl: true, sourceUrl: true, _count: { select: { steps: true } } } }),
    ]);
    const issues: ContentIssue[] = [];
    for (const item of procedures) {
      if (!item.image.trim()) issues.push({ id: `procedure-image-${item.id}`, type: "Procédure", title: item.title, detail: "Image de présentation manquante.", href: "/admin/manage-content/procedures", severity: "warning" });
      if (!item.legalBasis.trim()) issues.push({ id: `procedure-law-${item.id}`, type: "Procédure", title: item.title, detail: "Référence légale manquante.", href: "/admin/manage-content/procedures", severity: "warning" });
      if (!item.description.trim()) issues.push({ id: `procedure-description-${item.id}`, type: "Procédure", title: item.title, detail: "Description manquante.", href: "/admin/manage-content/procedures", severity: "warning" });
      if (item.isActive && item._count.questions === 0) issues.push({ id: `procedure-questions-${item.id}`, type: "Procédure", title: item.title, detail: "Procédure publiée sans question dans son questionnaire.", href: "/admin/manage-content/procedures", severity: "error" });
    }
    for (const item of processes) if (!item._count.steps) issues.push({ id: `process-steps-${item.id}`, type: "Démarche", title: item.title, detail: "Aucune étape n'est associée à cette démarche.", href: "/admin/manage-content/processes&step", severity: "error" });
    for (const item of steps) if (!item.administrativeBodyId) issues.push({ id: `step-body-${item.id}`, type: "Étape", title: item.title, detail: "Aucun corps administratif n'est renseigné (à vérifier si l'étape nécessite un guichet).", href: "/admin/manage-content/processes&step", severity: "warning" });
    for (const item of documents) {
      if (!item.contentUrl.trim()) issues.push({ id: `document-file-${item.id}`, type: "Document", title: item.name, detail: "Lien vers le fichier PDF manquant.", href: "/admin/manage-content/documents", severity: "error" });
      if (!item.sourceUrl) issues.push({ id: `document-source-${item.id}`, type: "Document", title: item.name, detail: "Source officielle non renseignée.", href: "/admin/manage-content/documents", severity: "warning" });
      if (item._count.steps === 0) issues.push({ id: `document-step-${item.id}`, type: "Document", title: item.name, detail: "Document non associé à une étape.", href: "/admin/manage-content/documents", severity: "warning" });
    }
    return issues;
  },
};
