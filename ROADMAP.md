# Milestones

| Milestone | Status | Gate |
|---|---|---|
| M1 - Data reliability | Implemented; offline tests passed | Match ID dedupe, phases, pinned state, 20-tab single polling, old-score rejection |
| M2 - User experience | Implemented; DOM interaction tests passed | Compact/expanded UI, preferences, focus, search, site controls, keyboard and theme |
| M3 - Repository and packaging | Implemented | Offline suite and allowlisted build, CI configuration |
| M4 - Browser and provider validation | Short-duration browser QA and simulated failure recovery passed | Extended tournament pilot deferred; actual outage and distribution rights unverified |
| M5 - Product polish and public showcase | v1.1.4 polish and public showcase published | Fictional demo and opt-in illustrated walkthrough; browser-verified public site; no speculative match events or public live release |

## Short-duration QA (v1.1.3)

- Chrome: two-domain synchronization, completed-match cache and timestamp, automatic selection, and compact/expanded fit at 320 x 440 CSS pixels (305 px usable width).
- Simulation: 20-tab deduplication, transition from a completed match to the next live match, 2- then 4-minute error backoff, preserved verified score, successful recovery and restored 30-second polling.
- Extended usage pilot deferred by request. A real provider outage was not induced; no system network changes were made.

## Release gates

- No active score shown under a different match, no repeated timers, no hidden stale score masquerading as live.
- Verified provider accessibility, rights and permitted request rate; no scraping escalation.
- Actual unpacked Chrome test across ordinary sites; verify resize, drag, snooze, popup, screen zoom and keyboard controls.
- 5-8 representative users can identify match and situation in 3 seconds, pin/hide within two actions. Validate demand before multi-match or event alerts.
- Release package includes only runtime files. Public demo uses synthetic data. No standalone site until the user approves the validated build.

Current alarm interval is 30 seconds for live scores, 2 minutes for discovery/breaks/idle, and 5 minutes when paused (no provider requests), with separate error backoff. Repeated control actions cannot trigger another request to the same match within 10 seconds. The maintainer reports provider permission for these bounds; independent validation and distribution rights remain pending.

