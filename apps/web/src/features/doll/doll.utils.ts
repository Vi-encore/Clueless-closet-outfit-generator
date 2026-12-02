import { uk } from '../../shared/i18n/uk';
import type { Item } from '../wardrobe';
import { placed } from './auto-fit';
import { BODY_LIMITS, type MeasurementKey } from '@closet/core';
import {
  BACKDROPS,
  MANNEQUIN_HIDDEN,
  MARKER_BELOW,
  MARKER_GAP,
  TYPICAL,
  type Backdrop,
} from './doll.constants';
import type {
  Anchors,
  BodyProfile,
  Fitted,
  Frame,
  Mannequin,
  Marker,
  Placement,
} from './doll.interfaces';
import { mannequinFrom } from './mannequin-from';
import { MANNEQUIN } from './mannequin';

export const nameOf = (item: Item) => item.name ?? uk.types[item.type];

/**
 * The items that go on the doll, each with its cut-out and its place. An item without a
 * cut-out would be its whole photograph, background and all, so it is left off. Places are
 * on the standard mannequin unless another base is given.
 */
export function fittedOf(items: readonly Item[], frame: Frame = MANNEQUIN): Fitted[] {
  return items.flatMap((item) => {
    const placement = placed(item, frame);
    return item.cutoutUrl !== null && placement !== null
      ? [{ item, src: item.cutoutUrl, placement }]
      : [];
  });
}

/**
 * Position and width only: with no height the browser keeps the image's proportions. A
 * tilt turns the picture about its centre, and a straight one carries no transform.
 */
export function positioned({ left, top, width, layer, rotation }: Placement) {
  const at = { left: `${left}%`, top: `${top}%`, width: `${width}%`, zIndex: layer };

  return rotation === 0
    ? at
    : { ...at, transform: `rotate(${rotation}deg)`, transformOrigin: 'center' };
}

/** Relative luminance of `#rrggbb`, as WCAG defines it: 0 for black, 1 for white. */
function luminance(hex: string): number {
  const channel = (start: number) => {
    const value = Number.parseInt(hex.slice(start, start + 2), 16) / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  };

  return 0.2126 * channel(1) + 0.7152 * channel(3) + 0.0722 * channel(5);
}

/** WCAG's contrast ratio of two colours, from 1 (the same) to 21 (black on white). */
export function contrast(a: string, b: string): number {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];

  return (light + 0.05) / (dark + 0.05);
}

/**
 * The backdrop the outfit shows against best: of the three, the one whose weakest contrast
 * with any item's main colour is the strongest. A white top alone asks for the dark one,
 * black alone for the light one, and the two together meet in the middle. An outfit with
 * no colours known stands on the light one, the first in the list.
 */
export function backdropFor(items: readonly Item[]): Backdrop {
  const mains = items.flatMap((item) => {
    const main = [...(item.colors ?? [])].sort((a, b) => b.share - a.share)[0];
    return main === undefined ? [] : [main.hex];
  });
  const names = Object.keys(BACKDROPS) as Backdrop[];

  if (mains.length === 0) {
    return 'light';
  }

  const weakest = (name: Backdrop) =>
    Math.min(...mains.map((hex) => contrast(hex, BACKDROPS[name])));

  return names.reduce((best, name) => (weakest(name) > weakest(best) ? name : best));
}

/** Every doll on the page, waiting to hear that the mannequin was shown or hidden. */
const mannequinListeners = new Set<() => void>();

/** Shown unless this device was told otherwise; storage that refuses remembers nothing. */
export function mannequinShown(): boolean {
  try {
    return window.localStorage.getItem(MANNEQUIN_HIDDEN) === null;
  } catch {
    return true;
  }
}

export function showMannequin(shown: boolean): void {
  try {
    if (shown) {
      window.localStorage.removeItem(MANNEQUIN_HIDDEN);
    } else {
      window.localStorage.setItem(MANNEQUIN_HIDDEN, '1');
    }
  } catch {
    // Not remembered: this page still follows the choice, through the listeners below.
  }

  for (const listener of mannequinListeners) {
    listener();
  }
}

