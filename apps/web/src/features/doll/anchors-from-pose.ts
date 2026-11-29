import { anchorsSchema } from '@closet/core';
import { LANDMARKS, POSE_FIT } from './doll.constants';
import type { Anchors, CentredPhoto, PhotoAnchors, PoseLandmark } from './doll.interfaces';
import { MANNEQUIN } from './mannequin';

const TYPICAL: PhotoAnchors = { anchors: MANNEQUIN.anchors, midline: 0.5 };

const mean = (values: readonly number[]) =>
  values.reduce((sum, value) => sum + value, 0) / values.length;

const spread = (values: readonly number[]) => Math.max(...values) - Math.min(...values);

/**
 * The doll's lines on a photo, from a pose's landmarks: the shoulders and hips from their
 * joints, widened to the outline; the waist between them; the ankles; the feet from heel to
 * toe. And the body's middle across the photo, which the photo is later centred on. With no
 * pose, or one that would make lines out of order or off the photo, typical proportions to
 * adjust by hand.
 */
export function anchorsFromPose(landmarks: readonly PoseLandmark[] | null): PhotoAnchors {
  if (landmarks === null) {
    return TYPICAL;
  }

  const at = (indices: readonly number[]) =>
    indices.map((index) => landmarks[index] ?? { x: 0.5, y: 0.5 });
  const shoulders = at(LANDMARKS.shoulders);
  const hips = at(LANDMARKS.hips);
  const ankles = at(LANDMARKS.ankles);
  const feet = at(LANDMARKS.feet);
  const xs = (points: readonly PoseLandmark[]) => points.map(({ x }) => x);
  const ys = (points: readonly PoseLandmark[]) => points.map(({ y }) => y);
  const width = (span: number) => Math.min(1, span);

  const shoulderY = mean(ys(shoulders));
  const hipY = mean(ys(hips));
  const anchors: Anchors = {
    shoulderY,
    shoulderWidth: width(spread(xs(shoulders)) * POSE_FIT.shoulderSpread),
    waistY: shoulderY + (hipY - shoulderY) * POSE_FIT.waistBetween,
    hipWidth: width(spread(xs(hips)) * POSE_FIT.hipSpread),
    hipY,
    ankleY: mean(ys(ankles)),
    feetWidth: width(spread(xs(feet)) * POSE_FIT.feetSpread),
  };

  if (!anchorsSchema.safeParse(anchors).success) {
    return TYPICAL;
  }

  return { anchors, midline: mean([...xs(shoulders), ...xs(hips)]) };
}

/**
 * The photo padded on one side so the body's middle is in the middle, since every doll
 * centres its items: how many pixels go on the left, the new width, and the lines' widths
 * narrowed to the wider photo. Heights do not change.
 */
export function centredOnMidline(anchors: Anchors, midline: number, width: number): CentredPhoto {
  const left = Math.round(midline * width);
  const right = width - left;
  const padLeft = Math.max(0, right - left);
  const wider = width + Math.abs(right - left);
  const narrowed = width / wider;

  return {
    anchors:
      wider === width
        ? anchors
        : {
            ...anchors,
            shoulderWidth: anchors.shoulderWidth * narrowed,
            hipWidth: anchors.hipWidth * narrowed,
            feetWidth: anchors.feetWidth * narrowed,
          },
    padLeft,
    width: wider,
  };
}
