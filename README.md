# LiveScore Floating Widget

A Chrome extension for following live cricket while browsing. It shows a small, draggable score on the current page. Expand it for more match detail or switch to another live match.

## Install from source

1. On this repository, choose **Code → Download ZIP** and extract it.
2. Open `chrome://extensions`, enable **Developer mode**, and choose **Load unpacked**.
3. Select the extracted folder containing `manifest.json`, then refresh a standard web page.
4. Drag the widget to reposition it. Expand it to see match details or choose another match.

## How it works

- The Manifest V3 service worker ranks available matches and polls for updates.
- An offscreen document fetches and parses Cricbuzz pages.
- A content script renders the widget and remembers local settings.

The extension uses Cricbuzz as its data source. Live scores require an active match and a reachable source. Changes to the source page can affect score updates. The manifest allows the widget to appear across ordinary web pages.
