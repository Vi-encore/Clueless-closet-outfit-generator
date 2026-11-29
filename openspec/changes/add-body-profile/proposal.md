# Proposal

## Why

[Roadmap step 14](docs/roadmap.md#step-14-optional--your-own-doll-base) gives the doll a body of one's own. Today every outfit is drawn on one standard mannequin, and the author has said the items do not sit on it the way they would sit on her.

The step's first level is a mannequin from measurements ([try-on.md](docs/try-on.md#mannequin-from-your-measurements)): height and circumferences turned into a silhouette and its anchors. The measurements have to be kept somewhere, and only their owner may ever read them.

The author chose three changes:
1. **this one**, the measurements in the API;
2. **`add-measured-mannequin`**, the silhouette from them and the screen to enter them;
3. **`add-photo-doll-base`**, later: a base from one's own photo.

## What Changes

- **A `BodyProfile` table**, one row per person at most, as [data-model.md](docs/data-model.md#bodyprofile-optional) describes it:
  - height, bust, waist and hips;
  - shoulder width and leg length;
  - a skin tone for the mannequin;
  - which doll base to use.

  Every measurement is optional and in whole centimetres.
- **`GET /body`** answers the signed-in person's profile. With no row yet it answers every field empty and the default base, never a 404: "nothing entered" is a profile too.
- **`PUT /body`** replaces it with what is sent.
  - Each measurement must lie in a human range, or the answer is 400 naming the field.
  - The skin tone is a `#rrggbb` colour or null.
  - The base is `default` or `measured` (`photo` comes with the third change).
- **The ranges and the bases are a core vocabulary**, `BODY_LIMITS` and `DOLL_BASES`, so the client's sliders and the API's checks cannot disagree.
- **Private by construction.** Only `/body` reads it, always for the caller. No friend's route, no outfit and no AI request ever carries it. It is deleted with the account.

Out of scope:

- **The silhouette, the screen and the dolls using it.** That is `add-measured-mannequin`.
- **A base from one's own photo** (`photo`, `ReferencePhoto`). That is `add-photo-doll-base`.
- **Item measurements** ("where a dress ends on me").

## Capabilities

### New Capabilities
- `body-profile`: a person's measurements and doll base, read and replaced by their owner alone.

### Modified Capabilities
None.

## Impact

- **`packages/core`:** `BODY_LIMITS`, `DOLL_BASES` and a `bodyProfileSchema`.
- **`apps/api`:**
  - a migration adding `BodyProfile`, with a 1 : 1 relation to `User` that cascades on delete;
  - a `body/` module: controller at `/body`, service, request, interfaces.
- **Docs:** `docs/data-model.md` (BodyProfile, with `default` / `measured` for now).
