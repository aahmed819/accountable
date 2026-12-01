# Dark mode implementation plan

## Files that change

| File | Change |
| --- | --- |
| `frontend/index.html` | Restore the saved mode on the document root and apply its page background and browser color scheme before the app module loads. |
| `frontend/src/App.tsx` | Put the theme toggle in the shared sidebar and keep the document theme, accessible state, and browser preference in sync. |
| `frontend/src/styles.css` | Define the remaining palette tokens. Style the toggle for both sidebar layouts and forced-colors mode, and let the sidebar scroll vertically when needed. |
| `frontend/src/dashboard/SalesCharts.tsx` | Use the shared tokens for chart colors, including the axes, plot marks, and data labels. |
| `frontend/src/startup.test.tsx` | Add Vitest coverage for the toggle and in-session behavior. |
| `e2e/dark-mode.spec.ts` | Add browser tests using the existing Playwright fixture and seeded database. |
| `docs/changes/dark-mode/` | Save `dashboard-light.png`, `dashboard-dark.png`, `pipeline-light.png`, and `pipeline-dark.png`. |
| `docs/STATUS.md` | Record implementation and verification when complete. |

## Order of work

1. **Phase 1 — Capture the light baseline and centralize colors.** Capture the seeded Dashboard and Pipeline in light mode at a fixed desktop viewport. Move existing CSS and chart colors into tokens by role, distinguishing surface colors from brand accents and their foregrounds. Keep the current light values and compare the result with the baseline.
2. **Phase 2 — Add the theme preference and toggle.** Read the saved `light` or `dark` choice from `localStorage` during HTML startup and set the root theme before React renders. Start in light mode when the value is missing, invalid, or unreadable. Add a native button with the accessible name “Dark mode” and `aria-pressed` to the shared sidebar. Apply and save the choice on activation, and keep the toggle usable for the current session if writing fails. Use the selected theme for the browser’s native controls. Use built-in browser APIs and the existing React and CSS setup.
3. **Phase 3 — Apply and review the dark palette.** Define the dark values from the [product specification](../../spec.md#visual-design-and-accessibility). Use the darker Cerulean and Raspberry fills behind white text. Review both modes across all five sections, including record detail pages, chart tooltips and labels, dialogs and their backdrops, native form controls, loading and error messages, and pipeline hover and drag states. Verify keyboard focus and toggle access in both sidebar layouts.
4. **Phase 4 — Finish verification and save evidence.** Add the tests in Proof, check the rendered contrast, and compare light mode with the baseline. Capture the four final screenshots at the same desktop viewport using sample data. Run `npm run check` from the repository root and record the result in `docs/STATUS.md`.

## Review fixes

- Let the fixed sidebar scroll vertically when its contents exceed the viewport. Verify that tabbing from Pipeline to Dark mode brings the whole toggle into view at 700 × 320 CSS pixels.
- Use the browser's button text color for the crescent in forced-colors mode and show a border when dark mode is on. Verify the icon and the pressed state in the icon-only sidebar.
- Move the page background token and browser color scheme declarations into the HTML head so the saved theme applies before the app stylesheet loads. Block the app module during a reload and verify that the page already uses the saved background and color scheme.
- Update the product specification and record the full check result in `docs/STATUS.md`.

## Risks

- **Light mode drifts during token extraction.** Preserve existing light token values and use the baseline captures to spot changes beyond the toggle. Separate tokens for different roles when those roles share a light value but need different dark values.
- **The wrong theme appears during startup or after a reload.** Block the app module and verify the initial background and browser color scheme in Playwright. Guard storage reads and writes so a browser privacy setting cannot prevent the app from loading or switching modes.
- **Secondary text or controls become hard to read.** Check actual foreground and background pairs, including chart labels, muted text, badges, validation messages, focus states, and text on tinted or translucent surfaces. Native dialogs and charts need browser verification because their rendered colors are outside Vitest’s scope.

## Proof

- **Unit tests (Vitest).** In `frontend/src/startup.test.tsx`, verify that the toggle starts unpressed on a fresh app render, reflects an initialized dark theme, and updates the active theme and saved preference when used in both directions. Simulate a failed storage write and verify that the toggle still changes the theme for the session.
- **End-to-end tests (Playwright).** In `e2e/dark-mode.spec.ts`, start with a fresh browser context that prefers dark at the device level and confirm the app starts in light mode. Use the keyboard to turn on dark mode, verify the visible palette and pressed state, visit all five sections and a record detail page, and reload to verify dark mode persists. Switch back to light mode and reload again. In a separate test, check that a chart label and tooltip, an open dialog, and a validation message use the dark palette.
- **Contrast and screenshots.** Check rendered dark mode text against WCAG 2.2 AA, including the 4.5:1 minimum for normal text and 3:1 for large text. Compare the final light captures with the baseline and save all four captures in this folder.
- **Repository checks.** `npm run check` passes, including the frontend and backend unit suites and the Playwright suite.

## Harness follow-up

The original checks passed even though the toggle could sit below the viewport or disappear in forced colors, and a saved dark reload could flash white. The review tests reproduced all three failures before the fixes and passed afterward. The earlier pipeline review found the same kind of coverage gap when dropping a deal on a card worked but dropping it in open column space failed. Both changes now exercise the missed conditions in Playwright through `npm run check`. [Review findings](../../STATUS.md#review-findings)
