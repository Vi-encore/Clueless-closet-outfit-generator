import { SLOTS, colorSchema } from '@closet/core';
import { z } from 'zod';

/** How many of the most worn items the statistics name. */
export const MOST_WORN = 5;

/** A colours column read back through its schema rather than cast: JSON is whatever wrote it. */
export const colorsColumnSchema = z.array(colorSchema);

/** The slot column read back as a slot of the vocabulary, for the same reason. */
export const slotColumnSchema = z.enum(SLOTS);

/** How long unworn can be asked about, in days; anything else is refused. */
export const UNWORN_DAYS = ['30', '90', '180'] as const;

export const DEFAULT_UNWORN_DAYS = '90';

export const DAY_MS = 24 * 60 * 60 * 1000;

/** The id half of an unworn cursor: whatever the API's ids are, zod's uuid says. */
export const cursorIdSchema = z.uuid();
