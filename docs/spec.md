# Accountable MVP specification

## Concerns

- **Sample records and real records share one dashboard.** If a USD 15,000 sample deal and a USD 5,000 real deal are both open, the dashboard shows a USD 20,000 open pipeline. Sample follow-ups would appear alongside real ones too. Remove the sample records before entering real records for the workday trial so it measures the salesperson's actual work.
- **One-command setup requires a packaged build for each platform.** Build and verify a launcher for macOS, Linux, and Windows. Once the user has the package, first launch and everyday use must work offline on a computer with a supported browser and no developer tools installed.
- **The funnel depends on recorded history.** A deal added directly in Proposal counts toward Proposal. It counts toward earlier stages only if it actually enters them. Stage totals can therefore increase between steps, and the display must make that interpretation clear.
- **Deleting a deal changes past sales figures.** The dashboard derives its history from saved records. Deleting a won deal removes its value from its close month, so the confirmation must explain that effect.

## User and scope

Accountable is a local sales CRM for one salesperson at a small business that tracks sales in Excel today. The salesperson manually enters the records they want to carry over. The dashboard is their starting point for a sales update or for deciding who to follow up with. Every record can be maintained in the app and survives a page refresh and an app restart.

The MVP has five sections: Dashboard, Organizations, Contacts, Deals, and Pipeline. It runs on a desktop or laptop in light mode and uses US dollars. Central hosting, shared team access, sign-in, dark mode, a phone layout, AI, integrations, other currencies, additional reports, tags, custom fields, configurable stages, and data import or export are outside MVP scope. See [MVP intent](intent.md).

## Requirements and screen design

### Navigation and shared record controls

- Use a persistent left sidebar with links to all five sections and a visible active section. The root URL opens the Dashboard. Give each organization, contact, and deal a stable URL so links from the dashboard, board, and related records open the specific record.
- Each record table has a labeled search box, sortable column headings with a visible sort direction, an Add action, and Edit and Delete actions on every row. Record names link to their detail pages. Search is case-insensitive, matches the fields listed below, and combines with the contact status filter. Keep column headings and table controls available in empty states, and distinguish an empty table from a search with no matches.
- Show validation beside the relevant form fields. Confirm deletions with the record name and any effects on linked records. If a write fails, preserve the form input or restore the board to its last saved order and show the error near the action.

### Dashboard

Place the open pipeline and expected revenue totals in the header area, followed by a two-panel action area with overdue follow-ups first and late open deals next. Use the rest of the page for upcoming follow-ups, recent activity, and the three sales visuals. Keep the action area's row labels and dates readable at laptop widths.

| Area | Content and behavior |
| --- | --- |
| Open pipeline | Show the sum of open deal values and the sum of their probability-weighted values. Link to the Pipeline. |
| Overdue follow-ups | Show incomplete follow-ups due before today, oldest due date first. Each row shows the due date, what the follow-up concerns, and a link to its contact or deal. |
| Late open deals | Show open deals with an expected close date before today, earliest expected close date first. Show stage, value, and expected close date with a record link. |
| Upcoming follow-ups | Show incomplete follow-ups due today or later, nearest due date first. Label items due today and provide the same record links. |
| Recent activity | Show the ten latest notes, calls, emails, and stage moves together, newest first. Each entry shows when it happened and links to its record. |
| Revenue won | Use a line chart of total won deal value by close month, for the current month and the preceding five calendar months. Show zero for months without wins. |
| Deals won | Use a bar chart of the number of won deals in those same months. |
| Sales funnel | Use labeled horizontal stage bars for New, Qualified, Proposal, Negotiation, and Won. Sum the current value of each existing deal once for every displayed stage it has entered, including its initial stage. Deals that end up Lost still contribute to stages they entered. Lost is a terminal outcome outside the funnel steps. Show dollar amounts and label the measure as value of deals that entered each stage. |

Count monthly wins only for deals currently in Won, using their actual close dates. Reopening a won deal removes it from those figures. Mark follow-ups done from the dashboard or the record timeline. Refresh affected lists, charts, and totals on a successful change. When a list is empty, use a direct message such as “No overdue follow-ups.”

### Organizations, Contacts, and Deals

| Section | Table and search | Detail and actions |
| --- | --- | --- |
| Organizations | Show name, website, and industry. Search those three fields. | Show all organization fields and link to its contacts and deals. For an organization with linked records, explain that they must be reassigned or removed before deletion. |
| Contacts | Show name, organization, status, email, phone, and job title. Search those fields and filter by All, Lead, Qualified, or Customer. | Show all contact fields, link to the organization and deals for which this is the main contact, and provide a newest-first timeline with activity actions. |
| Deals | Show name, organization, main contact, stage, value, probability, and the relevant close date. Search by name, organization, main contact, or stage. Mark late open deals with a text label. | Show all deal fields and link to its organization and main contact when assigned. Provide a newest-first timeline with activity actions and stage history. |

