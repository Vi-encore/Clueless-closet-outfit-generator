# Data model (draft)

## Entities and relations

```
User ─┬─< Item ─┬─< OutfitItem >── Outfit
      │         └─< ItemLoan >── User (borrower, if they have an account)
      ├─< Outfit ─< WearLog
      ├─< Occasion        (custom; system ones have ownerId = null)
      ├── BodyProfile     (1 : 1, optional)
      ├─< ReferencePhoto
      ├─< TryOnJob
      ├─< UsageCounter
      └─< Friendship >── User
```

`─<` means "one to many".

General rules: all ids are UUIDs; all timestamps are `timestamptz` (UTC). Chat, favorites and ratings entities are in [social.md](social.md#data-model-draft).

## User

| Field | Description |
|---|---|
| `id`, `email`, `passwordHash` | |
| `username` | Unique — people can be found by it |
| `displayName` | |
| `timezone` | Time zone (e.g. `Europe/Kyiv`) — for the diary and the "outfit of the day" |
| `createdAt` | |

## Item

**Who fills it in:**
- **AI** — suggested by Gemini ([auto-tagging.md](auto-tagging.md)); the user can change anything;
- **photo** — computed automatically from the pixels of the cut-out photo;
- **manual** — the user only;
- **auto** — the system.

**Only `slot` and `type` are required to save**; the rest can be filled in later. The generator doesn't penalize empty fields: a scoring component that lacks data scores 0.

The database stores codes (`blouse`, `viscose`); the Ukrainian labels live in the UI dictionary. All enums live in `packages/core`.

### Basics

| Field | Values | Who |
|---|---|---|
| `name` | A short name: "White satin blouse" | AI |
| `slot` | `top`, `bottom`, `one_piece`, `outerwear`, `shoes`, `accessory` | AI, **required** |
| `type` | Depends on the slot: for `top` — `t_shirt`, `blouse`, `shirt`, `sweater`…; for `bottom` — `jeans`, `trousers`, `skirt`, `shorts`… | AI, **required** |

### Look

| Field | Values | Who |
|---|---|---|
| `colors` | `[{ family: "blue", hex: "#3b5b8c", share: 0.8 }]` | photo |
| `pattern` | `solid`, `stripes`, `checks`, `floral`, `animal`, `print`… | AI |
| `fabricType` | The texture visible in the photo: `denim`, `knit`, `jersey`, `satin`, `chiffon`, `lace`, `corduroy`, `velvet`, `tweed`, `leather`… | AI |

### Cut

| Field | Values | Who |
|---|---|---|
| `fit` | `fitted`, `regular`, `oversized` | AI |
| `length` | `cropped` / `regular` / `long`; for skirts and dresses — `mini` / `midi` / `maxi` | AI |
| `rise` (bottoms) | `low`, `mid`, `high` | manual |

### Material and care

| Field | Values | Who |
|---|---|---|
| `materials` | Composition from the label: `[{ material: "viscose", percent: 70 }, { material: "polyester", percent: 30 }]`; `percent` is optional. Materials: `cotton`, `linen`, `wool`, `cashmere`, `silk`, `viscose`, `polyester`, `polyamide`, `elastane`, `acrylic`, `leather`, `faux_leather`… | manual (AI only guesses, always `uncertain`) |
| `care` (later) | Care: `machine_30`, `hand_wash`, `dry_clean`… — from a photo of the label | manual |

**Texture ≠ composition.** A satin blouse can be silk, viscose or polyester — you can't tell them apart in a photo. So the texture (`fabricType`) is suggested by AI, and the composition (`materials`) comes from the label.

### When to wear

| Field | Values | Who |
|---|---|---|
| `seasons` | Any of `spring`, `summer`, `autumn`, `winter`. **"All-season"** is a UI button that selects all four | AI |
| `warmth` | 1 (heat) … 5 (frost) — how warm the item is | AI |
| `formality` | 1 (home) … 5 (black tie) | AI |
| `styles` | `classic`, `street`, `romantic`, `sporty`, `preppy`, `boho`, `minimal`… | AI |
| `occasions` | `work`, `casual`, `party`, `date`, `sport`, `travel`, `home`… | AI |
| `avoidOccasions` | A party top → not for `work` | manual |

**`seasons` ≠ `warmth`.** `warmth` is a physical property of the item; it's what we match against the weather. `seasons` is when the item is actually worn:
- a black T-shirt — `warmth` 1, but all-season (in winter — under a sweater);
- a linen shirt — `warmth` 1, summer only;
- a wool coat — `warmth` 5, autumn and winter.

### Purchase (optional)

| Field | Values | Who |
|---|---|---|
| `brand`, `size` | Brand, size (the size matters for lending) | manual |
| `price`, `currency`, `purchasedAt` | For statistics (cost per wear); default currency — `UAH` | manual |

### Photo

| Field | Values | Who |
|---|---|---|
| `photoOriginalKey`, `photoCutoutKey` | File keys in storage | auto |
| `bodyMarks` | Where the item's body starts and ends across its cut-out, or null when not marked: `{ left, right }`, shares of the picture's width, 0…1, at least 0.1 apart. Auto-fit then sizes and centres the item by its body, not its sleeves; cleared by a new cut-out | manual (fitting screen) |
| `dollFit` | Position on the 2D doll set by hand, or null for auto-fit: `{ x, y, scale, rotation }`. `x`, `y` are shifts in widths of the line the item hangs from (shoulders, hips or feet), −1…1; `scale` multiplies the auto-fit width, 0.4…4; `rotation` is a tilt in degrees, −45…45. Relative to the base, so it works with any base; cleared by a new cut-out (see [try-on.md](try-on.md#stage-0-2d-doll)) | manual (fitting screen) |

### State and bookkeeping

| Field | Values | Who |
|---|---|---|
| `ownerId` | Owner; doesn't change when the item is lent out | auto |
| `status` | `available`, `laundry`, `archived` (later — `wishlist` for the pre-purchase check) | manual |
| `archivedReason`, `archivedAt` | Worn out, given away, sold, damaged | manual |
| `visibility` | `private` (default) / `friends` | manual |
| `wearCount`, `lastWornAt` | Updated together with `WearLog`: counted up on a wear, recounted when a diary day is deleted | auto |
| `aiSuggestion`, `taggingVersion` | What the model suggested (JSON) — to assess auto-tagging quality | auto |
| `notes` | Free-form note | manual |
| `createdAt`, `updatedAt` | | auto |

### Statistics

The wardrobe's statistics read these fields, and only the owner's items that are not archived:

- `GET /stats` answers the count of items and of those worn at least once, the count per `slot` and per main colour family (the colour with the largest share), the five most worn, and cost per wear: `price / wearCount`, rounded to the cent once on the server, in the item's own `currency` and never converted. Items with a price that were never worn are listed apart.
- `GET /stats/unworn?days=30|90|180` answers the items unworn since `coalesce(lastWornAt, createdAt)` at least that long ago, the longest first, a page at a time. The page is keyset on that moment and the id, with an opaque cursor.

### Item lifecycle

- **An item isn't physically deleted, it's archived with a reason.** Otherwise outfit history and statistics break. Full deletion only via an explicit "delete forever" action or together with the account.
- **Ownership and location are different things.** `ownerId` doesn't change; where the item is now is shown by an active `ItemLoan`. "Lent out" isn't a status but the presence of an active loan, so two fields can't get out of sync.
- **The generator takes** only items with status `available` and no active loan (later — also items lent to this user).

## ItemLoan (later)

| Field | Description |
|---|---|
| `itemId`, `lenderId` | The item and its owner |
| `borrowerUserId` | If the borrower has an account (nullable) |
| `borrowerName` | If there's no account — just a name for your own records |
| `status` | `pending` (awaiting confirmation), `active`, `returned`, `declined` |
| `lentAt`, `dueAt`, `returnedAt` | |

Scenarios:
- **The borrower has an account** → gets a request → confirms → the item temporarily appears in their wardrobe marked "borrowed" and can show up in their outfits.
- **The borrower has no account** → just a name and a date, for your own records.
- **Return** → `returnedAt`, the item is available to the owner again.
- **Photo access:** the borrower sees the item's photo only while the loan is active.

## Friendship

One person's side of a relation with another. A relation is two records, one held by each person,
written and removed together ([ADR-0016](adr/0016-each-person-holds-their-side-of-a-relation.md)).

| Field | Description |
|---|---|
| `userId` | whose record this is |
| `otherUserId` | the person it is about; unique together with `userId` |
| `status` | `pending`, `accepted`, `blocked` — the same on both sides, `blocked` while either side blocks |
| `requestedByMe` | whether this person asked |
| `blocked` | whether this person has blocked the other; the other never reads it |
| `createdAt`, `updatedAt` | |

A person can only be found by their exact `username` — there's no public user directory.

## Outfit and OutfitItem

| Entity | Fields |
|---|---|
| `Outfit` | `id`, `ownerId`, `occasion` (an `OCCASIONS` code; a nullable `occasionId` joins it when custom occasions arrive), `score`, `breakdown` (JSON — per-component scores), `reaction` (`like` / `dislike` / null), `savedAt`, `createdAt` |
| `OutfitItem` | `outfitId`, `itemId`, `slot` |

- `GET /outfits/saved` answers the saved outfits, newest first, a page at a time.
- `GET /outfits/worn` answers the outfits with at least one `WearLog`, the most recently worn first, each with `wornTimes` (how many days) and `lastWornOn` (the last, `YYYY-MM-DD`). The wear records are grouped whole and paged in memory, since one person's worn outfits are a few hundred at most; the cursor is the last outfit's id.

## WearLog

`id`, `ownerId`, `outfitId`, `date`, `photoKey?` (a photo of yourself in the outfit — the diary), `note?`. If a combination that wasn't generated is worn, an `Outfit` (without a `score`) is still created for it.

`date` is a calendar date in the user's time zone (not a point in time): "what was worn on September 30" must not drift to another day because of UTC. One record per outfit per day (a unique index on `outfitId` + `date`): wearing the same outfit twice in a day counts once.

The diary reads these records as days, only ever the owner's own:

- `GET /diary?month=YYYY-MM` answers a month's records in date order, each with its note, a link to its photo and its outfit.
- `GET /diary/memories` answers the records of the same day a year and a month ago, in the person's time zone, each marked `year` or `month`. A day the month before never had (31 March) has no month memory.
- `PATCH /diary/:id` sets or clears the note (trimmed, at most 2000 characters) and the photo. A replaced or cleared photo is removed from storage.
- `POST /diary/upload-url` issues an upload URL for the photo.
- `DELETE /diary/:id` takes a day out of the diary, as if the outfit had not been worn that day. Each of the outfit's items is recounted from the wear that remains: `wearCount` is the number of remaining records with it, and `lastWornAt` the start of the latest remaining day, or null. The outfit is kept, and the day's photo is removed from storage afterwards.

Photos are kept in two folders. An item's photo is under `items/<ownerId>/`, and a diary photo under `diary/<ownerId>/`. A key is accepted only by the folder it was issued for and only from the person it names, so a photo of a person can never become an item's photo, which friends may see.

## Occasion

`id`, `ownerId` (null — system), `name`, `targetFormality`, `rules` (JSON — forbidden / required properties), `weights` (JSON — scoring component weights).

## BodyProfile (optional)

Measurements for the [mannequin from your measurements](try-on.md#mannequin-from-your-measurements). One per user at most, keyed by its owner, every field optional.

| Field | Description |
|---|---|
| `userId` | Owner (1 : 1), the key; the row is deleted with the user |
| `heightCm`, `bustCm`, `waistCm`, `hipsCm` | Height and circumferences, whole centimetres |
| `shoulderCm`, `inseamCm` | Shoulder width, leg length; computed from the rest if empty |
| `skinTone` | The mannequin's skin tone as `#rrggbb`; empty — neutral grey |
| `dollBase` | Doll base, a `DOLL_BASES` code from core: `default` / `measured` / `photo`; `photo` needs a photo |
| `photoKey`, `photoWidth`, `photoHeight` | The base photo: its key under `body/<userId>/` and its size in pixels; all empty when there is none |
| `photoAnchors` | The body's lines on the photo (`anchorsSchema` from core): `shoulderY`, `shoulderWidth`, `waistY`, `hipWidth`, optional `hipY`, `ankleY`, `feetWidth`, as shares of the photo, in order from the shoulders down |
| `photoRotation` | Degrees clockwise the photo is drawn turned to stand straight, −15…15, default 0 |
| `updatedAt` | |

Each measurement has a range in core's `BODY_LIMITS` (height 120–220, bust 60–160, waist 45–150, hips 60–170, shoulders 28–60, leg 55–110), shared by the API's check and the client's sliders.

- `GET /body` answers the caller's profile, every field empty on `default` when nothing was saved.
- `PUT /body` replaces it whole: a field not sent is cleared, the photo included. A photo replaced or cleared is removed from storage after the row is written.
- `POST /body/photo-url` gives an upload URL for a base photo under the caller's own key; a key of another person or another folder is refused.
- `GET /body` answers the photo with a short-lived link.

The base photo is a column set on the profile, not a `ReferencePhoto`: one base, owned and read like the measurements. `ReferencePhoto` below stays for the reference photos of AI try-on.

Owner only: no other route reads it, it is not shown to friends and not sent to AI.

## ReferencePhoto, TryOnJob, UsageCounter

| Entity | Fields |
|---|---|
| `ReferencePhoto` | `id`, `ownerId`, `kind` (`face` / `full_body`), `storageKey`, `cutoutKey` (background removed), `anchors` (JSON — anchors for the 2D doll), `isDollBase`, `version` |
| `TryOnJob` | `id`, `ownerId`, `outfitId`, `referencePhotoId` (base photo), `provider` (`local_worker` / `modal` / `gemini`), `status` (`pending` / `running` / `done` / `failed`), `cacheKey`, `resultKey`, `error`, `createdAt`, `startedAt`, `finishedAt` |
| `UsageCounter` | `ownerId`, `date`, `kind` (`try_on` / `auto_tag`), `count` — for daily limits |
