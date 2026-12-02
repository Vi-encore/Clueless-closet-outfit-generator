# Design

## Context

- **The doll.** It draws a `Mannequin`: `{ width, height, head, body, anchors }`. The frame's proportions come from `width` and `height`, and items are placed in percent of that frame by its anchors. A fit and body marks are relative to the anchors. `useBase` picks the person's mannequin from `GET /body`.
- **The photo pipeline** lives in `features/wardrobe/photo/`. `readPhoto` decodes and resizes a picture, `prepare` cuts its background out with `@imgly/background-removal` (behind the `photoCutout` flag), and `trim` crops a cut-out to its content. Items upload through a presigned PUT whose key is `items/<ownerId>/<uuid>.<ext>`. `keys.ts` refuses a key of another folder or another owner.
- **The profile.** `BodyProfile` holds measurements, skin tone and `dollBase` (`default` | `measured`). `PUT /body` replaces it whole.

See proposal.md for why.

## Goals / Non-Goals

**Goals:**
- A photo base is one more `Mannequin`. The render code draws a picture and places items by anchors, as it does now.
- Pose detection runs in the browser and is loaded only when a person takes a base photo.
- The landmarks-to-anchors step is a pure, unit-tested function. The model itself is mocked in tests.

**Non-Goals:**
- Precise body segmentation, several poses, and masks.

## Decisions

### 1. The photo pipeline moves to `shared/photo`

The doll needs the same reading, cutting out and trimming, and `features/doll` may not import the wardrobe's internals (and the wardrobe already imports the doll). `features/wardrobe/photo/` therefore moves to `shared/photo/` unchanged, with its tests, and the wardrobe imports it from there. Like the doll's move in `add-measured-mannequin`, this is a group of its own with no behaviour change.

`shared/` imports no feature, so the move needs the pipeline's words and flag reads to come in as arguments, not imports. Anything that does not fit that stays in the wardrobe.

### 2. Core

```ts
anchorsSchema = z.object({ shoulderY, shoulderWidth, waistY, hipWidth, ankleY, feetWidth })
  // every field 0..1; refine: shoulderY < waistY < ankleY
photoBaseSchema = z.object({ key: z.string(), width: z.int().positive(), height: z.int().positive(), anchors: anchorsSchema })
DOLL_BASES = ['default', 'measured', 'photo']
bodyProfileSchema += photo: photoBaseSchema.nullable().optional()
  // refine: dollBase 'photo' needs a photo (issue on dollBase)
FLAG_DEFAULTS.photoDollBase = true
```

The web's `Anchors` interface becomes `z.infer<typeof anchorsSchema>` from core, so there is one shape.

### 3. API

- **Migration `add_body_photo`** adds to `BodyProfile`:
  - `photoKey String?`
  - `photoWidth Int?`
  - `photoHeight Int?`
  - `photoAnchors Json?`
- **The storage folder `body`** goes in `PhotoFolder`.
- **`POST /body/photo-url { contentType }`** returns `{ url, key }` under `body/<userId>/`, as items do.
- **`PUT /body`:**
  - `photo` is required in the replace semantics like every field: missing or null clears it;
  - a photo's key must be the caller's `body` key, else 400;
  - after the row is written, the previous key is removed from storage if it changed, the order items use.
- **`GET /body`** answers `photo: { key, url, width, height, anchors } | null`. Anchors that do not parse read as no photo.

### 4. Pose

- **The dependency** is `@mediapipe/tasks-vision`, pinned to an exact version at least two weeks old, installed in group 3 with the author's OK.
- **The model** is `pose_landmarker_lite.task` (float16) from Google's model storage. The wasm files come from the same package version on jsdelivr. Both are fetched the first time a base photo is taken.
- **`features/doll/pose.ts`:**
  - `detectPose(image: HTMLCanvasElement): Promise<Landmark[] | null>` lazy-imports the library, creates a `PoseLandmarker` in IMAGE mode once, and returns the first pose's 33 normalized landmarks, or null;
  - the pose runs on the cut-out drawn over white.
