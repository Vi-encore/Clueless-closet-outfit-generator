# Design

## Context

- **Wearing.** `POST /outfits/:id/wear` creates one `WearLog` per outfit per day (`outfitId_date` is unique). In the same transaction it adds one to each item's `wearCount` and sets `lastWornAt` to now. The statistics and the unworn list read `wearCount` and `lastWornAt`.
- **The diary.** It reads `WearLog` rows by month (`GET /diary?month=`), can patch one (note, photo), and answers memories. Nothing deletes a row.
- **Saved outfits.** `GET /outfits/saved` is keyset-paged and has a web list, `SavedOutfits`, at `/outfits/saved`. An outfit opens at `/outfits/:id`.

See proposal.md for why.

## Goals / Non-Goals

**Goals:**
- After a deletion, the counts are exactly what they would be had the entry never been made.
- The worn list reuses the saved list's screen pattern and the outfit screen.

**Non-Goals:**
- Undo, editing dates, deleting outfits.

## Decisions

### 1. `DELETE /diary/:id`

`DiaryService.remove(ownerId, id)` runs in one transaction:

1. Find the entry with its outfit's item ids, `where: { id, ownerId }`. None → 404, as every owned read answers.
2. Delete the `WearLog`.
3. For each item, recompute its counts from what remains rather than decrementing blindly. A blind decrement would drift if the counts were ever out of step.
   - `wearCount` = the number of remaining `WearLog` rows of this owner whose outfit contains the item.
   - `lastWornAt` = the start of the latest `date` among those rows, or null. The time of that wear is not kept, and the day is what the statistics read.

   This is one `aggregate` per item over `WearLog`, filtered through the outfit's items, for the outfit's few items.

After the transaction, the entry's photo is removed from storage. It comes after, never before, as for items. The route answers 204.

*Alternative:* `decrement: 1`. It is simpler, but it cannot restore `lastWornAt`, which needs the remaining wears anyway.

### 2. `GET /outfits/worn`

- **Grouping.** `wearLog.groupBy({ by: ['outfitId'], where: { ownerId }, _max: { date: true }, _count: true })`, ordered by the latest date descending, then the outfit id.
- **Paging.** Prisma's `groupBy` takes no cursor. A person's worn outfits number in the hundreds at most, so the groups are read whole, ordered, and paged in memory. The cursor is the id of the outfit a page ended with, a UUID like every other cursor here, so `pageQuerySchema` checks it unchanged.
- **The answer.** Each row is the outfit as `GET /outfits/saved` answers it, plus `wornTimes` and `lastWornOn` (`YYYY-MM-DD`). The outfits are read with the same include and photo links as the saved list.
- **Routing.** The route is declared before `:id`, as `saved` is.

### 3. Web

- **Deleting in the diary.**
  - `EntryEditor` gets a "Видалити запис" button under its form, which opens the shared `ConfirmDialog`.
  - A `useMutation` calls `deleteEntry(id)`. On success it removes the entry from the month's cached list, then invalidates memories, statistics (`statsKeys.all`), items (`itemKeys.all`) and the worn list. It uses each feature's key through its index, or invalidates by the key's first segment where a feature does not export its keys.
  - A failure shows `ErrorDialog`.
- **The worn list.**
  - `WornOutfits` at `/outfits/worn` is an infinite query over `GET /outfits/worn`, drawn like `SavedOutfits`: a small doll and a line, `uk.outfits.wornLine(date, times)`, linking to `/outfits/:id`.
  - The outfit screen's header gets "Вдягнуті образи" beside "Збережені образи".
  - Wearing an outfit (`wear`) invalidates the worn list's key.

### Docs to read

- **Prisma:** `groupBy` with `_max` and `orderBy` on an aggregate.
- **TanStack Query:** "Updates from Mutation Responses", and `invalidateQueries` by key prefix.

## Risks / Trade-offs

- **[Trade-off]** The worn list is paged in memory. That is fine at one person's scale. It moves to SQL if it ever is not.
- **[Risk]** A deletion and a wear of the same items at the same moment. → The recount reads within the transaction, and the wear's own transaction serialises on the same rows. The worst case is a recount that already includes the new wear, which is correct.

## Migration Plan

No migration. Rollback is a revert.
