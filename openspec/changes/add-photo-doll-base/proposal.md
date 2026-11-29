# Proposal

## Why

This is the last part of [roadmap step 14](docs/roadmap.md#step-14-optional--your-own-doll-base): the doll on the person's own full-length photo, closer to the film, where Cher herself was on the screen. [try-on.md](docs/try-on.md#how-it-works) describes the pipeline: a full-length photo, the background cut out, the body's lines found by MediaPipe Pose Landmarker, and the markers adjusted by hand. Everything the doll draws already works from a picture and its anchors, and items are fitted relative to those anchors, so a photo base is one more `Mannequin`.

## What Changes

- **A third base, `photo`,** beside `default` and `measured`. It is offered on "Моя лялька" when the `photoDollBase` flag is on.
- **Taking the base photo** on "Моя лялька":
  - the person chooses or takes a full-length photo, under tips on how to take one;
  - the background is cut out in the browser, as for items;
  - **MediaPipe Pose Landmarker** finds shoulders, hips, ankles and feet in the browser. The library and its model are downloaded the first time, and nothing leaves the device;
  - the photo is padded so the body's midline is in the middle, since every doll centres its items.
- **Markers.** The found lines are drawn on the photo, and each can be dragged or moved with the arrow keys:
  - the shoulders, with their height and width;
  - the waist, with its height;
  - the hips, with their width;
  - the ankles, with their height;
  - the feet, with their width.

  If no pose is found, they start at typical proportions.
- **Storing it** (API):
  - `POST /body/photo-url` gives an upload URL under `body/<userId>/`;
  - `PUT /body` takes `photo: { key, width, height, anchors }` or null; changing or clearing the photo deletes the old file;
  - `GET /body` answers the photo with a short-lived link;
  - the `photo` base needs a photo;
  - like the rest of the profile, it is the owner's alone.
- **Every doll on the photo.** When the base is `photo`, the outfit screen, the diary and the memories draw the photo in place of the mannequin, and items sit by its anchors, fits and body marks included.

Out of scope:

- **Several base photos or poses, and AI try-on.** That is step 15.
- **A skin tone for the photo.** The photo is the skin.
- **Hiding parts of the body under items** (a mask). Items are drawn over the photo.

## Capabilities

### New Capabilities
None.

### Modified Capabilities
- `body-profile`: a profile can hold a base photo with its anchors, and `photo` is a base.
- `web-doll`: the photo base is taken, marked and saved on "Моя лялька", and every doll draws it.

## Impact

- **`packages/core`:**
  - `DOLL_BASES` gains `photo`;
  - new: `anchorsSchema` and `photoBaseSchema`;
  - `bodyProfileSchema` gains `photo`, with the rule that the `photo` base needs one;
  - flag `photoDollBase`.
- **`apps/api`:**
  - a migration adding `photoKey`, `photoWidth`, `photoHeight` and `photoAnchors` to `BodyProfile`;
  - the storage folder `body`;
  - `POST /body/photo-url`;
  - `PUT /body` and `GET /body`.
- **`apps/web`:**
  - a new dependency, `@mediapipe/tasks-vision`, installed only with the author's OK;
  - `features/doll`: a pose module, `anchorsFromPose`, the photo step and the marker editor, and drawing a photo base in `DollFigure`;
  - the cut-out pipeline shared from `features/wardrobe`;
  - words in `uk.ts`.
- **Docs:** `docs/try-on.md` (as built), `docs/data-model.md`, and the step 14 boxes in `docs/roadmap.md`.
- **Testing:** with a freely licensed full-length photo from the internet, downloaded only with the author's OK, before her own.
