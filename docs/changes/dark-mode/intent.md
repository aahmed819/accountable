# Intent: dark mode

## Problem

Accountable only has a light mode, and some people prefer a dark screen.

## Proposed outcome

A dark mode with a toggle on every page, across every section. The toggle stays reachable in short windows and visible in forced-colors mode. The saved mode sets the page background and browser color scheme from startup.

## Constraints

- Light mode stays the default, and the app remembers the choice per browser profile.
- Light mode looks exactly as it does today, apart from the toggle.
- Colors stay in one place, as tokens, with no scattered overrides.
- Text in dark mode meets WCAG 2.2 Level AA contrast requirements.
- Dark mode uses [darker Cerulean and Raspberry fills](../../spec.md#visual-design-and-accessibility) to give white text at least 4.5:1 contrast.
- Charts, dialogs and messages follow the mode too.
- No new dependencies unless the plan makes the case for one.

## Not in this change

- Following the device's own dark mode setting.
- A layout for phones.

## Success criteria

1. npm run check passes.
2. A new end-to-end test proves that the toggle works and is remembered after a reload.
3. Screenshots of the dashboard and the pipeline in both modes are saved in docs/changes/dark-mode/.
4. Browser tests cover the toggle on a short viewport and in forced-colors mode, and verify the startup palette before the app module loads.
