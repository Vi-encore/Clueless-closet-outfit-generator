# Tasks

## 1. The photo pipeline in `shared`

- [x] 1.1 Move `features/wardrobe/photo/` to `shared/photo/` with its tests, passing in what it took from the wardrobe. Verify `pnpm test`, the conventions and lint pass with no test changed but its imports

## 2. A photo base in core and the API

- [x] 2.1 Claude writes the rules of anchors and a photo base in `packages/core/src/body/body.test.ts`, and "A body profile can hold a base photo" in `apps/api/test/body.db-spec.ts`; verify they fail
- [x] 2.2 Add `anchorsSchema`, `photoBaseSchema`, the `photo` base and the flag in core. Add the migration, the `body` folder, `POST /body/photo-url`, and the photo in `PUT` and `GET /body` with the old file removed. Verify the group's tests and `test:db` pass

## 3. Finding the body's lines

- [x] 3.1 Claude writes "The body's lines are found on a photo" in `features/doll/anchors-from-pose.spec.ts`; verify it fails
- [x] 3.2 Ask the author before installing `@mediapipe/tasks-vision` at an exact version. Add `pose.ts`, `anchorsFromPose` and centring. Verify the group's tests and `pnpm test` pass

## 4. The photo on "Моя лялька"

- [ ] 4.1 Claude writes "A base photo is taken on «Моя лялька»" in `features/doll/doll.spec.tsx`, with the pipeline and the pose mocked; verify it fails
- [ ] 4.2 Add the base choice, `PhotoBaseStep`, `MarkerEditor`, the upload and saving, and the words. Verify the group's tests and `pnpm test` pass

## 5. Every doll on the photo

- [ ] 5.1 Claude writes "The outfit on the photo" in `doll.spec.tsx`; verify it fails
- [ ] 5.2 Add `image` to `Mannequin`, the photo base in `useBase`, and the photo drawn in `DollFigure`. Verify the group's tests and `pnpm test` pass. Then, with the author's OK, download a freely licensed full-length photo, try it in the browser, and tune the factors; the author tries her own

## 6. Docs

- [ ] 6.1 Write the photo base as built into `docs/try-on.md` and `docs/data-model.md`, and tick step 14 in `docs/roadmap.md`; verify `openspec validate --all` passes

## Workflow follow-up

- Open the pull request when the author asks, and archive `add-photo-doll-base` in a pull request of its own after it is merged.
