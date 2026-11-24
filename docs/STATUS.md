MVP implementation has not started. The [MVP specification](spec.md) defines the requirements, screen and data design, local operation, and acceptance checks.

The spec now calls for a packaged launcher that sets up and starts the app in one command without developer tools. The New, Qualified, and Proposal stages default to 5%, 15%, and 35% close probability.

Three dashboard and pipeline mockups with Playwright screenshots are available in [`docs/mockups/`](mockups/). The concepts are [Briefing](mockups/briefing.html), [Ledger](mockups/ledger.html), and [Stage View](mockups/stage-view.html). Stage View, the preferred concept, shows the sales funnel as centered bars scaled to the deal value at each stage.

The [MVP intent](intent.md) now identifies the first user, defines the dashboard's at-a-glance workflow, and describes the sales workflow to verify in a browser. Centralized team access is planned for a later release.

The MVP uses manual entry for records carried over from Excel, highlights overdue follow-ups and late open deals on the dashboard, and blocks deletion of organizations with linked contacts or deals.

The MVP success criteria include a workday trial to check whether a salesperson can give an accurate sales update using Accountable alone.

The [brand skill](../.agents/skills/brand/SKILL.md) now contains Accountable's brand guidelines for all UI work.
