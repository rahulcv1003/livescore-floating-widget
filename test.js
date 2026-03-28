const jsdom = require('jsdom');
const { JSDOM } = jsdom;
const fs = require('fs');

async function testFetch() {
    console.log('Fetching recent matches');
    const res = await fetch('https://www.cricbuzz.com/cricket-match/live-scores/recent-matches');
    const html = await res.text();
    const dom = new JSDOM(html);
    const document = dom.window.document;
    
    // Quick copy of parseLiveMatches
    const matches = [];
    const matchLinks = document.querySelectorAll('a[href^="/live-cricket-scores/"]');
    for (const link of matchLinks) {
        let url = link.getAttribute('href');
        if (!url.startsWith('http')) url = 'https://www.cricbuzz.com' + url;
        url = url.split('?')[0];
        let title = link.getAttribute('title') || link.textContent.trim();
        if (title && url.includes('/live-cricket-scores/')) {
            if (!url.includes('live-cricket-scorecard') && !url.includes('live-cricket-full-commentary')) {
                matches.push({ id: url.split('/')[4], url: url, title: title });
            }
        }
    }
    
    console.log("Matches:", matches.length);
    if(matches.length > 0) {
        let bestMatch = matches.find(m => m.title.includes('Lahore Qalandars') || m.title.includes('Hyderabad')) || matches[0];
        console.log("Found best match", bestMatch.title);
        
        const scoreRes = await fetch(bestMatch.url);
        const scoreHtml = await scoreRes.text();
        const scoreDom = new JSDOM(scoreHtml);
        const doc = scoreDom.window.document;
        
        const s = { title: '', status: '', scoreString: '', isEnded: false };
        
        const statusEl = doc.querySelector('.cb-text-complete, .cb-text-live, .cb-text-preview, .cb-text-inprogress');
        if (statusEl) {
            s.status = statusEl.textContent.trim();
            if (statusEl.classList.contains('cb-text-complete') || s.status.toLowerCase().includes('won by') || s.status.toLowerCase().includes('match drawn') || s.status.toLowerCase().includes('abandoned')) {
                s.isEnded = true;
            }
        }
        
        const batRow = doc.querySelector('.cb-min-bat-rw');
        if (batRow) {
            s.scoreString = batRow.textContent.trim().split('  ')[0];
        } else {
            const scoreHeaders = doc.querySelectorAll('.cb-font-20.text-bold');
            if (scoreHeaders.length > 0) {
                s.scoreString = scoreHeaders[0].textContent.trim();
            } else if (s.isEnded && s.status) {
                s.scoreString = s.status;
            } else {
                const team1 = doc.querySelector('.cb-hm-scg-bat .cb-hm-scg-tm-nm');
                const team1Score = team1 ? team1.nextElementSibling?.textContent : '';
                if(team1 && team1Score) {
                    s.scoreString = team1.textContent + ' ' + team1Score;
                }
            }
        }
        fs.writeFileSync('out.txt', JSON.stringify({match: bestMatch.title, score: s}, null, 2), 'utf-8');
    }
}
testFetch().catch(console.error);
