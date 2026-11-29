import { BODY_MARKS_GAP, type BodyMarks, type DollFit } from '@closet/core';
import type { WardrobeFilter } from './wardrobe.interfaces';

/** Thrown by the archive form and read back in `describeArchiveFailure`, like anything else that stops it. */
export const NO_REASON = new Error('No reason was chosen');

/** Thrown by the new item form and read back in `describeNewItemFailure`, like anything else that stops it. */
export const NO_PHOTO = new Error('No photograph was chosen');

export const BAD_TAGS = new Error('The tags break a rule of the vocabularies');

/**
 * Where the wardrobe lives in the cache. Broadest first, so that one prefix reaches
 * everything under it: `all` is every item and list, `lists` every narrowing of the
 * wardrobe, and an item's own key sits beside them.
 */
export const itemKeys = {
  all: ['items'] as const,
  lists: () => [...itemKeys.all, 'list'] as const,
  list: ({ slot, status }: WardrobeFilter) => [...itemKeys.lists(), { slot, status }] as const,
  one: (id: string) => [...itemKeys.all, id] as const,
};

/** A fit that leaves an item where auto-fit put it: where fitting by hand starts. */
export const FIT_START: DollFit = { x: 0, y: 0, scale: 1, rotation: 0 };

/** How far an arrow key moves an item, in widths of its line; with Shift, further. */
export const FIT_STEP = 0.02;
export const FIT_STEP_LARGE = 0.1;

/** Which way each arrow key moves an item, across and down. */
export const FIT_ARROWS: Readonly<Record<string, readonly [number, number]>> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
};

/** Where the marks stand before any is set: the whole picture is the body. */
export const WHOLE_PICTURE: BodyMarks = { left: 0, right: 1 };

/** The narrowest a marked body may be, in the percent the sliders count in. */
export const MARKS_GAP_PERCENT = Math.round(BODY_MARKS_GAP * 100);
