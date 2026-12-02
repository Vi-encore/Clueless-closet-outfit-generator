# "The outfit on me" generation (virtual try-on)

## Decisions (September 2026)

0. **Proof of concept (no card)** — the 2D doll + optionally a few try-ons through a public Hugging Face demo. See [poc.md](poc.md#try-on-without-a-card).
1. **MVP — a 2D "paper doll" without AI.** Instant, free, works everywhere.
2. **Next — an open try-on model (CatVTON) on [Modal](https://modal.com/pricing)**: serverless GPU with $30 of free credits every month. A linked card is required, so we set a spending limit right away (see [below](#modal-card-and-spending-limit)).
3. **Fallbacks:** running locally on your own GPU (RTX 4070 Ti SUPER, 16 GB) or paid Gemini (see the [reference](#paid-alternative-gemini-reference)).

## Stage 0: 2D doll

Cut-out item photos are layered onto a silhouette / mannequin — like on Cher's screen in the film. No AI, no costs, works on a phone too. It fits the retro style well and stays as the fallback whenever AI generation is unavailable.

### How it works

1. **Doll base = image + "anchors".** Anchors are coordinates of key lines: shoulders, waist, hips, ankles, feet. Coordinates are relative (0–1), so the doll looks the same on any screen. The render code only knows "picture + anchors", so bases are interchangeable:
   - **A drawn mannequin** (the default, in the PoC) — a simple SVG silhouette, possibly with a few body shapes to pick from. Works for everyone, including people who don't want to upload a photo of themselves.
   - **Your own photo** (optional, closer to the film — Cher herself was on the screen) — a full-length photo → background removal → anchors are found by the pose estimation model **MediaPipe Pose Landmarker** (free, right in the browser: shoulders, hips, knees, ankles, feet; the waist is computed between shoulders and hips) → the user adjusts the markers. This is the same base photo that later goes to AI try-on.

   Tips for a base photo: full length, facing the camera, phone at waist height from 2–3 m (less distortion), arms slightly away from the body, tight neutral clothes (otherwise your own sleeves or trouser legs will peek out from under the items), a plain background.
2. **Item bounds.** After background removal, the PNG contains only the item on a transparent background. A pass over the pixels' alpha channel gives the box where the item really starts and ends, and the cut-out is cropped to it before it is saved (`apps/web/src/shared/photo/trim.ts`). The stored image then is the item's box, so the doll never reads pixels from storage, which would need CORS on the bucket.
3. **Auto-fit by slot and type:**
   - top — the top edge of the box on the shoulder line, width matched to the shoulder width (with a factor for sleeves);
   - bottom — the top edge on the waist, width matched to the hips;
   - dress — from the shoulders; shoes — on the feet.

   The factor is the slot's (top 1.5, bottom 1.3, one-piece 1.5, outerwear 1.75, shoes 1), unless the item's type has its own: a tank top 1.1, a crop top or bodysuit 1.25, a sweater or sweatshirt 1.6, a hoodie 1.65, leggings 1, a skirt 1.45, shorts 1.35, a puffer 1.9, a cardigan or blazer 1.65 (`TYPE_FIT` in `apps/web/src/features/doll/doll.constants.ts`).

   Length isn't adjusted separately: a crop top stays short, a midi stays long. The item's proportions are kept.
4. **Manual fine-tuning — once per item (`add-doll-fit`).** Auto-fit isn't perfect (different shooting distances, a flat-lay with spread sleeves), so an item's card leads to a fitting screen (`/wardrobe/:id/fit`): the item alone on the person's base, dragged or moved with the arrow keys, sized and tilted with sliders, "Як було" back to auto-fit. The result is saved in `Item.dollFit` and used by every doll: outfits, the diary, the memories.

   `dollFit = { x, y, scale, rotation }` is **relative to the line the item hangs from**, not in pixels: `x` and `y` are shifts in widths of that line (the shoulders for a top, one-piece or outerwear, the hips for a bottom, the feet for shoes), `scale` multiplies the auto-fit width, `rotation` is a tilt in degrees. Down is measured in the same widths as across, so in percent of the frame's height it is scaled by the frame's proportions. An item fitted once therefore sits the same way on the standard mannequin, a measured one, and your photo. A new cut-out clears the fit, since it was made for another picture.

   Limits: shifts −1…1, scale 0.4…4, tilt −45…45°. Scale goes as high as 4 for a photo whose sleeves are spread wide, which leaves the body a small part of the picture.

   **Marking the item's body (`add-item-body-marks`).** Auto-fit takes the width from the whole picture, sleeves included, so a top photographed with its sleeves spread comes out with a narrow body. The fitting screen therefore also shows the cut-out with two vertical lines and a slider for each, set on the edges of the item's body. They are kept in `Item.bodyMarks = { left, right }`, as shares of the picture's width, at least 0.1 apart, and cleared by a new cut-out, like the fit.

   An item with marks is sized so that its body is as wide as its line × the body allowance (`BODY_FIT`: top and one-piece 1.1, outerwear 1.2, bottom 1 of the hips), and the middle of its body, not of its picture, is on the doll's centre. The sleeves fall where they lie on the photo. The fit applies on top and sizes about that same centre, so the body stays where it was put. Shoes have no marks.
5. **Layers (bottom to top):** silhouette → bottom → top → outerwear → shoes → accessories. A "tuck in" toggle puts the bottom over the top.
6. **Rendering:**
   - display — `<img>` layers with CSS `transform` in a container with the silhouette's aspect ratio (easy to animate). The backdrop around it has 12% of its width of room on each side (`DOLL_SIDE_ROOM`) for sleeves spread out, cuts whatever reaches past, and carries a faint plaid, so a screenshot of a doll looks finished. The layers keep their own width (`max-w-none`) where it is wider than the frame;
   - fitting editor — `react-konva` (ready-made scale and rotation handles);
   - saving an outfit as a picture — the same layers in a `<canvas>` → `toBlob()`.
7. **Photo tip:** items laid out on the floor, shot from above, straight, fully in frame — like in the inspiration video. Sleeves along the body and trouser legs together: the doll sizes an item by its whole picture, so spread sleeves make it small. The photo step of a new item says so.

Retro bonus: in the film "MIS-MATCH" appeared on Cher's screen — we can show that when an outfit's score is low.

Limitation: it's a collage, not a photo — items are flat, with no folds and no fit to the body.

### Mannequin from your measurements

Three levels, from simple to complex. For rendering all three are the same: "picture + anchors".

| Level | What it is | When |
|---|---|---|
| **Standard mannequin** | One drawn SVG silhouette with anchors | PoC, step 10 |
| **Mannequin from measurements** | The SVG is generated from your parameters | Step 14, built |
| **Your own photo** | Anchors from MediaPipe, adjusted by hand (below) | Step 14, built |

**Parameters** (all optional; anything not entered falls back to a default):
- height;
- bust, waist, hip circumference — the same measurements as in shops' size charts;
- shoulder width and leg length — optional; if missing, they're computed from the height;
- appearance: skin tone, later a hairstyle. The default is a neutral grey mannequin.

Measurements are entered in centimeters or with sliders and a live preview.

**How a silhouette comes out of the measurements** (as built, `mannequinFrom` in `apps/web/src/features/doll/`):
1. **Anchor heights come from the height**, each line at its own share of it, from the top of the head:

   | Line | Share |
   |---|---|
   | neck | 0.12 |
   | shoulders | 0.18, curving down from 0.165 |
   | bust | 0.28 |
   | crotch | 1 − leg / height, kept within 0.42–0.62 |
   | hips | 0.03 above the crotch |
   | waist | 0.10 above the hips |
   | knees | 0.72 |
   | ankles | 0.92 |

   So a longer leg raises the hips and the waist.
2. **The width at each line comes from the circumference.** A body is roughly an ellipse seen from above, so the width seen from the front is the circumference × 0.3. The shoulders use the shoulder width as it is, and the feet stand at 0.85 of the hips. No width passes 0.9 of the frame.
3. **Empty measurements take typical values:** height 168, bust 90, waist 72, hips 98, shoulders 0.19 of the height, leg 0.47 of it. An empty profile looks like the standard mannequin.
4. **The outline** is the left half mirrored: straight lines between the points, a quadratic curve from the bust to the hips that passes through the waist, and the legs parted from the crotch down. Each arm starts on the torso's edge between the shoulder and the armpit, so no line of it crosses the body; it rounds over the shoulder, hangs a little apart from the waist, and narrows to a rounded wrist just below the hips.
5. **The scale is relative:** the body stands from 10 to 210 in the standard 100 × 220 frame, so every doll fills it; centimeters only set the proportions.
6. **Tops hang from where the shoulder starts to curve**, not from the middle of the curve, so no part of the figure shows above a top.

The person chooses the base and a skin tone on "My doll" (`/doll`); every doll, in outfits, the diary and the memories, is drawn on it.

**How items sit on such a mannequin:**
- `dollFit` is stored relative to its slot's anchors: tops relative to the shoulders, bottoms relative to the waist and hips. Wider hips → wider trousers, with no re-fitting.
- An item photo is flat, so it can be stretched horizontally only slightly (±15%), otherwise prints get distorted.
- **The doll can't show whether something fits:** the item's own dimensions are unknown. A possible later idea: enter the item's length in centimeters → the doll shows where on **your** height a dress ends (mini or midi).

### Your own photo as the base (as built, `add-photo-doll-base`)

On "My doll" the third base, "Моє фото", is offered while the `photoDollBase` flag is on.

1. **Taking it.** Tips first (full length, facing the camera, phone at waist height 2–3 m away, arms a little apart, tight plain clothes, a plain background), then the camera or the gallery.
2. **In the browser, nothing sent yet** (`features/doll/take-base-photo.ts`):
   - the photo is read upright;
   - its background is cut out, as an item's is, when `photoCutout` allows;
   - the pose is found on it over white by **MediaPipe Pose Landmarker** (`@mediapipe/tasks-vision` 1.2.3, the lite float16 model from Google's model storage, the wasm from jsdelivr, all fetched the first time, on the CPU);
   - the lines are made from the landmarks (`anchorsFromPose`): shoulders from joints 11–12 × 1.25, hips from 23–24 × 1.7 (their height from those joints too), the waist at 0.6 of the way from the shoulders to the hips, ankles from 27–28, feet from 29–32 × 1.15;
   - the picture is padded so the body's middle (the mean of shoulders and hips) is in the middle, since every doll centres its items.

   With no pose, or lines out of order, the lines start at typical proportions.
3. **The markers.** The photo stands on the faint plaid with room beside it. Each line is named and is a control: drag it up and down for its height, away from the middle for its width, or use the arrow keys. The hint under the photo says what the line in hand is for. The waist and the hips move apart, since waists sit high or low. "Нахил фото" turns the photo up to 15° either way to stand straight.
4. **Saving.** A new photo is uploaded to `body/<userId>/` (`POST /body/photo-url`), then `PUT /body` keeps its key, size, lines and turn. A saved photo is never sent again: only its lines and turn change. The turn is kept as a number and applied wherever the photo is drawn, so nothing is read back from storage.
5. **Every doll** on the outfit screen, in the diary and in the memories then draws the photo, turned, in place of the mannequin, with no skin tone over it. Items sit by its lines, fits and body marks included. The hips' height is shown for setting their width; a bottom still starts at the waist.

**Privacy:** only you see your measurements. Your base photo is the same: stored under your own key, read only by you, deleted with the account, not shown to friends and not sent to AI. Data model: [`BodyProfile`](data-model.md#bodyprofile-optional).

## Two types of models

| Type | How it works | Examples |
|---|---|---|
| Specialized try-on | Take **one** photo of you and repaint only the clothing area (by a mask). Face, pose and background stay original | CatVTON, Leffa, IDM-VTON |
| General-purpose with several references | Generate a **new** image from several photos | Gemini (Nano Banana) — paid; open FLUX Kontext, Qwen-Image-Edit — heavy and more expensive to run |

**For our own generation — specialized try-on models.** They're lighter (so cheaper on GPU), more predictable, and don't change the face. 3–4 reference photos become a set of base photos (different poses and angles), one of which is picked for each try-on.

## Open try-on models

| Model | VRAM | Notes |
|---|---|---|
| CatVTON | < 8 GB | Light, 1024×768, masks are built automatically; the cheapest GPUs on Modal (T4 / L4) are enough |
| Leffa (Meta) | 8–12 GB | Control over both clothing and pose |
| IDM-VTON | 16+ GB | Realistic textures; needs a more expensive GPU |

The starting model is **CatVTON**. Licenses of open try-on models are mostly non-commercial: fine for a free personal project, to be reviewed before monetization.

## Pipeline

1. **Base photo** — one of the reference photos of yourself.
2. **Mask** — which area to replace (top / bottom / the whole figure). Built automatically by a human parsing model (human parsing, DensePose); CatVTON has this built in.
3. **Item photo** — cut out from the background.
4. **Diffusion model** → result.
5. **Top + bottom = two passes:** first the top, then the bottom on the resulting image. A dress is one pass.

## How hard it is

Training our own model is unrealistic. "Our own generation" means running a ready open model and writing the glue around it.

| Step | Difficulty | Roughly |
|---|---|---|
| Check quality on your own photos: the public CatVTON demo on Hugging Face (a few runs a day; photos go to someone else's server) | No code | An hour |
| A Python function on Modal based on the code from the CatVTON repository | Medium; easier than locally — Modal builds the CUDA environment itself from a description in code | 2–5 days |
| Connecting it to NestJS (call + webhook) | Easy | 1–2 days |
| Quality tuning (masks, lighting, two-pass artifacts) | The longest | As long as you like |

Python at the "read and adapt someone else's code" level: ~100–200 lines. No machine learning math needed.

## Modal: card and spending limit

- **A card is required.** Official docs: a workspace must have a payment method to use Modal.
- **$30 of credits every month** on the Starter plan. GPU prices are per second: T4 ≈ $0.59 / h, L4 ≈ $0.80 / h.
- **The spending limit (workspace spend limit)** caps exactly the charges above the credits. When it's reached, Modal stops jobs that would cost money. Set the lowest possible value right after signing up.
- **Roughly:** $30 ≈ 37 h on an L4 → very roughly 1–2 thousand try-ons a month (counting two passes and cold starts).
- **Cold start:** the first try-on after idling adds 30–60+ s to load the model. Keeping a "warm" container all the time is expensive, so we live with it and show the scanning animation.

Sources: [Modal Pricing](https://modal.com/pricing), [Billing](https://modal.com/docs/guide/billing), [Budgets](https://modal.com/docs/guide/budgets).

## NestJS integration

```
NestJS ──POST (jobId, presigned URLs)──► Modal web endpoint ──► spawn GPU function
   ▲                                                              │
   │                                  downloads photos via GET URLs,
   │                                  generates, puts the result at the PUT URL
   └──────── webhook POST /internal/try-on-jobs/:id/complete ─────┘
```

- **Nest calls the Modal endpoint** and passes `jobId`, presigned GET URLs of the photos (base photo + items) and a presigned PUT URL for the result. The endpoint replies `202` immediately and starts the GPU function in the background.
- **Modal never gets storage keys** — only temporary links to specific files.
- **After generating, Modal calls the webhook** in Nest with a secret token (stored in Modal Secrets and in the API's `.env`).
- **Nest has a `TryOnProvider` interface:** a `ModalProvider` implementation now; `LocalWorkerProvider` or `GeminiProvider` can be added later without changing the rest of the code.
- **Cache key** — a hash of `itemIds` + base photo + model version.

### Flow

1. The client calls `POST /outfits/:id/try-on`.
2. The API checks the daily limit (`UsageCounter`) and the cache. If a result exists — returns a presigned URL right away. If not — creates a `TryOnJob` (`pending`) and calls Modal.
3. Modal generates, puts the result into storage, calls the webhook → `done` (or `failed` with a reason).
4. The client polls `GET /try-on-jobs/:id` and meanwhile shows the "scanning" animation — the same retro effect as in the video.
5. If the month's credits are used up, the queue is full, or Modal is unavailable — "the fitting room is closed right now". The person then sees their **saved try-on** of the same outfit if there is one, else the latest saved try-on with these items, and only then the 2D doll.

**Every try-on is kept.** A result is stored with its cache key and stays in the person's gallery of try-ons, so an outfit tried on once is shown again rather than generated again. This matters most with a public demo (step 15), whose queue and daily runs are short: a try-on that came out well need never be asked for twice.

## Preparing item photos

- **Background removal:** `@imgly/background-removal` — right in the browser (WASM / ONNX), free, no keys. AGPL license — fine for a personal project, to be reviewed for a commercial one.
- **Main colors:** `node-vibrant` or `colorthief` on the cut-out image.
- **Auto-tagging:** see [auto-tagging.md](auto-tagging.md).
- **Compression:** WebP, ~1024 px on the longer side.

## Paid alternative: Gemini (reference)

As of September 2026, source: [ai.google.dev/gemini-api/docs/pricing](https://ai.google.dev/gemini-api/docs/pricing). Image generation in the Gemini API has **no** free tier.

| Model | id | Price per image |
|---|---|---|
| Nano Banana 2 Lite | `gemini-3.1-flash-lite-image` | $0.034 (1K) |
| Nano Banana | `gemini-2.5-flash-image` | $0.039 |
| Nano Banana 2 | `gemini-3.1-flash-image` | $0.067 (1K) |
| Nano Banana Pro | `gemini-3-pro-image` | $0.134 (1K / 2K) |

- Roughly: 1 person × 1 try-on a day ≈ $1 / month; 10 people × 3 a day ≈ $30–35 / month.
- Google AI Studio (the web UI) is free — handy for comparing quality with CatVTON.
- Google Cloud's $300 credits don't apply to the Gemini API.
- On the free tier (text models) Google may use data to improve its products; on the paid tier it doesn't.

## Risks

- **Quality:** artifacts at the mask edges, complex prints and logos; two passes (top + bottom) accumulate artifacts.
- **Credits run out:** with many users $30 may not be enough → daily limits, caching, generation only on request.
- **Cold starts:** the first try-on after idling is slow.
- **Privacy:** photos are processed on Modal's servers, but by our own code, and aren't passed to third-party AI providers.
