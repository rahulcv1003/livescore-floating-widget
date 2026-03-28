const fs = require('fs');
const jsdom = require('jsdom');
const { JSDOM } = jsdom;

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
    }
    
    // Check if it's the Complete Match layout
    const mcomplete = doc.querySelector('#sticky-mcomplete');
    if (mcomplete) {
        // Extract teams and scores
        const scoreRows = mcomplete.querySelectorAll('.text-lg.font-bold > .flex.flex-row');
        if (scoreRows.length >= 2) {
            let team1Name = scoreRows[0].querySelector('.mr-2')?.textContent.trim() || '';
            let team1Score = scoreRows[0].lastElementChild?.textContent.trim() || '';
            let team2Name = scoreRows[1].querySelector('.mr-2')?.textContent.trim() || '';
            let team2Score = scoreRows[1].lastElementChild?.textContent.trim() || '';
            
            s.bowlTeam = team1Name; 
            s.batTeam = team2Name; 
            s.batScore = team2Score;
            s.scoreString = `${team1Name} ${team1Score}, ${team2Name} ${team2Score}`;
        }
    } else {
        // Live match layout
        const brandingContainer = doc.querySelector('#miniscore-branding-container');
        if (brandingContainer) {
            const teamBlocks = brandingContainer.querySelectorAll('.flex.flex-row.justify-between.items-end');
            
            if (teamBlocks.length >= 2) {
                // teamBlocks[0] gives the completed inning (Bowling team)
                const bowlBlock = teamBlocks[0].querySelector('.mr-2')?.parentElement;
                if (bowlBlock) {
                    s.bowlTeam = bowlBlock.querySelector('.mr-2')?.textContent.trim() || '';
                    s.bowlOvers = bowlBlock.lastElementChild?.textContent.trim().replace(/[()]/g, '') || '';
                    let fullText = bowlBlock.textContent.trim();
                    if(fullText.includes(s.bowlTeam)) {
                        s.scoreString += fullText + ', ';
                    }
                }
                
                // teamBlocks[1] gives the active inning (Batting team)
                const batBlock = teamBlocks[1].querySelector('.mr-2')?.parentElement;
                if (batBlock) {
                    s.batTeam = batBlock.querySelector('.mr-2')?.textContent.trim() || '';
                    let batScoreParent = batBlock.querySelector('.mr-2').nextElementSibling;
                    if(batScoreParent) {
                        s.batScore = batScoreParent.textContent.trim();
                        s.scoreString += s.batTeam + ' ' + s.batScore;
                        
                        const statBlock = teamBlocks[1];
                        if(statBlock.textContent.includes('CRR:')) {
                            const crrSpan = Array.from(statBlock.querySelectorAll('span')).find(el => el.textContent.includes('CRR:'));
                            if (crrSpan && crrSpan.nextElementSibling) s.crr = crrSpan.nextElementSibling.textContent.trim();
                        }
                        if(statBlock.textContent.includes('REQ:')) {
                            const reqSpan = Array.from(statBlock.querySelectorAll('span')).find(el => el.textContent.includes('REQ:'));
                            if (reqSpan && reqSpan.nextElementSibling) s.rrr = reqSpan.nextElementSibling.textContent.trim();
                        }
                    }
                }
            } else if (teamBlocks.length === 1) {
                const batBlock = teamBlocks[0].querySelector('.mr-2')?.parentElement;
                if (batBlock) {
                    s.batTeam = batBlock.querySelector('.mr-2')?.textContent.trim() || '';
                    let batScoreParent = batBlock.querySelector('.mr-2').nextElementSibling;
                    if (batScoreParent) {
                        s.batScore = batScoreParent.textContent.trim();
                        s.scoreString += s.batTeam + ' ' + s.batScore;
                    }
                }
            }
        }
        
        // Extract Batsmen and Bowlers from the grid
        const grids = doc.querySelectorAll('.scorecard-bat-grid');
        if (grids.length > 0) {
            grids.forEach(grid => {
                const links = grid.querySelectorAll('a[href*="/profiles/"]');
                if (links.length > 0) {
                    const parentText = grid.parentElement?.textContent?.trim() || '';
                    const isBatterGrid = parentText.startsWith('Batter');
                    const isBowlerGrid = parentText.startsWith('Bowler');
                    
                    if (isBatterGrid) {
                         const cols = Array.from(grid.children);
                         if (cols.length >= 6 && links[0]) {
                             if (!s.batsman1Name) {
                                s.batsman1Name = links[0].textContent.trim();
                                s.batsman1Runs = cols[1].textContent.trim();
                                s.batsman1Balls = cols[2].textContent.trim();
                             } else if (!s.batsman2Name) {
                                s.batsman2Name = links[0].textContent.trim();
                                s.batsman2Runs = cols[1].textContent.trim();
                                s.batsman2Balls = cols[2].textContent.trim();
                             }
                         }
                    } else if (isBowlerGrid) {
                         const cols = Array.from(grid.children);
                         if (cols.length >= 6 && links[0]) {
                             if (!s.bowlerName) {
                                 s.bowlerName = links[0].textContent.trim();
                                 s.bowlerFigs = `${cols[4].textContent.trim()}/${cols[3].textContent.trim()} (${cols[1].textContent.trim()})`;
                             }
                         }
                    }
                }
            });
        }
    }
    
    // Clean up scoreString if missing
    if (!s.scoreString && s.status) {
        s.scoreString = s.status;
    }
    
    return s;
}

global.DOMParser = new JSDOM().window.DOMParser;
const liveHtml = fs.readFileSync('target_live_match.html', 'utf8');
console.log('--- LIVE MATCH ---');
console.log(parseTailwindScore(liveHtml));
