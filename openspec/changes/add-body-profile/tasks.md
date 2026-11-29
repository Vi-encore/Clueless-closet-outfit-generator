# Tasks

## 1. The vocabulary in core

- [x] 1.1 Claude writes unit tests for `bodyProfileSchema` (each limit, the skin tone, the base, an absent field) in `packages/core/src/body/body.test.ts`; verify they fail
- [x] 1.2 Add `BODY_LIMITS`, `DOLL_BASES` and `bodyProfileSchema` to `packages/core/src/body/` and export them. Verify the group's tests and `pnpm test` pass

## 2. The table and the routes

- [x] 2.1 Claude writes "A body profile is read by its owner", "A body profile is replaced by its owner" and "A body profile belongs to its owner alone" in `apps/api/test/body.db-spec.ts`, including that a friend's view of the person carries no measurement; verify they fail
- [x] 2.2 Add the `BodyProfile` migration and the `body` module (`GET /body`, `PUT /body`), and register it. Verify the group's tests, `test:db`, `pnpm test`, the conventions and the OpenAPI document pass

## 3. Docs

- [x] 3.1 Update `BodyProfile` in `docs/data-model.md` (`default` / `measured` for now, whole centimetres, the routes); verify `openspec validate --all` passes

## Workflow follow-up

- Commit the archive of `add-body-profile` in a pull request of its own when the author asks, then plan `add-measured-mannequin`.
