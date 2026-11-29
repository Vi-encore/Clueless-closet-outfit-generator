import { describe, expect, it } from 'vitest';
import {
  BODY_LIMITS,
  DOLL_BASES,
  PHOTO_TURN,
  anchorsSchema,
  bodyProfileSchema,
  photoBaseSchema,
} from './body.constants.js';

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
    expect(DOLL_BASES).toEqual(['default', 'measured', 'photo']);
    expect(bodyProfileSchema.parse({ dollBase: 'measured' }).dollBase).toBe('measured');
    expect(bodyProfileSchema.safeParse({ dollBase: 'avatar' }).success).toBe(false);
  });
});

const standing = {
  shoulderY: 0.2,
  shoulderWidth: 0.36,
  waistY: 0.42,
  hipWidth: 0.34,
  ankleY: 0.88,
  feetWidth: 0.3,
};

const photo = { key: 'body/u/p.webp', width: 600, height: 1400, anchors: standing };

describe('anchorsSchema', () => {
  it('takes lines in order, every one a share of the frame', () => {
    expect(anchorsSchema.parse(standing)).toEqual(standing);
  });

  it('refuses a waist above the shoulders, naming the waist', () => {
    const upsideDown = anchorsSchema.safeParse({ ...standing, waistY: 0.1 });

    expect(upsideDown.success).toBe(false);
    expect(upsideDown.error?.issues[0]?.path).toEqual(['waistY']);
  });

  it('refuses ankles above the waist, and anything off the frame', () => {
    expect(anchorsSchema.safeParse({ ...standing, ankleY: 0.3 }).success).toBe(false);
    expect(anchorsSchema.safeParse({ ...standing, hipWidth: 1.2 }).success).toBe(false);
    expect(anchorsSchema.safeParse({ ...standing, shoulderWidth: 0 }).success).toBe(false);
  });
});

describe('the height of the hips', () => {
  it('may be left out, and is kept between the waist and the ankles when given', () => {
    expect(anchorsSchema.safeParse(standing).success).toBe(true);
    expect(anchorsSchema.safeParse({ ...standing, hipY: 0.5 }).success).toBe(true);

    const aboveTheWaist = anchorsSchema.safeParse({ ...standing, hipY: 0.3 });
    expect(aboveTheWaist.success).toBe(false);
    expect(aboveTheWaist.error?.issues[0]?.path).toEqual(['hipY']);

    expect(anchorsSchema.safeParse({ ...standing, hipY: 0.95 }).success).toBe(false);
  });
});

describe('photoBaseSchema', () => {
  it('takes a key, a size in whole pixels, and anchors', () => {
    expect(photoBaseSchema.parse(photo)).toEqual({ ...photo, rotation: 0 });
    expect(photoBaseSchema.safeParse({ ...photo, width: 0 }).success).toBe(false);
    expect(photoBaseSchema.safeParse({ ...photo, height: 10.5 }).success).toBe(false);
  });
});

describe('a base photo turned to stand straight', () => {
  it('is straight unless said otherwise', () => {
    expect(photoBaseSchema.parse(photo).rotation).toBe(0);
  });

  it('turns a little either way, and no further', () => {
    expect(photoBaseSchema.safeParse({ ...photo, rotation: -PHOTO_TURN }).success).toBe(true);
    expect(photoBaseSchema.safeParse({ ...photo, rotation: 2.5 }).success).toBe(true);
    expect(photoBaseSchema.safeParse({ ...photo, rotation: PHOTO_TURN + 1 }).success).toBe(false);
  });
});

describe('bodyProfileSchema with a photo', () => {
  it('offers the photo base', () => {
    expect(DOLL_BASES).toContain('photo');
  });

  it('takes the photo base with a photo, and none without, naming the base', () => {
    expect(bodyProfileSchema.safeParse({ dollBase: 'photo', photo }).success).toBe(true);

    const bare = bodyProfileSchema.safeParse({ dollBase: 'photo', photo: null });

    expect(bare.success).toBe(false);
    expect(bare.error?.issues[0]?.path).toEqual(['dollBase']);
  });

  it('keeps a photo on another base, ready to be chosen later', () => {
    expect(bodyProfileSchema.safeParse({ dollBase: 'measured', photo }).success).toBe(true);
  });
});
