import { z } from 'zod';

export const ApplicationTypeSchema = z.enum(['JOB', 'MASTER']);
export const ApplicationStatusSchema = z.enum([
  'TO_APPLY',
  'APPLIED',
  'INTERVIEW',
  'OFFER',
  'REJECTED',
]);

const BaseApplicationSchema = z.object({
  company: z.string().trim().min(2),
  roleTitle: z.string().trim().min(2),
  type: ApplicationTypeSchema,
  status: ApplicationStatusSchema,
  url: z
    .string()
    .trim()
    .url()
    .optional()
    .nullable()
    .or(z.literal('').transform(() => null)),
  salary: z.number().int().positive().optional().nullable(),
  appliedAt: z.coerce.date().optional(),
});

export const CreateApplicationSchema = BaseApplicationSchema.extend({
  type: ApplicationTypeSchema.default('JOB'),
  status: ApplicationStatusSchema.default('TO_APPLY'),
});

export const UpdateApplicationSchema = BaseApplicationSchema.partial().refine(
  (data) => Object.keys(data).length > 0,
  { message: 'Provide at least one field to update.' },
);

export const ListApplicationsQuerySchema = z.object({
  status: ApplicationStatusSchema.optional(),
  type: ApplicationTypeSchema.optional(),
  q: z.string().trim().optional(),
});

export type CreateApplicationDto = z.infer<typeof CreateApplicationSchema>;
export type UpdateApplicationDto = z.infer<typeof UpdateApplicationSchema>;
export type ListApplicationsQuery = z.infer<typeof ListApplicationsQuerySchema>;
