import { z } from 'zod';
import { EMAIL_MAX, NAME_MAX, PASSWORD_MAX, PASSWORD_MIN } from './limits';
import { languageSchema } from '../types/language';

export const createAgentSchema = z.object({
  name: z.string().min(1).max(NAME_MAX),
  email: z.string().email().max(EMAIL_MAX),
  password: z
    .string()
    .min(PASSWORD_MIN)
    .max(PASSWORD_MAX)
    .regex(/[a-z]/)
    .regex(/[A-Z]/)
    .regex(/[0-9]/),
  language: languageSchema.optional(),
});

export type CreateAgentInput = z.infer<typeof createAgentSchema>;

export const updateAgentSchema = createAgentSchema.partial();

export type UpdateAgentInput = z.infer<typeof updateAgentSchema>;

export const updateCurrentAgentSchema = z.object({
  language: languageSchema,
});

export type UpdateCurrentAgentInput = z.infer<typeof updateCurrentAgentSchema>;
