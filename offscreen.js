import { parseLiveMatches, parseMatchScore } from './src/utils/dom-selectors.js';

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.type === 'FETCH_MATCHES') {
        fetch('https://www.cricbuzz.com/cricket-match/live-scores')
            .then(res => res.text())
            .then(html => {
                const matches = parseLiveMatches(html);
                if (matches.length > 0) {
                    sendResponse({ success: true, matches });
                } else {
                    return fetch('https://www.cricbuzz.com/cricket-match/live-scores/recent-matches')
                        .then(res => res.text())
                        .then(html2 => {
                            const recentMatches = parseLiveMatches(html2).slice(0, 5); // Take top 5
                            sendResponse({ success: true, matches: recentMatches });
                        });
                }
            })
            .catch(err => {
                sendResponse({ success: false, error: err.message });
            });
        return true; // async response
    }

    if (request.type === 'FETCH_SCORE') {
        fetch(request.url)
            .then(res => res.text())
            .then(html => {
                const scoreData = parseMatchScore(html);
                sendResponse({ success: true, data: scoreData });
            })
            .catch(err => {
                sendResponse({ success: false, error: err.message });
            });
        return true; // async response
    }
});
