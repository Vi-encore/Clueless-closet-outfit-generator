# Tasks

## 1. The doll as a feature of its own

- [ ] 1.1 Move `features/outfits/doll/` to `features/doll/` with its tests, rename `use-mannequin.ts` to `use-mannequin-shown.ts`, and import the doll from `../doll` in outfits and the diary. Verify `pnpm test`, the conventions and lint pass with no test changed but its imports

## 2. The mannequin from measurements

- [ ] 2.1 Claude writes "A mannequin is made from measurements" in `features/doll/mannequin-from.spec.ts`; verify it fails
- [ ] 2.2 Add `mannequinFrom` with its constants. Verify the group's tests pass, and draw a few profiles in a browser to tune the factors with the author

## 3. "Моя лялька"

- [ ] 3.1 Claude writes "«Моя лялька» is reached from the desktop", "Measurements change the preview as they are entered" and "The profile is saved" in `features/doll/doll.spec.tsx`; verify they fail
- [ ] 3.2 Add the profile's api and queries, `MeasurementRow` and the screen, the `/doll` route, the shortcut and the words. Verify the group's tests and `pnpm test` pass, and the author enters their measurements on a phone

## 4. Every doll on the chosen base

- [ ] 4.1 Claude writes "Every doll stands on the chosen base" in `doll.spec.tsx`, and adds a default `GET /body` answer to the test server; verify it fails
- [ ] 4.2 Add `useBase`, and draw `DollFigure` and `fittedOf` from it, with the skin tone. Verify the group's tests and `pnpm test` pass, and the author sees an outfit on their mannequin

## 5. Docs

- [ ] 5.1 Write the factors as tuned into `docs/try-on.md`, and tick "entered measurements change the silhouette live" in `docs/roadmap.md`; verify `openspec validate --all` passes

## Workflow follow-up

- Open the pull request for the code when the author asks, and archive `add-measured-mannequin` in a pull request of its own after it is merged; then plan `add-photo-doll-base`.
