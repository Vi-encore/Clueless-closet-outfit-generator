import type { AnchorsInput, DollBase, MeasurementKey } from '@closet/core';
import type { Item } from '../wardrobe';

/**
 * Where a doll's body lines are, as fractions of its frame (0-1), so a doll looks the same
 * at any size. Widths are centred on the frame.
 */
export interface Anchors {
  shoulderY: number;
  shoulderWidth: number;
  waistY: number;
  hipWidth: number;
  ankleY: number;
  feetWidth: number;
}

/** A doll base: a picture and its anchors. The render code knows nothing else of it. */
export interface Mannequin {
  /** The frame the drawing is made in; its ratio is the doll's. */
  width: number;
  height: number;
  /** SVG path data of the silhouette, in that frame. */
  body: string;
  head: HeadCircle;
  anchors: Anchors;
}

export interface HeadCircle {
  cx: number;
  cy: number;
  r: number;
}

/** Where an item's image goes, in percent of the frame. No height: the image keeps its own. */
export interface Placement {
  left: number;
  top: number;
  width: number;
  /** Higher is drawn over lower. */
  layer: number;
  /** A tilt in degrees, clockwise, about the picture's centre. */
  rotation: number;
  /**
   * The point across the frame, in percent, that an item's own fit sizes about and
   * shifts from: the doll's middle, where auto-fit centred the item or its marked body.
   */
  centre: number;
}

/** What placing reads of a base: its frame's proportions and its lines. */
export type Frame = Pick<Mannequin, 'width' | 'height' | 'anchors'>;

/** What auto-fit reads of an item: where it is worn, and what it is. */
export type ItemKind = Pick<Item, 'slot' | 'type'> & Partial<Pick<Item, 'bodyMarks'>>;

/** What placing an item reads: its kind, and its own fit if it has one. */
export type Placeable = Pick<Item, 'slot' | 'type' | 'dollFit'> & Partial<Pick<Item, 'bodyMarks'>>;

/** An item that goes on the doll: its cut-out and where it sits. */
export interface Fitted {
  item: Item;
  src: string;
  placement: Placement;
}

export interface DollProps {
  /** The outfit's items, in any order. */
  items: readonly Item[];
}

export interface DollFigureProps extends DollProps {
  /** The base to draw; the person's own when not given. */
  mannequin?: Mannequin;
  /** The figure's fill, `#rrggbb`, or null for grey; the person's own when not given. */
  skinTone?: string | null;
  /** Draws the figure whatever the device chose; follows that choice when not given. */
  showFigure?: boolean;
}

/** What a mannequin is made from: any of a body profile's measurements, in centimetres. */
export type Measurements = Partial<Record<MeasurementKey, number | null>>;

/** A point of a frame. */
export interface Point {
  x: number;
  y: number;
}

/** One stretch of an outline: to a point, straight or curving towards `via`. */
export interface OutlineStep {
  to: Point;
  via?: Point;
}

/** A person's body profile, as `GET /body` answers it and `PUT /body` takes it. */
export interface BodyProfile {
  heightCm: number | null;
  bustCm: number | null;
  waistCm: number | null;
  hipsCm: number | null;
  shoulderCm: number | null;
  inseamCm: number | null;
  /** `#rrggbb`, or null for the neutral grey. */
  skinTone: string | null;
  dollBase: DollBase;
  /** The base photo, or null when there is none. */
  photo: BodyPhoto | null;
}

/** A base photo as the API answers it: the key to send back, a short-lived link. */
export interface BodyPhoto {
  key: string;
  url: string;
  width: number;
  height: number;
  anchors: AnchorsInput;
}

export interface MeasurementRowProps {
  measure: MeasurementKey;
  /** What is entered, or null for nothing. */
  value: number | null;
  /** Where the slider stands while nothing is entered. */
  typical: number;
  onChange: (value: number | null) => void;
}

export interface DollEditorProps {
  /** The saved profile the draft starts from. */
  profile: BodyProfile;
}

/** What a doll stands on: its mannequin, and the fill of its figure (null for grey). */
export interface Base {
  mannequin: Mannequin;
  skinTone: string | null;
}

/** One landmark of a pose, as shares of the photo's width and height. */
export interface PoseLandmark {
  x: number;
  y: number;
}

/** The doll's lines found on a photo, and how far across it the body's middle is. */
export interface PhotoAnchors {
  anchors: Anchors;
  midline: number;
}

/** A photo's lines once it is padded so the body's middle is in the middle. */
export interface CentredPhoto {
  anchors: Anchors;
  /** Pixels added on the left; the rest of the difference in width is on the right. */
  padLeft: number;
  width: number;
}
