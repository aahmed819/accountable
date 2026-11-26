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

Update `docs/STATUS.md` when you finish a piece of work.

## Testing

Run `npm test` from the repo root before calling a change complete. It runs the frontend Vitest suite, the backend pytest suite through `uv`, and the Playwright end-to-end suite. The command exits with a failure status if any suite fails. Playwright starts its own app services and uses a temporary database for each test.

Use the browser and cache options in [the testing notes](docs/STATUS.md#tests-and-acceptance) if the local sandbox blocks the default test run.
