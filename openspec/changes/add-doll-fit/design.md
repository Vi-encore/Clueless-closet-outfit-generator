# Design

## Context

- **Placement today.** `autoFit(slot, anchors)` in `features/doll/auto-fit.ts` places an item's top edge on its slot's line, centred, as wide as the line × `FIT[slot]`. `positioned(placement)` turns that into `left`, `top`, `width` and `zIndex`, all in percent of the frame. `fittedOf(items, anchors)` does it for an outfit.
- **The column.** `Item.dollFit Json?` exists in the schema, commented `{ x, y, scale, rotation } relative to the doll's anchors`. No code reads or writes it.
- **The update route.** `PATCH /items/:id` takes a partial of the tags, the photo keys and the visibility, merges them with the stored item, and checks the result with `itemTagsSchema`. A changed cut-out key already removes the old file from storage.
- **The base.** The doll stands on the person's base (`useBase`, from `add-measured-mannequin`), so a fit must hold on any base.

See proposal.md for why.

## Goals / Non-Goals

**Goals:**
- A fit is relative to the body. The same numbers sit right on the standard mannequin, a measured one, and later a photo.
- Placement stays pure and unit-tested: `autoFit` and the fit are plain functions. The screen only edits four numbers.

**Non-Goals:**
- Per-outfit fits, warping a picture, and fitting other people's items.

## Decisions

### 1. What a fit means

`dollFit = { x, y, scale, rotation }`:

| Field | Meaning | Limits |
|---|---|---|
| `x` | shift right, in widths of the slot's line | −1 … 1 |
| `y` | shift down, in widths of the slot's line | −1 … 1 |
| `scale` | × the auto-fit width; up to 4, for a photo whose sleeves are spread wide and leave the body a small part of the picture | 0.4 … 4 |
| `rotation` | tilt in degrees, clockwise | −45 … 45 |

The slot's line is the shoulders for a top, a one-piece and outerwear, the hips for a bottom, and the feet for shoes. Accessories are not worn.

Both shifts use the line's width, not the height, so a fit keeps its look on a taller or shorter body.

*Alternative:* store the fit in frame percent. That is simpler, but it would not follow a wider or narrower base, which is the whole point.

### 2. Core

`packages/core/src/fit/`:
- `fit.constants.ts`: `DOLL_FIT_LIMITS`, `dollFitSchema` (`z.object` of the four numbers, each `.min().max()`), and `type DollFit`.
- `fit.test.ts`.

It is exported from `index.ts`.

### 3. API

- **The request.** `updateItemRequestSchema` gains `dollFit: dollFitSchema.nullable().optional()`. A fit outside its limits is a 400 from the pipe, naming the field.
- **The service.** It writes `dollFit` as sent, with `Prisma.DbNull` for null. When the patch carries a cut-out key different from the stored one and no `dollFit`, it writes `DbNull`: a fit made for one picture is wrong for another.
- **The answer.** `ItemView` has `dollFit: DollFit | null`. The column is `Json`, so it is read through `dollFitSchema.safeParse`, and anything malformed comes back as null.

### 4. Type factors

`TYPE_FIT: Partial<Record<ItemType, number>>` in `doll.constants.ts` overrides `FIT[slot]` for the types that differ from their slot:

| Type | Factor | Its slot's factor |
|---|---|---|
| `tank_top` | 1.1 | 1.5 |
| `crop_top` | 1.25 | 1.5 |
| `bodysuit` | 1.25 | 1.5 |
| `sweater`, `sweatshirt` | 1.6 | 1.5 |
| `hoodie` | 1.65 | 1.5 |
| `leggings` | 1.0 | 1.3 |
| `skirt` | 1.45 | 1.3 |
| `shorts` | 1.35 | 1.3 |
| `puffer` | 1.9 | 1.75 |
| `cardigan`, `blazer` | 1.65 | 1.75 |

`autoFit(item, anchors)` takes the item (slot and type) instead of the slot alone.

These are guesses tuned by eye on the author's own photos, and they are constants.

### 5. Placement with a fit

`placed(item, anchors)` is the auto-fit, then the fit applied:

```
line   = the slot's line width (a fraction of the frame)
width  = auto.width × scale
centre = 50 + x × line × 100
left   = centre − width / 2
top    = auto.top + y × line × 100 × (frame width / frame height)
rotation
```

- **`Placement` gains `rotation`.** `positioned` adds `transform: rotate(…deg)` about the image's centre only when it is not 0, so existing tests that read the style keep passing.
- **`fittedOf`** uses `placed`, so every doll (outfits, diary, memories) honours fits with no change of its own.

### 6. The fitting screen

`/wardrobe/:id/fit`, `ItemFit` in `features/wardrobe`. It imports `DollFigure` from `../doll`; the doll imports only types from the wardrobe.

- **What it keeps:** a draft fit in `useState`, starting from the item's fit or `{ x: 0, y: 0, scale: 1, rotation: 0 }`.
- **What it draws:** `DollFigure` with the item alone, `{ ...item, dollFit: draft }`, so the preview is exactly what every doll will draw.
- **The stage** is a `div` over the figure, with a label and `tabIndex={0}`:
  - **dragging:** `pointerdown` captures the pointer, and each `pointermove` adds the movement ÷ (the stage's width × the line) to `x` and `y`. `touch-action: none` stops the page scrolling under a finger.
  - **arrow keys:** a step of 0.02, or 0.1 with Shift.
- **Sliders:** "Розмір" (scale) and "Нахил" (rotation), within `DOLL_FIT_LIMITS`.
- **Buttons:**
  - "Як було" resets the draft to null, meaning auto-fit;
  - "Зберегти" is a `useMutation` that sends `PATCH /items/:id { dollFit }` and then invalidates every cached query. Outfits, diary days and memories all hold copies of the item, and a fit is rare enough that refetching them is cheaper than tracking each copy.
  - A failure opens an `ErrorDialog`.
- **The card's button** "Приміряти" is a link, shown only when the item has a cut-out and is not an accessory.

### Docs to read

- **MDN:** Pointer events and `setPointerCapture`; `touch-action`.
- **Prisma:** "Working with Json fields", for null versus `DbNull`.

## Risks / Trade-offs

- **[Trade-off]** The type factors are a guess from a few photos, and they change every unfitted item at once. They are one table, so they are easy to adjust.
- **[Risk]** Dragging cannot be tested in jsdom, which has no layout. → The tests move the item with the arrow keys and the sliders, which update the same numbers, and the author checks dragging on a phone.
- **[Trade-off]** Invalidating every query after a save refetches more than is needed, once per fit.

## Migration Plan

No migration: the column exists, and empty means auto-fit. Rollback is a revert. Fits already written then stay unread.
