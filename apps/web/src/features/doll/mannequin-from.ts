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
    { to: left(neck, LINES.shoulders - 0.015) },
    { to: left(shoulders, LINES.shoulders + 0.015), via: left(shoulders, LINES.shoulders - 0.015) },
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
  const arms = [left, (x: number, share: number) => mirrored(left(x, share))].map((side) => {
    const wrist = Math.min(hips + 6, width / 2 - 1);
    const points = [
      side(shoulders - 1, LINES.shoulders + 0.01),
      side(shoulders + 4, LINES.shoulders + 0.04),
      side(wrist, hipsAt + 0.02),
      side(wrist - 4, hipsAt + 0.02),
      side(bust - 1, LINES.bust + 0.02),
    ];
    return `M ${points.map(at).join(' L ')} Z`;
  });

  return {
    width,
    height: MANNEQUIN.height,
    head: { cx: centre, cy: FIGURE.top + head, r: head },
    body: [body, ...arms].join(' '),
    anchors: {
      shoulderY: y(LINES.shoulders) / MANNEQUIN.height,
      shoulderWidth: (shoulders * 2) / width,
      waistY: y(waistAt) / MANNEQUIN.height,
      hipWidth: (hips * 2) / width,
      ankleY: y(LINES.ankles) / MANNEQUIN.height,
      feetWidth: (feet * 2) / width,
    },
  };
}
