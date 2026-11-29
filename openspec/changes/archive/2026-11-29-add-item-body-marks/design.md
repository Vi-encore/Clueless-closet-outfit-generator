# Design

## Context

- **Placement.** `autoFit(item, anchors)` gives a picture its line's top edge and a width of line × allowance (`TYPE_FIT` or the slot's `FIT`), centred on the doll. `placed(item, frame)` then applies the item's `dollFit`. `fittedOf` places every item of an outfit through `placed`.
- **The API.** `Item.dollFit Json?` is taken by `PATCH /items/:id` (null clears it) and cleared by a new cut-out. `fitOf` reads it back through its schema.
- **The fitting screen.** `FitEditor` in `features/wardrobe` keeps a draft fit, draws the item alone on the person's base, and saves with `setDollFit`.

See proposal.md for why.

## Goals / Non-Goals

**Goals:**
- Marks describe the picture, not the body it is put on, so the same marks work on any base, like a fit.
- Marking reuses the fitting screen and its save. It is one more thing to set there, not a screen of its own.

**Non-Goals:**
- Finding the body automatically, and changing the picture.

## Decisions

### 1. What marks are

`bodyMarks = { left, right }`, shares of the cut-out's width from its left edge, 0…1, with `right − left ≥ 0.1` (`BODY_MARKS_GAP`). This is `bodyMarksSchema` in `packages/core/src/fit/fit.constants.ts`, beside the fit: a `z.object` with a `.refine` on the order and the gap, its issue on `right`.

They are kept in a column of their own, `Item.bodyMarks Json?`, not inside `dollFit`:
- **Different meaning.** Marks describe the picture; a fit describes where the picture goes. "Як було" resets the fit and must not throw the marks away.
- **Different life.** Both are cleared by a new cut-out, but each is set on its own.

*Alternative:* an optional `body` inside `dollFit`. That needs no migration, but a fit of null would then lose the marks.

### 2. API

This mirrors `dollFit`:
- **The request.** `updateItemRequestSchema` gains `bodyMarks: bodyMarksSchema.nullable().optional()`. A bad pair is a 400 naming `bodyMarks.right`.
- **The service.** It writes the marks as sent, `Prisma.DbNull` for null. A different cut-out with no marks in the same patch writes `DbNull`, as it does for the fit.
- **The answer.** `ItemView.bodyMarks: BodyMarks | null` is read by a `marksOf` beside `fitOf`, and anything malformed reads as null.
- **The migration** is `add_item_body_marks`, adding the column.

### 3. Placing by the body

`BODY_FIT`, the body's allowance by slot:

| Slot | Factor | Meaning |
|---|---|---|
| top | 1.1 | a flat body is a little wider than the shoulders |
| one-piece | 1.1 | the same |
| outerwear | 1.2 | worn over a top |
| bottom | 1.0 | the waistband matches the hips |

Shoes have no marks.

In `autoFit`, for an item with marks in one of those slots:

```
span      = right − left                       (share of the picture)
width     = line × BODY_FIT[slot] / span       (the whole picture)
bodyMid   = (left + right) / 2
left edge = 50 − width × bodyMid              (so the body's middle is on the centre)
```

Without marks it is unchanged. `placed` then applies the fit to this placement as before. Scale and shift work about the placement's own centre, and since that is now the body's middle, a fit of `x: 0` keeps the body centred.

**`placed` needs the centre the fit works about.** Today it takes `left + width / 2`, the picture's middle. With marks that point is not the body, so a scale would move the body sideways. So `Placement` gains `centre`, the point the fit holds still, in percent of the frame: the doll's middle (50) for auto-fit, and still 50 for a marked item, because its body is what is centred there. `placed` scales the width about `centre`:

```
left = centre + x × line − (centre − auto.left) × scale
```

**Rotation** stays about the picture's middle (`transform-origin: center`). With marks it turns about a point a little off the body. That is accepted: tilts are small.

### 4. The fitting screen

`BodyMarks` (`body-marks.tsx`) sits under the sliders, shown for every slot but shoes. It holds:
- the cut-out in a box with a line at each mark;
- a range input per mark, 0…100 %, step 1. The left one stops at `right − 10`, the right one at `left + 10`;
- "Прибрати мітки" sets the marks to null.

When nothing is marked, the lines show at 0 % and 100 %. Moving either one creates marks.

`FitEditor` keeps the marks as a second draft beside the fit. The doll is drawn with `{ ...item, dollFit: fit, bodyMarks: marks }`, so it follows the marks live. "Зберегти" sends both in one patch, `setFitting(id, { dollFit, bodyMarks })`, which replaces `setDollFit`.

### Docs to read

- **Prisma:** "Customizing migrations", only to check the generated SQL.
- **zod:** `.refine` with `path`.

## Risks / Trade-offs

- **[Trade-off]** `BODY_FIT` is a guess, like the type factors. It is a constant.
- **[Risk]** Changing what `placed` scales about could move fitted items. → It is 50 for every unmarked item, the same as `left + width / 2` was for an auto-fitted one, so existing fits are untouched. A test pins that.

## Migration Plan

One additive nullable column. Rollback is a revert and dropping the column.
