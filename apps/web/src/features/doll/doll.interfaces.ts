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
  /** Where the hips are widest, when known; only a photo base sets it, apart from the waist. */
  hipY?: number;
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
  /** A picture drawn as the figure instead of the head and outline: the person's photo. */
  image?: string;
  /** Degrees clockwise that picture is drawn turned, about its middle. */
  imageRotation?: number;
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
  /** Degrees clockwise it is drawn turned, to stand straight. */
  rotation: number;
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

/** A base photo just taken: the picture to upload, and what was found on it. */
export interface TakenPhoto {
  blob: Blob;
  /** An object URL of `blob`, to draw it before it is uploaded. */
  url: string;
  width: number;
  height: number;
  anchors: Anchors;
  /** Whether a pose was found; when not, the anchors are typical proportions. */
  found: boolean;
}

/** Where the API said a base photo may be put. */
export interface PhotoTarget {
  key: string;
  url: string;
}

export interface PhotoBaseStepProps {
  /** Whether the background is cut out first, as the `photoCutout` flag says. */
  cutout: boolean;
  onTaken: (photo: TakenPhoto) => void;
}

export interface MarkerEditorProps {
  photo: BodyPhoto;
  onChange: (anchors: Anchors) => void;
  onRotate: (degrees: number) => void;
}

/** One marker on a base photo: the line it moves, its height and its width, either or both. */
export interface Marker {
  name: MarkerName;
  /** The anchor its height is; none for a line drawn only to show where its width is. */
  y?: 'shoulderY' | 'waistY' | 'hipY' | 'ankleY';
  width?: 'shoulderWidth' | 'hipWidth' | 'feetWidth';
  /** Where a line with no height of its own is drawn: this far below that anchor. */
  below?: 'waistY' | 'ankleY';
}

export type MarkerName = 'shoulders' | 'waist' | 'hips' | 'ankles' | 'feet';

/** Where a pointer was when it last moved a marker, in the page's pixels. */
export interface DragPoint {
  x: number;
  y: number;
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
