# LiveScore

**Follow cricket without leaving the page you are on.**

LiveScore is a lightweight Chrome extension that keeps a draggable cricket scoreboard on ordinary web pages. Check the match at a glance, expand for context, and get back to what you were doing.

[Try the interactive showcase](https://rahulcv1003.github.io/livescore-floating-widget/) · [Watch the illustrated walkthrough](https://rahulcv1003.github.io/livescore-floating-widget/media/livescore-walkthrough.gif) · [Release notes](CHANGELOG.md)

![LiveScore illustrated product walkthrough showing a cricket scorecard alongside a work document. Fictional scores.](docs/media/livescore-poster.png)

## What it does

- **Glanceable scores:** compact and expanded views with match status, innings, and player details when the source provides them.
- **Follow the matches you care about:** automatic selection, manual match search, pinned matches, and favorite teams or competitions.
- **Stay in control:** move the widget, switch appearance, hide it per website, snooze it for 30 minutes, or pause score tracking.
- **Reliable updates:** one shared polling scheduler across tabs, last verified scores, visible freshness and stale states, and automatic retry backoff.

The compact view shows previous-innings context only when two distinct team innings can be identified. It does not invent match events or predictions.

## Try it

The [public showcase](https://rahulcv1003.github.io/livescore-floating-widget/) is the easiest way to explore the product. It uses fictional scores and makes no live-provider requests. The extension is currently an unpacked development build, **not a Chrome Web Store release**.

### Install the offline preview

Requirements: Chrome 120+ and Node.js 24.

```sh
git clone https://github.com/rahulcv1003/livescore-floating-widget.git
cd livescore-floating-widget
npm ci
npm run build:preview
```

1. Open `chrome://extensions` and enable Developer mode.
2. Click **Load unpacked** and select the generated `dist/preview` folder (not the repository root).
3. Open or refresh an ordinary HTTP(S) page. The widget displays explicitly labeled sample scores.

For authorized live testing, use `npm run build` and load `dist/extension` instead. Enable only one variant at a time. The live adapter currently reads Cricbuzz HTML and depends on its availability and permitted use; public distribution is not yet validated. See [privacy and permissions](PRIVACY.md).

### Everyday controls

| Action | How |
| --- | --- |
| Expand the score | Click the compact card |
| Choose or follow a match | Open the match picker; select a match |
| Restore automatic selection | Use **Return to Auto** in the widget or toolbar |
| Move or customize | Drag the handle or open widget controls |
| Hide, snooze, pause, or set favorites | Open the extension toolbar popup |
| Toggle visibility | Alt+Shift+C (subject to Chrome shortcut availability) |

## Built with

Vanilla JavaScript, CSS, Chrome Manifest V3, Shadow DOM, browser storage, alarms, and an isolated offscreen document. No account, external backend, or AI service is required.

```mermaid
flowchart LR
  A[Score provider] --> B[Offscreen adapter and parser]
  B --> C[Service worker: normalize, cache, schedule]
  C --> D[Shadow DOM widgets in tabs]
  C --> E[Toolbar popup]
  C <--> F[Chrome local storage]
```

| Path | Responsibility |
| --- | --- |
| `background.js` | Shared scheduler, persistent match state, cache and selection |
| `offscreen.js`, `src/providers/` | Isolated score-provider requests |
| `src/utils/` | DOM parsing, match identity, phase and ranking |
| `content.js`, `popup.*` | Widget and toolbar controls |
| `tests/`, `scripts/` | Automated checks and allowlisted builds |
| `docs/` | Standalone fictional-data showcase and media |

## Validation and project status

**v1.1.4** is the current development checkpoint. The extension suite has 25 automated tests; the showcase has a separate interaction smoke check. Earlier short-duration Chrome checks covered score refresh, match selection and synchronization, keyboard use, and narrow widget layout. Simulated tests cover outage recovery, rate guards and 20-tab deduplication.

```sh
npm ci
npm test
npm run build
npm run build:preview
node scripts/test-showcase.mjs
```

These commands run without contacting the live score source. GitHub Actions runs the same checks and validates both 16-file packages without retaining redundant build artifacts.

- [Testing and validation](TESTING.md) — reproducible checks and limitations
- [Privacy and permissions](PRIVACY.md) — data handling and provider access
- [Changelog](CHANGELOG.md) — version history
- [Roadmap](ROADMAP.md) — milestones and remaining release gates

The public demo is browser-verified; extended live monitoring, an actual outage and the final installed v1.1.4 polish retest remain unverified.
