const WIDGET_HTML = `
<div id="livescore-widget" class="minimized">
  <div id="drag-handle" aria-label="Drag widget">
    <svg width="12" height="20" viewBox="0 0 12 20" fill="currentColor"><path d="M4 4a2 2 0 11-4 0 2 2 0 014 0zM12 4a2 2 0 11-4 0 2 2 0 014 0zM4 10a2 2 0 11-4 0 2 2 0 014 0zM12 10a2 2 0 11-4 0 2 2 0 014 0zM4 16a2 2 0 11-4 0 2 2 0 014 0zM12 16a2 2 0 11-4 0 2 2 0 014 0z"/></svg>
  </div>

  <div id="view-minimized">
    <div class="mini-pill">
      <span class="pulsing-dot" id="min-pulse"></span>
      <span id="min-phase">Live</span>
    </div>
    <div class="mini-copy">
      <div id="min-title" class="mini-title">Loading match...</div>
      <div id="min-score" class="mini-score">Fetching latest score</div>
    </div>
  </div>

  <div id="view-expanded">
    <div class="hero">
      <div class="hero-top">
        <div class="hero-copy">
          <div id="exp-title" class="title">Match starting soon...</div>
        </div>
        <div class="hero-actions">
          <button id="btn-change-match" class="icon-button" aria-label="Change Match">
            <svg fill="none" viewBox="0 0 24 24" width="18" height="18" stroke="currentColor" stroke-width="1.8">
              <path stroke-linecap="round" stroke-linejoin="round" d="M4 7h11m0 0-3-3m3 3-3 3M20 17H9m0 0 3-3m-3 3 3 3"/>
            </svg>
          </button>
          <button id="btn-minimize" class="icon-button" aria-label="Minimize">
            <svg fill="currentColor" viewBox="0 0 20 20" width="18" height="18"><path fill-rule="evenodd" d="M3 10a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1z" clip-rule="evenodd"></path></svg>
          </button>
        </div>
      </div>

      <div class="hero-score">
        <div class="status-badge">
          <span class="pulsing-dot" id="status-pulse"></span>
          <span id="exp-phase">Live</span>
        </div>
        <div id="exp-score" class="score-large">--/--</div>
        <div id="exp-status" class="status-copy">Waiting for match data...</div>
      </div>
    </div>

    <div class="detail-grid">
      <div class="detail-card">
        <div class="detail-label">Batters</div>
        <div id="exp-batters" class="detail-value">--</div>
      </div>
      <div class="detail-card">
        <div class="detail-label">Bowler</div>
        <div id="exp-bowler" class="detail-value">--</div>
      </div>
    </div>

    <div id="match-dropdown" class="hidden">
      <div class="dropdown-header">Switch live match</div>
      <ul id="match-list"></ul>
    </div>
  </div>
</div>
`;

