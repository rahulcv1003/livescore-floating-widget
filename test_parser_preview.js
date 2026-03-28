const fs = require('fs');
const jsdom = require('jsdom');
const { JSDOM } = jsdom;
global.DOMParser = new JSDOM().window.DOMParser;

const html = fs.readFileSync('target_preview.html', 'utf8');

function parseTailwindScore(html) {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const s = { status: '', scoreString: '', batTeam: '', bowlTeam: '', batScore: '', bowlOvers: '', bowlerName: '', bowlerFigs: '', crr: '', rrr: '', batsman1Name: '', batsman1Runs: '', batsman1Balls: '', batsman2Name: '', batsman2Runs: '', batsman2Balls: '', isEnded: false };
    
    // Status
    const liveStatus = doc.querySelector('.text-cbTxtLive, .text-cbLive');
    const completeStatus = doc.querySelector('.text-cbTextLink');
    if (doc.querySelector('#sticky-mcomplete') && completeStatus) {
        s.status = completeStatus.textContent.trim();
        s.isEnded = true;
    } else if (liveStatus) {
        s.status = liveStatus.textContent.trim();
    } else if (doc.querySelector('.text-cbPreview')) {
        s.status = doc.querySelector('.text-cbPreview').textContent.trim();
    } else if (completeStatus) {
        const prev = doc.querySelector('.text-cbTextLink');
        if (prev) s.status = prev.textContent.trim();
    }
    
    // We already know score string falls back to status
    if (!s.scoreString && s.status) {
        s.scoreString = s.status;
    }
    
    return s;
}

console.log('--- PREVIEW MATCH ---');
console.log(parseTailwindScore(html));
