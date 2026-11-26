# Documentation workflow intent

Give contributors one specification for Accountable as it exists today. Include the original sales-tracking problem and the behavior the app supports. Keep each change’s goal and plan with its branch, and have reviewers flag code that the specification does not describe.

This change covers documentation only.

## Repository checks

Give contributors one command that checks formatting, lint, complexity, types, secrets, and tests with an 80% unit coverage floor. Provide a quick run for unit tests and a format command that rewrites frontend and backend files. Keep the existing rules and fix any issues they surface.

## Hooks

Format staged frontend and backend files before a commit, then check lint, types, and secrets. Give Codex one chance per turn to fix failures from the quick check. Protect local environment files from agent edits.

## Continuous integration

Run repository checks on every branch push. Scan for secrets before setting up the app dependencies, and make the Playwright report available when a check fails and a report was generated.

## Harness improvement

Use review findings, contributor corrections, and check failures to improve the harness at Deploy after review fixes and before the merge.