const WIDGET_CSS = `
  :host {
    all: initial;
    position: fixed;
    bottom: 24px;
    right: 24px;
    z-index: 2147483647;
    font-family: "Segoe UI Variable", Aptos, "Trebuchet MS", sans-serif;
    color-scheme: dark;
  }

  * {
    box-sizing: border-box;
  }

  #livescore-widget {
    --bg-1: rgba(7, 12, 24, 0.96);
    --bg-2: rgba(17, 25, 40, 0.92);
    --border: rgba(148, 163, 184, 0.18);
    --border-strong: rgba(129, 140, 248, 0.28);
    --text-strong: #f8fafc;
    --text: #d5deee;
    --text-muted: #94a3b8;
    --accent: #7dd3fc;
    --accent-strong: #38bdf8;
    --accent-soft: rgba(56, 189, 248, 0.16);
    --success: #34d399;
    --danger: #fb7185;
    position: relative;
    overflow: hidden;
    display: flex;
    flex-direction: column;
    color: var(--text-strong);
    background:
      radial-gradient(circle at top right, rgba(56, 189, 248, 0.18), transparent 34%),
      radial-gradient(circle at bottom left, rgba(16, 185, 129, 0.12), transparent 30%),
      linear-gradient(160deg, var(--bg-1), var(--bg-2));
    border: 1px solid var(--border);
    border-radius: 22px;
    box-shadow: 0 24px 80px rgba(2, 6, 23, 0.55), inset 0 1px 0 rgba(255, 255, 255, 0.04);
    backdrop-filter: blur(18px);
    user-select: none;
    will-change: width, height, transform;
    transition:
      width 0.35s cubic-bezier(0.2, 0.8, 0.2, 1),
      height 0.35s cubic-bezier(0.2, 0.8, 0.2, 1),
      transform 0.2s ease,
      box-shadow 0.2s ease,
      border-color 0.2s ease;
  }

  #livescore-widget:hover {
    transform: translateY(-1px);
    border-color: var(--border-strong);
    box-shadow: 0 28px 96px rgba(2, 6, 23, 0.65), inset 0 1px 0 rgba(255, 255, 255, 0.05);
  }

  #livescore-widget.minimized {
    width: 298px;
    min-height: 72px;
    cursor: pointer;
  }

  #livescore-widget.expanded {
    width: 368px;
    min-height: 292px;
  }

  #drag-handle {
    position: absolute;
    left: 8px;
    top: 50%;
    width: 22px;
    height: 30px;
    transform: translateY(-50%);
    display: flex;
    align-items: center;
    justify-content: center;
    color: rgba(148, 163, 184, 0.7);
    cursor: grab;
    z-index: 3;
  }

  #livescore-widget.expanded #drag-handle {
    top: 16px;
    transform: none;
  }

  #drag-handle:active {
    cursor: grabbing;
    color: #e2e8f0;
  }

  .pulsing-dot {
    width: 8px;
    height: 8px;
    border-radius: 999px;
    background: var(--danger);
    box-shadow: 0 0 0 0 rgba(251, 113, 133, 0.55);
    animation: pulse 1.8s infinite;
    flex-shrink: 0;
  }

  @keyframes pulse {
    0% {
      transform: scale(0.95);
      box-shadow: 0 0 0 0 rgba(251, 113, 133, 0.45);
    }
    70% {
      transform: scale(1);
      box-shadow: 0 0 0 8px rgba(251, 113, 133, 0);
    }
    100% {
      transform: scale(0.95);
      box-shadow: 0 0 0 0 rgba(251, 113, 133, 0);
    }
  }

  #view-minimized {
    display: grid;
    grid-template-columns: auto 1fr;
    align-items: center;
    gap: 10px;
    min-height: 72px;
    padding: 12px 14px 12px 34px;
  }

  #livescore-widget.expanded #view-minimized {
    display: none;
  }

  .mini-pill {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    align-self: center;
    padding: 7px 10px;
    border-radius: 999px;
    background: rgba(15, 23, 42, 0.75);
    border: 1px solid rgba(125, 211, 252, 0.18);
    color: #e2e8f0;
    font-size: 10px;
    font-weight: 700;
    letter-spacing: 0.08em;
    text-transform: uppercase;
  }

  .mini-copy {
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 4px;
    justify-content: center;
  }

  .mini-title {
    color: var(--text-muted);
    font-size: 11px;
    font-weight: 600;
    line-height: 1.2;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .mini-score {
    color: var(--text-strong);
    font-size: 15px;
    font-weight: 800;
    line-height: 1.2;
    letter-spacing: -0.025em;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  #view-expanded {
    display: flex;
    flex-direction: column;
    gap: 14px;
    padding: 16px;
    padding-top: 12px;
  }

  #livescore-widget.minimized #view-expanded {
    display: none;
  }

  .hero {
    position: relative;
    overflow: hidden;
    padding: 16px 16px 18px 24px;
    border-radius: 18px;
    background:
      linear-gradient(180deg, rgba(15, 23, 42, 0.68), rgba(15, 23, 42, 0.42)),
      rgba(15, 23, 42, 0.4);
    border: 1px solid rgba(125, 211, 252, 0.14);
  }

  .hero::after {
    content: "";
    position: absolute;
    inset: auto -20px -30px auto;
    width: 120px;
    height: 120px;
    border-radius: 999px;
    background: radial-gradient(circle, rgba(56, 189, 248, 0.18), transparent 65%);
    pointer-events: none;
  }

  .hero-top {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 12px;
    margin-bottom: 14px;
  }

  .hero-copy {
    min-width: 0;
  }

  .title {
    color: var(--text-strong);
    font-size: 16px;
    font-weight: 700;
    line-height: 1.4;
    letter-spacing: -0.02em;
  }

  .hero-actions {
    display: flex;
    gap: 8px;
  }

  .icon-button {
    width: 34px;
    height: 34px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    border: 1px solid rgba(148, 163, 184, 0.16);
    border-radius: 12px;
    background: rgba(15, 23, 42, 0.7);
    color: #d7e3f4;
    cursor: pointer;
    transition: background 0.2s ease, border-color 0.2s ease, transform 0.2s ease;
  }

  .icon-button:hover {
    background: rgba(30, 41, 59, 0.92);
    border-color: rgba(125, 211, 252, 0.35);
    transform: translateY(-1px);
  }

  .hero-score {
    position: relative;
    z-index: 1;
  }

  .status-badge {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    margin-bottom: 12px;
    padding: 7px 11px;
    border-radius: 999px;
    background: rgba(2, 6, 23, 0.42);
    border: 1px solid rgba(251, 113, 133, 0.22);
    color: #fecdd3;
    font-size: 11px;
    font-weight: 700;
    letter-spacing: 0.08em;
    text-transform: uppercase;
  }

  .score-large {
    margin-bottom: 8px;
    color: var(--text-strong);
    font-size: 28px;
    font-weight: 800;
    line-height: 1.15;
    letter-spacing: -0.04em;
    word-break: break-word;
  }

  .status-copy {
    color: var(--text);
    font-size: 13px;
    line-height: 1.5;
    word-break: break-word;
  }

  .detail-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 10px;
  }

  .detail-card {
    min-height: 84px;
    padding: 13px;
    border-radius: 16px;
    border: 1px solid rgba(148, 163, 184, 0.12);
    background: rgba(15, 23, 42, 0.5);
  }

  .detail-label {
    margin-bottom: 8px;
    color: var(--text-muted);
    font-size: 11px;
    font-weight: 700;
    letter-spacing: 0.08em;
    text-transform: uppercase;
  }

  .detail-value {
    color: var(--text-strong);
    font-size: 14px;
    font-weight: 600;
    line-height: 1.55;
    word-break: break-word;
  }

  #match-dropdown {
    max-height: 188px;
    overflow-y: auto;
    border-radius: 16px;
    background: rgba(8, 15, 29, 0.96);
    border: 1px solid rgba(148, 163, 184, 0.18);
  }

  .hidden {
    display: none !important;
  }

  .dropdown-header {
    position: sticky;
    top: 0;
    padding: 12px 14px;
    background: rgba(8, 15, 29, 0.98);
    border-bottom: 1px solid rgba(148, 163, 184, 0.12);
    color: var(--text-muted);
    font-size: 11px;
    font-weight: 700;
    letter-spacing: 0.08em;
    text-transform: uppercase;
  }

  #match-list {
    list-style: none;
    margin: 0;
    padding: 0;
  }

  #match-list li {
    padding: 12px 14px;
    color: var(--text);
    font-size: 13px;
    line-height: 1.45;
    border-bottom: 1px solid rgba(148, 163, 184, 0.08);
    cursor: pointer;
    transition: background 0.15s ease, color 0.15s ease;
  }

  #match-list li:last-child {
    border-bottom: none;
  }

  #match-list li:hover {
    background: rgba(30, 41, 59, 0.9);
    color: var(--text-strong);
  }

  ::-webkit-scrollbar {
    width: 6px;
  }

  ::-webkit-scrollbar-track {
    background: transparent;
  }

  ::-webkit-scrollbar-thumb {
    background: rgba(148, 163, 184, 0.4);
    border-radius: 999px;
  }
`;

