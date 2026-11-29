# Proposal

## Why

`add-body-profile` keeps a person's measurements in the API. Nothing draws them yet: every outfit, every day of the diary and every memory still stands on the one standard mannequin. This change makes the mannequin from the measurements, the second change of [roadmap step 14](docs/roadmap.md#step-14-optional--your-own-doll-base), as [try-on.md](docs/try-on.md#mannequin-from-your-measurements) describes it:

- entered measurements change the silhouette live;
- an outfit is shown on the measured mannequin;
- items sit on it without being fitted again.

## What Changes

- **A mannequin made from measurements.** A pure function turns a profile into what the doll already draws: a frame, a head, an outline, and the anchors items hang from.
  - The heights of the shoulders, waist, hips, knees and ankles are fractions of the height. The leg length, when given, moves the hips.
  - The width at each line comes from its circumference, about a third of it, since a body is roughly elliptical seen from the front.
  - A measurement left empty takes a typical value, so any profile, an empty one included, makes a mannequin.
- **"Моя лялька", a screen of its own**, reached from the desktop:
  - a slider and a number for each measurement, stopping at core's `BODY_LIMITS`;
  - a choice of skin tone from a few, or the neutral grey;
  - the choice between the standard mannequin and the measured one;
  - a preview that changes as the sliders move, with an outfit on it when there is one;
  - "Зберегти", which sends `PUT /body`.
- **Every doll uses the person's base:** the outfit screen, the diary's calendar and day, and the memories. Items stand on the measured mannequin by its anchors, so a wider hip line gives a wider bottom with no fitting again.
- **The doll becomes a feature of its own,** `features/doll`. It holds the figure, the mannequins, the profile query and the screen, and the outfits and the diary use it from there.

Out of scope:

- **A base from one's own photo.** That is `add-photo-doll-base`.
- **Fitting an item by hand** (`dollFit`).
- **Arms that bend,** hair, and body shapes beyond what the measurements say.

## Capabilities

### New Capabilities
- `web-doll`: the mannequin made from measurements, the "Моя лялька" screen, and every doll drawn on the person's chosen base.

### Modified Capabilities
None. The outfit and diary screens keep their behaviour; only the figure behind them changes.

## Impact

- **`apps/web`:**
  - a new `features/doll/`. It takes in `outfits/doll/` (the figure, auto-fit, the standard mannequin, the mannequin toggle) and adds `mannequin-from.ts`, the profile's api and queries, and the screen;
  - `features/outfits` and `features/diary` import the doll from `../doll`;
  - the `/doll` route, the desktop shortcut, and the words in `uk.ts`.
- **No API change.** `GET /body` and `PUT /body` exist.
- **Docs:** `docs/try-on.md` (the factors as tuned), and the step's first box in `docs/roadmap.md`.
