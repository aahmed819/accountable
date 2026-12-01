# Accountable product specification

## Problem and scope

Small businesses that cannot afford a CRM often track customers and sales in Excel. When spreadsheets fall out of date and updates stay in people’s heads, it becomes difficult to tell which companies and contacts the business is working with, where deals stand, what happened most recently, and who needs a follow-up.

Accountable is a local sales CRM for one salesperson at a small business. The salesperson enters the records they want to carry over by hand and starts each sales review on the dashboard. From there they can see the pipeline and upcoming work, open the relevant record for context, and log the outcome. Changes survive browser refreshes and app restarts.

The app runs in a browser with light and dark modes and a desktop and laptop layout that adapts to narrower windows. It uses US dollars and a fixed six-stage pipeline. The five sections are Dashboard, Organizations, Contacts, Deals, and Pipeline.

## Navigation and record controls

- The persistent sidebar links to all five sections and highlights the active section. The root URL opens Dashboard. Organizations, contacts, and deals have stable detail URLs that can be opened from tables, the dashboard, the board, and related records.
- Record tables default to name in ascending order. Each table has labeled case-insensitive search, sortable data columns with a visible sort direction, an Add action, and Edit and Delete actions on each row. Record names link to their detail pages. The Contacts status filter works alongside search. Table controls remain visible when there are no records or no matches, and the empty message distinguishes those cases.
- Detail pages offer Edit, Delete, and a link back to the table. Deleting from a detail page returns to its table. A stale record link shows a missing-record message and a link back to the corresponding table.
- Forms show validation beside the affected fields or an error near the action, and keep entered values when saving fails. Deletion dialogs name the record and explain the effects on linked data before confirmation.

## Dashboard

The Dashboard shows today’s date and opens with pipeline totals and links to Pipeline. Overdue follow-ups and late open deals sit together immediately below the totals, followed by sales visuals, upcoming follow-ups, and recent activity.

| Area | What it shows |
| --- | --- |
| Pipeline totals | Number and value of open deals and their probability-weighted expected revenue. The four open-stage tiles show each stage’s deal count and open value and link to Pipeline. |
| Overdue follow-ups | Incomplete follow-ups due before today, earliest due date first. Each row shows the activity description, owning contact or deal, and due date, with a link to the owner and a Mark done action. |
| Late open deals | Open deals with an expected close date before today, earliest expected close date first. Each row shows the deal and organization, stage, value, and expected close date, with a link to the deal. |
| Upcoming follow-ups | Incomplete follow-ups due today or later, earliest due date first, with the same record links and actions. Items due today are labeled Due today. |
| Recent activity | The ten latest notes, calls, emails, and deal stage moves together, newest first. Each entry shows its description, record link, and local occurrence time. |
| Revenue won | A line with a shaded area shows the sum of won deal values by actual close month, with the current month’s total called out. |
| Deals won | A bar chart shows the count of won deals by actual close month, with the six-month count and current-month bar called out. |
| Sales funnel | Labeled horizontal bars show the current value of deals that have entered each of New, Qualified, Proposal, Negotiation, and Won. |

Both monthly charts cover the current month and the preceding five calendar months and show zero for months without wins. They count deals currently in Won. Reopening or deleting a won deal removes its contribution from its close month. Each chart provides an expandable list of exact monthly values.

The funnel counts each existing deal once in every displayed stage it has entered, including its starting stage. A deal can start at any stage or skip stages, so totals can increase between steps. Lost deals still contribute to displayed stages they entered. Editing a deal’s value changes its contribution across all those stages, and deleting it removes its contribution entirely.

Empty activity and action lists explain that there are no items. Marking a follow-up done refreshes the dashboard, and calculations reflect saved changes when the dashboard is loaded. All saved records, including sample records, contribute to dashboard figures.

## Organizations, contacts, and deals

| Section | Table and search | Detail |
| --- | --- | --- |
| Organizations | Shows and searches name, website, and industry. | Shows the name, website, industry, and notes, with links to its contacts and deals. HTTP and HTTPS website URLs are clickable. Other website values appear as text. |
| Contacts | Shows and searches name, organization, status, email, phone, and job title. Filters by All, Lead, Qualified, or Customer. | Shows the contact’s fields, links to its organization and deals where it is the main contact, and displays its timeline. |
| Deals | Shows name, organization, main contact, stage, USD value, probability, and close date. Searches name, organization, main contact, and stage. Open deals past their expected close date are labeled Late. | Shows the deal’s fields, including expected and actual close dates, links to its organization and main contact when assigned, and displays its timeline. |

