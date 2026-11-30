import { z } from "zod";

export const processSchema = z.object({
  title: z
    .string()
    .trim()
    .min(2, "Le titre doit contenir au moins 2 caractères.")
    .max(150, "Le titre ne peut pas dépasser 150 caractères."),
  description: z
    .string()
    .trim()
    .min(5, "La description doit contenir au moins 5 caractères.")
    .max(1000, "La description ne peut pas dépasser 1 000 caractères."),
});

export const stepSchema = z.object({
  processId: z.string().trim().min(1, "La démarche est requise."),
  title: z
    .string()
    .trim()
    .min(2, "Le titre doit contenir au moins 2 caractères.")
    .max(150, "Le titre ne peut pas dépasser 150 caractères."),
  description: z
    .string()
    .trim()
    .min(5, "La description doit contenir au moins 5 caractères.")
    .max(1000, "La description ne peut pas dépasser 1 000 caractères."),
  administrativeBodyId: z.string().trim().optional().default(""),
  documentIds: z
    .array(z.string().trim().min(1))
    .max(50, "Sélectionnez au maximum 50 documents."),
});

export type ProcessInput = z.infer<typeof processSchema>;
export type StepInput = {
  processId: string;
  title: string;
  description: string;
  administrativeBodyId?: string;
  documentIds: string[];
};

export type AdminProcessRow = {
  id: string;
  title: string;
  description: string;
  createdAt: Date;
  steps: Array<{
    id: string;
    title: string;
    description: string;
    createdAt: Date;
    administrativeBody: { id: string; name: string } | null;
    documents: Array<{ id: string; name: string }>;
    _count: { fraudAlerts: number };
  }>;
  _count: { steps: number; answerOptions: number; folders: number };
};

export type AdminStepOptions = {
  administrativeBodies: Array<{ id: string; name: string }>;
  documents: Array<{ id: string; name: string }>;
};
