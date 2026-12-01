# Improve the harness

Run this at Deploy, after the review fixes and before the merge.

1. Review the findings, the person's corrections, and what the checks caught. For each defect that slipped through, identify the missed condition and look for the same gap in earlier reviews.
2. For a mistake that has happened twice, add or extend an automated check if a tool can catch it. Reuse a regression check from the review fixes if it already runs under `npm run check`. When practical, verify that the check fails for the original defect and passes after the fix. For mistakes that need judgment, add the correction to `AGENTS.md` or `docs/REVIEW.md`, or suggest a change to `docs/STANDARDS.md` for the person to make.
3. Remove anything out of date.
4. Improve this file, so that the next round makes a better change. Keep this as the last step.
