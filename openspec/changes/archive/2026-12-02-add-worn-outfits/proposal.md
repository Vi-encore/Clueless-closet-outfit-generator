# Proposal

## Why

Two gaps came up in use:

- **A wrong diary entry cannot be taken back.** "Ношу сьогодні" pressed by mistake leaves a diary entry that cannot be removed. It also stays in every count built on it: the item's `wearCount` and `lastWornAt`, the statistics, the unworn list.
- **Worn outfits cannot be found again.** An outfit that was worn and liked can be found only by scrolling the diary's months, or if it was also saved. There is no list of what has been worn.

## What Changes

- **Deleting a diary entry.**
  - `DELETE /diary/:id` removes one of the person's own entries, with its photo.
  - The counts are put back as if the outfit had not been worn that day. Each item's `wearCount` goes down by one, and its `lastWornAt` becomes its latest remaining wear, or null.
  - Somebody else's entry, or one that does not exist, answers 404.
  - The outfit itself is kept: it may be saved or worn on another day.
- **Deleting it in the diary.** A day's entry gets "Видалити запис", with a confirmation dialog. After deleting, the calendar, the memories, the statistics and the wardrobe's counts are asked for again.
- **The worn outfits.**
  - `GET /outfits/worn` lists the person's outfits that have at least one diary entry, the most recently worn first. Each comes with how many times it was worn and the last day. It is read a page at a time, like the saved outfits.
  - On the outfits screen, "Вдягнуті образи" sits beside "Збережені образи". It lists them with "Востаннє …, разів: N", and each opens at its own address with the same actions, "Ношу сьогодні" included.

Out of scope:

- **Undoing a deletion.**
- **Deleting an outfit itself,** or its likes and saves.
- **Editing the date of an entry.**

## Capabilities

### New Capabilities
None.

### Modified Capabilities
- `outfit-diary`: a diary entry is deleted by its owner, and the counts follow.
- `outfits`: worn outfits are listed, the latest first.
- `web-diary`: a day's entry can be deleted.
- `web-outfits`: worn outfits can be found again.

## Impact

- **`apps/api`:** `DiaryService.remove` and the `DELETE /diary/:id` route; `OutfitsService.worn` and `GET /outfits/worn`. No migration.
- **`apps/web`:**
  - `features/diary`: the delete action and dialog on `EntryEditor`;
  - `features/outfits`: `WornOutfits` at `/outfits/worn`, its query and key, and the link;
  - words in `uk.ts`.
- **Docs:** `docs/data-model.md`, where `WearLog` and the counts are described.
