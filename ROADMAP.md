# Roadmap

## Delivered

| Milestone | Status |
| --- | --- |
| M1 - Data reliability | Implemented; offline regression checks passed |
| M2 - Widget interaction and accessibility | Implemented; DOM tests and short Chrome QA |
| M3 - Repository and packaging | Clean source tree, allowlisted builds, continuous integration |
| M4 - Short-duration validation | Chrome v1.1.3 checks and simulated failure recovery passed |
| M5 - Product polish and standalone showcase | v1.1.4 implemented and tested; [public showcase](https://rahulcv1003.github.io/livescore-floating-widget/) published and browser-verified |

## Remaining release gates

The portfolio showcase is live; the extension remains an unpacked development build.

- Retest v1.1.4 in installed Chrome, including browser zoom, toolbar, keyboard shortcuts, drag and visibility controls.
- Confirm live provider access, request permissions and distribution rights independently before a wider release.
- Verify sustained monitoring and recovery during a real provider outage when practical. Extended usage was deferred by the maintainer.
- Test with representative cricket fans. Measure whether they can identify the current situation quickly and pin or hide the widget with minimal effort.
- Review public distribution packaging and applicable Chrome Web Store requirements before submitting.

## Product decisions

Prioritize glanceability: avoid speculative score events, predictions, or inferred ball-by-ball history unless reliable source data supports them. Maintain fictional scores in the portfolio demo; do not use it as a live-provider proxy.

Potential later enhancements should follow actual user feedback, rather than adding features that make the compact widget harder to scan.

See [TESTING.md](TESTING.md) for detailed QA evidence and [CHANGELOG.md](CHANGELOG.md) for delivered version history.
