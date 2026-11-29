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
 * What a doll can be drawn on: the standard mannequin, one made from the person's
 * measurements, or their own full-length photo.
 */
export const DOLL_BASES = ['default', 'measured', 'photo'] as const;

export type DollBase = (typeof DOLL_BASES)[number];

const measurement = (key: MeasurementKey) =>
  z.int().min(BODY_LIMITS[key][0]).max(BODY_LIMITS[key][1]).nullable().optional();

/**
 * A person's body profile as a form sends it: every measurement optional, null to clear it,
 * a skin tone as `#rrggbb` or null for the neutral grey, the base the dolls stand on, and a
 * full-length photo, which the photo base needs and any other base may keep.
 */
const share = z.number().gt(0).max(1);

/**
 * Where a doll's body lines are, as shares of its frame: heights from the top, widths
 * centred. The lines are in order from the shoulders down, or the doll is upside down.
 */
export const anchorsSchema = z
  .object({
    shoulderY: share,
    shoulderWidth: share,
    waistY: share,
    hipWidth: share,
    ankleY: share,
    feetWidth: share,
  })
  .refine(({ shoulderY, waistY }) => shoulderY < waistY, {
    error: 'The waist must be below the shoulders',
    path: ['waistY'],
  })
  .refine(({ waistY, ankleY }) => waistY < ankleY, {
    error: 'The ankles must be below the waist',
    path: ['ankleY'],
  });

export type AnchorsInput = z.infer<typeof anchorsSchema>;

/** A person's full-length photo as a doll base: where it is stored, its size, its lines. */
export const photoBaseSchema = z.object({
  key: z.string().min(1),
  width: z.int().positive(),
  height: z.int().positive(),
  anchors: anchorsSchema,
});

export type PhotoBaseInput = z.infer<typeof photoBaseSchema>;

export const bodyProfileSchema = z
  .object({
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
    photo: photoBaseSchema.nullable().optional(),
  })
  .refine(({ dollBase, photo }) => dollBase !== 'photo' || (photo ?? null) !== null, {
    error: 'The photo base needs a photo',
    path: ['dollBase'],
  });

export type BodyProfileInput = z.infer<typeof bodyProfileSchema>;
