# Tasks

## 1. Deleting a diary entry (API)

- [x] 1.1 Claude writes "A diary entry is deleted by its owner" in `apps/api/test/diary.db-spec.ts`; verify it fails
- [x] 1.2 Add `DELETE /diary/:id` with the recount and the photo removed. Verify the group's tests and `test:db` pass

## 2. Worn outfits (API)

- [x] 2.1 Claude writes "Worn outfits are listed, the latest first" in `apps/api/test/outfits.db-spec.ts`; verify it fails
- [x] 2.2 Add `GET /outfits/worn`, grouped and paged. Verify the group's tests and `test:db` pass, and the route is in the OpenAPI document

## 3. Deleting in the diary (web)

- [x] 3.1 Claude writes "A day's entry can be deleted" in `features/diary/diary.spec.tsx`; verify it fails
- [x] 3.2 Add the delete action, the confirmation, the cache updates and the words. Verify the group's tests and `pnpm test` pass

## 4. The worn list (web)

- [ ] 4.1 Claude writes "Worn outfits can be found again" in `features/outfits/outfits.spec.tsx`; verify it fails
- [ ] 4.2 Add `WornOutfits`, its route, query and key, the link, and the invalidation on wear. Verify the group's tests and `pnpm test` pass, and the author deletes her two mistaken entries

## 5. Docs

- [ ] 5.1 Write deleting an entry and the worn list into `docs/data-model.md` and `docs/features.md`; verify `openspec validate --all` passes

## Workflow follow-up

- Apply after `add-photo-doll-base` is merged and archived. Open the pull request when the author asks, and archive this change in a pull request of its own.