- **`anchorsFromPose(landmarks | null): PhotoAnchors`**, pure, returns anchors and the body's midline:

  | Anchor | Comes from |
  |---|---|
  | `shoulderY` | mean y of landmarks 11, 12 |
  | `shoulderWidth` | |x11 − x12| × 1.25 (joints sit inside the outline) |
  | `hipWidth` | |x23 − x24| × 1.7 |
  | `waistY` | shoulders + 0.6 × (hips − shoulders) |
  | `ankleY` | mean y of 27, 28 |
  | `feetWidth` | span of 29–32 × 1.15 |
  | `midline` | mean x of 11, 12, 23, 24 |

  With no landmarks it returns `MANNEQUIN.anchors` and a midline of 0.5. The factors are constants, tuned on the test photo.
- **Centring.** The cut-out is padded on one side so the midline is at the middle. Anchor widths are fractions of the padded width. Every doll centres its items at 50%, so the photo must too.

### 5. "Моя лялька"

- **The choice.** A third radio, "Моє фото", appears when `useFlag('photoDollBase')` is true.
- **`PhotoBaseStep`:**
  - tips first: from try-on.md's "Tips for a base photo";
  - then camera and gallery inputs, as the new item screen has;
  - a choice runs read, cut out, trim, pose and centre, with the same progress bar as items;
  - then `MarkerEditor`.
- **`MarkerEditor`** draws the photo with a line per marker: shoulders, waist, hips, ankles, feet. Each line has a handle, which is a `<button>` like the fitting stage.
  - **Dragging** a handle moves the line's height (shoulders, waist, ankles) and its half-width (shoulders, hips, feet).
  - **Arrow keys** move it by 0.005 of the photo, ↑↓ for height and ←→ for width.
  - The lines are kept in order.
- **Each marker is a whole line**, a `<button>` you grab anywhere along it. Dragging up and down sets its height, and dragging away from the middle widens it, from either end. The line being dragged, else the focused one, is drawn thicker and pink.
- **"Нахил фото"**, −15…15° (`PHOTO_TURN`), turns any photo, new or saved. The picture is kept as taken, and its turn is saved with it (`photoRotation`, migration `add_body_photo_rotation`). The marker editor turns the `<img>`, and every doll turns the SVG `<image>` about its middle. Nothing is read back from storage, which would need CORS on the bucket.
- **The hips have a height of their own** on a photo (`hipY`, optional in `anchorsSchema`, kept between the waist and the ankles), found from the hip joints and moved apart from the waist, since waists sit high or low. Items do not read it: a bottom still starts at the waist, and the hips give only its width.
- **Each line is named** at its left end, and the hint under the photo says what the line in hand is for.
- **The stage.** The photo stands on the faint plaid with room on each side, so the lines' ends and dots stay in sight.
- **"Зберегти":**
  1. uploads the centred cut-out (WebP) to `POST /body/photo-url`;
  2. then `PUT /body` with the whole profile and `photo: { key, width, height, anchors }`.

  A photo already saved is not uploaded again: only its anchors change.

### 6. Drawing the photo base

- **`Mannequin`** gains `image?: string`. `useBase` returns, for the `photo` base, `{ width, height, anchors, image: photo.url, head: none, body: '' }`.
- **`DollFigure`** draws `<image href>` filling the frame instead of the head and body path when `image` is set. The skin tone does not apply.
- **The "show the mannequin" switch** hides the photo too, since it is the figure.

### Docs to read

- **MediaPipe:** "Pose landmarker guide for web" and the landmark index map.
- **MDN:** SVG `<image>` and `preserveAspectRatio`.

## Risks / Trade-offs

- **[Risk]** The model and wasm are a few MB from Google's and jsdelivr's CDNs. → They are loaded only on this screen, and only when the flag is on. A failure falls back to typical markers to adjust by hand.
- **[Trade-off]** The photo's link is short-lived. `bodyQuery` has `staleTime: Infinity`, so a doll drawn hours later would show a dead link. → The photo query gets the same freshness as other photo links, while the measurements stay fresh; refetching on focus covers the rest.
- **[Risk]** The pipeline move touches many files. → It is a group of its own, done first, and the tests must stay green with only imports changed.

## Migration Plan

One additive migration with nullable columns. Rollback is a revert and dropping the columns. Photos then stay in storage under `body/` until removed by hand.
