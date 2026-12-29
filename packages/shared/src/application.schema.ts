import { z } from "zod";

export const ApplicationTypeSchema = z.enum(["JOB", "MASTER"]);

export const ApplicationStatusSchema = z.enum([
  "TO_APPLY",
  "APPLIED",
  "INTERVIEW",
  "OFFER",
  "REJECTED",
]);

const BaseApplicationSchema = z.object({
  company: z.string().trim().min(2, "Le nom doit contenir au moins 2 caractères"),
  roleTitle: z.string().trim().min(2, "L'intitulé du poste est requis"),
  type: ApplicationTypeSchema,
  status: ApplicationStatusSchema,
  url: z
    .string()
    .trim()
    .url("URL invalide")
    .optional()
    .nullable()
    .or(z.literal("").transform(() => null)),
  salary: z.number().int().positive().optional().nullable(),
  appliedAt: z.coerce.date().optional(),
});

export const CreateApplicationSchema = BaseApplicationSchema.extend({
  type: ApplicationTypeSchema.default("JOB"),
  status: ApplicationStatusSchema.default("TO_APPLY"),
});

export const UpdateApplicationSchema = BaseApplicationSchema.partial().refine(
  (data) => Object.keys(data).length > 0,
  { message: "Fournissez au moins un champ à modifier." },
);

export type ApplicationType = z.infer<typeof ApplicationTypeSchema>;
export type ApplicationStatus = z.infer<typeof ApplicationStatusSchema>;
export type CreateApplicationDto = z.infer<typeof CreateApplicationSchema>;
export type UpdateApplicationDto = z.infer<typeof UpdateApplicationSchema>;
