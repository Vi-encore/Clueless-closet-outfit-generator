import { z } from 'zod';

/**
 * What each measurement may be, in whole centimetres: wide enough for any adult, narrow
 * enough to catch a slip of the keyboard (1680 for 168). The API refuses outside these and
 * the client's sliders stop at them, so the two cannot disagree.
 */
export const BODY_LIMITS = {
  heightCm: [120, 220],
  bustCm: [60, 160],
  waistCm: [45, 150],
  hipsCm: [60, 170],
  shoulderCm: [28, 60],
  inseamCm: [55, 110],
} as const;

export type MeasurementKey = keyof typeof BODY_LIMITS;

/**
 * What a doll can be drawn on: the standard mannequin, or one made from the person's
 * measurements. A base from their own photo joins this list with `add-photo-doll-base`.
 */
export const DOLL_BASES = ['default', 'measured'] as const;

export type DollBase = (typeof DOLL_BASES)[number];

const measurement = (key: MeasurementKey) =>
  z.int().min(BODY_LIMITS[key][0]).max(BODY_LIMITS[key][1]).nullable().optional();

/**
 * A person's body profile as a form sends it: every measurement optional, null to clear it,
 * a skin tone as `#rrggbb` or null for the neutral grey, and the base the dolls stand on.
 */
export const bodyProfileSchema = z.object({
  heightCm: measurement('heightCm'),
  bustCm: measurement('bustCm'),
  waistCm: measurement('waistCm'),
  hipsCm: measurement('hipsCm'),
  shoulderCm: measurement('shoulderCm'),
  inseamCm: measurement('inseamCm'),
  skinTone: z
    .string()
    .regex(/^#[0-9a-f]{6}$/i, { error: 'Expected a colour like #e0b89a' })
    .nullable()
    .optional(),
  dollBase: z.enum(DOLL_BASES).default('default'),
});

export type BodyProfileInput = z.infer<typeof bodyProfileSchema>;
