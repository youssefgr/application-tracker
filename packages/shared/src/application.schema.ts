import { z } from "zod";

export const ApplicationTypeSchema = z.enum(["JOB", "MASTER"]);

export const ApplicationStatusSchema = z.enum([
  "TO_APPLY",
  "APPLIED",
  "INTERVIEW",
  "OFFER",
  "REJECTED",
]);

export const CreateApplicationSchema = z.object({
  company: z.string().trim().min(2, "Le nom doit contenir au moins 2 caractères"),
  roleTitle: z.string().trim().min(2, "L'intitulé du poste est requis"),
  type: ApplicationTypeSchema.default("JOB"),
  status: ApplicationStatusSchema.default("TO_APPLY"),
  url: z.string().url("URL invalide").optional().or(z.literal("")),
  salary: z.number().int().positive().optional(),
});

export const UpdateApplicationSchema = CreateApplicationSchema.partial();

export type ApplicationType = z.infer<typeof ApplicationTypeSchema>;
export type ApplicationStatus = z.infer<typeof ApplicationStatusSchema>;
export type CreateApplicationDto = z.infer<typeof CreateApplicationSchema>;
export type UpdateApplicationDto = z.infer<typeof UpdateApplicationSchema>;