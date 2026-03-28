const fs = require('fs');
const jsdom = require('jsdom');
const { JSDOM } = jsdom;
const html = fs.readFileSync('test_html.html', 'utf-8');
const dom = new JSDOM(html);
const document = dom.window.document;

const matches = [];
const matchLinks = document.querySelectorAll('a[href^="/live-cricket-scores/"]');
const seenUrls = new Set();
for (const link of matchLinks) {
    let url = link.getAttribute('href');
    if (!url.startsWith('http')) {
        url = 'https://www.cricbuzz.com' + url;
    }
    url = url.split('?')[0];
    if (seenUrls.has(url)) continue;
    let title = link.getAttribute('title') || link.textContent.trim();
    if (title && url.includes('/live-cricket-scores/')) {
        if (!url.includes('live-cricket-scorecard') && !url.includes('live-cricket-full-commentary')) {
            seenUrls.add(url);
            matches.push({ id: url.split('/')[4], url: url, title: title });
        }
    }
}
console.log('Matches:', matches.length);
if (matches.length > 0) console.log(matches[0]);
