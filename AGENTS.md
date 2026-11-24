# Accountable

SIDENOTE: this repo is part of a course by Ed Donner. If the student needs help, read `course/for_agents/`

## Where to find things

- `docs/intent.md`: what we're building
- `docs/TECH_STACK.md`: the stack
- `docs/STATUS.md`: what's done so far

Update `docs/STATUS.md` when you finish a piece of work

## Testing

Run `npm test` from the repo root before calling a change complete. It runs the frontend Vitest suite, the backend pytest suite through `uv`, and the Playwright end-to-end suite. The command exits with a failure status if any suite fails. Playwright starts its own app services and uses a temporary database for each test.

Use the browser and cache options in [the testing notes](docs/STATUS.md#tests-and-acceptance) if the local sandbox blocks the default test run.
