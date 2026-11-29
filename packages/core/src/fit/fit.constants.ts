import { z } from 'zod';

/**
 * How far an item's own fit may move it from where auto-fit put it. Shifts are in widths
 * of the line the item hangs from (the shoulders, hips or feet), so a fit sits the same on
 * any base; scale multiplies the auto-fit width; rotation is a tilt in degrees, clockwise.
 */
export const DOLL_FIT_LIMITS = {
  x: [-1, 1],
  y: [-1, 1],
  scale: [0.4, 2.5],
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
