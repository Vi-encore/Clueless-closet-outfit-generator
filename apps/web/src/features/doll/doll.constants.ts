import { BODY_LIMITS, type ItemType, type MeasurementKey } from '@closet/core';
import type { Marker } from './doll.interfaces';
import { uk } from '../../shared/i18n/uk';

/**
 * How much wider than the body line each kind of item is drawn: sleeves stick out past the
 * shoulders, trousers lie flat wider than hips. Tuned by eye on real cut-outs.
 */
export const FIT = {
  top: 1.5,
  bottom: 1.3,
  onePiece: 1.5,
  outerwear: 1.75,
  shoes: 1,
} as const;

/**
 * The width allowance for the types that differ from their slot's: a tank top is narrower
 * than a T-shirt, a hoodie wider, leggings hug the legs. Tuned by eye on real cut-outs;
 * every other type takes its slot's factor.
 */
export const TYPE_FIT: Partial<Record<ItemType, number>> = {
  tank_top: 1.1,
  crop_top: 1.25,
  bodysuit: 1.25,
  sweater: 1.6,
  sweatshirt: 1.6,
  hoodie: 1.65,
  leggings: 1,
  skirt: 1.45,
  shorts: 1.35,
  puffer: 1.9,
  cardigan: 1.65,
  blazer: 1.65,
};

/**
 * How much wider than its line an item's marked body is drawn: a body laid flat is a
 * little wider than the shoulders, outerwear goes over a top, a waistband matches the
 * hips. Shoes have no body to mark.
 */
export const BODY_FIT = {
  top: 1.1,
  one_piece: 1.1,
  outerwear: 1.2,
  bottom: 1,
} as const;

/**
 * What the doll can stand on, lightest first: the title bar's lilac, washed out, darkened
 * halfway, and nearly to night. Each outfit gets the one it shows against best.
 */
export const BACKDROPS = {
  light: '#f4eefa',
  middle: '#8a7ca0',
  dark: '#3b2a4d',
} as const;

export type Backdrop = keyof typeof BACKDROPS;

/**
 * The backdrop's room on each side of the doll, as CSS padding of its width: sleeves
 * photographed spread out reach past the shoulders, and need somewhere to be drawn.
 */
export const DOLL_SIDE_ROOM = '12%';

/** Where the device remembers that its person would rather see the items without the figure. */
export const MANNEQUIN_HIDDEN = 'closet:mannequin-hidden';

/**
 * What a measurement left empty is taken to be, in centimetres: a typical grown woman, so
 * an empty profile looks like the standard mannequin. Shoulders and the leg are shares of
 * the height instead, so they grow with it.
 */
export const TYPICAL = {
  heightCm: 168,
  bustCm: 90,
  waistCm: 72,
  hipsCm: 98,
  shoulderShare: 0.19,
  inseamShare: 0.47,
} as const;

/**
 * Where a body's lines are, as shares of its height from the top of the head. The waist
 * and hips are measured up from the crotch, which the leg length places; the crotch is
 * kept between `crotch` so a short body with long legs still has a waist above its bust.
 */
export const LINES = {
  neck: 0.12,
  shoulders: 0.18,
  /** Half the height of the curve from the neck over the shoulder. */
  shoulderCurve: 0.015,
  bust: 0.28,
  hipsAboveCrotch: 0.03,
  waistAboveHips: 0.1,
  knees: 0.72,
  ankles: 0.92,
  crotch: [0.42, 0.62],
} as const;

/**
 * How wide a body looks from the front, as a share of the circumference: a body is
 * roughly an ellipse, a little deeper than a third of its width.
 */
export const FRONT = 0.3;

/** Where the figure stands in the mannequin's 100 x 220 frame, and what it never outgrows. */
export const FIGURE = {
  top: 10,
  height: 200,
  headShare: 0.06,
  maxWidth: 0.9,
} as const;

export const bodyKeys = {
  all: ['body'] as const,
  mine: () => [...bodyKeys.all, 'mine'] as const,
};

/** The measurements, in the order the screen asks for them. */
export const MEASUREMENTS = Object.keys(BODY_LIMITS) as MeasurementKey[];

/** Skin tones to choose from, lightest first; none chosen is the mannequin's grey. */
export const SKIN_TONES = {
  porcelain: '#f6e0d2',
  light: '#e9c3a2',
  medium: '#c99466',
  tan: '#9c6640',
  deep: '#5e3a26',
} as const satisfies Record<keyof typeof uk.doll.tones, string>;

/** The skin tones as a list, for drawing their choices in order. */
export const SKIN_TONE_LIST = Object.entries(SKIN_TONES) as [keyof typeof SKIN_TONES, string][];

/**
 * Which of MediaPipe's 33 pose landmarks the doll reads: shoulders, hips, ankles, and the
 * heel and toe of each foot.
 */
export const LANDMARKS = {
  shoulders: [11, 12],
  hips: [23, 24],
  ankles: [27, 28],
  feet: [29, 30, 31, 32],
} as const;

/**
 * From joints to the body's outline. Pose landmarks are joints, inside the body: the line
 * across the shoulders is wider than the shoulder joints are apart, the hips much wider
 * than the hip joints. The waist sits this far from the shoulders towards the hips.
 * Tuned on a test photo.
 */
export const POSE_FIT = {
  shoulderSpread: 1.25,
  hipSpread: 1.7,
  feetSpread: 1.15,
  waistBetween: 0.6,
} as const;

/**
 * Where the pose model's runtime and the model itself come from: the WebAssembly files of
 * the installed package's exact version, and Google's lite model, the smallest and quick
 * enough for one photo. Fetched the first time a base photo is taken, never before.
 */
export const POSE_WASM = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.2.3/wasm';
export const POSE_MODEL =
  'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task';

/** The markers on a base photo, from the top. */
export const MARKERS: readonly Marker[] = [
  { name: 'shoulders', y: 'shoulderY', width: 'shoulderWidth' },
  { name: 'waist', y: 'waistY' },
  { name: 'hips', y: 'hipY', width: 'hipWidth' },
  { name: 'ankles', y: 'ankleY' },
  { name: 'feet', width: 'feetWidth', below: 'ankleY' },
];

/**
 * How far below its anchor a line is drawn that has no height of its own yet: the feet
 * under the ankles, and the hips under the waist until they are set apart.
 */
export const MARKER_BELOW = 0.06;

/** How far an arrow key moves a marker, as a share of the photo. */
export const MARKER_STEP = 0.005;

/** How close the lines may come to one another, from the shoulders down. */
export const MARKER_GAP = 0.02;

/** Which way each arrow key moves a marker: across widens it, down lowers it. */
export const MARKER_ARROWS: Readonly<Record<string, readonly [number, number]>> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
};

/** The key a base photo carries in the draft until it is uploaded and given its own. */
export const NEW_PHOTO_KEY = 'new';
