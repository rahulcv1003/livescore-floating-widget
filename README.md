# LiveScore - Cricket at a glance

A lightweight Chrome extension for following cricket while working or browsing, without repeatedly opening a score website. No account, backend or AI required.

## Features

- Compact, draggable score with an expanded match view, context and player details. The compact layout includes a subdued previous-innings score only for two distinct, unambiguous team innings.
- Automatic live-match selection or explicitly followed match; favorite teams and competitions.
- Searchable match browser, grouped by live, upcoming and result.
- Light, dark and system appearance; site exclusions, snooze, pause and auto-hide.
- Toolbar visibility controls and Alt+Shift+C shortcut.
- Persistent state, separate discovery and score error handling, freshness labels, and a single adaptive polling scheduler.

## Development and offline validation

Requires Chrome 120+ and Node.js 24.

```sh
npm ci
npm test
npm run build
```

The allowlisted runtime build is created under `dist/extension` (no development dependencies, captured HTML or debugging output). Tests use synthetic DOM fixtures, mocked browser APIs and simulated polling. No live source is contacted by the tests.

To try without live-provider network requests, run `npm run build:preview` to produce `dist/preview`. This build displays explicitly labeled fictional sample scores, has no score-provider host permission, and does not perform live requests. Load the preview folder instead of the live build to test controls.

For authorized local testing, enable Developer mode in `chrome://extensions`, then Load unpacked and select `dist/extension`. Do not enable the preview and live build at the same time. The current source adapter depends on Cricbuzz HTML and may stop working if its layout changes. It never sends cookies or follows redirected responses. The project maintainer reports authorization for 10-second score requests and two-minute discovery; this is not independently verified. The default live-score alarm uses Chrome's reliable 30-second minimum and request guards enforce the per-match floor. Public distribution requires separate confirmation of the applicable permissions.

## Architecture

- `background.js`: persistent match state, match selection, one scheduled alarm and generation-safe polling.
- `offscreen.js` / `src/providers/`: isolated fetch and provider adapter.
- `src/utils/`: match parsing, phase/identity and preference ranking.
- `content.js`: isolated Shadow DOM widget and visibility/position preferences.
- `popup.*`: browser toolbar controls.
- `tests/`: parser, scheduler and widget regression coverage.

The extension uses local storage for match state, preferences and position. It does not send browsing content or history to a backend. It injects a widget on ordinary HTTP(S) pages; domain exclusions remain on the device. Source requests are limited to the configured score provider and use no cookies. The active-tab permission is used for local site-specific controls.

## Interactive showcase

[Open the LiveScore showcase](https://rahulcv1003.github.io/livescore-floating-widget/)

The standalone static project page lives in `docs/`. It offers a fictional match demo and an illustrated walkthrough with no live-provider requests. Run `node scripts/test-showcase.mjs` to verify the demo interactions separately from the 25 extension tests.

## Product polish (v1.1.4)

Readable toss, upcoming, unavailable and completed states replace empty score placeholders. Updated type hierarchy, focus outlines and larger controls improve legibility without adding speculative match events. CI validates both builds without uploading redundant artifacts on every push.

## Status

Development checkpoint, not a Chrome Web Store release. Both unpacked variants have been tested in Chrome. A short live trial on 2026-12-23 confirmed a matching score snapshot, subsequent ball updates, selection of upcoming and completed matches, real player names, drag/reset, appearance changes and Escape navigation. Browser QA found a rapid-switch delay and a scrollbar-related narrow-screen clipping issue; regression coverage now verifies cached score restoration, legacy navigation entry cleanup and scrollbar-aware layout sizing. The v1.1.3 Chrome retest confirmed named match discovery, cached completed scores with original timestamps, synchronized match selection and automatic mode on two domains, and compact/expanded layouts inside a 320 x 440 CSS-pixel viewport (305 px usable width). Mocked tests cover a 20-tab request deduplication scenario, match completion/advance, and simultaneous score/discovery outage with backoff and recovery. The extended live pilot is deferred by request; actual provider outage behavior and distribution rights remain unverified. See [ROADMAP.md](ROADMAP.md).