Contact and deal timelines show activities logged directly on the record. A contact's related deal links give access to those deals' histories. Users can log, edit, and delete notes, calls, and emails. The activity form defaults the occurrence time to now and accepts an optional follow-up date. Completing a follow-up removes it from dashboard task lists and leaves the activity in the timeline with a completed indicator. Removing the follow-up date also clears its completion state. System entries for deal stage changes are read-only.

### Pipeline

- Show six columns in stage order with the deal name, organization, USD value, probability, and relevant close date on each card. Open the deal from the card. Keep the late label visible on cards and use horizontal scrolling if needed to keep the columns legible.
- Put Add deal in each column, preselect that stage, and append new deals to the end of the column. A drag can place a card before any card or at the end of any column, including an empty column. Same-column moves change only order. Moves between columns change stage, reset probability, and add a stage-history entry. Moving stages in the edit form follows the same rules and appends the card to the destination.
- Show open value and expected revenue for the whole board and for each column. Won and Lost have zero open value and expected revenue. Update the board and figures on drop, and restore the saved board if the change fails. Provide a keyboard-operated way to move a card between stages and place it within a column.

## Data and business rules

| Record | Required data | Optional data |
| --- | --- | --- |
| Organization | ID, name | Website, industry, notes |
| Contact | ID, name, organization ID, status | Email, phone, job title |
| Deal | ID, name, organization ID, stage, value in USD cents, probability as a whole percent, expected close date, position within the stage, actual close date when Won or Lost | Main contact ID |
| Activity | ID, type (`note`, `call`, or `email`), description, occurrence timestamp, exactly one owner (contact or deal) | Follow-up due date, completion timestamp when done |

- Trim names and descriptions and reject blank required fields. Contact status is Lead, Qualified, or Customer. Deal value is nonnegative with up to two decimal places. Probability is an integer from 0 to 100. Dates use the local calendar for sales and follow-up deadlines. Store event timestamps in UTC and display them in local time. A deal due today is still on time.
- A contact belongs to one organization. A deal belongs to one organization and may have one main contact from that organization. If a deal changes organization, any existing incompatible main contact must be cleared or replaced in the same edit. Moving a contact to a different organization requires clearing or reassigning any incompatible main-contact links first.
- Block organization deletion while it has contacts or deals. Deleting a contact clears its main-contact links and deletes its directly logged activities and follow-ups. Deleting a deal deletes its activities, follow-ups, and stage history. Explain those effects before confirmation. A deleted deal is removed from the dashboard, including historical figures and the funnel.
- Use these default stage probabilities. A new deal starts with its stage default unless the user enters a probability. A move to a different stage always uses the destination default. A subsequent edit within that stage may override it, and a reorder preserves it.

  | Stage | Default probability | Open |
  | --- | ---: | --- |
  | New | 5% | Yes |
  | Qualified | 15% | Yes |
  | Proposal | 35% | Yes |
  | Negotiation | 75% | Yes |
  | Won | 100% | No |
  | Lost | 0% | No |

- When a deal enters Won or Lost, set its actual close date to today by default. An explicit actual close date may be entered in the deal form. Reopening clears the actual date and restores the expected date to the primary display. Preserve the expected date while a deal is closed.
- Expected revenue sums the weighted USD value of each open deal. Calculate each deal's value in cents times its probability divided by 100, round to the nearest cent with halves rounded up, then sum those cents so the column figures add up to the board total. Display amounts as USD throughout the app, for example `USD 12,500.00`.
- Store deal stage history as system events recording deal ID, prior stage, new stage, and occurrence time. Record the initial stage with the deal at creation so it counts in the funnel. Each subsequent stage change writes exactly one “Moved from … to …” event for the timeline and recent activity. A reorder writes no event.

## Technical design

- In development, run the React and TypeScript frontend in `frontend/` through Vite and the Python 3.12 FastAPI backend in `backend/` through `uv`. Bind both to loopback and have the frontend call the local JSON API through Vite's development proxy. Use established libraries for tables, charts, and sortable drag and drop. See [technical stack](TECH_STACK.md).
- Use SQLAlchemy Core for SQLite schema and queries. Enable foreign keys, enforce uniqueness of record IDs and valid enums and ranges, and check the deal and main contact relationship on writes. Use transactions for writes that span records, including board moves, linked deletions, and stage changes with history. Store position within each stage and update affected positions in the same transaction as the move.
- Keep the persistent SQLite file in the current user's application data directory for the packaged app and at a stable project-relative location outside source control for development. Seed the data on initial database creation and retain it on startup thereafter, including if all business records have been removed. Use a separate test database.
- The backend owns persistence, validation, and dashboard and pipeline calculations. The record tables can search, sort, and filter the local dataset in the browser. Return structured field and relationship errors the UI can display, plus a clear missing-record response for stale links.

| API area | Contract |
| --- | --- |
| `/api/organizations`, `/api/contacts`, `/api/deals` | List and create records. Individual record URLs support detail, update, and delete. Details include linked record summaries where relevant. |
| `/api/contacts/{id}/timeline`, `/api/deals/{id}/timeline` | Return the owning record's timeline with newest events first. |
| `/api/activities` | Create with one owner. Individual activity URLs support editing, deleting, and updating follow-up completion. |
| `/api/pipeline` and `/api/deals/{id}/move` | Read ordered columns and totals. Move an existing deal using a destination stage and the ID of the next card, or a null next-card ID to append. Validate that a supplied next card is in the destination. |
| `/api/dashboard` | Read totals, task lists, recent activity, monthly wins and revenue, and funnel stage values. |

