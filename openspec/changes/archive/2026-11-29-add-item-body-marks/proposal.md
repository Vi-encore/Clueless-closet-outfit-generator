# Proposal

## Why

The doll sizes an item by its whole picture. A long sleeve or a sweater photographed with its sleeves spread out is a wide picture with a narrow body, so it lands on the doll with a body much narrower than the shoulders. Only a scale near the top of its range (up to 4, `add-doll-fit`) brings the body to size, and then the sleeves reach far out. [docs/try-on.md](docs/try-on.md#stage-0-2d-doll) and step 14 of the roadmap plan the remedy: mark where the item's body starts and ends, and size it by that.

## What Changes

- **Body marks, `{ left, right }`:** where the item's body starts and ends across its cut-out, as shares of the picture's width (0…1).
  - core gets the schema: left before right, at least a tenth apart;
  - `PATCH /items/:id` takes it, null clears it, and every item answer carries it;
  - a new cut-out clears it, as it clears the fit;
  - a new column `Item.bodyMarks` (`Json?`), with a migration.
- **Auto-fit by the body.** An item with marks is sized so that its body, not its whole picture, is as wide as its line times the body allowance, and centred by its body rather than by the picture. The sleeves then fall where they lie. The item's own fit applies on top, as before.
- **Marking on the fitting screen.** A section under the doll shows the cut-out alone, with a line at each mark and two sliders to move them. "Прибрати мітки" clears them, and "Зберегти" saves marks and fit together.

Out of scope:

- **Finding the body automatically** from the picture's shape.
- **Folding sleeves down** on the picture.
- **Marks for shoes and accessories,** which have no sleeves.

## Capabilities

### New Capabilities
None.

### Modified Capabilities
- `wardrobe-items`: an item keeps the marks of its body.
- `web-outfits`: the doll sizes and centres a marked item by its body.
- `web-wardrobe`: an item's body can be marked on the fitting screen.

## Impact

- **`packages/core`:** `bodyMarksSchema` and `BODY_MARKS_GAP`, in `fit/`.
- **`apps/api`:**
  - a migration adding `Item.bodyMarks`;
  - the update request and service, mirroring `dollFit`;
  - `ItemView`.
- **`apps/web`:**
  - `features/doll/auto-fit.ts`: placing by the body;
  - `features/wardrobe/fit-editor.tsx` and a new `body-marks.tsx`;
  - words in `uk.ts`.
- **Docs:**
  - `docs/try-on.md`: body marks, as built;
  - `docs/data-model.md`: `bodyMarks`;
  - `docs/roadmap.md`: the box ticked.