const HOST_ID = 'livescore-ext-host';

function getMountTarget() {
    return document.documentElement || document.body;
}

function applyHostStyles(host) {
    host.style.position = 'fixed';
    host.style.right = '24px';
    host.style.bottom = '24px';
    host.style.left = 'auto';
    host.style.top = 'auto';
    host.style.zIndex = '2147483647';
    host.style.display = 'block';
    host.style.visibility = 'visible';
    host.style.opacity = '1';
    host.style.pointerEvents = 'auto';
    host.style.contain = 'layout style';
}

function ensureHostMounted(host) {
    const mountTarget = getMountTarget();
    if (!mountTarget) return;

    if (host.parentNode !== mountTarget) {
        mountTarget.appendChild(host);
    }

}

function injectWidget() {
    if (document.getElementById(HOST_ID)) return;

    const host = document.createElement('div');
    host.id = HOST_ID;
    applyHostStyles(host);
    ensureHostMounted(host);

    const shadow = host.attachShadow({ mode: 'open' });

    const style = document.createElement('style');
    style.textContent = WIDGET_CSS;
    shadow.appendChild(style);

    const wrapper = document.createElement('div');
    wrapper.innerHTML = WIDGET_HTML;
    // We append the single child since innerHTML created a wrapper implicitly or not
    shadow.appendChild(wrapper.firstElementChild);

    initWidgetLogic(shadow, host);
}

