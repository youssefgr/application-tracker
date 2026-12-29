import {
  ApplicationStatusSchema,
  ApplicationTypeSchema,
} from '@tracker/shared';
import { z } from 'zod';

export const ListApplicationsQuerySchema = z.object({
  status: ApplicationStatusSchema.optional(),
  type: ApplicationTypeSchema.optional(),
  q: z.string().trim().optional(),
});

export type ListApplicationsQuery = z.infer<typeof ListApplicationsQuerySchema>;