Each contact and deal belongs to one organization. A deal may have one main contact from its own organization. Changing a deal’s organization clears the selected main contact in the form and offers contacts from the new organization. Moving a contact to another organization requires clearing or reassigning incompatible main-contact links first. New contacts default to Lead.

An organization can be deleted after its linked contacts and deals have been reassigned or removed. Deleting a contact clears its main-contact assignments and removes its directly logged activities and follow-ups. Deleting a deal removes its activities, follow-ups, and stage history. The confirmation for a won deal explains the effect on its close month’s sales figures.

### Activities and follow-ups

Contact and deal timelines show activities logged directly on the record, newest first. Related deal links on a contact provide access to those deals’ timelines. The deal timeline also shows read-only stage history, from the initial “Added in …” entry to each subsequent “Moved from … to …” entry. Subsequent stage moves also appear in recent activity.

Log, edit, or delete a note, call, or email from the timeline. An activity has a description, an occurrence timestamp that defaults to now when logged, and an optional follow-up date. Deletion requires confirmation and removes any associated follow-up. Marking a follow-up done from the timeline or dashboard removes it from the task lists and leaves the activity in its timeline with a Completed label. Removing a follow-up date clears its completion state.

## Pipeline and deal rules

| Stage | Default close probability | Group |
| --- | ---: | --- |
| New | 5% | Open |
| Qualified | 15% | Open |
| Proposal | 35% | Open |
| Negotiation | 75% | Open |
| Won | 100% | Closed |
| Lost | 0% | Closed |

- The board shows one column per stage, grouped into Open stages and Closed stages in the order above. Cards link to the deal and show its organization, value, probability, and relevant close date, with a Late label where applicable. The board scrolls horizontally and long columns scroll vertically.
- The board header shows total open value, expected revenue, and open deal count. Every column shows its card count, open value, and expected revenue. Won and Lost display zero open value and expected revenue. Expected revenue is calculated per open deal by multiplying its value in cents by its probability, rounding to the nearest cent with halves rounded up, then summing those cents.
- The board-level Add deal action starts in New. Each column also has an Add deal action that starts in that stage. A new deal is appended to its selected stage and uses that stage’s default probability or the value entered in the form.
- Drag a card by its move handle and drop it on a card to insert it before that card, or on open column space to append, including in an empty column. The same handle opens a keyboard-accessible Move deal dialog with destination stage and position choices. Outside-column drops cancel the move.
- A same-stage move only changes the saved order. A move to a different stage resets the close probability to the destination default and adds one stage-history entry. Changing stage in the edit form appends the deal to the destination and applies the same rules. Subsequent edits in the same stage can override the default.
- On a board move, the cards and totals update immediately and the saved response confirms the order and figures. If the move fails, the board restores its last saved state and shows an error. Add and move controls are disabled while a move is saving.
- New deals’ expected close date defaults to today. Open deals display their expected close date on their card and in the table and become late the day after that date. Entering Won or Lost sets the actual close date to today unless the deal form supplies another date. Closed deals retain the expected date and use the actual date on the card and in the table. Reopening clears the actual date.

## Data and local API

| Record | Required stored data | Additional data |
| --- | --- | --- |
| Organization | ID, name | Website, industry, notes |
| Contact | ID, name, organization, status | Email, phone, job title |
| Deal | ID, name, organization, stage, value in USD cents, probability, expected close date, position within the stage | Main contact, actual close date required in Won or Lost |
| Activity | ID, type, description, occurrence timestamp, exactly one owner (contact or deal) | Follow-up due date, completion timestamp when done |
| Stage history entry | ID, deal, destination stage, occurrence timestamp | Previous stage for moves after creation |

Names and activity descriptions are trimmed and must contain text. Deal values are nonnegative, have up to two decimal places, and fit within JavaScript’s safe integer range in cents. Probabilities are whole percentages from 0 to 100. Money labels use USD with two decimal places. Large reporting totals use decimal strings in the API so the displayed amounts preserve every cent.