function initWidgetLogic(shadow, host) {
    const ensureVisible = () => {
        ensureHostMounted(host);
    };

    // Keep the widget alive on SPAs and sites that replace body contents.
    const observer = new MutationObserver(() => {
        ensureVisible();
    });
    observer.observe(document.documentElement, { childList: true, subtree: true });

    const watchdog = window.setInterval(() => { if (!host.isConnected) ensureVisible(); }, 1500);

    window.addEventListener('pageshow', ensureVisible);
    window.addEventListener('focus', ensureVisible);
    document.addEventListener('visibilitychange', ensureVisible);

    const widgetInfo = {
        activeMatch: null,
        currentScoreData: null, error: null
    };

    const widget = shadow.getElementById('livescore-widget');
    const dragHandle = shadow.getElementById('drag-handle');
    const minTitle = shadow.getElementById('min-title');
    const minScore = shadow.getElementById('min-score');
    const minPhase = shadow.getElementById('min-phase');
    const minPulse = shadow.getElementById('min-pulse');

    const expTitle = shadow.getElementById('exp-title');
    const expScore = shadow.getElementById('exp-score');
    const expStatus = shadow.getElementById('exp-status');
    const expPhase = shadow.getElementById('exp-phase');
    const expBatters = shadow.getElementById('exp-batters');
    const expBowler = shadow.getElementById('exp-bowler');
    const pulseDot = shadow.getElementById('status-pulse');

    const btnMinimize = shadow.getElementById('btn-minimize');
    const btnChangeMatch = shadow.getElementById('btn-change-match');
    const matchDropdown = shadow.getElementById('match-dropdown');
    const matchList = shadow.getElementById('match-list');

    function getCompactTitle(title) {
        if (!title) return 'Live cricket';
        return title.replace(/\s{2,}/g, ' ').trim();
    }

    function formatScoreText(scoreText) {
        if (!scoreText) return '';

        return scoreText
            .replace(/\b([A-Z]{2,})(\d)/g, '$1 $2')
            .replace(/(\d)\(/g, '$1 (')
            .replace(/\)\s*,/g, '),')
            .replace(/,\s*/g, ', ')
            .replace(/\s{2,}/g, ' ')
            .trim();
    }

    function formatStatusText(statusText) {
        if (!statusText) return '';

        return statusText
            .replace(/\b(\d+)b\b/gi, '$1')
            .replace(/\s{2,}/g, ' ')
            .trim();
    }

    function getMinimizedScore(scoreData) {
        const scoreString = formatScoreText(scoreData?.scoreString?.trim());
        if (!scoreString) return 'Loading...';
        if (scoreData?.isEnded) return scoreString;

        const segments = scoreString
            .split(',')
            .map(segment => segment.trim())
            .filter(Boolean);

        if (segments.length > 1) {
            return segments[segments.length - 1];
        }

        return scoreString;
    }

    function getPhaseLabel(scoreData) {
        if (!scoreData) return 'Loading';
        if (scoreData.phase === 'upcoming') return 'Soon';
        if (scoreData.phase === 'break') return 'Break';
        if (scoreData.phase === 'abandoned') return 'Abandoned';
        if (scoreData.isEnded) return 'Final';
        const status = (scoreData.status || '').toLowerCase();
        if (status.includes('preview') || status.includes('starting')) return 'Soon';
        if (status.includes('stumps')) return 'Stumps';
        if (status.includes('lunch')) return 'Break';
        if (status.includes('tea')) return 'Break';
        return 'Live';
    }

    function setPulseState(scoreData) {
        const shouldPulse = scoreData?.phase === 'live';
        pulseDot.classList.toggle('hidden', !shouldPulse);
        minPulse.classList.toggle('hidden', !shouldPulse);
    }

    // State Sync
    function render() {
        if (!widgetInfo.activeMatch) {
            minTitle.textContent = 'No active match';
            minPhase.textContent = 'Idle';
            minScore.textContent = 'Waiting for a live score';
            expTitle.textContent = 'No Active Matches';
            expPhase.textContent = 'Idle';
            expScore.textContent = '--/--';
            expStatus.textContent = 'The widget will reconnect when a live cricket match is available.';
            expBatters.textContent = '--';
            expBowler.textContent = '--';
            setPulseState({ isEnded: true });
            return;
        }

        const m = widgetInfo.activeMatch;
        const s = widgetInfo.currentScoreData;

        const displayScore = formatScoreText(s?.scoreString) || 'Loading...';
        const miniDisplayScore = getMinimizedScore(s);
        const phaseLabel = widgetInfo.error ? 'Stale' : getPhaseLabel(s);

        minTitle.textContent = getCompactTitle(m.title);
        minPhase.textContent = phaseLabel;
        minScore.textContent = miniDisplayScore;
        expTitle.textContent = m.title;
        expScore.textContent = displayScore;
        expPhase.textContent = phaseLabel;
        expStatus.textContent = [formatStatusText(s?.status), widgetInfo.error ? 'Source unavailable - last known score' : '', s?.fetchedAt ? 'Synced ' + new Date(s.fetchedAt).toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'}) : ''].filter(Boolean).join(' � ') || 'Waiting for verified score data.';
        expBatters.textContent = s?.batters || 'Waiting for batting details';
        expBowler.textContent = s?.bowler || 'Waiting for bowling details';
        setPulseState(widgetInfo.error ? null : s);
    }

    // Connect to Background
    chrome.runtime.sendMessage({ type: 'GET_STATE' }, (response) => {
        if (response) {
            widgetInfo.activeMatch = response.activeMatch;
            widgetInfo.currentScoreData = response.currentScoreData;
            widgetInfo.error = response.error;
            render();
        }
    });

    chrome.runtime.onMessage.addListener((msg) => {
        if (msg.type === 'SCORE_UPDATE' || msg.type === 'NO_MATCHES') {
            widgetInfo.activeMatch = msg.activeMatch;
            widgetInfo.currentScoreData = msg.currentScoreData;
            widgetInfo.error = msg.error;
            render();
        }
    });

    // Expand / Minimize
    widget.addEventListener('click', (e) => {
        if (widget.classList.contains('minimized') && !e.target.closest('#drag-handle')) {
            widget.classList.remove('minimized');
            widget.classList.add('expanded');
        }
    });

    btnMinimize.addEventListener('click', (e) => {
        e.stopPropagation();
        widget.classList.remove('expanded');
        widget.classList.add('minimized');
        matchDropdown.classList.add('hidden');
    });

    // Change Match Dropdown
    btnChangeMatch.addEventListener('click', (e) => {
        e.stopPropagation();
        matchDropdown.classList.toggle('hidden');
        if (!matchDropdown.classList.contains('hidden')) {
            matchList.innerHTML = '<li>Loading...</li>';
            chrome.runtime.sendMessage({ type: 'GET_ALL_LIVE_MATCHES' }, (res) => {
                if (res && res.matches && res.matches.length > 0) {
                    matchList.innerHTML = '';
                    res.matches.forEach(match => {
                        const li = document.createElement('li');
                        li.textContent = match.title;
                        li.onclick = (ev) => {
                            ev.stopPropagation();
                            minScore.textContent = 'Switching...';
                            matchDropdown.classList.add('hidden');
                            chrome.runtime.sendMessage({ type: 'CHANGE_MATCH', match });
                        };
                        matchList.appendChild(li);
                    });
                } else {
                    matchList.innerHTML = '<li>No other matches found</li>';
                }
            });
        }
    });

    // Dragging Logic
    let isDragging = false;
    let startX, startY, initialX, initialY;

    // Load saved position
    chrome.storage.local.get(['widgetPos'], (result) => {
        ensureVisible();
        if (result.widgetPos) {
            host.style.left = result.widgetPos.left;
            host.style.top = result.widgetPos.top;
            host.style.right = 'auto'; // override default right:20px
            host.style.bottom = 'auto';
        }
    });

    dragHandle.addEventListener('mousedown', (e) => {
        isDragging = true;
        startX = e.clientX;
        startY = e.clientY;
        const rect = host.getBoundingClientRect();
        initialX = rect.left;
        initialY = rect.top;
        e.preventDefault(); // prevent selection
    });

    document.addEventListener('mousemove', (e) => {
        if (!isDragging) return;
        const dx = e.clientX - startX;
        const dy = e.clientY - startY;

        let newX = initialX + dx;
        let newY = initialY + dy;

        const maxLeft = window.innerWidth - host.offsetWidth;
        const maxTop = window.innerHeight - host.offsetHeight;

        newX = Math.max(0, Math.min(newX, maxLeft));
        newY = Math.max(0, Math.min(newY, maxTop));

        host.style.right = 'auto';
        host.style.bottom = 'auto';
        host.style.left = `${newX}px`;
        host.style.top = `${newY}px`;
    });

    window.addEventListener('resize', () => {
        if (!host.style.left || !host.style.top) return;
        const currentLeft = parseInt(host.style.left, 10);
        const currentTop = parseInt(host.style.top, 10);
        
        const maxLeft = window.innerWidth - host.offsetWidth;
        const maxTop = window.innerHeight - host.offsetHeight;
        
        const newX = Math.max(0, Math.min(currentLeft, maxLeft));
        const newY = Math.max(0, Math.min(currentTop, maxTop));
        
        host.style.left = `${newX}px`;
        host.style.top = `${newY}px`;
        
        chrome.storage.local.set({
            widgetPos: {
                left: host.style.left,
                top: host.style.top
            }
        });
    });

    document.addEventListener('mouseup', () => {
        if (isDragging) {
            isDragging = false;
            chrome.storage.local.set({
                widgetPos: {
                    left: host.style.left,
                    top: host.style.top
                }
            });
        }
    });

    window.addEventListener('unload', () => {
        observer.disconnect();
        window.clearInterval(watchdog);
    });
}

// Inject on load
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', injectWidget);
} else {
    injectWidget();
}




