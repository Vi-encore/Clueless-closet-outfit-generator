import { z } from 'zod';

/**
 * How far an item's own fit may move it from where auto-fit put it. Shifts are in widths
 * of the line the item hangs from (the shoulders, hips or feet), so a fit sits the same on
 * any base; scale multiplies the auto-fit width; rotation is a tilt in degrees, clockwise.
 */
export const DOLL_FIT_LIMITS = {
  x: [-1, 1],
  y: [-1, 1],
  scale: [0.4, 4],
  rotation: [-45, 45],
} as const;

export type DollFitField = keyof typeof DOLL_FIT_LIMITS;

const within = (field: DollFitField) =>
  z.number().min(DOLL_FIT_LIMITS[field][0]).max(DOLL_FIT_LIMITS[field][1]);

/** An item's own place on the doll, set by hand on top of auto-fit. */
export const dollFitSchema = z.object({
  x: within('x'),
  y: within('y'),
  scale: within('scale'),
  rotation: within('rotation'),
});

export type DollFit = z.infer<typeof dollFitSchema>;

/** The narrowest an item's marked body may be, as a share of its picture's width. */
export const BODY_MARKS_GAP = 0.1;

const share = z.number().min(0).max(1);

/**
 * Where an item's body starts and ends across its cut-out, as shares of the picture's
 * width from its left edge: sleeves spread out beyond them do not set the item's size.
 * A hair of slack in the gap, so marks stepped by hundredths land on it exactly.
 */
export const bodyMarksSchema = z
  .object({ left: share, right: share })
  .refine(({ left, right }) => right - left >= BODY_MARKS_GAP - 1e-9, {
    error: `The right mark must be at least ${BODY_MARKS_GAP} right of the left one`,
    path: ['right'],
  });

export type BodyMarks = z.infer<typeof bodyMarksSchema>;
