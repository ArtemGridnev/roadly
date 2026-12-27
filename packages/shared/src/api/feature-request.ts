import { z } from 'zod';
import {
  FEATURE_REQUEST_DESCRIPTION_MAX,
  FEATURE_REQUEST_TITLE_MAX,
} from './limits';
import { requestStatusSchema } from '../types/request-status';

export const createFeatureRequestSchema = z.object({
  title: z.string().min(1).max(FEATURE_REQUEST_TITLE_MAX),
  description: z.string().min(1).max(FEATURE_REQUEST_DESCRIPTION_MAX),
  status: requestStatusSchema.optional(),
});

export type CreateFeatureRequestInput = z.infer<
  typeof createFeatureRequestSchema
>;

export const updateFeatureRequestSchema = createFeatureRequestSchema.partial();

export type UpdateFeatureRequestInput = z.infer<
  typeof updateFeatureRequestSchema
>;

export const findFeatureRequestsQuerySchema = z.object({
  status: requestStatusSchema.optional(),
});

export type FindFeatureRequestsQuery = z.infer<
  typeof findFeatureRequestsQuerySchema
>;
