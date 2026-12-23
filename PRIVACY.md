# Privacy and permissions

This document describes the current LiveScore development build (v1.1.4), not a Chrome Web Store privacy-policy submission.

## Data handling

LiveScore does not require an account, server-side database or analytics service. Match state, recent verified score cache, preferences, hidden-site hostnames and widget position are stored locally using Chrome extension storage. The toolbar reads the current tab's hostname to apply per-site visibility preferences. Browsing content and history are not sent to a backend.

The extension injects its isolated widget on ordinary HTTP(S) pages. Chrome internal pages and other restricted surfaces are not supported. Visibility preferences can exclude websites or hide the widget entirely. Pause score tracking to stop new scheduled provider requests; an already in-flight request may finish.

## Chrome permissions

| Permission | Purpose |
| --- | --- |
| `storage` | Store local scores, preferences and widget state |
| `offscreen` | Parse score-source HTML in an isolated document |
| `alarms` | Schedule shared, adaptive updates |
| `activeTab` | Apply controls to the current website when the toolbar is used |
| Cricbuzz host permission (live build only) | Read match list and score pages |
| HTTP(S) content-script matches | Display the floating widget on ordinary web pages |

## Live provider access

The live build currently uses an HTML adapter for Cricbuzz, rather than a licensed API. Requests are limited to expected provider URLs; cookies are omitted, redirects are rejected, and requests time out after 12 seconds. The default score alarm is 30 seconds for live matches; the tracker enforces a minimum of 10 seconds between requests for the same match. Discovery is limited to every two minutes, with backoff on errors. Paused tracking makes no new scheduled requests.

The maintainer reports permission for the 10-second score floor and two-minute discovery interval; this has not been independently verified. Public live-data distribution rights and actual provider outage behavior remain open release gates. HTML changes can break the adapter.

The offline preview has no score-provider host permission. It uses fictional sample scores without provider requests. The public showcase is a separate static demonstration using fictional data only.

## Removing local data

Remove the extension via Chrome's extension manager if you no longer want it installed. Removing it is intended to remove its local extension storage. You can also hide or snooze the widget without uninstalling.

For a reproducible privacy-related check, see [TESTING.md](TESTING.md).
