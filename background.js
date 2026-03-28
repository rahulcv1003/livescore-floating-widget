import { rankMatches } from './src/utils/ranking.js';

let activeMatch = null;
let currentScoreData = null;
let manualOverride = false;
let pollingInterval = null;

const OFFSCREEN_PATH = 'offscreen.html';

async function setupOffscreen() {
    const existingContexts = await chrome.runtime.getContexts({
        contextTypes: ['OFFSCREEN_DOCUMENT']
    });
    if (existingContexts.length > 0) return;

    await chrome.offscreen.createDocument({
        url: OFFSCREEN_PATH,
        reasons: ['DOM_PARSER'],
        justification: 'To parse HTML responses securely without visible tabs'
    });
}

async function fetchLiveMatches() {
    await setupOffscreen();
    return new Promise((resolve) => {
        chrome.runtime.sendMessage({ type: 'FETCH_MATCHES' }, (response) => {
            if (response && response.success) {
                resolve(response.matches);
            } else {
                resolve([]);
            }
        });
    });
}

async function findAndTrackBestMatch() {
    if (manualOverride && activeMatch) {
        // Do not switch if user manually blocked it, unless match ended.
        // We'll check if match ended in the score poller.
        return;
    }

    const matches = await fetchLiveMatches();
    if (matches.length === 0) {
        activeMatch = null;
        currentScoreData = null;
        broadcastToTabs('NO_MATCHES');
        return;
    }

    const rankedMatches = rankMatches(matches);
    const bestMatch = rankedMatches[0];

    if (!activeMatch || activeMatch.id !== bestMatch.id) {
        activeMatch = bestMatch;
        chrome.storage.local.set({ activeMatch });
        startPollingScore();
    }
}

function startPollingScore() {
    if (pollingInterval) clearInterval(pollingInterval);

    // We poll by repeatedly scheduling a fetch to offscreen.
    // Use an async polling mechanism that works even if service worker sleeps/wakes
    pollScoreTick();
}

async function pollScoreTick() {
    if (!activeMatch) return;

    await setupOffscreen();
    chrome.runtime.sendMessage({ type: 'FETCH_SCORE', url: activeMatch.url }, (response) => {
        if (response && response.success) {
            currentScoreData = response.data;
            chrome.storage.local.set({ currentScoreData });
            broadcastToTabs('SCORE_UPDATE');

            if (currentScoreData.isEnded) {
                manualOverride = false; // match ended, reset override
                // Do not aggressively poll for new matches every 5 seconds.
                // The HEARTBEAT alarm (every 5 mins) will find the next live match.
                return;
            }
        }

        // Schedule next tick in 5 seconds
        // Using setTimeout keeps SW alive while the async sequence flows,
        // but if SW dies, we rely on the alarm to re-awaken us.
        setTimeout(pollScoreTick, 5000);
    });
}

function broadcastToTabs(type) {
    chrome.tabs.query({}, (tabs) => {
        tabs.forEach(tab => {
            chrome.tabs.sendMessage(tab.id, {
                type,
                activeMatch,
                currentScoreData
            }).catch(() => { }); // ignore errors for tabs without content script
        });
    });
}

// Alarms for 5-minute heartbeat to re-rank matches
chrome.alarms.onAlarm.addListener((alarm) => {
    if (alarm.name === 'HEARTBEAT') {
        findAndTrackBestMatch();
        // Also ensure polling is running
        if (activeMatch && !currentScoreData?.isEnded) {
            startPollingScore();
        }
    }
});

// Initialization
chrome.runtime.onInstalled.addListener(() => {
    chrome.alarms.create('HEARTBEAT', { periodInMinutes: 5 });
    findAndTrackBestMatch();
});

chrome.runtime.onStartup.addListener(() => {
    findAndTrackBestMatch();
});

// Listen for content script requests
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.type === 'GET_STATE') {
        sendResponse({ activeMatch, currentScoreData });
        // ensure polling is alive
        if (activeMatch) startPollingScore();
        return true;
    }

    if (request.type === 'CHANGE_MATCH') {
        manualOverride = true;
        activeMatch = request.match;
        chrome.storage.local.set({ activeMatch, manualOverride });
        startPollingScore();
        sendResponse({ success: true });
        return true;
    }

    if (request.type === 'GET_ALL_LIVE_MATCHES') {
        fetchLiveMatches().then(matches => {
            sendResponse({ matches });
        });
        return true; // async
    }
});
