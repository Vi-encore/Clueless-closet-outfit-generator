# Tasks

## 1. A fit in core

- [x] 1.1 Claude writes the limits of a fit in `packages/core/src/fit/fit.test.ts`; verify it fails
- [x] 1.2 Add `DOLL_FIT_LIMITS`, `dollFitSchema` and `DollFit`, exported from core. Verify `pnpm test` passes

## 2. The API keeps it

- [x] 2.1 Claude writes "An item keeps its fit on the doll" in `apps/api/test/items.db-spec.ts`; verify it fails
- [x] 2.2 Take `dollFit` in the update request, write and clear it in the service, clear it on a new cut-out, and answer it in `ItemView`. Verify the group's tests and `test:db` pass, and the route is in the OpenAPI document

## 3. Every doll places by type and by fit

- [x] 3.1 Claude writes "A narrower type" and "An item's own fit" in `features/doll/auto-fit.spec.ts`; verify they fail
- [x] 3.2 Add `TYPE_FIT`, `autoFit` by item, the fit applied in `fittedOf`, and the rotation in `positioned`, with `dollFit` on the web `Item`. Verify the group's tests and `pnpm test` pass

## 4. The fitting screen

- [x] 4.1 Claude writes "An item can be fitted on the doll" in `features/wardrobe/item-fit.spec.tsx`; verify it fails
- [x] 4.2 Add `ItemFit`, its route, the card's link and the words. Verify the group's tests and `pnpm test` pass, and the author fits a few items, dragging on a phone

## 5. Docs

- [x] 5.0 Claude writes "The photo step advises how to lay an item" in `features/wardrobe/wardrobe.spec.tsx`, verifies it fails, and adds the advice to the photo step
- [x] 5.1 Write manual fine-tuning as built into `docs/try-on.md`, the units of `dollFit` into `docs/data-model.md`, fitting and marking an item's body into step 14 of `docs/roadmap.md`, and keeping AI try-ons into step 15 and `docs/try-on.md`; verify `openspec validate --all` passes

## Workflow follow-up

- This change lives on `feat/doll-fit`, cut from `dev` while `add-measured-mannequin` waits for review in Vi-encore/Clueless-closet-outfit-generator#9. Once that is merged, rebase this branch onto `dev`.
- Archive `add-measured-mannequin`, and later this change, each in a pull request of its own.
