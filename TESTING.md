# Testing and validation

## Reproduce locally

Use Node.js 24 and Chrome 120 or newer. Run from the repository root:

```sh
npm ci
npm test
npm run build
npm run build:preview
node scripts/test-showcase.mjs
```

The test suite uses Node's test runner, jsdom, synthetic fixtures and mocked Chrome APIs. It does not contact the live provider. GitHub Actions runs these same checks on pushes and pull requests.

## Automated coverage (v1.1.4)

| Area | Evidence |
| --- | --- |
| State and scheduling | `tests/background.test.js`: single request for 20 simulated tabs, rate limits, stale response rejection, outage/backoff/recovery, pinning, terminal transition and pause |
| Provider and parsing | `tests/match-state.test.js`, `tests/provider.test.js`: match identity, phase detection, duplicate cards, player names, URL/response validation, no cookies or redirects |
| Offline provider | `tests/preview.test.js`: explicitly labeled sample phases, no network calls |
| Interface | `tests/widget.test.js`, `tests/popup.test.js`: compact/expanded state, search, follow, focus, theme, visibility, narrow viewport and failure recovery |
| Public demo | `scripts/test-showcase.mjs`: sample score progression, match filtering and selection, themes, visibility, reset, walkthrough opt-in and accessibility references |

The 25 extension tests passed for the v1.1.4 checkpoint. The separate showcase smoke test passed. Both builds contain 16 allowlisted runtime files; generated files and dependencies are not included in the package.

## Browser evidence

| Scenario | Method / status |
| --- | --- |
| Live score snapshot, subsequent update, real player names | Short authorized Chrome trial, 2026-12-23 |
| Upcoming and completed match selection, cached completed scores with original timestamps | Chrome v1.1.3 |
| Match synchronization and automatic mode across two ordinary websites | Chrome v1.1.3 |
| Compact and expanded fit at 320 x 440 CSS pixels, 305 px usable width | Chrome v1.1.3, scrollbar-aware layout retest |
| Drag/reset, appearance and Escape navigation | Short Chrome trial |
| Responsive standalone demo at desktop and mobile widths, score update and expansion, walkthrough loading | Published showcase, browser verified |
| Simultaneous score/discovery outage and recovery; 20-tab request deduplication | Simulated, not production measurement |

## Manual regression checklist

Load `dist/preview` for a fictional-data test. Do not load both builds simultaneously.

- [ ] Open an ordinary web page, expand and collapse the card, and verify readable score and state.
- [ ] Search matches, select a result, pin it, and return to automatic mode.
- [ ] Drag the widget, reset the position, and check narrow windows and browser zoom.
- [ ] Toggle light/dark/system appearance, site-specific visibility, snooze and restore.
- [ ] Use the keyboard to open and dismiss menus. Test the toolbar and shortcut.
- [ ] Open a second ordinary web page and confirm consistent selection and settings.
- [ ] Verify that paused tracking and stale scores are distinguishable from current updates.

The final installed v1.1.4 polish retest and sustained live-match trial have not been completed. A real provider outage was not induced; no system network settings were changed. Results should not be interpreted as a production uptime or performance guarantee.
