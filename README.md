# LiveScore — Cricket at a glance

A lightweight Chrome extension for following cricket while working or browsing, without repeatedly opening a score website. No account, backend or AI required.

## Features

- Compact, draggable score with an expanded match view, context and player details.
- Automatic live-match selection or explicitly followed match; favorite teams and competitions.
- Searchable match browser, grouped by live, upcoming and result.
- Light, dark and system appearance; site exclusions, snooze, pause and auto-hide.
- Toolbar visibility controls and Alt+Shift+C shortcut.
- Persistent state, source error and freshness labels, and a single adaptive polling scheduler.

## Development and offline validation

Requires Chrome 120+ and Node.js 24.

```sh
npm ci
npm test
npm run build
```

The allowlisted runtime build is created under `dist/extension` (no development dependencies, captured HTML or debugging output). Tests use synthetic DOM fixtures, mocked browser APIs and simulated polling. No live source is contacted by the tests.

To try without live-provider network requests, run `npm run build:preview` to produce `dist/preview`. This build displays explicitly labeled fictional sample scores, has no score-provider host permission, and does not perform live requests. Load the preview folder instead of the live build to test controls.

For local testing, enable Developer mode in `chrome://extensions`, then Load unpacked and select `dist/extension`. Test with a permitted score source; do not distribute as a live-data product until its provider terms and rate limits are confirmed. The current source adapter depends on Cricbuzz HTML and may stop working if its layout changes.

## Architecture

- `background.js`: persistent match state, match selection, one scheduled alarm and generation-safe polling.
- `offscreen.js` / `src/providers/`: isolated fetch and provider adapter.
- `src/utils/`: match parsing, phase/identity and preference ranking.
- `content.js`: isolated Shadow DOM widget and visibility/position preferences.
- `popup.*`: browser toolbar controls.
- `tests/`: parser, scheduler and widget regression coverage.

The extension uses local storage for match state, preferences and position. It does not send browsing content or history to a backend. It injects a widget on ordinary HTTP(S) pages; domain exclusions remain on the device. Source requests are limited to the configured score provider and use no cookies. The active-tab permission is used for local site-specific controls.

## Status

Development checkpoint, not a Chrome Web Store release. Browser-level visual and live-provider validation remain pending. Data usage rights and rate limits must be established before distribution. See [ROADMAP.md](ROADMAP.md).


