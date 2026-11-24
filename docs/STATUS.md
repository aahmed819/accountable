# Accountable MVP status

The local CRM implements the five sections in the [MVP specification](spec.md) and the [Stage View design](mockups/chosen-design.html). Organizations, contacts, deals, activities, and follow-ups persist in SQLite. The pipeline supports drag and drop and keyboard moves, and the dashboard shows upcoming work, open pipeline totals, monthly wins, and the sales funnel.

## Developer setup

Install Node.js 24 or newer, uv, and Google Chrome. Run these commands from the repo root.

```sh
uv sync --locked
npm ci
npm run dev
```

Open `http://127.0.0.1:5173`. Vite forwards API requests to FastAPI at `127.0.0.1:8000`. Stop both services with Ctrl+C in the terminal. uv uses Python 3.12 and stores this project's dependencies in `.venv`.

The first start creates and seeds `.data/accountable.sqlite3`. Later starts preserve the saved records, including an intentionally empty database. To replace all development records with samples, run `npm run seed` and type `RESET` when prompted.

## Standalone package

Run `npm run package` on the operating system and processor architecture you want to distribute for. The build creates an archive in `dist/` with the launcher, Python runtime, backend, frontend and fonts. The [native package workflow](../.github/workflows/package.yml) builds and checks packages for macOS, Linux, and Windows.

Unpack the matching archive and open a terminal in the unpacked `accountable` folder. Keep the contents of that folder together. The computer needs a supported browser. The launcher opens the browser once the app is ready and prints `http://127.0.0.1:8765` for manual access. Use Ctrl+C to stop the app.

| System | Start | Sample reset |
| --- | --- | --- |
| macOS or Linux | `./accountable` | `./accountable --reset-sample-data` |
| Windows PowerShell | `.\accountable.exe` | `.\accountable.exe --reset-sample-data` |

The packaged app stores `accountable.sqlite3` under the current user's application data directory. The default locations are `~/Library/Application Support/Accountable` on macOS, `$XDG_DATA_HOME/Accountable` or `~/.local/share/Accountable` on Linux, and `%LOCALAPPDATA%\Accountable` on Windows. The reset command reports the target file and replaces its records and history only after you type `RESET`.

## Tests and acceptance

- Run `npm test` from the repo root. It runs Vitest, pytest through uv, and Playwright Test in installed Google Chrome by default. It reports every failed suite and exits with status 1 if any suite fails. Vitest and Playwright reject focused tests. Playwright starts its own services and gives each test a temporary database. Python tests also use temporary databases.
- To use Playwright's Chromium, install it with `npx playwright install --only-shell chromium` and set `ACCOUNTABLE_TEST_BROWSER=chromium` when running `npm test`. In the restricted macOS environment, use `ACCOUNTABLE_TEST_BROWSER=chromium-single-process` to start a fresh single-process Chromium for each test. Set `UV_CACHE_DIR` and `ACCOUNTABLE_TEST_RESULTS_DIR` to writable directories if the default paths are blocked.
- Run `uv run packaging/smoke.py` after building a native package. It starts the frozen executable with disposable application data and checks assets, a direct record URL, saved changes after restart, and both reset responses.
- The latest `npm test` run in Codex passed 15 Vitest tests, 38 pytest tests, and all 3 Playwright tests in single-process Chromium. The pipeline workflow verified pointer drag and drop and saved card order. The daily sales workflow verified that a deal's timeline refreshes after a stage edit. The development database checksum matched before and after the run. The production frontend built successfully.
- A Playwright visual review aligned the live dashboard and pipeline with the Stage View mockup. The pipeline uses a header-level Add deal action, compact totals and cards, and aligned column actions. The dashboard uses linked stage tiles, current-month chart highlights, and chronological activity columns. Captures at 1600, 1280, and 390 pixels confirmed that narrow layouts scroll within the board and keep the Lost column reachable by keyboard.
- A manual Chrome walkthrough covered all five sections at desktop and 1280-pixel widths. It verified record search, chart values, visible keyboard focus, horizontal board scrolling, a keyboard pipeline move, and a note and completed follow-up that persisted after restart. Added field names to the table search and status controls after Chrome flagged them. The recheck showed zero page errors or issues.
- The macOS arm64 smoke test passed with disposable application data. It verified startup, assets, direct record URLs, persistence across restart, and reset. From the repo root, run `./dist/accountable/accountable` to use the local build.
- Linux and Windows builds and offline launch and reset with a non-technical user on all three platforms remain pending. The workday trial requires a salesperson and representative active records. Remove the samples through the app before entering trial records so the dashboard reflects the day's work.
