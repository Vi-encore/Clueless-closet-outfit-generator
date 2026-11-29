import type { ItemType, Slot } from '@closet/core';
import { describe, expect, it } from 'vitest';
import { anItem } from '../../../test/api-fixtures';
import { autoFit, placed } from './auto-fit';
import { BODY_FIT, FIT } from './doll.constants';
import { positioned } from './doll.utils';
import { MANNEQUIN } from './mannequin';

const { anchors } = MANNEQUIN;

/** Percent of the frame, as a placement is written. */
const percent = (fraction: number) => fraction * 100;

/** An item of a slot and type, as auto-fit reads it. */
const kind = (slot: Slot, type: ItemType) => ({ slot, type });

describe('Requirement: The doll wears the outfit', () => {
  it('Scenario: A top sits on the shoulders', () => {
    const placement = autoFit(kind('top', 't_shirt'), anchors);
    const width = percent(anchors.shoulderWidth * FIT.top);

    expect(placement).toEqual({
      top: percent(anchors.shoulderY),
      width,
      left: 50 - width / 2,
      layer: 2,
      rotation: 0,
      centre: 50,
    });
  });

  it('places a bottom from the waist, as wide as the hips allow', () => {
    const placement = autoFit(kind('bottom', 'jeans'), anchors);

    expect(placement?.top).toBe(percent(anchors.waistY));
    expect(placement?.width).toBe(percent(anchors.hipWidth * FIT.bottom));
  });

  it('places a one-piece and outerwear from the shoulders, and shoes at the ankles', () => {
    expect(autoFit(kind('one_piece', 'dress'), anchors)?.top).toBe(percent(anchors.shoulderY));
    expect(autoFit(kind('outerwear', 'coat'), anchors)?.top).toBe(percent(anchors.shoulderY));
    expect(autoFit(kind('shoes', 'boots'), anchors)?.top).toBe(percent(anchors.ankleY));
    expect(autoFit(kind('shoes', 'boots'), anchors)?.width).toBe(
      percent(anchors.feetWidth * FIT.shoes),
    );
  });

  it('Scenario: Layers', () => {
    const layer = (slot: Slot, type: ItemType) => autoFit(kind(slot, type), anchors)?.layer ?? 0;

    expect(layer('bottom', 'jeans')).toBeLessThan(layer('top', 't_shirt'));
    expect(layer('top', 't_shirt')).toBeLessThan(layer('outerwear', 'coat'));
    expect(layer('outerwear', 'coat')).toBeLessThan(layer('shoes', 'boots'));
  });

  it('leaves accessories off the doll', () => {
    expect(autoFit(kind('accessory', 'bag'), anchors)).toBeNull();
  });

  it('Scenario: A narrower type', () => {
    const width = (slot: Slot, type: ItemType) => autoFit(kind(slot, type), anchors)?.width ?? 0;

    expect(width('top', 'tank_top')).toBeLessThan(width('top', 't_shirt'));
    expect(width('top', 'crop_top')).toBeLessThan(width('top', 't_shirt'));
    expect(width('top', 'hoodie')).toBeGreaterThan(width('top', 't_shirt'));
    expect(width('bottom', 'leggings')).toBeLessThan(width('bottom', 'jeans'));
  });

  it('keeps every type of a slot centred on its line', () => {
    const tank = autoFit(kind('top', 'tank_top'), anchors);

    expect(tank?.top).toBe(percent(anchors.shoulderY));
    expect((tank?.left ?? 0) + (tank?.width ?? 0) / 2).toBeCloseTo(50, 10);
  });
});

