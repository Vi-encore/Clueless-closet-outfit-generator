import { describe, expect, it } from 'vitest';
import {
  BODY_MARKS_GAP,
  DOLL_FIT_LIMITS,
  bodyMarksSchema,
  dollFitSchema,
} from './fit.constants.js';

const centred = { x: 0, y: 0, scale: 1, rotation: 0 };

describe('dollFitSchema', () => {
  it('takes an item where auto-fit put it', () => {
    expect(dollFitSchema.parse(centred)).toEqual(centred);
  });

  it('takes every field at the ends of its range, and none past them', () => {
    for (const [field, [low, high]] of Object.entries(DOLL_FIT_LIMITS)) {
      const at = (value: number) => dollFitSchema.safeParse({ ...centred, [field]: value });

      expect(at(low).success, `${field} ${low}`).toBe(true);
      expect(at(high).success, `${field} ${high}`).toBe(true);
      expect(at(low - 0.01).success, `${field} below`).toBe(false);
      expect(at(high + 0.01).success, `${field} above`).toBe(false);
    }
  });

  it('names the field that is out of range', () => {
    const tooBig = dollFitSchema.safeParse({ ...centred, scale: 5 });

    expect(tooBig.error?.issues[0]?.path).toEqual(['scale']);
  });

  it('wants all four numbers, and nothing that is not a number', () => {
    expect(dollFitSchema.safeParse({ x: 0, y: 0, scale: 1 }).success).toBe(false);
    expect(dollFitSchema.safeParse({ ...centred, x: '0' }).success).toBe(false);
    expect(dollFitSchema.safeParse({ ...centred, x: Number.NaN }).success).toBe(false);
  });

  it('never makes an item vanish or flip', () => {
    expect(DOLL_FIT_LIMITS.scale[0]).toBeGreaterThan(0);
  });
});

describe('bodyMarksSchema', () => {
  it('takes a body marked from a third to two thirds of the picture', () => {
    expect(bodyMarksSchema.parse({ left: 0.3, right: 0.7 })).toEqual({ left: 0.3, right: 0.7 });
  });

  it('takes the whole picture, and nothing past its edges', () => {
    expect(bodyMarksSchema.safeParse({ left: 0, right: 1 }).success).toBe(true);
    expect(bodyMarksSchema.safeParse({ left: -0.1, right: 0.5 }).success).toBe(false);
    expect(bodyMarksSchema.safeParse({ left: 0.5, right: 1.1 }).success).toBe(false);
  });

  it('refuses marks the wrong way round, naming the right one', () => {
    const backwards = bodyMarksSchema.safeParse({ left: 0.6, right: 0.4 });

    expect(backwards.success).toBe(false);
    expect(backwards.error?.issues[0]?.path).toEqual(['right']);
  });

  it('keeps the marks at least the gap apart', () => {
    expect(bodyMarksSchema.safeParse({ left: 0.4, right: 0.4 + BODY_MARKS_GAP }).success).toBe(
      true,
    );
    expect(bodyMarksSchema.safeParse({ left: 0.4, right: 0.45 }).success).toBe(false);
  });

  it('wants both marks', () => {
    expect(bodyMarksSchema.safeParse({ left: 0.3 }).success).toBe(false);
  });
});
