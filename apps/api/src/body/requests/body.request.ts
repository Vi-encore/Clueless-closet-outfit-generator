import { bodyProfileSchema } from '@closet/core';
import type { z } from 'zod';

/**
 * What `PUT /body` accepts: core's schema as it is, so the client's sliders and this check
 * share one set of limits. A field left out is saved as null: the profile is replaced whole.
 */
export const bodyRequestSchema = bodyProfileSchema;

export type BodyRequest = z.infer<typeof bodyRequestSchema>;
