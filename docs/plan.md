# Accountable MVP implementation plan

The [intent](intent.md) defines the outcome, the [specification](spec.md) defines the behavior, and the [chosen design](mockups/chosen-design.html) guides the dashboard and pipeline. Use the [technical stack](TECH_STACK.md) and the [brand skill](../.agents/skills/brand/SKILL.md) throughout implementation.

## Files that change

| Path | Planned work |
| --- | --- |
| `package.json`, `package-lock.json`, `pyproject.toml`, `uv.lock`, `.gitignore` | Set up the npm workspace, lock frontend and backend dependencies, wire `npm run dev`, `npm test`, and `npm run seed`, and ignore build output and local SQLite data. |
| `scripts/` | Coordinate starting and stopping the local developer services and running the three test suites. |
| `backend/main.py`, `backend/api/` | Wire one FastAPI app and organize endpoints by feature. Keep simple record reads and writes in their feature routes. |
| `backend/db.py`, `backend/schema.py`, `backend/seed.py` | Open the configured database, define its schema, seed it on first startup, and support a confirmed sample reset. |
| `backend/deals.py`, `backend/activities.py`, `backend/reporting.py` | Keep shared business rules in named functions, including deal moves, follow-up completion, and the calculations shared by the dashboard and board. Keep multi-record changes together in a transaction. |
| `frontend/package.json`, `frontend/index.html`, `frontend/vite.config.ts`, `frontend/tsconfig*.json` | Set up React, TypeScript, Vite, the development API proxy, and Vitest. |
| `frontend/src/`, `frontend/public/fonts/` | Keep components close to the screen that uses them. Share controls when a second screen needs the same behavior, such as the record table controls and deal form. Build the branded sidebar, detail routes and timelines, board, and Stage View dashboard. Include local font assets and licenses. |
| `backend/tests/`, `frontend/src/` test files | Add pytest and Vitest coverage alongside the implementation. |
| `playwright.config.ts`, `e2e/` | Configure Playwright Test to start the app with installed Google Chrome and isolated test databases. Cover the workflows below. |
| `docs/STATUS.md` | Record implementation progress and document developer setup, local startup, reset, and tests. |

Choose the database location at startup so local development and tests write to separate databases. Centralized deployment will define its own database migration, sign-in, and team permissions when that work is in scope.

## Order of work

1. **Set up development and tests.** Start Vite and FastAPI on loopback from the repo root. Wire the test runners to fail on any suite failure and give tests a dedicated temporary SQLite path.
2. **Build persistence and record APIs.**
   - Use SQLAlchemy Core for the SQLite tables and queries. Enforce foreign keys, organization and main-contact relationships, field validation, and the specified deletion effects. Trim names and descriptions before validation. Store event timestamps in UTC and use the local calendar for deadlines and reporting.
   - Implement list, detail, create, update, and delete for organizations, contacts, and deals. Return structured field and relationship errors and a clear missing-record response for stale URLs. Create the shared stage-change operation for deal edits, including appending the deal to the destination on a stage change.
   - Seed once on first startup and implement the confirmed, atomic developer reset. Use dates relative to startup or reset. Include multiple industries, every contact status and deal stage, wins and losses across several months, future and late open deals, notes, calls, emails, stage history, and upcoming and overdue tasks.
3. **Build the navigation and record screens.**
   - Open the Dashboard at the root URL. Use the active state in the persistent left sidebar and stable URLs for linked records. Apply the brand and local fonts. Use visible keyboard focus and labels alongside status colors.
   - Add labeled search, sortable headings with visible direction, Add, and per-row Edit and Delete. Keep controls and headings available for both an empty table and a search with no matches, with distinct messages. Make search case-insensitive. Match organization name, website, and industry. Match contact name, organization, status, email, phone, and job title alongside the status filter. Match deal name, organization, main contact, and stage.
   - Show field errors beside the relevant inputs and preserve edits on failure. Explain stale record links. Name the record and explain linked effects in each deletion confirmation, including the effect on historical figures when deleting a won deal. For a blocked organization deletion, explain how to reassign or remove its linked records first.
4. **Add activities and follow-ups.** Support notes, calls, and emails on contacts and deals. Default new activities to the current time and accept an optional follow-up date. Display event times in local time. Show the owning record's activities and read-only stage events newest first. Let users edit or delete activities and complete follow-ups. Completion leaves the activity in the timeline with a completed indicator, and removing the due date clears completion. Reuse the completion operation on the dashboard.
5. **Build the pipeline board.**
   - Show all six stages in order, grouped into open and closed stages as in the chosen design. Link cards to deals and show the organization, USD amount, probability, close date, and a text label for late open deals. Let the board scroll horizontally at laptop widths.
   - Add drag and drop and keyboard moves to any position, including an empty column. Each column's Add deal action preselects its stage and appends the new deal. Reuse the deal-form operation for cross-stage moves to reset probability and record one stage event. A same-column reorder preserves probability and creates zero stage events.
   - Update board and column totals on drop. Won and Lost each show zero open value and expected revenue. On failure, restore the saved order and totals and show the error near the board action.
6. **Build the dashboard.**
   - Include a Pipeline link alongside the open pipeline and expected revenue totals in the header. Place overdue follow-ups and late open deals side by side directly below. Order them by earliest due date and earliest expected close date, respectively. Sort upcoming follow-ups by nearest due date and label items due today. Link rows and the ten newest activities to their records. Provide task completion and an explicit empty message for each empty list.
   - Calculate expected revenue by rounding each open deal's weighted value to cents with halves rounded up, then summing so the column totals add up to the board total. Build the line chart and bar chart from deals currently Won, grouped by actual close month for the current month and previous five months. Show zero for empty months and remove a deal's contribution when it reopens. Use the chosen design's centered, proportional funnel with the value of deals that entered each stage. Make exact chart values available via labels, keyboard-accessible tooltips, or text summaries. Refresh affected lists, charts, and totals after successful writes.