Close dates and follow-up dates are calendar dates. Event timestamps are stored in UTC and shown in local time. The activity editor preserves the saved timestamp when its displayed time is left unchanged and flags local times skipped when clocks change.

The backend owns persistence, validation, and dashboard and board calculations. The browser searches, filters, and sorts record tables. SQLite foreign keys enforce references and deletion effects. SQLAlchemy Core manages the schema and queries. Multi-record writes such as stage moves, linked deletions, and sample resets are transactional.

| API paths | Behavior |
| --- | --- |
| `/api/health` | Checks whether the API is serving requests. |
| `/api/organizations`, `/api/contacts`, `/api/deals` | List and create records. Individual record paths support detail, update, and delete. Detail includes related records where applicable. |
| `/api/contacts/{id}/timeline`, `/api/deals/{id}/timeline` | Return the record’s timeline, newest first. |
| `/api/activities`, `/api/activities/{id}`, `/api/activities/{id}/completion` | Create an activity with one owner, edit or delete it, and set or clear follow-up completion. The browser offers Mark done. |
| `/api/pipeline`, `/api/deals/{id}/move` | Read the board or move a deal using a destination stage and a next-card ID from that stage, with a null ID to append. A successful move returns the updated board. |
| `/api/dashboard` | Returns the local date, pipeline totals, follow-up lists, late deals, recent activity, monthly wins and revenue, and funnel values. |

API errors include field or relationship details where applicable, and missing records return a 404. The development API binds to loopback and accepts `localhost` and `127.0.0.1` as request hosts.

## Local operation and sample data

- `npm run dev` starts the React and TypeScript frontend through Vite and the Python 3.12 FastAPI backend through uv. The frontend at `http://127.0.0.1:5173` proxies JSON API requests to the backend at `127.0.0.1:8000` by default. See the [technical stack](TECH_STACK.md) and [developer setup](STATUS.md#developer-setup).
- The default database is `.data/accountable.sqlite3`. The first launch seeds the database, and each later launch preserves its contents, including a database where all business records have been deleted.
- Samples include fictional organizations from several industries, contacts in all statuses, deals in every stage, wins and losses across recent months, late and future close dates, notes, calls, emails, stage history, and overdue and upcoming follow-ups.
- `npm run seed` names the database and records it will replace and requires typing `RESET` before replacing them in one transaction. Sample dates are relative to the day of creation or reset.

## Visual design and accessibility

A keyboard-accessible toggle on every page switches between light and dark mode across all five sections. Light mode is the default. The app saves the selected mode per browser profile. On reload, the browser applies that mode’s page background and color scheme before loading the app. The app’s appearance is independent of the device’s appearance setting. Charts, dialogs, and messages use the selected mode.

Light mode uses a pale blue-gray page (`#F0F4F5`), white panels and cards, and Midnight (`#073B4C`) text. Dark mode uses a deep blue page (`#04232E`), black panels and cards, and Sea Mist (`#CDD8DB`) text. Panels and cards are rounded. Both modes draw their colors from one shared set of theme tokens. Dark mode text meets WCAG 2.2 Level AA contrast requirements. Stage and alert colors are paired with text. Instrument Sans, JetBrains Mono, and Material Symbols are served locally.

Dark mode uses darker Cerulean (`#0F7EA2`) and Raspberry (`#D03E61`) fills behind white text. The original brand shades are available for chart marks and other accents.

At narrow widths, the sidebar shows icons with accessible names and the dashboard panels stack. The sidebar scrolls when the window is too short for its contents. The theme toggle stays visible in forced-colors mode in both sidebar layouts. Wide tables and the board scroll within their own regions. The interface includes a skip link, visible keyboard focus, labeled inputs and actions, a keyboard-accessible board move dialog, and text values for the sales charts.

## Verification

`npm run check` checks format, lint, complexity, types, and secrets, then runs `npm test`. The tests include frontend Vitest tests, backend pytest tests through uv, and Playwright browser tests. Unit coverage has an 80% minimum, and tests use separate databases. The [tests and acceptance notes](STATUS.md#tests-and-acceptance) record completed verification and the status of the workday trial.
