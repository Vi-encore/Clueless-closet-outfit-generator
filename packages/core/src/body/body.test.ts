import { describe, expect, it } from 'vitest';
import { BODY_LIMITS, DOLL_BASES, bodyProfileSchema } from './body.constants.js';

describe('bodyProfileSchema', () => {
  it('takes nothing at all as nothing entered, on the default base', () => {
    expect(bodyProfileSchema.parse({})).toEqual({ dollBase: 'default' });
  });

  it('takes every measurement at the ends of its range, and none past them', () => {
    for (const [field, [low, high]] of Object.entries(BODY_LIMITS)) {
      expect(bodyProfileSchema.safeParse({ [field]: low }).success, `${field} ${low}`).toBe(true);
      expect(bodyProfileSchema.safeParse({ [field]: high }).success, `${field} ${high}`).toBe(true);
      expect(bodyProfileSchema.safeParse({ [field]: low - 1 }).success, `${field} ${low - 1}`).toBe(
        false,
      );
      expect(
        bodyProfileSchema.safeParse({ [field]: high + 1 }).success,
        `${field} ${high + 1}`,
      ).toBe(false);
    }
  });

  it('catches a slip of the keyboard, and a half centimetre', () => {
    const tooTall = bodyProfileSchema.safeParse({ heightCm: 1680 });
    expect(tooTall.success).toBe(false);
    expect(tooTall.error?.issues[0]?.path).toEqual(['heightCm']);

    expect(bodyProfileSchema.safeParse({ waistCm: 66.5 }).success).toBe(false);
  });

  it('takes null for a measurement or the skin tone, to clear it', () => {
    expect(bodyProfileSchema.parse({ heightCm: null, skinTone: null })).toEqual({
      heightCm: null,
      skinTone: null,
      dollBase: 'default',
    });
  });

  it('takes a skin tone only as #rrggbb', () => {
    expect(bodyProfileSchema.safeParse({ skinTone: '#E0B89A' }).success).toBe(true);
    expect(bodyProfileSchema.safeParse({ skinTone: 'beige' }).success).toBe(false);
    expect(bodyProfileSchema.safeParse({ skinTone: '#e0b89' }).success).toBe(false);
  });

  it('takes a base only from the vocabulary', () => {
    expect(DOLL_BASES).toEqual(['default', 'measured']);
    expect(bodyProfileSchema.parse({ dollBase: 'measured' }).dollBase).toBe('measured');
    expect(bodyProfileSchema.safeParse({ dollBase: 'photo' }).success).toBe(false);
  });
});