7. **Verify the MVP.** Document developer setup, the browser URL, and the reset command. Verify startup, restart, and reset. Run the automated suites and browser walkthrough, and carry out the workday trial.

## Risks

| Risk | How to address it |
| --- | --- |
| A move leaves the stage, order, probability, and history out of sync. | Save them in one transaction. Validate that the destination's next card belongs to that stage. Test a rejected move and verify the frontend restores its previous order and totals. |
| A deletion or reset removes more data than the user expects. | Have the server enforce relationship rules. Explain linked deletion effects and changes to historical figures before confirmation. Confirm reset before writing and test cancellation, rollback, and startup with an intentionally empty database. |
| Dashboard and board totals differ, especially around date boundaries or when a deal re-enters a stage. | Use backend rules for the local calendar, integer cents, and rounding. Verify known totals, month boundaries, and repeated and skipped stage entries. Let the funnel widen when actual stage values increase. |
| Tests or the workday trial mix disposable data with real sales records. | Give automated tests a separate, temporary database. Clear the sample records through the app before entering the workday trial records so fictional deals and follow-ups do not affect the assessment. |

## Proof

### Unit tests

- **Backend rules with pytest via `uv`.** Check trimming and blank-field validation, status and stage values, exactly one activity owner, USD precision, probability bounds, and organization and main-contact compatibility. Check UTC timestamp storage and local date boundaries. Verify all six stage defaults, probability overrides, and close-date defaults and explicit override. Verify that reopening clears the actual close date and uses the preserved expected date again.
- **Backend calculations with pytest.** Check today versus yesterday for lateness and tasks, earliest-first overdue, upcoming, and late-deal ordering, and the limit and newest-first order for recent activity. Check half-cent rounding on each deal before summation, exclusion of Won and Lost from open totals, and equality between summed column totals and the board total. Verify the six monthly buckets, including empty months, and removal from the actual close month on reopening. Cover the funnel's initial, skipped, repeated, and Lost-stage cases.
- **Persistence and API checks with pytest and temporary SQLite databases.** Verify first-start seeding and sample coverage, restart without reseeding, an intentionally empty database staying empty, and confirmed reset, cancellation, and rollback. Check blocked organization deletion, contact unlinking, deal deletion, and the effects on activities, follow-ups, and historical figures. Check structured field and relationship errors and the missing-record response. Verify exact positions after moves to an empty stage or between cards, and check that an invalid move leaves the order, stage, and history intact.
- **Frontend with Vitest.** Check case-insensitive search on the specified fields, numeric and date sorting, the visible sort direction, and the combined contact filter and search. Verify distinct messages and retained controls for an empty table and no search results. Check errors beside fields, preserved input, stale-record feedback, formatted USD and local timestamps, and late and due-today labels. Verify current-time defaults, dashboard empty messages, readable chart values, and restoration of order and totals with an error after a failed board move.

### End-to-end tests

- **Startup and records.** Open the root URL and verify the seeded dashboard and active sidebar state. Add, search, sort, edit, and delete organizations, contacts, and deals. Filter contacts, follow linked records, check that confirmations name the record and explain the effects, and verify the organization block and its explanation. Check persistence after refresh and restart. Run reset against a disposable database and verify that the sample data returns.
- **Pipeline.** Add a deal in a specified column and verify its preselected stage and appended position. Set a custom probability and reorder within the column. Verify persistence after reload, preserved probability, and zero new history entries. Drag the deal between cards in another column and check the saved position, destination probability, and exactly one new history entry. Verify that moving via the deal form appends, keyboard movement supports stage and position, and the card opens its deal. Check the late label on cards and in the deal table, zero open value and expected revenue in Won and Lost, and board totals matching the dashboard.
- **Daily sales workflow.** Open the board from the dashboard header. Find an overdue follow-up beside late deals, open its linked record, read its history, log an update, and complete the follow-up. Verify that the task disappears from the dashboard and stays in the timeline with a completed indicator. Remove the due date from that activity and verify that setting a new due date makes it pending again. Exercise both contact and deal activities, including completion from the timeline and dashboard, editing, and deletion. Move a deal to its next stage, restart, and resume from saved state. Verify that moving a deal to Won adds its count and value to both sales charts and that reopening removes those contributions. Check the funnel and totals against known records.
- **Test command.** Run all suites with `npm test` from the repo root, with no app already running. Playwright Test launches the app in installed Google Chrome and uses an isolated database. Verify that failures reach the command's exit status and that the user's database remains untouched.

### Manual acceptance

- Follow the documented developer setup and open the dashboard at the local URL. Verify sample data on every screen, a change surviving restart, and the reset restoring the samples after confirmation.
- Exercise all five sections and their actions in a real browser. Inspect the brand, links, and board scrolling at laptop and desktop widths. Verify visible keyboard focus, status text alongside color, and readable chart values without a mouse. Check the browser console for errors.
- Have a salesperson who usually uses Excel keep a representative set of active sales records current for a normal workday. At day's end, have them start on the dashboard and use Accountable alone to identify the organizations, contacts, open deals and stages, latest activity for a selected customer, and next follow-ups. Compare their answers with the starting records and the day's actual sales activity.
