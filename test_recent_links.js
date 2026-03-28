const fs = require('fs');
const jsdom = require('jsdom');
const { JSDOM } = jsdom;
const html = fs.readFileSync('recent_scores.html', 'utf8');
const dom = new JSDOM(html);
const links = dom.window.document.querySelectorAll('a[href^="/live-cricket-scores/"]');
let targetUrl = null;
for(let i=0; i<links.length; i++) {
    let title = links[i].getAttribute('title') || links[i].textContent;
    if (title.includes('South Africa') || title.includes('Warriors')) {
        let url = links[i].href;
        if (!url.startsWith('http')) url = 'https://www.cricbuzz.com' + url;
        console.log('Found match:', title, url);
        targetUrl = url;
        break;
    }
}
if(targetUrl) {
    fetch(targetUrl).then(res => res.text()).then(txt => {
        fs.writeFileSync('target_match.html', txt);
        console.log('Saved target_match.html');
    });
} else {
    // If not found, just grab the first match that is completed
    for(let i=0; i<links.length; i++) {
        let title = links[i].getAttribute('title') || links[i].textContent;
        if (title.includes('won by') || title.includes('Match drawn')) {
            let url = links[i].href;
            if (!url.startsWith('http')) url = 'https://www.cricbuzz.com' + url;
            console.log('Found completed match:', title, url);
            fetch(url).then(res => res.text()).then(txt => {
                fs.writeFileSync('target_match.html', txt);
                console.log('Saved target_match.html');
            });
            break;
        }
    }
}
