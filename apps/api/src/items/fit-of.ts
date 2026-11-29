import { dollFitSchema, type DollFit } from '@closet/core';

/**
 * The stored fit, read back through its schema. The column is JSON, so nothing stops a
 * hand-written row from holding something else; that reads as no fit, which is auto-fit,
 * rather than as a doll the client cannot draw.
 */
export function fitOf(stored: unknown): DollFit | null {
  const fit = dollFitSchema.safeParse(stored);

  return fit.success ? fit.data : null;
}
