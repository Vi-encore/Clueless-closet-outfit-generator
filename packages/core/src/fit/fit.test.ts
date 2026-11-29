import { describe, expect, it } from 'vitest';
import { DOLL_FIT_LIMITS, dollFitSchema } from './fit.constants.js';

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
