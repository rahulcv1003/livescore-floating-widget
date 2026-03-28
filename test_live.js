const fs = require('fs');
const jsdom = require('jsdom');
const { JSDOM } = jsdom;
const html = fs.readFileSync('live_scores.html', 'utf8');
const dom = new JSDOM(html);
const links = dom.window.document.querySelectorAll('a[href^="/live-cricket-scores/"]');
let targetUrl = null;
for(let i=0; i<links.length; i++) {
    let title = links[i].getAttribute('title') || links[i].textContent;
    if (title.includes('Warriors') || title.includes('Live')) {
        let url = links[i].href;
        if (!url.startsWith('http')) url = 'https://www.cricbuzz.com' + url;
        console.log('Found live match:', title, url);
        targetUrl = url;
        break;
    }
}
if(targetUrl) {
    fetch(targetUrl).then(res => res.text()).then(txt => {
        fs.writeFileSync('target_live_match.html', txt);
        console.log('Saved target_live_match.html');
    });
} else {
    console.log('No live match found in live_scores.html');
}
