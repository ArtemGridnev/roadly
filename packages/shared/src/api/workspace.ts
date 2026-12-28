import { z } from 'zod';
import { NAME_MAX, SLUG_MAX, SLUG_MIN, SLUG_PATTERN } from './limits';

export const createWorkspaceSchema = z.object({
  name: z.string().min(1).max(NAME_MAX),
  slug: z
    .string()
    .min(1)
    .min(SLUG_MIN)
    .max(SLUG_MAX)
    .regex(SLUG_PATTERN),
});

export type CreateWorkspaceInput = z.infer<typeof createWorkspaceSchema>;

export const updateWorkspaceSchema = createWorkspaceSchema.partial();

export type UpdateWorkspaceInput = z.infer<typeof updateWorkspaceSchema>;
