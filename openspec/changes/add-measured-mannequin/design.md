# Design

## Context

- **The doll today.** It lives in `features/outfits/doll/`:
  - `MANNEQUIN` (`mannequin.ts`) is one `Mannequin`: `{ width: 100, height: 220, head, body (SVG path), anchors }`.
  - `Anchors` are fractions of the frame: `shoulderY`, `shoulderWidth`, `waistY`, `hipWidth`, `ankleY`, `feetWidth`.
  - `autoFit(slot, anchors)` places an item by its slot's line.
  - `fittedOf(items)` and `DollFigure` read `MANNEQUIN` directly.
- **Who draws dolls.** `features/diary` imports `DollFigure` from `features/outfits`. `use-mannequin.ts` remembers whether the figure is shown.
- **The API.** `GET /body` and `PUT /body` answer and take `{ heightCm, bustCm, waistCm, hipsCm, shoulderCm, inseamCm, skinTone, dollBase }`. Core has `BODY_LIMITS`, `DOLL_BASES` and `bodyProfileSchema`.

See proposal.md for why.

## Goals / Non-Goals

**Goals:**
- The render code still knows only "a picture and its anchors". A measured mannequin is just another `Mannequin`.
- `mannequinFrom(profile)` is pure and unit-tested. The screen and the dolls only call it.

**Non-Goals:**
- Anatomical accuracy. Typical proportions, tuned by eye on the author's phone.

## Decisions

### 1. A `doll` feature

`features/outfits/doll/` moves to `features/doll/`, and the feature gains:

- `mannequin-from.ts`;
- `doll.api.ts` (`getBody`, `saveBody`), `doll.queries.ts` (`bodyQuery`), and `bodyKeys` in `doll.constants.ts`;
- `use-base.ts`, the person's mannequin: standard or measured;
- `my-doll.tsx` (the screen) and `measurement-row.tsx`;
- `index.ts`, exporting `Doll`, `DollFigure` and `MyDoll`.

`features/outfits` and `features/diary` import from `../doll`, and the doll imports neither.

The existing `use-mannequin.ts` (the figure shown or hidden) is renamed `use-mannequin-shown.ts`, so the two hooks' names do not collide.

*Alternative:* keep the doll in `outfits` and put the screen in a `body` feature. The screen draws the doll and the doll reads the profile, so the two features would import each other.

### 2. `mannequinFrom(profile): Mannequin`

The frame stays 100 × 220, so a measured doll fills the same box as the standard one.

**Defaults** for an empty field: height 168, bust 90, waist 72, hips 98. Shoulders are 0.19 × height and the leg is 0.47 × height, so an empty profile looks like the standard mannequin.

**Heights,** as fractions of the body's height from the top of the head:

| Line | Fraction |
|---|---|
| neck | 0.12 |
| shoulders | 0.18 |
| bust | 0.28 |
| crotch | 1 − leg / height, kept within 0.42–0.62 |
| hips | 0.03 above the crotch |
| waist | 0.10 above the hips |
| knees | 0.72 |
| ankles | 0.92 |

The body stands from 10 to 210 in the 220-high frame, so every body fills it top to bottom.

**Widths** use the same scale as the heights, 200 / height frame units per centimetre. The bust, waist and hips are their circumference times `FRONT = 0.3`, the width seen from the front. Shoulders use `shoulderCm` straight, and the feet stand at 0.85 of the hips. No width goes past 0.9 of the frame.

**The outline** is one closed path, its left half mirrored:
- down the left side from the neck, through the shoulder, bust, hip, knee and ankle points;
- the bust-to-hip stretch is a quadratic curve (`Q`) whose control point is set so it passes through the waist;
- across the foot and up the inside of the leg to the crotch;
- then the right side, mirrored.

Arms start on the torso's own edge between the shoulder and the armpit, round over the shoulder, and hang a little apart from the waist, narrowing to a rounded wrist just below the hip line.

**Anchors** come from the same numbers, the shoulder line taken where the shoulder starts to curve, so nothing of the figure shows above a top: `shoulderY`, `shoulderWidth`, `waistY`, `hipWidth`, `ankleY`, `feetWidth`, each a fraction of the frame. `autoFit` uses them unchanged, which is why items need no fitting again.

The constants (`TYPICAL`, `LINES`, `FRONT`, `FIGURE`) go in `doll.constants.ts`.

*Pitfall:* compute in centimetres and convert once at the end. Mixing frame units and centimetres halfway is where the shoulders end up wider than the frame.

### 3. The person's base

`useBase(): Mannequin` reads `bodyQuery()`:

- **`measured`** gives `mannequinFrom(profile)`;
- **anything else** gives `MANNEQUIN`;
- **while it loads, or if it fails,** it gives `MANNEQUIN`, so a doll never waits on the profile.

`DollFigure` and `fittedOf` take the mannequin from it instead of importing `MANNEQUIN`. A skin tone, when set, fills the figure instead of silver.

`staleTime: Infinity`. The profile changes only on this screen, which writes its answer into the cache.

### 4. "Моя лялька"

- **Where:** the route `/doll`, and a desktop shortcut with `pixelarticons/svg/human-arms-up.svg`.
- **What it keeps:** a draft of the profile in `useState`, from `bodyQuery()`.
- **Each measurement is a `MeasurementRow`:**
  - a label;
  - an `<input type="range">` with `min`/`max` from `BODY_LIMITS`;
  - an `<input type="number">` beside it;
  - a "—" button that empties it.

  An empty field shows the slider at the default, dimmed, and the number empty.
- **Skin tone:** a radio group of five swatches (light to dark) and "Сірий", which is null.
- **Base:** two radios, "Стандартна" and "За мірками".
- **The preview:** `DollFigure` drawn bare with `mannequinFrom(draft)` while the measured base is chosen, and with the standard mannequin otherwise, in the draft's skin tone. On a phone it is a band kept at the top while the sliders below it scroll. It wears no outfit: that would have the doll read the outfits' cache, and the doll imports no other feature.
- **"Зберегти"** is a `useMutation`: `saveBody(draft)`, then `setQueryData(bodyKeys.mine(), answer)`, so every doll changes at once. It is disabled while any number is outside its limits (`bodyProfileSchema.safeParse(draft)`).

### Docs to read

- **MDN:** `<input type="range">`, and SVG path `Q` commands.
- **TanStack Query:** "Updates from Mutation Responses".

## Risks / Trade-offs

- **[Trade-off]** The factors are tuned by eye, on one person. They are constants, so one place changes them.
- **[Risk]** Moving `outfits/doll` is many files. → The move is its own task, done before anything else changes, with the tests run straight after it.
- **[Trade-off]** The doll waits for nothing: until the profile arrives it is the standard one, so a measured doll may appear a moment after the page.

## Migration Plan

Client only. Rollback is a revert.
