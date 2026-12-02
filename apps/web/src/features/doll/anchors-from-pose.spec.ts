import { anchorsSchema } from '@closet/core';
import { describe, expect, it } from 'vitest';
import type { PoseLandmark } from './doll.interfaces';
import { anchorsFromPose, centredOnMidline } from './anchors-from-pose';
import { MANNEQUIN } from './mannequin';

/** A pose of 33 landmarks, all in the middle, with the ones the doll reads set. */
function pose(points: Record<number, [number, number]>): PoseLandmark[] {
  return Array.from({ length: 33 }, (_, index) => {
    const [x, y] = points[index] ?? [0.5, 0.5];
    return { x, y };
  });
}

/** Somebody standing straight in the middle of the photo. */
const standing = pose({
  11: [0.6, 0.2],
  12: [0.4, 0.2],
  23: [0.57, 0.5],
  24: [0.43, 0.5],
  27: [0.55, 0.9],
  28: [0.45, 0.9],
  29: [0.56, 0.93],
  30: [0.44, 0.93],
  31: [0.58, 0.95],
  32: [0.42, 0.95],
});

describe("Requirement: The body's lines are found on a photo", () => {
  it('Scenario: A standing pose', () => {
    const { anchors, midline } = anchorsFromPose(standing);

    expect(anchors.shoulderY).toBeCloseTo(0.2, 10);
    expect(anchors.shoulderY).toBeLessThan(anchors.waistY);
    expect(anchors.waistY).toBeLessThan(anchors.ankleY);
    expect(anchors.ankleY).toBeCloseTo(0.9, 10);
    // The joints sit inside the body's outline, so each line is wider than they are apart.
    expect(anchors.shoulderWidth).toBeGreaterThan(0.2);
    expect(anchors.hipWidth).toBeGreaterThan(0.14);
    expect(anchors.feetWidth).toBeGreaterThan(0.16);
    expect(midline).toBeCloseTo(0.5, 10);
  });

  it('puts the hips where their joints are, below the waist', () => {
    const { anchors } = anchorsFromPose(standing);

    expect(anchors.hipY).toBeCloseTo(0.5, 10);
    expect(anchors.hipY ?? 0).toBeGreaterThan(anchors.waistY);
  });

  it('puts the waist between the shoulders and the hips', () => {
    const { anchors } = anchorsFromPose(standing);

    expect(anchors.waistY).toBeGreaterThan(0.2);
    expect(anchors.waistY).toBeLessThan(0.5);
  });

  it('Scenario: No pose', () => {
    const { anchors, midline } = anchorsFromPose(null);

    expect(anchors).toEqual(MANNEQUIN.anchors);
    expect(midline).toBe(0.5);
    expect(anchorsSchema.safeParse(anchors).success).toBe(true);
  });

  it('falls back to typical lines when a pose would make lines core refuses', () => {
    const upsideDown = pose({ 11: [0.6, 0.9], 12: [0.4, 0.9], 23: [0.57, 0.5], 24: [0.43, 0.5] });

    const { anchors } = anchorsFromPose(upsideDown);

    expect(anchors).toEqual(MANNEQUIN.anchors);
  });

  it('never makes a line wider than the photo', () => {
    const spread = pose({ 11: [0.98, 0.2], 12: [0.02, 0.2] });

    expect(anchorsFromPose(spread).anchors.shoulderWidth).toBeLessThanOrEqual(1);
  });
});

describe('centredOnMidline', () => {
  it('leaves a photo alone whose body is already in the middle', () => {
    const anchors = anchorsFromPose(standing).anchors;

    expect(centredOnMidline(anchors, 0.5, 600)).toEqual({ anchors, padLeft: 0, width: 600 });
  });

  it('pads the side the body is far from, and narrows the lines to match', () => {
    const anchors = { ...MANNEQUIN.anchors, shoulderWidth: 0.28 };

    // The body's middle is 300 px from the left of a 1000 px photo, 700 from the right.
    const centred = centredOnMidline(anchors, 0.3, 1000);

    expect(centred.padLeft).toBe(400);
    expect(centred.width).toBe(1400);
    expect(centred.anchors.shoulderWidth).toBeCloseTo(0.2, 10);
    expect(centred.anchors.shoulderY).toBe(anchors.shoulderY);
  });

  it('pads the right when the body stands to the right', () => {
    const centred = centredOnMidline(MANNEQUIN.anchors, 0.75, 1000);

    expect(centred.padLeft).toBe(0);
    expect(centred.width).toBe(1500);
  });
});
