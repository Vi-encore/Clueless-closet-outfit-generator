import type { DollBase } from '@closet/core';

/**
 * A person's body profile as the API answers it: every measurement in whole centimetres or
 * null, and no owner id, since it is only ever the caller's own.
 */
export interface BodyView {
  heightCm: number | null;
  bustCm: number | null;
  waistCm: number | null;
  hipsCm: number | null;
  shoulderCm: number | null;
  inseamCm: number | null;
  skinTone: string | null;
  dollBase: DollBase;
}
