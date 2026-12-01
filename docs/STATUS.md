# Accountable status

The local CRM implements the five sections in the [product specification](spec.md). Organizations, contacts, deals, activities, and follow-ups persist in SQLite. The pipeline supports drag and drop and keyboard moves, and the dashboard shows upcoming work, open pipeline totals, monthly wins, and the sales funnel.

Contributor instructions now start with the product specification and keep the intent and plan for each change in its branch folder. The review policy includes a check for code the specification does not describe.

Contributor instructions link to the coding standards, and the review policy checks each change against them.

The Deploy workflow includes a [harness improvement step](IMPROVE.md) after review fixes and before the merge.

Dark mode is available from the sidebar on every page, including the icon-only layout. The browser applies the saved page background and color scheme before the app assets load. The selected mode applies to charts, dialogs, messages, and native controls. [Dark mode specification](spec.md#visual-design-and-accessibility)

## Developer setup

Install Node.js 24 or newer, uv, Git, Gitleaks, and Google Chrome. Run these commands from the repo root.

```sh
uv sync --locked
npm ci
npm run dev
```

Open `http://127.0.0.1:5173`. Vite forwards API requests to FastAPI at `127.0.0.1:8000`. Stop both services with Ctrl+C in the terminal. uv uses Python 3.12 and stores this project's dependencies in `.venv`.

The first start creates and seeds `.data/accountable.sqlite3`. Later starts preserve the saved records, including an intentionally empty database. To replace all development records with samples, run `npm run seed` and type `RESET` when prompted.

## Project subagents

Start a fresh Codex session in the repository root to use the two project agents. Both run on GPT-6.2 Sol.

- Ask `reviewer` to review the current branch against its target. It inspects the diff with read-only commands and reports Important findings and up to five Nits under the [review policy](REVIEW.md).
- With `npm run dev` running, ask `ui-check` to inspect the app or name specific pages. It uses Playwright MCP to compare screenshots with the brand skill and product spec, reports issues in its response, and saves the images in the Git-ignored `.playwright-mcp/` directory.
- The project config approves all Playwright MCP tools through the server-wide default.

## Git and Codex hooks

- After `npm ci`, run `npm exec --offline -- lefthook install` if the Git hook was not installed automatically. Pre-commit formats and restages changed frontend and backend files, then runs lint, type checks, and Gitleaks. The test suites run through the check commands.
- In a trusted Codex project, review and trust the project hooks with `/hooks` in the CLI or **Review hooks** in the desktop app. If the list is empty, open a fresh local Codex session from this checkout and look for Stop and PreToolUse. The Stop hook runs `npm run check:quick` and sends any failure back to Codex once for the current turn.
- Edit the local `.env` by hand. The Codex tool hook denies shell commands that name protected environment files and file patches that target them. The permission profile also denies direct filesystem access to the root `.env`.
- Git found and launched the installed pre-commit hook in the development checkout. A disposable clone verified staged formatting and restaging, preservation of a partially staged edit, and commit rejection for lint, type, and secret findings. Codex discovered both project hooks, and replayed events verified the Stop retry limit and protected-file decisions.

## Review findings

- **Fixed.** Pipeline drops on the empty-column label and other open areas used to be ignored. The whole column now accepts a drop, with the targeted card taking precedence for exact placement.
- **Fixed.** Editing a large deal could round its value by a cent. Deal forms, currency labels, and the board's immediate updates now use integer cents. The reporting API sends totals above JavaScript's safe integer range as decimal strings so the dashboard and pipeline can display every cent.
- **Fixed.** SQLite setup and schema checks used raw SQL. The Python SQLite driver now enables foreign keys, and SQLAlchemy Core manages schema and transactions. Writes acquire SQLite's lock before reading record state.
- **Fixed.** A pipeline refresh started before a deal move could overwrite the saved board with older data or an error. The successful move now cancels the pending refresh.
- **Fixed.** Calendar labels preserve years before 100 and dates skipped by a local time zone. Dashboard month labels use the same date-only formatting.
- **Fixed.** The local API accepts only `localhost` and `127.0.0.1` as request hosts.
- **Fixed.** The pipeline disables Add deal while a move is saving, so the move response cannot hide a deal added through the header.
- **Fixed.** The activity form flags local times skipped by daylight saving and preserves the original timestamp when editing a saved activity without changing its time.
- **Fixed.** Record IDs outside SQLite's range return a missing-record response on record URLs and a field error on form submissions.
- **Fixed.** The fixed sidebar scrolls in short windows so keyboard focus can bring the theme toggle into view. In forced-colors mode the toggle uses the browser's button colors and shows a border when pressed. The HTML head applies the saved page background and color scheme before the app assets load, preventing a white flash on dark reloads. [Dark mode review fixes](changes/dark-mode/plan.md#review-fixes)
- **Pending acceptance.** A salesperson who normally uses Excel keeps representative live records current in Accountable during a normal workday, then starts from the dashboard to identify active organizations and contacts, open deals and their stages, the latest activity for a customer, and upcoming follow-ups. Compare the update with the starting records and that day’s activity. Remove the samples before entering trial records so the dashboard reflects the day’s work.

## Tests and acceptance

- GitHub Actions runs the `check` job on every branch push. Gitleaks scans the full Git history and checkout before Node and uv setup. The job runs `npm run check` with the runner's Google Chrome and attaches the Playwright HTML report when the check fails and a report is available.
- Run `npm run check` from the repo root. It runs Prettier, ESLint, Ruff formatting and linting, `tsc`, `ty`, Gitleaks, and `npm test`. ESLint and Ruff cap per-function cyclomatic complexity at 15. Gitleaks scans Git history, staged changes, and tracked or unignored working files, so a Git-ignored local `.env` is allowed.
- Gitleaks prints the file path, line number, and detection rule for each match. History findings include the commit hash. The report omits the matched value.
- Run `npm run check:quick` for the same checks with unit tests only. Run `npm run format` to apply Prettier and Ruff formatting.
- `npm test` runs Vitest, pytest through uv, and Playwright Test in installed Google Chrome by default. The unit suites enforce 80% coverage. Vitest checks statements, branches, functions, and lines individually. Python measures combined statement and branch coverage. Vitest and Playwright reject focused tests. Playwright starts its own services and gives each test a temporary database. Python tests also use temporary databases.
- To use Playwright's Chromium, install it with `npx playwright install --only-shell chromium` and set `ACCOUNTABLE_TEST_BROWSER=chromium` when running `npm test`. In the restricted macOS environment, use `ACCOUNTABLE_TEST_BROWSER=chromium-single-process` to start a fresh single-process Chromium for each test. Set `UV_CACHE_DIR` and `ACCOUNTABLE_TEST_RESULTS_DIR` to writable directories if the default paths are blocked.
- The repository checks passed with 39 Vitest tests, 51 pytest tests, and 6 Playwright tests in single-process Chromium. Frontend coverage reached 90.95% of statements, 88.12% of branches, 86.95% of functions, and 92.09% of lines. Backend coverage reached 95.94%. Both complexity checks accepted 15 and rejected 16. A Gitleaks trial accepted an ignored `.env` and rejected a synthetic token in unignored and staged files.
- The documentation workflow change passed `npm test` with 29 Vitest tests, 51 pytest tests, and 6 Playwright tests in single-process Chromium.
- The dark mode change passed `npm run check` with 42 Vitest tests, 51 pytest tests, and 8 Playwright tests in single-process Chromium. This includes the test that verifies both theme choices after reload. Rendered dark mode text measured at least 4.62:1 in the contrast review. The light Dashboard and Pipeline matched their baselines pixel for pixel outside the toggle at a 1600 × 1000 viewport. Playwright recaptured both pages in each mode with sample data at the same viewport. [Dark mode screenshots](changes/dark-mode/)
- The dark mode review fixes passed `npm run check` with 42 Vitest tests, 51 pytest tests, and 10 Playwright tests in single-process Chromium. Playwright covers the toggle at 700 × 320 CSS pixels, both toggle states in forced-colors mode, and a saved dark reload with the app module blocked. The production build passed and applied the saved colors with its JavaScript and stylesheet requests blocked.
- The dark mode harness review confirmed that the three regression checks failed before the fixes and passed afterward. The Deploy checklist now calls for identifying missed conditions and verifying regression tests against the defect. [Harness follow-up](changes/dark-mode/plan.md#harness-follow-up)
- Regression tests cover request hosts, overlapping pipeline actions, daylight-saving transitions, and oversized record IDs. A previous test run verified that the development database checksum matched before and after the run, and the production frontend built successfully in a temporary directory.
- A startup check ran `npm run dev` with a fresh database and verified that Vite served the frontend and proxied seeded data for all five sections.
- A Playwright visual review aligned the live dashboard and pipeline with the Stage View mockup. The pipeline uses a header-level Add deal action, compact totals and cards, and aligned column actions. The dashboard uses linked stage tiles, current-month chart highlights, and chronological activity columns. Captures at 1600, 1280, and 390 pixels confirmed that narrow layouts scroll within the board and keep the Lost column reachable by keyboard.
- A manual Chrome walkthrough covered all five sections at desktop and 1280-pixel widths. It verified record search, chart values, visible keyboard focus, horizontal board scrolling, a keyboard pipeline move, and a note and completed follow-up that persisted after restart. Added field names to the table search and status controls after Chrome flagged them. The recheck showed zero page errors or issues.

## Ideas for later

- Add a new organization directly from the Add Contact and Add Deal forms.
- Require at least one email address or phone number for each contact.
- Add a new main contact for the selected organization directly from the Add Deal form.
- Let users start dragging a pipeline card from anywhere on the card.
- Keep the pipeline card’s original size and shape while dragging it.
- Soften the Dashboard’s dark-mode Negotiation tile so it feels consistent with the other stage tiles.
- Use more muted dark-mode fills for the Negotiation, Won, and Late badges in Deals while preserving accessible text contrast.
- Tone down the dark-mode Negotiation and Won column headers in Pipeline while keeping the stages easy to distinguish.
