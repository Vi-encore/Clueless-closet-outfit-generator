# Design

## Context

- **`User` has no profile table yet.** `docs/data-model.md` sketches `BodyProfile`, 1 : 1 and every field optional, with `dollBase` of `default` / `measured` / `photo`.
- **The existing patterns:**
  - Vocabularies live in `packages/core` (ADR-0009), and requests reuse core's schemas (`itemTagsSchema`).
  - A 400 from validation names the field paths (`validationException`).
  - Every query names its owner (ADR-0003).

See proposal.md for why.

## Goals / Non-Goals

**Goals:**
- One row per person, read and replaced whole. A form sends all of it, so there is no merging to get wrong.
- The same limits on both sides of the wire.

**Non-Goals:**
- Unit conversion. Everything is centimetres, as shops' size charts in Ukraine are.

## Decisions

### 1. The table

```prisma
model BodyProfile {
  userId     String   @id @db.Uuid
  user       User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  heightCm   Int?
  bustCm     Int?
  waistCm    Int?
  hipsCm     Int?
  shoulderCm Int?
  inseamCm   Int?
  skinTone   String?
  dollBase   String   @default("default")
  updatedAt  DateTime @updatedAt @db.Timestamptz(3)
}
```

- **`userId` is the key.** A person has one profile, and the key says so, with no surrogate id and no unique index besides.
- **Whole centimetres** (`Int`). A tape measure is read to the centimetre, and the silhouette does not need better.
- **`dollBase` is a code** (ADR-0009), checked by core's vocabulary.

### 2. Core

In `packages/core/src/body/`:

- **`BODY_LIMITS`:** `{ heightCm: [120, 220], bustCm: [60, 160], waistCm: [45, 150], hipsCm: [60, 170], shoulderCm: [28, 60], inseamCm: [55, 110] }`. Wide enough for any adult, narrow enough to catch a slip of the keyboard (1680 for 168).
- **`DOLL_BASES = ['default', 'measured'] as const`.** `photo` joins it with the third change.
- **`bodyProfileSchema`:** each measurement is `z.int().min(lo).max(hi).nullable().optional()`, built from `BODY_LIMITS`. The skin tone is `^#[0-9a-f]{6}$` (case-insensitive) or null, and the base is `z.enum(DOLL_BASES)` with a default of `default`.
- **`MeasurementKey`** is `keyof typeof BODY_LIMITS`, so the client can walk the measurements in one loop.

### 3. The `body` module

- **`apps/api/src/body/`** holds `body.controller.ts` at `/body`, `body.service.ts`, `requests/body.request.ts` (core's schema) and `body.interfaces.ts` (`BodyView`).
- **`GET`** reads `findUnique({ where: { userId } })` and answers `BodyView`, filled with nulls and `default` when there is no row.
- **`PUT`** is an `upsert` with every field, an absent one written as null. A replace, as the scenarios say, so a cleared field clears.
- **The answer never carries `userId`.** It is the caller's own, and a body that names nobody cannot be mistaken for somebody else's.

*Alternative:* `PATCH` that merges. A form holds the whole profile anyway, and with a merge "I cleared my waist" needs an explicit null that a forgotten field would never send.

### 4. Privacy

- Nothing else reads `BodyProfile`. The friends' routes, outfits and statistics never `include` it.
- A test lists the response of `GET /users/:username` and of a friend's wardrobe to prove no measurement is in either.
- `onDelete: Cascade` removes it with the user.

### Docs to read

- **Prisma:** 1 : 1 relations ("one-to-one relations"), `upsert`.
- **Zod 4:** `z.int()`, and building an object from entries with `Object.fromEntries` while keeping its type.

## Risks / Trade-offs

- **[Trade-off]** The ranges are a guess at "any adult". A child's or an unusually tall person's measurement would be refused. They are one constant in core, so changing them is one line.

## Migration Plan

- One migration adds the table. Nothing existing changes.
- Rollback drops it, and no other table refers to it.