/** For `useSyncExternalStore`: this page's dolls, and another tab of the app changing it. */
export function onMannequinChange(listener: () => void): () => void {
  const fromAnotherTab = (event: StorageEvent) => {
    if (event.key === MANNEQUIN_HIDDEN) {
      listener();
    }
  };

  mannequinListeners.add(listener);
  window.addEventListener('storage', fromAnotherTab);

  return () => {
    mannequinListeners.delete(listener);
    window.removeEventListener('storage', fromAnotherTab);
  };
}

/**
 * Where a measurement's slider stands while nothing is entered: what the mannequin takes
 * it to be, for this height, kept within the measurement's limits.
 */
export function typicalOf(measure: MeasurementKey, heightCm: number | null): number {
  const height = heightCm ?? TYPICAL.heightCm;
  const typical = {
    heightCm: TYPICAL.heightCm,
    bustCm: TYPICAL.bustCm,
    waistCm: TYPICAL.waistCm,
    hipsCm: TYPICAL.hipsCm,
    shoulderCm: height * TYPICAL.shoulderShare,
    inseamCm: height * TYPICAL.inseamShare,
  }[measure];
  const [min, max] = BODY_LIMITS[measure];

  return Math.min(max, Math.max(min, Math.round(typical)));
}

/** Whether an entered measurement is one the API takes: whole centimetres within its limits. */
export function withinLimits(measure: MeasurementKey, value: number | null): boolean {
  const [min, max] = BODY_LIMITS[measure];
  return value === null || (Number.isInteger(value) && value >= min && value <= max);
}

const within = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));

/**
 * The anchors with one marker moved: its height down by `down` and its width by twice
 * `across`, since a handle at one end moves both. Heights stay in order from the shoulders
 * down, a gap apart; widths stay on the photo.
 */
export function markerMoved(
  anchors: Anchors,
  marker: Marker,
  across: number,
  down: number,
): Anchors {
  const next = { ...anchors };
  // The hips go on from where they are drawn, below the waist, until they are moved.
  const hipY = anchors.hipY ?? markerHeight(anchors, { name: 'hips', y: 'hipY' });

  if (marker.y !== undefined) {
    const value = (marker.y === 'hipY' ? hipY : anchors[marker.y]) + down;
    const set = anchors.hipY !== undefined;
    const [low, high] = {
      shoulderY: [MARKER_GAP, anchors.waistY - MARKER_GAP],
      waistY: [anchors.shoulderY + MARKER_GAP, (set ? hipY : anchors.ankleY) - MARKER_GAP],
      hipY: [anchors.waistY + MARKER_GAP, anchors.ankleY - MARKER_GAP],
      ankleY: [(set ? hipY : anchors.waistY) + MARKER_GAP, 1 - MARKER_GAP],
    }[marker.y] as [number, number];
    next[marker.y] = within(value, low, high);
  }

  if (marker.width !== undefined) {
    next[marker.width] = within(anchors[marker.width] + across * 2, MARKER_GAP, 1);
  }

  return next;
}

/** Where a marker's line is drawn, as a share of the photo's height. */
export function markerHeight(anchors: Anchors, marker: Marker): number {
  const own = marker.y === undefined ? undefined : anchors[marker.y];

  if (own !== undefined) {
    return own;
  }

  // No height of its own yet: just below the line it follows.
  const follows = marker.y === 'hipY' ? 'waistY' : (marker.below ?? 'waistY');
  return Math.min(1 - MARKER_GAP, anchors[follows] + MARKER_BELOW);
}

/** The doll's mannequin for a saved profile, by the base it chose. */
export function mannequinOf(profile: BodyProfile | undefined): Mannequin {
  if (profile?.dollBase === 'photo' && profile.photo !== null) {
    const { width, height, anchors, url, rotation } = profile.photo;
    // The photo is the figure: no head or outline is drawn over it.
    return {
      width,
      height,
      anchors,
      image: url,
      imageRotation: rotation,
      head: { cx: 0, cy: 0, r: 0 },
      body: '',
    };
  }

  return profile?.dollBase === 'measured' ? mannequinFrom(profile) : MANNEQUIN;
}
