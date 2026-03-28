const fs = require('fs');

async function testFetch() {
    const res = await fetch('https://www.cricbuzz.com/cricket-match/live-scores/recent-matches');
    const html = await res.text();
    fs.writeFileSync('recent_scores.html', html);
    
    const liveRes = await fetch('https://www.cricbuzz.com/cricket-match/live-scores');
    const liveHtml = await liveRes.text();
    fs.writeFileSync('live_scores.html', liveHtml);
}
testFetch().catch(console.error);
