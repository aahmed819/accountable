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

## Hooks

1. Install Lefthook and connect staged formatting to the existing lint, type, and secret checks.
2. Configure Codex Stop and PreToolUse hooks and protect the root environment file in the permission profile.
3. Exercise the Git hook in a disposable clone. Replay Codex hook events for success, blocked actions, and the one-retry limit.
4. Run the full repository check and document how contributors activate the hooks.

## Continuous integration

1. Add one GitHub Actions job that scans the full checkout with Gitleaks before setting up Node and uv.
2. Run the full repository check using the runner's Google Chrome. Generate an HTML report in CI and upload it on failure when available.
3. Validate the workflow and run the repository checks locally.

## Harness improvement

1. Add the supplied instructions verbatim to `docs/IMPROVE.md`.
2. Link to the instructions from `AGENTS.md` at Deploy after review fixes and before the merge.
3. Update `docs/STATUS.md` and run the full repository check.
