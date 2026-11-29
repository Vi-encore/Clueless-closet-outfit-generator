import { BODY_LIMITS } from '@closet/core';
import { describe, expect, it } from 'vitest';
import type { Mannequin } from './doll.interfaces';
import { MANNEQUIN } from './mannequin';
import { mannequinFrom } from './mannequin-from';

/** Every point of the outline, read as x and y pairs. */
const pointsOf = ({ body }: Mannequin) => {
  const numbers = (body.match(/-?\d+(\.\d+)?/g) ?? []).map(Number);
  return numbers.flatMap((value, index) =>
    index % 2 === 0 ? [{ x: value, y: numbers[index + 1] ?? Number.NaN }] : [],
  );
};

const inOrder = ({ anchors }: Mannequin) =>
  anchors.shoulderY < anchors.waistY && anchors.waistY < anchors.ankleY;

describe('mannequinFrom', () => {
  it('widens the hip line with the hips and leaves the shoulders alone', () => {
    const narrow = mannequinFrom({ heightCm: 168, hipsCm: 90 });
    const wide = mannequinFrom({ heightCm: 168, hipsCm: 110 });

    expect(wide.anchors.hipWidth).toBeGreaterThan(narrow.anchors.hipWidth);
    expect(wide.anchors.shoulderWidth).toBe(narrow.anchors.shoulderWidth);
    expect(wide.body).not.toBe(narrow.body);
  });

  it('widens the shoulder line with the shoulders', () => {
    const narrow = mannequinFrom({ shoulderCm: 34 });
    const wide = mannequinFrom({ shoulderCm: 44 });

    expect(wide.anchors.shoulderWidth).toBeGreaterThan(narrow.anchors.shoulderWidth);
  });

  it('makes a whole mannequin from an empty profile, its lines in order', () => {
    const mannequin = mannequinFrom({});

    expect(mannequin.body.length).toBeGreaterThan(0);
    expect(inOrder(mannequin)).toBe(true);
  });

  it('takes nulls as empty', () => {
    expect(mannequinFrom({ heightCm: null, hipsCm: null })).toEqual(mannequinFrom({}));
  });

  it('looks like the standard mannequin when nothing is entered', () => {
    const { anchors } = mannequinFrom({});

    for (const [line, value] of Object.entries(MANNEQUIN.anchors)) {
      expect(anchors[line as keyof typeof anchors]).toBeCloseTo(value, 1);
    }
  });

  it('raises the waist for longer legs', () => {
    const short = mannequinFrom({ heightCm: 168, inseamCm: 75 });
    const long = mannequinFrom({ heightCm: 168, inseamCm: 90 });

    expect(long.anchors.waistY).toBeLessThan(short.anchors.waistY);
  });

  it('keeps every line in order and the outline in its frame at the limits', () => {
    const [lowest, highest] = [0, 1].map((end) =>
      mannequinFrom(
        Object.fromEntries(Object.entries(BODY_LIMITS).map(([key, limits]) => [key, limits[end]])),
      ),
    );
    // A short body with the longest legs, and a tall one with the shortest.
    const oddOnes = [
      mannequinFrom({ heightCm: 120, inseamCm: 110 }),
      mannequinFrom({ heightCm: 220, inseamCm: 55 }),
    ];

    for (const mannequin of [lowest, highest, ...oddOnes]) {
      if (mannequin === undefined) {
        throw new Error('no mannequin made');
      }
      expect(inOrder(mannequin)).toBe(true);
      expect(mannequin.anchors.hipWidth).toBeLessThanOrEqual(0.9);
      expect(mannequin.anchors.shoulderWidth).toBeLessThanOrEqual(0.9);
      for (const { x, y } of pointsOf(mannequin)) {
        expect(x).toBeGreaterThanOrEqual(0);
        expect(x).toBeLessThanOrEqual(mannequin.width);
        expect(y).toBeGreaterThanOrEqual(0);
        expect(y).toBeLessThanOrEqual(mannequin.height);
      }
    }
  });

  it('starts tops where the shoulders start, so none of the figure shows above them', () => {
    for (const mannequin of [mannequinFrom({}), mannequinFrom({ shoulderCm: 44 })]) {
      const neck = mannequin.head.r * 0.45;
      const line = mannequin.anchors.shoulderY * mannequin.height;
      const besideTheNeck = pointsOf(mannequin).filter(
        ({ x }) => Math.abs(x - mannequin.width / 2) > neck + 0.5,
      );

      for (const { y } of besideTheNeck) {
        expect(y).toBeGreaterThanOrEqual(line - 0.1);
      }
    }
  });

  it('keeps the standard frame, so a measured doll fills the same box', () => {
    const { width, height } = mannequinFrom({ heightCm: 190 });

    expect({ width, height }).toEqual({ width: MANNEQUIN.width, height: MANNEQUIN.height });
  });
});
