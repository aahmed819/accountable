# Intent: the Accountable MVP

## Problem

Small businesses that can't afford expensive CRM software often use Excel to track contacts, deals and sales details. When spreadsheets get out of date and updates live in people's heads, it's hard to see at a glance who the business deals with, what's in the pipeline, what happened last or who needs a follow-up.

## Proposed outcome

Accountable is a business management system that starts as a sales CRM and will grow into a full Business OS, including ERP. The MVP gives one salesperson a single place on their own computer to keep customer and sales records current. When they open Accountable, they can see the state of their pipeline, what happened recently and what needs attention next from the dashboard. They can open the relevant records to get the full context and log what happened. It should feel sharp, modern and professional, and be a pleasure to use.

### Five sections

- **Dashboard**, the landing page, shows how sales are going at a glance. It gives overdue follow-ups priority and shows late open deals nearby, with links to the related records. It also shows upcoming follow-ups, recent activity, deals won and revenue won month by month, the open pipeline and its expected revenue (each deal's value times its probability of close), and a sales funnel showing how much value reaches each stage. It should be visually stunning, with at least a line chart, a bar chart and a visual of the pipeline. Which figures each one shows, and how, is the designer's call.
- **Organizations**: the companies we do business with. Open one to see its contacts and deals.
- **Contacts**: the people we deal with, including leads and customers, with a filter by status. Open one to see their organization and a timeline of everything that has happened with them.
- **Deals**: the potential sales, with each one's stage, value and close date. Open one to see its details and its timeline. A deal still open after its expected close date stands out, in the table and on its pipeline card.
- **Pipeline**: the deals as cards on a board, one column per stage. Drag a card to another column to change the deal's stage, or within a column to change its place; a card can be dropped anywhere in a column, and it stays where it was dropped. A new deal can be added straight into a column, at that stage. The board shows the total value and expected revenue of the deals still open, each column shows its own, and the figures change as soon as a card moves.

Every table has a search box, columns you can sort by clicking their headings, a way to add a new record, and edit and delete on each row. That's how we add a new deal, a new lead or a new customer. Before deleting a record, Accountable asks for confirmation and explains what will happen to any linked records. If an organization has linked contacts or deals, Accountable blocks deletion and explains that those records must be reassigned or removed first.

From any contact or deal you can log an activity (a note, call or email) and give it a follow-up date. A follow-up shows on the dashboard as a task until it's marked done. Activities can be edited and deleted too. When a deal moves to another stage, including Won or Lost, an entry such as "Moved from Proposal to Negotiation" appears in its timeline and in the dashboard's recent activity by itself.

### Four kinds of record

- **Organization**: a company we do business with. Name, website, industry and notes. An organization has many contacts and many deals.
- **Contact**: a person we deal with. Name, email, phone, job title, the organization they belong to, and a status (lead, qualified or customer). A lead is a contact with the lead status, so there's no separate list of leads.
- **Deal**: a potential sale. Name, the organization and the main contact it is with, its stage (New, Qualified, Proposal, Negotiation, Won or Lost), its value in US dollars, its probability of close, and its expected or actual close date. Each stage has a usual probability of close, and a deal takes its new stage's probability when it moves; a probability set by hand is kept until the stage changes.
- **Activity**: something that happened, or needs to happen, with a contact or deal. Type (note, call or email), the contact or deal it relates to, a description and when it happened, and optionally a follow-up date and whether it's done.

### Sample data

Accountable comes with realistic sample data, so every screen looks alive the first time it starts: organizations across several industries, contacts at every status, deals at every stage (including deals won and lost over the past months, deals expected to close in the months ahead and a few running late), and activities with some follow-ups due soon and some overdue.

### Look and feel

The look follows Accountable's brand guidelines, which take priority over any general design guidance. The MVP is light mode, designed for a laptop or desktop screen.

## Affected users and systems

- The first user is a salesperson at a small business who currently tracks sales and customer details in Excel. They'll enter the records they want to carry over by hand and use Accountable on their own computer every day.
- The MVP runs independently of Excel and other systems.

## Constraints

- The technology in `docs/TECH_STACK.md`.
- On Mac, Linux and Windows, a non-technical user runs one documented command from the unpacked Accountable package to set up and start the app. A supported browser is required. First launch and everyday use work offline without separately installing developer tools.
- Every change is kept: it's still there after a browser refresh, and every time the app starts it shows every change made before.
- One documented command resets the data to the sample data, to start again from scratch.
- Not in the MVP: sign-in, user accounts or several users; a dark mode or a layout for phones; AI features; email, calendar or phone integrations; currencies other than US dollars; reports beyond the dashboard; tags or custom fields; changing the pipeline stages; importing or exporting data.

## Success criteria

1. With the unpacked Accountable package and a supported browser, someone non-technical can run the one documented launch command offline on a computer without developer tools. It sets up the app and opens the dashboard, with sample data on every screen.
2. Organizations, contacts (leads, qualified contacts and customers) and deals can each be added, found by searching, sorted, edited and deleted from their tables, and every change is still there after a refresh and after a restart. Deleting asks first. Trying to delete an organization with linked contacts or deals is blocked with an explanation. The reset command brings back the sample data.
3. Contacts can be filtered by status, and each record's page shows the records it's linked to.
4. Dragging a deal to another column on the pipeline changes its stage and its probability of close, and the deals list shows both. A card dropped anywhere in a column, including higher or lower in its own column, stays there after a refresh. The board's and the columns' totals and expected revenue change as soon as the card moves. A deal added in a column starts at that stage, and late deals stand out.
5. An activity or follow-up logged on a contact or deal appears in its timeline, newest first, and so does an entry for each change of stage. Follow-ups show on the dashboard as upcoming or overdue until they're marked done.
6. From the dashboard alone, a salesperson can identify overdue follow-ups and late open deals and open their related records. They can also see upcoming follow-ups, recent activity, the value of the open pipeline and its expected revenue. The figures match the records. Marking a deal won updates the sales figures, and logging or completing a follow-up updates the task list.
7. Every screen is sharp, modern and professional, and follows the brand. The dashboard is visually stunning, with a line chart, a bar chart and a visual of the pipeline.
8. Before calling the MVP done, someone completes a sales workflow in a real browser. They start on the dashboard, identify an overdue follow-up, open the related record and read its history, log an update, mark the follow-up done, and move a deal to its next stage. After restarting the app, they can pick up where they left off. They also exercise every section and action above, check each screen by eye, and verify that the browser console shows no errors. The automated tests pass as well.
9. During a normal workday, a small-business salesperson who usually tracks sales in Excel keeps a representative set of their active sales records up to date in Accountable. At the end of the day, they start on the dashboard and use Accountable alone to give a sales update. They can say which companies and contacts they're working with, which deals are open and where they stand, what happened most recently with a given customer, and who needs a follow-up next. Their answers match the starting records and the sales activity from that day.

## Later deployment

Deploy Accountable centrally so everyone on the sales team can access the same current data from their own computers. Sign-in, multi-user access and a record of who did what will be defined in a later intent.
