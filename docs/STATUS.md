MVP implementation has not started. The [MVP specification](spec.md) defines the requirements and design, and the [implementation plan](plan.md) sets out the files, phases, risks, and tests.

The plan now includes the detailed build and verification checks from the spec review, including the launcher fallback, follow-up state, pipeline rules, sales calculations, and accessibility.

The file layout in the plan now distinguishes packaging and startup from the application and names the sales rules shared across screens.

The spec now calls for a packaged launcher that sets up and starts the app in one command without developer tools. The New, Qualified, and Proposal stages default to 5%, 15%, and 35% close probability.

The [chosen design](mockups/chosen-design.html) is Stage View. Its sales funnel uses centered bars scaled to the value of deals that entered each stage. Playwright screenshots show the [dashboard](mockups/chosen-design-dashboard.png) and [pipeline](mockups/chosen-design-pipeline.png). The [Briefing](mockups/briefing.html) and [Ledger](mockups/ledger.html) concepts are also available.

The [MVP intent](intent.md) now identifies the first user, defines the dashboard's at-a-glance workflow, and describes the sales workflow to verify in a browser. Centralized team access is planned for a later release.

The MVP uses manual entry for records carried over from Excel, highlights overdue follow-ups and late open deals on the dashboard, and blocks deletion of organizations with linked contacts or deals.

The MVP success criteria include a workday trial to check whether a salesperson can give an accurate sales update using Accountable alone.

The [brand skill](../.agents/skills/brand/SKILL.md) now contains Accountable's brand guidelines for all UI work.
