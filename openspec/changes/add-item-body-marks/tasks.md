# Tasks

## 1. Marks in core

- [x] 1.1 Claude writes the rules of body marks in `packages/core/src/fit/fit.test.ts`; verify it fails
- [x] 1.2 Add `BODY_MARKS_GAP`, `bodyMarksSchema` and `BodyMarks`. Verify `pnpm test` passes

## 2. The API keeps them

- [x] 2.1 Claude writes "An item keeps the marks of its body" in `apps/api/test/items.db-spec.ts`; verify it fails
- [x] 2.2 Add the column and its migration, take `bodyMarks` in the update request, write and clear it in the service, clear it on a new cut-out, and answer it in `ItemView`. Verify the group's tests and `test:db` pass

## 3. The doll places by the body

- [x] 3.1 Claude writes "A marked body" and the unchanged centre of a fitted, unmarked item in `features/doll/auto-fit.spec.ts`; verify they fail
- [x] 3.2 Add `BODY_FIT`, placing by the marks in `autoFit`, `centre` on `Placement` used by `placed`, and `bodyMarks` on the web `Item`. Verify the group's tests and `pnpm test` pass

## 4. Marking on the fitting screen

- [ ] 4.1 Claude writes "An item's body can be marked" in `features/wardrobe/item-fit.spec.tsx`; verify it fails
- [ ] 4.2 Add `BodyMarks`, the marks draft and saving in `FitEditor`, and the words. Verify the group's tests and `pnpm test` pass, and the author marks the long sleeve

## 5. Docs

- [ ] 5.1 Write body marks as built into `docs/try-on.md`, `bodyMarks` into `docs/data-model.md`, and tick the box in step 14 of `docs/roadmap.md`; verify `openspec validate --all` passes

## Workflow follow-up

- Open the pull request when the author asks, and archive `add-item-body-marks` in a pull request of its own after it is merged.
