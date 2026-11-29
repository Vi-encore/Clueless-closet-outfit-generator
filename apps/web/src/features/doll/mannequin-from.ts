import { FIGURE, FRONT, LINES, TYPICAL } from './doll.constants';
import type { Mannequin, Measurements, OutlineStep, Point } from './doll.interfaces';
import { MANNEQUIN } from './mannequin';

const clamp = (value: number, [low, high]: readonly [number, number]) =>
  Math.min(high, Math.max(low, value));

const round = (value: number) => Math.round(value * 10) / 10;

const at = ({ x, y }: Point) => `${round(x)} ${round(y)}`;

const mirrored = ({ x, y }: Point): Point => ({ x: MANNEQUIN.width - x, y });

/**
 * A closed outline from its left half, drawn from the neck down to the crotch at the
 * centre: down the left side, then back up the right side as its mirror.
 */
function outlineOf(left: readonly OutlineStep[]): string {
  const [first, ...rest] = left;
  if (first === undefined) {
    return '';
  }
  const step = (to: Point, via?: Point) => (via ? `Q ${at(via)} ${at(to)}` : `L ${at(to)}`);
  const down = rest.map(({ to, via }) => step(to, via));
  const up = left
    .slice(1)
    .map(({ via }, index) => step(mirrored(left[index]?.to ?? first.to), via && mirrored(via)))
    .reverse();

  return [`M ${at(first.to)}`, ...down, ...up, 'Z'].join(' ');
}

/**
 * A mannequin from a person's measurements, in the standard mannequin's frame. Heights are
 * shares of the body's height, so every body fills the frame top to bottom; widths are the
 * circumferences seen from the front, in the same scale, so a fuller body is wider. Any
 * measurement left empty is a typical one.
 */
export function mannequinFrom(measurements: Measurements): Mannequin {
  const height = measurements.heightCm ?? TYPICAL.heightCm;
  const inseam = measurements.inseamCm ?? height * TYPICAL.inseamShare;
  const scale = FIGURE.height / height;
  const { width } = MANNEQUIN;
  const centre = width / 2;

  /** Half the frame width a line of `cm` takes, never past the widest the figure goes. */
  const half = (cm: number) => Math.min(cm * scale, width * FIGURE.maxWidth) / 2;
  const y = (share: number) => FIGURE.top + FIGURE.height * share;

  const crotch = clamp(1 - inseam / height, LINES.crotch);
  const hipsAt = crotch - LINES.hipsAboveCrotch;
  const waistAt = hipsAt - LINES.waistAboveHips;
  // Where the shoulder starts to curve down from the neck: a top hangs from here.
  const shouldersTop = LINES.shoulders - LINES.shoulderCurve;

  const shoulders = half(measurements.shoulderCm ?? height * TYPICAL.shoulderShare);
  const bust = half((measurements.bustCm ?? TYPICAL.bustCm) * FRONT);
  const waist = half((measurements.waistCm ?? TYPICAL.waistCm) * FRONT);
  const hips = half((measurements.hipsCm ?? TYPICAL.hipsCm) * FRONT);
  // Half the width across both feet, standing a little narrower than the hips.
  const feet = hips * 0.85;
  const head = FIGURE.height * FIGURE.headShare;
  const neck = head * 0.45;

  const left = (x: number, share: number): Point => ({ x: centre - x, y: y(share) });
  // The curve passes through the waist halfway when its control point is set this far out.
  const waistVia: Point = {
    x: centre - clamp(2 * waist - (bust + hips) / 2, [neck, width / 2]),
    y: 2 * y(waistAt) - (y(LINES.bust) + y(hipsAt)) / 2,
  };

  const body = outlineOf([
    { to: left(neck, LINES.neck) },
    { to: left(neck, shouldersTop) },
    {
      to: left(shoulders, LINES.shoulders + LINES.shoulderCurve),
      via: left(shoulders, shouldersTop),
    },
    { to: left(bust, LINES.bust) },
    { to: left(hips, hipsAt), via: waistVia },
    { to: left(hips * 0.85, LINES.knees) },
    { to: left(feet * 0.9, LINES.ankles) },
    { to: left(feet, 1) },
    { to: left(2.5, 1) },
    { to: left(3, LINES.ankles) },
    { to: left(2, LINES.knees) },
    { to: left(0, crotch) },
  ]);
  // Each arm starts on the torso's own edge, from the shoulder down to the armpit, so no
  // line of it crosses the body. It rounds over the shoulder and hangs a little apart from
  // the waist and hips, narrowing to a rounded wrist just below the hip line.
  const arm = Math.max(4, shoulders * 0.22);
  const wristAt = hipsAt + 0.03;
  const innerElbow = Math.max(waist + 1.5, shoulders - arm * 0.2);
  const innerWrist = Math.min(Math.max(hips + 1, innerElbow), width / 2 - 2 - arm * 0.55);
  const arms = [left, (x: number, share: number) => mirrored(left(x, share))].map((side) => {
    const steps = [
      `M ${at(side(shoulders, LINES.shoulders + LINES.shoulderCurve))}`,
      `Q ${at(side(shoulders + arm, LINES.shoulders))} ${at(side(shoulders + arm * 0.9, LINES.shoulders + 0.06))}`,
      `L ${at(side(innerElbow + arm * 0.75, waistAt))}`,
      `L ${at(side(innerWrist + arm * 0.55, wristAt))}`,
      `Q ${at(side(innerWrist + arm * 0.275, wristAt + 0.025))} ${at(side(innerWrist, wristAt))}`,
      `L ${at(side(innerElbow, waistAt))}`,
      `L ${at(side(bust, LINES.bust))}`,
      'Z',
    ];
    return steps.join(' ');
  });

  return {
    width,
    height: MANNEQUIN.height,
    head: { cx: centre, cy: FIGURE.top + head, r: head },
    body: [body, ...arms].join(' '),
    anchors: {
      shoulderY: y(shouldersTop) / MANNEQUIN.height,
      shoulderWidth: (shoulders * 2) / width,
      waistY: y(waistAt) / MANNEQUIN.height,
      hipWidth: (hips * 2) / width,
      ankleY: y(LINES.ankles) / MANNEQUIN.height,
      feetWidth: (feet * 2) / width,
    },
  };
}
