# Documentation workflow plan

1. Compare the existing specification and original problem statement with the current app, API, and developer commands.
2. Rewrite `docs/spec.md` around current behavior and remove references to the original intent as a product authority.
3. Update `AGENTS.md` with the reading order and branch folder convention. Add the coverage check to `docs/REVIEW.md`.
4. Verify that the diff contains only documentation, run `npm test`, and record the result in `docs/STATUS.md`.

## Repository checks

1. Add the frontend and backend tools, recommended lint presets, a complexity limit of 15, and unit coverage thresholds.
2. Run both sets of checks and fix findings. Use targeted unit tests to cover missing behavior.
3. Verify that the secret scan includes Git history, staged changes, and tracked or unignored working files.
4. Run the full and quick checks and record the commands and results.
