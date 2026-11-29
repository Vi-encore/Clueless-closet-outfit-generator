import type { AnchorsInput, DollBase } from '@closet/core';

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
  /** The base photo, or null when there is none. */
  photo: BodyPhotoView | null;
}

/** A base photo as the API answers it: its key to send back, a short-lived link to it. */
export interface BodyPhotoView {
  key: string;
  url: string;
  width: number;
  height: number;
  anchors: AnchorsInput;
  /** Degrees clockwise it is drawn turned. */
  rotation: number;
}