describe("Requirement: The doll wears the outfit - an item's own fit", () => {
  const tee = anItem({ slot: 'top', type: 't_shirt' });
  const auto = autoFit(tee, anchors);
  const line = percent(anchors.shoulderWidth);

  it('places an item with no fit where auto-fit puts it', () => {
    expect(placed(tee, MANNEQUIN)).toEqual(auto);
  });

  it("Scenario: An item's own fit", () => {
    const fitted = placed(
      { ...tee, dollFit: { x: 0.1, y: 0, scale: 1.2, rotation: 0 } },
      MANNEQUIN,
    );

    expect(fitted?.width).toBeCloseTo((auto?.width ?? 0) * 1.2, 10);
    expect((fitted?.left ?? 0) + (fitted?.width ?? 0) / 2).toBeCloseTo(50 + 0.1 * line, 10);
    expect(fitted?.top).toBe(auto?.top);
  });

  it('moves an item down by widths of its line, and tilts it', () => {
    const fitted = placed(
      { ...tee, dollFit: { x: 0, y: 0.25, scale: 1, rotation: -8 } },
      MANNEQUIN,
    );

    // Down is measured in the same widths as across, so in percent of the frame's height
    // it is scaled by the frame's proportions.
    const ratio = MANNEQUIN.width / MANNEQUIN.height;
    expect(fitted?.top).toBeCloseTo((auto?.top ?? 0) + 0.25 * line * ratio, 10);
    expect(fitted?.rotation).toBe(-8);
  });

  it('measures a bottom by the hips and shoes by the feet', () => {
    const jeans = anItem({ slot: 'bottom', type: 'jeans' });
    const boots = anItem({ slot: 'shoes', type: 'boots' });
    const shift = { x: 0.5, y: 0, scale: 1, rotation: 0 };
    const centre = (placement: ReturnType<typeof placed>) =>
      (placement?.left ?? 0) + (placement?.width ?? 0) / 2;

    expect(centre(placed({ ...jeans, dollFit: shift }, MANNEQUIN))).toBeCloseTo(
      50 + 0.5 * percent(anchors.hipWidth),
      10,
    );
    expect(centre(placed({ ...boots, dollFit: shift }, MANNEQUIN))).toBeCloseTo(
      50 + 0.5 * percent(anchors.feetWidth),
      10,
    );
  });

  it('follows the base: the same fit moves further on wider shoulders', () => {
    const wide = { ...anchors, shoulderWidth: anchors.shoulderWidth * 1.5 };
    const fit = { x: 0.2, y: 0, scale: 1, rotation: 0 };
    const centre = (on: typeof anchors) => {
      const placement = placed({ ...tee, dollFit: fit }, { ...MANNEQUIN, anchors: on });
      return (placement?.left ?? 0) + (placement?.width ?? 0) / 2 - 50;
    };

    expect(centre(wide)).toBeCloseTo(centre(anchors) * 1.5, 10);
  });

  it('still leaves an accessory off, fit or not', () => {
    const bag = anItem({ slot: 'accessory', type: 'bag' });

    expect(
      placed({ ...bag, dollFit: { x: 0, y: 0, scale: 1, rotation: 0 } }, MANNEQUIN),
    ).toBeNull();
  });

  it('tilts the picture about its centre, and adds nothing when it is straight', () => {
    const straight = positioned({
      left: 10,
      top: 20,
      width: 30,
      layer: 2,
      rotation: 0,
      centre: 25,
    });
    const tilted = positioned({ left: 10, top: 20, width: 30, layer: 2, rotation: 5, centre: 25 });

    expect(straight).not.toHaveProperty('transform');
    expect(tilted).toMatchObject({ transform: 'rotate(5deg)', transformOrigin: 'center' });
  });
});

describe('Requirement: The doll wears the outfit - a marked body', () => {
  const sweater = anItem({ slot: 'top', type: 'sweater' });
  const marked = { ...sweater, bodyMarks: { left: 0.3, right: 0.6 } };
  const line = percent(anchors.shoulderWidth);
  /** Where a part of the picture, given as shares of its width, falls on the doll. */
  const part = (placement: ReturnType<typeof placed>, from: number, to: number) => ({
    width: (placement?.width ?? 0) * (to - from),
    middle: (placement?.left ?? 0) + (placement?.width ?? 0) * ((from + to) / 2),
  });

  it('Scenario: A marked body', () => {
    const body = part(autoFit(marked, anchors), 0.3, 0.6);

    expect(body.width).toBeCloseTo(line * BODY_FIT.top, 10);
    expect(body.middle).toBeCloseTo(50, 10);
  });

  it('is wider overall than the same item unmarked, when its body is a small part of it', () => {
    expect(autoFit(marked, anchors)?.width ?? 0).toBeGreaterThan(
      autoFit(sweater, anchors)?.width ?? 0,
    );
  });

  it('keeps the body on the centre when the fit sizes it, and moves it by the fit', () => {
    const grown = placed({ ...marked, dollFit: { x: 0, y: 0, scale: 2, rotation: 0 } }, MANNEQUIN);
    const moved = placed(
      { ...marked, dollFit: { x: 0.1, y: 0, scale: 1, rotation: 0 } },
      MANNEQUIN,
    );

    expect(part(grown, 0.3, 0.6).width).toBeCloseTo(line * BODY_FIT.top * 2, 10);
    expect(part(grown, 0.3, 0.6).middle).toBeCloseTo(50, 10);
    expect(part(moved, 0.3, 0.6).middle).toBeCloseTo(50 + 0.1 * line, 10);
  });

  it('sizes a bottom by the hips, and leaves shoes as they are', () => {
    const jeans = anItem({ slot: 'bottom', type: 'jeans', bodyMarks: { left: 0.2, right: 0.8 } });
    const boots = anItem({ slot: 'shoes', type: 'boots', bodyMarks: { left: 0.2, right: 0.8 } });

    expect(part(autoFit(jeans, anchors), 0.2, 0.8).width).toBeCloseTo(
      percent(anchors.hipWidth) * BODY_FIT.bottom,
      10,
    );
    expect(autoFit(boots, anchors)).toEqual(autoFit({ ...boots, bodyMarks: null }, anchors));
  });

  it('keeps every placement centred on the doll for its fit to hold still', () => {
    expect(autoFit(sweater, anchors)?.centre).toBe(50);
    expect(autoFit(marked, anchors)?.centre).toBe(50);
  });
});
