const fs = require('fs');
fetch('https://www.cricbuzz.com/live-cricket-scores/148962/lhq-vs-hydk-1st-match-pakistan-super-league-2026')
    .then(r => r.text())
    .then(html => {
        fs.writeFileSync('target_preview.html', html);
        console.log('Saved preview match html');
    });
