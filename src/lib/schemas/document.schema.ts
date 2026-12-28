import { z } from "zod";

const httpsUrl = z.string().url("Saisissez une URL valide.").refine((value) => value.startsWith("https://"), "L'URL doit utiliser HTTPS.");

export const documentSchema = z.object({
  name: z.string().trim().min(2, "Le nom doit contenir au moins 2 caractères.").max(180),
  price: z.coerce.number().finite().min(0, "Le prix ne peut pas être négatif."),
  customizable: z.boolean(),
  legalWarning: z.string().trim().max(600).optional().transform((value) => value || undefined),
  contentUrl: z.string().trim().min(1, "Le lien du PDF est obligatoire.").refine((value) => value.startsWith("/documents/") || httpsUrl.safeParse(value).success, "Utilisez un chemin /documents/... ou une URL HTTPS."),
  sourceUrl: z.union([z.literal(""), httpsUrl]).optional().transform((value) => value || undefined),
});

export type DocumentInput = z.infer<typeof documentSchema>;
