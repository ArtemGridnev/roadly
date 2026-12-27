import { z } from 'zod';
import { EMAIL_MAX, ID_MAX, NAME_MAX } from './limits';

export const createContactSchema = z.object({
  externalId: z.string().min(1).max(ID_MAX),
  name: z.string().min(1).max(NAME_MAX),
  email: z.string().email().max(EMAIL_MAX),
});

export type CreateContactInput = z.infer<typeof createContactSchema>;

export const updateContactSchema = createContactSchema.partial();

export type UpdateContactInput = z.infer<typeof updateContactSchema>;
