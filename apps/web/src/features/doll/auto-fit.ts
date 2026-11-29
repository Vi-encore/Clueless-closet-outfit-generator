import type { Anchors, Frame, ItemKind, Placeable, Placement } from './doll.interfaces';
import { FIT, TYPE_FIT } from './doll.constants';

/** Bottom to top: a bottom under a top, outerwear over both, shoes over everything. */
const LAYER = { bottom: 1, top: 2, one_piece: 2, outerwear: 3, shoes: 4 } as const;

function centred(top: number, width: number, layer: number): Placement {
  return { top: top * 100, width: width * 100, left: 50 - (width * 100) / 2, layer, rotation: 0 };
}

/** The line an item of a slot hangs from, and its width; null for an accessory. */
export function lineOf({ slot }: ItemKind, anchors: Anchors) {
  switch (slot) {
    case 'top':
    case 'one_piece':
    case 'outerwear':
      return { top: anchors.shoulderY, width: anchors.shoulderWidth };
    case 'bottom':
      return { top: anchors.waistY, width: anchors.hipWidth };
    case 'shoes':
      return { top: anchors.ankleY, width: anchors.feetWidth };
    case 'accessory':
      return null;
  }
}

const SLOT_FIT = {
  top: FIT.top,
  bottom: FIT.bottom,
  one_piece: FIT.onePiece,
  outerwear: FIT.outerwear,
  shoes: FIT.shoes,
} as const;

/**
 * Where an item goes on a doll: its top edge on its slot's line, centred, as wide as the
 * line times the allowance for its type, or its slot's. Length is never adjusted - a crop
 * top stays short. Null for an accessory, which the doll does not wear yet.
 */
export function autoFit(item: ItemKind, anchors: Anchors): Placement | null {
  const line = lineOf(item, anchors);

  if (line === null || item.slot === 'accessory') {
    return null;
  }

  const factor = TYPE_FIT[item.type] ?? SLOT_FIT[item.slot];
  return centred(line.top, line.width * factor, LAYER[item.slot]);
}

/**
 * Where an item goes once its own fit is applied to auto-fit: moved across and down in
 * widths of its line, so a fit follows a wider or narrower base, sized about its centre,
 * and tilted. Down is in the same widths as across, so in percent of the frame's height
 * it is scaled by the frame's proportions. With no fit, exactly where auto-fit puts it.
 */
export function placed(item: Placeable, { width, height, anchors }: Frame): Placement | null {
  const auto = autoFit(item, anchors);
  const line = lineOf(item, anchors);

  if (auto === null || line === null || item.dollFit === null) {
    return auto;
  }

  const { x, y, scale, rotation } = item.dollFit;
  const sized = auto.width * scale;
  const centre = 50 + x * line.width * 100;

  return {
    ...auto,
    width: sized,
    left: centre - sized / 2,
    top: auto.top + y * line.width * 100 * (width / height),
    rotation,
  };
}
