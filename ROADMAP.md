# Milestones

| Milestone | Status | Gate |
|---|---|---|
| M1 — Data reliability | Implemented; offline tests passed | Match ID dedupe, phases, pinned state, 20-tab single polling, old-score rejection |
| M2 — User experience | Implemented; DOM interaction tests passed | Compact/expanded UI, preferences, focus, search, site controls, keyboard and theme |
| M3 — Repository and packaging | Implemented | Offline suite and allowlisted build, CI configuration |
| M4 — Browser and provider validation | Offline preview built; actual browser and provider checks pending | Visual review, permission review, allowed live-source trial, keyboard and responsiveness, tournament pilot |
| M5 — Optional improvements and public showcase | Deferred until M4 | Alerts/recent overs only when event data permits, portfolio standalone page after user testing |

## Release gates

- No active score shown under a different match, no repeated timers, no hidden stale score masquerading as live.
- Verified provider accessibility, rights and permitted request rate; no scraping escalation.
- Actual unpacked Chrome test across ordinary sites; verify resize, drag, snooze, popup, screen zoom and keyboard controls.
- 5–8 representative users can identify match and situation in 3 seconds, pin/hide within two actions. Validate demand before multi-match or event alerts.
- Release package includes only runtime files. Public demo uses synthetic data. No standalone site until the user approves the validated build.

Current interval is 30 seconds for live scores, 2 minutes for breaks, 5 minutes when idle, with error backoff. Actual provider usage must be confirmed before live distribution.

