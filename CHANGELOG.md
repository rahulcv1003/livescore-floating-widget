# Changelog

## v1.1.4 - 2026-12-23

### Product
- Refined score hierarchy, typography and control size.
- Added safe previous-innings context for exactly two distinct, parseable team innings.
- Replaced nonnumeric score placeholders with meaningful status text.
- Distinguished live, paused and stale states; improved focus visibility.
- Published the [interactive project showcase](https://rahulcv1003.github.io/livescore-floating-widget/) and an opt-in illustrated walkthrough with fictional scores.

### Engineering
- Added regression coverage for the compact score and nonnumeric states (25 automated extension tests).
- Added a separate showcase smoke check.
- CI validates both builds without uploading unnecessary build artifacts.
- Both runtime packages contain 16 allowlisted files.

## v1.1.3 - 2026-12-23

- Restored previously verified match snapshots with their original timestamps during rapid switching.
- Guarded match discovery and cleaned older generic match navigation entries from cached state.
- Fixed compact and expanded sizing when scrollbars reduce the usable viewport.
- Added simulated simultaneous outage, recovery, and backoff validation.

## Earlier development milestones

- Shared Manifest V3 scheduler, match identity and phase validation, persistent state, pinned/automatic selection, and rate guards.
- Shadow DOM widget redesign, toolbar controls, site visibility, preferences, keyboard navigation and offline preview.
- Repository cleanup, allowlisted packaging, parser regression coverage and GitHub Actions.

These are development checkpoints, not Chrome Web Store releases. See [TESTING.md](TESTING.md) for validation evidence and [ROADMAP.md](ROADMAP.md) for remaining gates.
