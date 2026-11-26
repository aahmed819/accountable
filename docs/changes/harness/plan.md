# Documentation workflow plan

1. Compare the existing specification and original problem statement with the current app, API, and developer commands.
2. Rewrite `docs/spec.md` around current behavior and remove references to the original intent as a product authority.
3. Update `AGENTS.md` with the reading order and branch folder convention. Add the coverage check to `docs/REVIEW.md`.
4. Verify that the diff contains only documentation, run `npm test`, and record the result in `docs/STATUS.md`.
