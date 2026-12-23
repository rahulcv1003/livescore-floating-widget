export const SELECTORS = {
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

import { canonicalMatch, phaseOf, isFinished, parseInnings } from './match-state.js';

export function parseLiveMatches(htmlString) {
    const doc = new DOMParser().parseFromString(htmlString, 'text/html');
    const matches = new Map();
    for (const link of doc.querySelectorAll('a[href^="/live-cricket-scores/"]')) {
        const identity=canonicalMatch(link.getAttribute('href'));
        if(!identity) continue;
        const title=(link.getAttribute('title')||link.textContent||'').trim();
        if(!title) continue;
        const cardStatus=link.querySelector('.text-cbTxtLive,.text-cbLive,.text-cbPreview,.text-cbTextLink');
        const status=cardStatus?.textContent.trim() || title.split(' - ').at(-1);
        const phase=phaseOf(status,{live:!!link.querySelector('.cbPlusLiveTag,.text-cbTxtLive,.text-cbLive'),preview:!!link.querySelector('.text-cbPreview')});
        const previous=matches.get(identity.id);
        const priority={unknown:0,upcoming:1,live:2,break:3,final:4,abandoned:4};
        if(!previous || priority[phase]>priority[previous.phase]) matches.set(identity.id,{...identity,title:title.split(' - ')[0].trim(),status,phase});
    }
    return [...matches.values()];
}
export function parseMatchScore(htmlString) {
    const parser = new DOMParser();
    const doc = parser.parseFromString(htmlString, 'text/html');

    const s = {
        title: '',
        status: '',
        scoreString: '', 
        batters: '',
        bowler: '',
        isEnded: false
    };

    // Title inside h1
    const h1 = doc.querySelector('h1');
    if (h1) s.title = h1.textContent.trim();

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

    // Check layout
    const mcomplete = doc.querySelector('#sticky-mcomplete');
    if (mcomplete) {
        const scoreRows = mcomplete.querySelectorAll('.text-lg.font-bold > .flex.flex-row');
        if (scoreRows.length >= 2) {
            let team1Name = scoreRows[0].querySelector('.mr-2')?.textContent.trim() || '';
            let team1Score = scoreRows[0].lastElementChild?.textContent.trim() || '';
            let team2Name = scoreRows[1].querySelector('.mr-2')?.textContent.trim() || '';
            let team2Score = scoreRows[1].lastElementChild?.textContent.trim() || '';
            s.scoreString = `${team1Name} ${team1Score}, ${team2Name} ${team2Score}`;
        }
    } else {
        // Live layout
        const brandingContainer = doc.querySelector('#miniscore-branding-container');
        if (brandingContainer) {
            const teamBlocks = brandingContainer.querySelectorAll('.flex.flex-row.justify-between.items-end');
            
            if (teamBlocks.length >= 2) {
                const bowlBlock = teamBlocks[0].querySelector('.mr-2')?.parentElement;
                if (bowlBlock) {
                    let bowlTeam = bowlBlock.querySelector('.mr-2')?.textContent.trim() || '';
                    let fullText = bowlBlock.textContent.trim();
                    if(fullText.includes(bowlTeam)) {
                        s.scoreString += fullText + ', ';
                    }
                }
                
                const batBlock = teamBlocks[1].querySelector('.mr-2')?.parentElement;
                if (batBlock) {
                    let batTeam = batBlock.querySelector('.mr-2')?.textContent.trim() || '';
                    let batScoreParent = batBlock.querySelector('.mr-2').nextElementSibling;
                    if(batScoreParent) {
                        s.scoreString += batTeam + ' ' + batScoreParent.textContent.trim();
                    }
                }
            } else if (teamBlocks.length === 1) {
                const batBlock = teamBlocks[0].querySelector('.mr-2')?.parentElement;
                if (batBlock) {
                    let batTeam = batBlock.querySelector('.mr-2')?.textContent.trim() || '';
                    let batScoreParent = batBlock.querySelector('.mr-2').nextElementSibling;
                    if (batScoreParent) {
                        s.scoreString += batTeam + ' ' + batScoreParent.textContent.trim();
                    }
                }
            }
        }
        
        // Extract Batsmen and Bowlers from grid
        let b1 = null, b2 = null, bowl = null;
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
                             let name = links[0].textContent.trim();
                             let runs = cols[1].textContent.trim();
                             let balls = cols[2].textContent.trim();
                             let str = `${name} ${runs}(${balls})`;
                             if (!b1) b1 = str;
                             else if (!b2) b2 = str;
                         }
                    } else if (isBowlerGrid) {
                         const cols = Array.from(grid.children);
                         if (cols.length >= 6 && links[0]) {
                             if (!bowl) {
                                 let name = links[0].textContent.trim();
                                 let wkts = cols[4].textContent.trim();
                                 let runs = cols[3].textContent.trim();
                                 let overs = cols[1].textContent.trim();
                                 bowl = `${name} ${wkts}/${runs} (${overs})`;
                             }
                         }
                    }
                }
            });
            
            if (b1 && b2) s.batters = `${b1} & ${b2}`;
            else if (b1) s.batters = b1;
            
            if (bowl) s.bowler = bowl;
        }
    }
    
    if (!s.scoreString && s.status) {
        s.scoreString = s.status;
    }
    
    s.phase = phaseOf(s.status, {live:!!liveStatus,completed:!!mcomplete,preview:!!doc.querySelector('.text-cbPreview')});
    s.isEnded = isFinished(s);
    s.innings = ['live','break','final'].includes(s.phase) ? parseInnings(s.scoreString) : [];
    return s;
}



