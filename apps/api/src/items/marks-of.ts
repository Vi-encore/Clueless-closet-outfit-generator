import { bodyMarksSchema, type BodyMarks } from '@closet/core';

/**
 * The stored marks of an item's body, read back through their schema. Like the fit, the
 * column is JSON, so anything else in it reads as no marks rather than as marks the
 * client would place a picture by.
 */
export function marksOf(stored: unknown): BodyMarks | null {
  const marks = bodyMarksSchema.safeParse(stored);

  return marks.success ? marks.data : null;
}
