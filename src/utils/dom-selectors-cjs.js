const SELECTORS = {
    MATCH_CARD_LINK: 'a[href^="/live-cricket-scores/"]',
    MATCH_TITLE: '.cb-mtch-crd-hdr', // Often title is in header or the link's title
    SCORE_BOX: '.cb-min-bat-rw',
    TEAM_BATTING: '.cb-hm-scg-bat .cb-hm-scg-tm-nm',
    SCORE_RUNS: '.cb-hm-scg-bat .cb-hm-scg-tm-nm + span',
    OVERS: '.cb-hm-scg-bat .cb-hm-scg-tm-nm + span + span',
    STATUS: '.cb-text-complete, .cb-text-preview, .cb-text-live',
    BATTERS: '.cb-min-bat-rw .cb-font-12', // this might change
    BOWLER: '.cb-min-bowl-rw .cb-font-12'
};

function parseLiveMatches(htmlString) {
    const parser = new DOMParser();
    const doc = parser.parseFromString(htmlString, 'text/html');

    // We can look at the main live scores page layout.
    // Each match is usually in a div card.

    const matches = [];
    // Often Cricbuzz has <a> tags with class 'cb-mtch-crd-hdr' or similar. 
    // Let's grab all links pointing to live scores.
    const matchLinks = doc.querySelectorAll('a[href^="/live-cricket-scores/"]');

    const seenUrls = new Set();

    for (const link of matchLinks) {
        let url = link.getAttribute('href');
        if (!url.startsWith('http')) {
            url = 'https://www.cricbuzz.com' + url;
        }

        // Remove tracking params
        url = url.split('?')[0];

        if (seenUrls.has(url)) continue;

        let title = link.getAttribute('title') || link.innerText.trim();
        // Fallback: if title is empty, maybe the link is wrapping text
        if (!title) title = link.textContent.trim();

        if (title && url.includes('/live-cricket-scores/')) {
            // exclude sub-links like scorecard, full-commentary unless it's the main match url
            if (!url.includes('live-cricket-scorecard') && !url.includes('live-cricket-full-commentary')) {
                seenUrls.add(url);
                matches.push({
                    id: url.split('/')[4],
                    url: url,
                    title: title
                });
            }
        }
    }

    return matches;
}

function parseMatchScore(htmlString) {
    const parser = new DOMParser();
    const doc = parser.parseFromString(htmlString, 'text/html');

    // Let's extract: match status (live, complete), current score string, batters, bowler
    const s = {
        title: '',
        status: '',
        scoreString: '', // e.g., IND 142/3 (16.2)
        batters: '',
        bowler: '',
        isEnded: false
    };

    // Title inside h1
    const h1 = doc.querySelector('h1');
    if (h1) s.title = h1.textContent.trim();

    // Score string: usually inside a div with 'cb-min-bat-rw' 
    const batRow = doc.querySelector('.cb-min-bat-rw');
    if (batRow) {
        // e.g "IND 142-3 (16.2)"
        s.scoreString = batRow.textContent.trim().split('  ')[0]; // Sometimes there's extra info
    } else {
        // Fallback: look for typical score patterns in the header
        const scoreHeaders = doc.querySelectorAll('.cb-font-20.text-bold');
        if (scoreHeaders.length > 0) {
            s.scoreString = scoreHeaders[0].textContent.trim();
        }
    }

    // Status text (e.g., "India won by 10 wickets", or "Day 1: Stumps")
    const statusEl = doc.querySelector('.cb-text-complete, .cb-text-live, .cb-text-preview, .cb-text-inprogress');
    if (statusEl) {
        s.status = statusEl.textContent.trim();
        if (statusEl.classList.contains('cb-text-complete') || s.status.toLowerCase().includes('won by') || s.status.toLowerCase().includes('match drawn') || s.status.toLowerCase().includes('abandoned')) {
            s.isEnded = true;
        }
    }

    // Batters / Bowler (simplified)
    const batterEls = doc.querySelectorAll('.cb-min-bat-rw .cb-text-link');
    if (batterEls.length >= 2) {
        s.batters = Array.from(batterEls).slice(0, 2).map(el => el.textContent.trim()).join(' & ');
    } else if (batRow) {
        // just grab text if links aren't there
        s.batters = batRow.textContent.trim();
    }

    const bowlRow = doc.querySelector('.cb-min-bowl-rw');
    if (bowlRow) {
        const bowlerEl = bowlRow.querySelector('.cb-text-link');
        if (bowlerEl) s.bowler = bowlerEl.textContent.trim();
    }

    // Clean up scoreString if it's too long
    if (s.scoreString && s.scoreString.length > 30) {
        // use regex to find something like "IND 200/4 (20)"
        const match = s.scoreString.match(/[A-Z]+\s+\d+[\/-]\d+(\s+\(\d+\.?\d*\))?/);
        if (match) {
            s.scoreString = match[0];
        }
    }

    return s;
}

module.exports = { parseLiveMatches, parseMatchScore };