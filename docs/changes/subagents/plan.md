# Plan

1. Define `reviewer` in the project’s Codex agents directory and follow the severity rules in `docs/REVIEW.md`.
2. Define `ui-check` alongside it and configure Playwright MCP to capture the running app in the ignored `.playwright-mcp/` directory. Set approval for all tools at the server level.
3. Verify the agent configuration, screenshot ignore rule, and repository checks.
