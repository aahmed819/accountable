# Accountable

Read [docs/spec.md](docs/spec.md) first. It defines the whole product as it exists today.

SIDENOTE: this repo is part of a course by Ed Donner. If the student needs help, read `course/for_agents/`

## Change documents

Keep each change’s documents in `docs/changes/<branch-name>/` with an `intent.md` describing the goal and a `plan.md` describing the work. Within `docs/changes/`, read only the folder for the current branch. Update `docs/spec.md` when a change alters the product.

## Where to find things

- [docs/TECH_STACK.md](docs/TECH_STACK.md) describes the stack.
- Follow the coding guidelines in [docs/STANDARDS.md](docs/STANDARDS.md).
- [docs/STATUS.md](docs/STATUS.md) records progress and developer setup.
- [docs/REVIEW.md](docs/REVIEW.md) defines the review policy.
- At Deploy, follow [docs/IMPROVE.md](docs/IMPROVE.md) after the review fixes and before the merge.

Update `docs/STATUS.md` when you finish a piece of work.

## Testing

Run `npm run check` from the repo root before calling a change complete. It checks formatting, lint, complexity, types, secrets, and `npm test`. Use `npm run check:quick` for the same checks with unit tests only. Use `npm run format` to apply the frontend and backend formatters.

`npm test` runs Vitest, pytest through `uv`, and Playwright end-to-end tests. The unit suites enforce 80% coverage. Playwright starts its own app services and uses a temporary database for each test.

Use the browser and cache options in [the testing notes](docs/STATUS.md#tests-and-acceptance) if the local sandbox blocks the default test run.
