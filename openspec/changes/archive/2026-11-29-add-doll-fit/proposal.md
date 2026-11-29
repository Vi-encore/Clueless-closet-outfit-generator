# Proposal

## Why

Auto-fit knows an item only by its slot: every top is the shoulders' width × 1.5, every bottom the hips' × 1.3. On real photographs that is often wrong:

- a bralette is drawn as wide as a T-shirt, its straps standing up;
- a long sleeve laid flat with its arms spread out has a narrow body;
- jeans come out wider than the hips.

[try-on.md](docs/try-on.md#stage-0-2d-doll) has planned the answer since step 10: an item fitted by hand once (`Item.dollFit`), kept relative to the body's lines so it sits the same on any base. The column exists and nothing writes it. Doing this before the photo base (`add-photo-doll-base`) means items fitted now already sit right on a person's photo later.

## What Changes

- **Factors by type.** The width allowance comes from the item's type where one is set, the slot's otherwise. A tank or crop top is narrower than a T-shirt, a hoodie wider, leggings narrower than jeans. Every item gets better at once, fitted or not.
- **`dollFit`, an item's own fit:**
  - `{ x, y, scale, rotation }`: a shift across and down in units of the slot's line width, a size multiplier, and a tilt in degrees;
  - core gets its schema and limits;
  - `PATCH /items/:id` takes it, null clears it, and every item answer carries it;
  - a new cut-out clears it, since a fit made for one picture is wrong for another.
- **Every doll uses it:** the outfit screen, the diary and the memories place a fitted item by auto-fit, then move, size and tilt it by its fit.
- **"Приміряти", a fitting screen** for one item, from its card (`/wardrobe/:id/fit`):
  - the item alone on the person's base;
  - drag it, or move it with the arrow keys;
  - sliders for size and tilt;
  - "Як було" returns it to auto-fit;
  - "Зберегти" saves it.
- **An advice on the photo step** of a new item: sleeves along the body and legs together, since the doll sizes an item by its whole picture.

Out of scope:

- **Fitting an item inside a particular outfit.** A fit belongs to the item, so it is the same in every outfit.
- **Bending or cropping a picture** (sleeves folded down, a length cut short).
- **Fitting a friend's item.** Only the owner fits it.

## Capabilities

### New Capabilities
None.

### Modified Capabilities
- `wardrobe-items`: an item keeps its fit on the doll.
- `web-outfits`: the doll places an item by its type's allowance and by its own fit.
- `web-wardrobe`: an item can be fitted on the doll from its card.

## Impact

- **`packages/core`:** `dollFitSchema` and `DOLL_FIT_LIMITS`.
- **`apps/api`:** the items update request and service. No migration: `Item.dollFit` (`Json?`) exists.
- **`apps/web`:**
  - `features/doll`: type factors, placement by fit, and a rotation in `positioned`;
  - `features/wardrobe`: the fitting screen, its route and the card's button;
  - words in `uk.ts`.
- **Docs:**
  - `docs/try-on.md`: manual fine-tuning, as built;
  - `docs/data-model.md`: `dollFit` units;
  - `docs/roadmap.md`: fitting added to step 14.