### Local setup and sample data

- **User launch.** Provide a standalone package for each supported platform. From the unpacked folder, the user runs one documented command, `./accountable` on macOS and Linux or `.\accountable.exe` in Windows PowerShell. The same command handles first launch and everyday startup. It creates and seeds the local database if needed, starts the local server, and opens the dashboard in the default browser once the server is ready. It prints the local URL for cases where the browser needs to be opened manually.
- **Build.** Run Vite at build time to produce the static frontend. Package those files, fonts, the FastAPI backend, and its Python runtime and dependencies together. In the packaged build, FastAPI serves both the frontend and the API on loopback. The user's machine needs a supported browser, with no separate installation of Node, Python, or `uv`. See [Vite's production build guide](https://vite.dev/guide/build) and [PyInstaller's bundling documentation](https://pyinstaller.org/en/stable/operating-mode.html) for a packaging option.
- **Developer launch.** `npm run dev` starts both development services from the repo root after the developer installs the project tools and dependencies. Document user launch and developer setup in `docs/STATUS.md` when implementation lands.
- **Reset.** The packaged launcher's `--reset-sample-data` option and the developer's `npm run seed` command replace their respective local databases with sample data. Explain what will be replaced, request confirmation, and perform the reset atomically. Seed dates relative to the day the dataset is created or reset.
- Seed fictional organizations from several industries, contacts in all statuses, and deals in every stage. Include wins and losses over several months, open deals expected to close in future months, late deals, recent notes, calls and emails, stage history, and both upcoming and overdue follow-ups. Give linked records enough context for someone to try the full dashboard workflow immediately.

## Brand and accessibility

- Use Instrument Sans for headings and body, JetBrains Mono for values and identifiers, and Instrument Serif for accent copy when the copy serves a purpose. Serve these fonts locally.
- Use `#F0F4F5` for the page and white for rounded, borderless panels and cards. Use Midnight `#073B4C` for text and avoid one-edge panel borders, page-top rules, and prominent gradients.
- Follow the brand color order for adjacent chart series and funnel steps. Use Sea Green `#06D6A0`, Marigold `#FFC145`, and Coral `#F78C6B` with Midnight text. Add Cerulean `#118AB2` for information and Raspberry `#EF476F` for alerts. Use darker tones where needed for readable small text or for white text over filled status labels.
- Use plain business English and short labels. Pair status colors with words, show keyboard focus, and make chart values readable in labels, tooltips reachable by keyboard, or text summaries. Use visual hierarchy and spacing to make overdue work, late deals, and sales totals easy to locate. See the [Accountable brand skill](../.agents/skills/brand/SKILL.md).

## Acceptance and verification

1. **Start and reset.** On macOS, Linux, and Windows, launch the unpacked app offline on a machine that has a supported browser and lacks developer tools. A non-technical user runs one documented command and lands on the dashboard with sample data on every screen. The same command preserves changes on the next launch. The reset command restores the samples after confirmation.
2. **Manage records.** Add, search, sort, edit, and delete organizations, contacts, and deals. Filter contacts by status and follow links between records. Verify confirmation, blocked organization deletion, the stated effects of contact and deal deletion, and persistence after refresh and restart.
3. **Work the pipeline.** Add a deal to a selected stage, override its probability, reorder it within a stage, and drop it between cards in another stage. Verify exact placement after refresh, reset probability on stage change, one new timeline entry, updated board and column figures, and late labels on both cards and table rows.
4. **Use the dashboard and timelines.** Identify overdue follow-ups and late deals at a glance. Open the related records and verify newest-first history. Log, edit, and delete activities, complete a follow-up, and move a deal to Won. Check that the dashboard updates and that monthly wins, revenue, pipeline totals, and funnel values agree with known records. Check the three visuals and brand on a laptop or desktop screen.
5. **Complete a browser walkthrough.** In a real browser, start from an overdue follow-up, read the linked history, log an update, mark the follow-up done, and move a deal to its next stage. Restart and resume from the saved state. Exercise all five sections and the actions above, inspect each screen by eye, and check that the browser console has no errors.
6. **Pass the automated tests.** `npm test` runs Vitest frontend tests, pytest backend tests via `uv`, and Playwright Test end-to-end tests in installed Google Chrome. Cover validation, date and calculation boundaries, linked deletion, saved board order, and the main browser workflow. The suite starts the app it needs and leaves the user's database intact.
7. **Validate the original problem.** During a normal workday, a salesperson who usually works in Excel keeps a representative set of live sales records current in Accountable. At day's end, they start on the dashboard and use Accountable alone to identify the organizations and contacts they are working with, the open deals and their stages, the most recent activity for a selected customer, and the next follow-ups. Check their answers against the starting records and the sales activity from that day.
