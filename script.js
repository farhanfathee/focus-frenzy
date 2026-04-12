/* =========================================================
   FOCUS FRENZY - Neurodivergent Interactive Game
   DUAL SCREEN SYNCHRONIZED VERSION
   ========================================================= */

// ===== SCREEN MODE =====
const SCREEN_MODE = window.SCREEN_MODE || 'full'; // 'left', 'right', or 'full'
const IS_DUAL_SCREEN = SCREEN_MODE !== 'full';

// ===== BROADCAST CHANNEL FOR SYNC =====
let syncChannel = null;
if (IS_DUAL_SCREEN) {
    syncChannel = new BroadcastChannel('focus-frenzy-sync');
}

// ===== CONFIGURATION =====
const CONFIG = {
    TIMER_DURATION: 120,      // 2 minutes in seconds
    GRID_SIZE: 12,            // Word search grid
    MEMORY_COLS: 5,
    MEMORY_ROWS: 4,
    FLIP_DELAY: 1000,         // ms before wrong cards flip back
    CANVAS_W: IS_DUAL_SCREEN ? 1920 : 3840,
    CANVAS_H: 1080,
};

// ===== WORD LIST =====
const WORD_LIST = ['FOCUS', 'BRAIN', 'TASK', 'ATTENTION', 'THINK', 'MEMORY', 'LEARN', 'SWITCH', 'MIND', 'ENERGY'];

// ===== MEMORY MATCH: 10 pairs (numbers 1-10) =====
const MEMORY_PAIR_COUNT = 10;

// ===== GAME STATE =====
let state = {
    round: 0,
    timeLeft: CONFIG.TIMER_DURATION,
    timerInterval: null,
    started: false,
    leftGame: null,   // 'memory' or 'wordsearch'
    rightGame: null,
    memory: null,
    wordSearch: null,
};

// ===== DOM REFERENCES =====
const DOM = {};

// ===== AUDIO CONTEXT =====
let audioCtx = null;

function getAudioCtx() {
    if (!audioCtx) {
        audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
    return audioCtx;
}

// ===== SOUND EFFECTS =====
function playTone(freq, duration, type = 'sine', vol = 0.15) {
    try {
        const ctx = getAudioCtx();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = type;
        osc.frequency.value = freq;
        gain.gain.value = vol;
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + duration);
    } catch (e) { /* silent fail */ }
}

function playMatchSound() {
    playTone(523, 0.15); // C5
    setTimeout(() => playTone(659, 0.15), 100); // E5
    setTimeout(() => playTone(784, 0.2), 200); // G5
}

function playWrongSound() {
    playTone(200, 0.3, 'triangle', 0.08);
}

function playWordFound() {
    playTone(440, 0.1);
    setTimeout(() => playTone(554, 0.1), 80);
    setTimeout(() => playTone(659, 0.1), 160);
    setTimeout(() => playTone(880, 0.2), 240);
}

function playCompleteSound() {
    [523, 659, 784, 1047].forEach((f, i) => {
        setTimeout(() => playTone(f, 0.3, 'sine', 0.12), i * 150);
    });
}

function playSwitchSound() {
    playTone(440, 0.2, 'square', 0.08);
    setTimeout(() => playTone(660, 0.3, 'square', 0.08), 200);
}

// ===== UTILITY =====
function shuffleArray(arr) {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
}

function scaleToFit() {
    const scaleX = window.innerWidth / CONFIG.CANVAS_W;
    const scaleY = window.innerHeight / CONFIG.CANVAS_H;
    const scale = Math.min(scaleX, scaleY);
    // Use zoom instead of transform to avoid flattening 3D contexts
    // (transform on body breaks backface-visibility for card flips)
    document.body.style.zoom = scale;
}

// ===== DUAL SCREEN SYNC FUNCTIONS =====
function broadcastSync(type, data = {}) {
    if (!syncChannel) return;
    syncChannel.postMessage({ type, data, timestamp: Date.now() });
}

function setupSyncListener() {
    if (!syncChannel) return;

    syncChannel.onmessage = (event) => {
        const { type, data } = event.data;

        switch(type) {
            case 'START_GAME':
                if (!state.started) {
                    startGame(true); // true = triggered by sync
                }
                break;
            case 'TIMER_SYNC':
                if (Math.abs(state.timeLeft - data.timeLeft) > 1) {
                    state.timeLeft = data.timeLeft;
                    updateTimerDisplay();
                }
                break;
            case 'START_ROUND':
                if (state.round !== data.round) {
                    startRound(data.round, true);
                }
                break;
            case 'SWITCH_CONTINUE':
                DOM.overlay.classList.remove('active');
                setTimeout(() => startRound(2), 500);
                break;
            case 'END_REPLAY':
                DOM.overlay.classList.remove('active');
                state.started = false;
                state.round = 0;
                setTimeout(() => startGame(true), 500);
                break;
            case 'SHOW_SWITCH':
                showSwitchOverlay(true);
                break;
            case 'SHOW_END':
                showEndScreen(true);
                break;
        }
    };
}

function hideNonActiveScreen() {
    if (!IS_DUAL_SCREEN) return;

    const leftScreen = document.getElementById('left-screen');
    const rightScreen = document.getElementById('right-screen');
    const divider = document.getElementById('screen-divider');
    const gameContainer = document.getElementById('game-container');

    if (SCREEN_MODE === 'left') {
        rightScreen.style.display = 'none';
        divider.style.display = 'none';
        leftScreen.style.width = '100%';
        gameContainer.style.gridTemplateColumns = '1fr';
        document.body.classList.add('screen-left');
    } else if (SCREEN_MODE === 'right') {
        leftScreen.style.display = 'none';
        divider.style.display = 'none';
        rightScreen.style.width = '100%';
        gameContainer.style.gridTemplateColumns = '1fr';
        document.body.classList.add('screen-right');
    }
}

function addSyncIndicator() {
    if (!IS_DUAL_SCREEN) return;

    const indicator = document.getElementById('sync-indicator');
    if (!indicator) return;

    indicator.style.cssText = `
        position: fixed;
        top: 10px;
        ${SCREEN_MODE === 'left' ? 'left' : 'right'}: 10px;
        background: ${SCREEN_MODE === 'left' ? '#4ECDC4' : '#C080D8'};
        color: white;
        padding: 8px 16px;
        border-radius: 8px;
        font-weight: bold;
        font-size: 14px;
        z-index: 10000;
        box-shadow: 0 4px 12px rgba(0,0,0,0.3);
    `;
    indicator.textContent = SCREEN_MODE === 'left' ? '📺 SCREEN A' : '📺 SCREEN B';
    indicator.style.display = 'block';
}

function customizeStartScreen() {
    if (!IS_DUAL_SCREEN) return;

    // Both screens show identical content (no Team A/B split)
    const startOverlay = document.getElementById('start-overlay');
    startOverlay.style.width = '1920px';

    // Remove team-specific content and show unified content
    const startContent = document.getElementById('start-content');
    const teamInfo = startContent.querySelector('.team-info');

    if (teamInfo) {
        // Replace with unified message (same on both screens)
        teamInfo.innerHTML = `
            <div style="display: flex; gap: 40px; align-items: center; justify-content: center;">
                <div class="team-card" style="border: 2px solid rgba(255, 255, 255, 0.15); background: rgba(255, 255, 255, 0.04); max-width: 500px;">
                    <div class="team-label" style="color: #4FD1C5; font-size: 22px; text-transform: uppercase; letter-spacing: 1px;">Your Task</div>
                    <div class="team-task" style="font-size: 28px; margin: 15px 0; color: #ffffff;">Memory Match</div>
                    <div class="team-desc" style="font-size: 18px; color: rgba(255, 255, 255, 0.6);">Match picture cards with text cards</div>
                </div>
                <div style="font-size: 48px; color: #4FD1C5;">→</div>
                <div class="team-card" style="border: 2px solid rgba(255, 255, 255, 0.15); background: rgba(255, 255, 255, 0.04); max-width: 500px;">
                    <div class="team-label" style="color: #B794D6; font-size: 22px; text-transform: uppercase; letter-spacing: 1px;">Then Switch To</div>
                    <div class="team-task" style="font-size: 28px; margin: 15px 0; color: #ffffff;">Word Search</div>
                    <div class="team-desc" style="font-size: 18px; color: rgba(255, 255, 255, 0.6);">Tap any letter of a hidden word to find it</div>
                </div>
            </div>
        `;
    }
}

// ===== INITIALIZATION =====
window.addEventListener('DOMContentLoaded', () => {
    DOM.startOverlay = document.getElementById('start-overlay');
    DOM.startBtn = document.getElementById('start-btn');
    DOM.timer = document.getElementById('timer');
    DOM.timerProgress = document.getElementById('timer-progress');
    DOM.roundLabel = document.getElementById('round-label');
    DOM.leftInner = document.getElementById('left-inner');
    DOM.rightInner = document.getElementById('right-inner');
    DOM.overlay = document.getElementById('overlay');
    DOM.overlayContent = document.getElementById('overlay-content');
    DOM.confettiCanvas = document.getElementById('confetti-canvas');

    DOM.startBtn.addEventListener('click', () => startGame(false));
    DOM.startBtn.addEventListener('touchend', (e) => { e.preventDefault(); startGame(false); });

    // Dual screen setup
    if (IS_DUAL_SCREEN) {
        setupSyncListener();
        hideNonActiveScreen();
        addSyncIndicator();
        customizeStartScreen();
    }

    scaleToFit();
    window.addEventListener('resize', scaleToFit);
});

// ===== GAME FLOW =====
function startGame(isSync = false) {
    if (state.started) return;
    state.started = true;

    // Broadcast to other screen
    if (!isSync && IS_DUAL_SCREEN) {
        broadcastSync('START_GAME');
    }

    DOM.startOverlay.classList.add('hiding');
    setTimeout(() => DOM.startOverlay.classList.add('hidden'), 800);

    startRound(1, isSync);
}

function startRound(roundNum, isSync = false) {
    state.round = roundNum;
    state.timeLeft = CONFIG.TIMER_DURATION;
    DOM.roundLabel.textContent = `ROUND ${roundNum} OF 2`;

    // Broadcast to other screen
    if (!isSync && IS_DUAL_SCREEN) {
        broadcastSync('START_ROUND', { round: roundNum });
    }

    // Clear screens
    DOM.leftInner.innerHTML = '';
    DOM.rightInner.innerHTML = '';

    if (roundNum === 1) {
        state.leftGame = 'memory';
        state.rightGame = 'wordsearch';
    } else {
        state.leftGame = 'wordsearch';
        state.rightGame = 'memory';
    }

    // Initialize games (only the one this screen needs in dual mode)
    if (IS_DUAL_SCREEN) {
        const myGame = SCREEN_MODE === 'left' ? state.leftGame : state.rightGame;
        const myContainer = SCREEN_MODE === 'left' ? DOM.leftInner : DOM.rightInner;
        const myTheme = SCREEN_MODE === 'left' ? 'teal' : 'purple';

        if (myGame === 'memory') {
            state.memory = initMemoryMatch(myContainer, myTheme);
        } else {
            state.wordSearch = initWordSearch(myContainer, myTheme);
        }
    } else {
        // Full screen mode - initialize both
        if (state.leftGame === 'memory') {
            state.memory = initMemoryMatch(DOM.leftInner, 'teal');
            state.wordSearch = initWordSearch(DOM.rightInner, 'purple');
        } else {
            state.wordSearch = initWordSearch(DOM.leftInner, 'teal');
            state.memory = initMemoryMatch(DOM.rightInner, 'purple');
        }
    }

    updateTimerDisplay();
    startTimer();
}

// ===== TIMER =====
function startTimer() {
    if (state.timerInterval) clearInterval(state.timerInterval);
    state.timerInterval = setInterval(() => {
        state.timeLeft--;
        updateTimerDisplay();

        // Sync timer every 5 seconds in dual screen mode
        if (IS_DUAL_SCREEN && state.timeLeft % 5 === 0) {
            broadcastSync('TIMER_SYNC', { timeLeft: state.timeLeft });
        }

        if (state.timeLeft <= 0) {
            clearInterval(state.timerInterval);
            state.timerInterval = null;
            onTimerEnd();
        }
    }, 1000);
}

function updateTimerDisplay() {
    const min = Math.floor(state.timeLeft / 60);
    const sec = state.timeLeft % 60;
    DOM.timer.textContent = `${min}:${sec.toString().padStart(2, '0')}`;

    const pct = (state.timeLeft / CONFIG.TIMER_DURATION) * 100;
    DOM.timerProgress.style.width = pct + '%';

    if (state.timeLeft <= 15) {
        DOM.timer.classList.add('warning');
    } else {
        DOM.timer.classList.remove('warning');
    }
}

function onTimerEnd() {
    if (state.round === 1) {
        showSwitchOverlay(false);
    } else {
        showEndScreen(false);
    }
}

// ===== SWITCH OVERLAY =====
function showSwitchOverlay(isSync = false) {
    playSwitchSound();

    // Broadcast to other screen
    if (!isSync && IS_DUAL_SCREEN) {
        broadcastSync('SHOW_SWITCH');
    }

    // Different message based on what game this screen currently has
    let taskMessage = '';
    if (IS_DUAL_SCREEN) {
        const myCurrentGame = SCREEN_MODE === 'left' ? state.leftGame : state.rightGame;
        if (myCurrentGame === 'memory') {
            taskMessage = '<p>Now try the <strong>Word Search</strong></p>';
        } else {
            taskMessage = '<p>Now try the <strong>Memory Match</strong></p>';
        }
    } else {
        taskMessage = '<p>Team A: Now try the <strong>Word Search</strong><br>Team B: Now try the <strong>Memory Match</strong></p>';
    }

    DOM.overlayContent.innerHTML = `
        <div class="overlay-mascots">
            <div class="mascot-bounce" style="animation-delay:0s"><svg width="120" height="126" viewBox="0 0 220 230"><use href="#char-teal"/></svg></div>
            <div class="mascot-bounce" style="animation-delay:0.2s"><svg width="132" height="120" viewBox="0 0 240 220"><use href="#char-purple"/></svg></div>
            <div class="mascot-bounce" style="animation-delay:0.4s"><svg width="140" height="124" viewBox="0 0 260 230"><use href="#char-orange"/></svg></div>
        </div>
        <h1>SWITCH TASKS!</h1>
        <p class="overlay-subtitle">Did switching tasks make it harder to focus?</p>
        <p style="font-size: 20px; color: rgba(255,255,255,0.6); max-width: 800px; margin: 20px auto; line-height: 1.6;">
            Executive functioning is about how the brain manages attention and task switching.<br><br>
            For many neurodivergent individuals, frequent switching can make tasks more challenging.
            This is not a limitation — it's simply how some brains process information differently.
        </p>
        ${taskMessage}
        <button class="overlay-btn" id="switch-btn">CONTINUE</button>
    `;
    DOM.overlay.classList.add('active');

    const btn = document.getElementById('switch-btn');
    const handleClick = () => {
        if (IS_DUAL_SCREEN) {
            broadcastSync('SWITCH_CONTINUE');
        }
        DOM.overlay.classList.remove('active');
        setTimeout(() => startRound(2), 500);
    };
    btn.addEventListener('click', handleClick);
    btn.addEventListener('touchend', (e) => {
        e.preventDefault();
        handleClick();
    });
}

// ===== END SCREEN =====
function showEndScreen(isSync = false) {
    if (state.timerInterval) clearInterval(state.timerInterval);
    playCompleteSound();
    launchConfetti();

    // Broadcast to other screen
    if (!isSync && IS_DUAL_SCREEN) {
        broadcastSync('SHOW_END');
    }

    // Show game preview based on current screen's game
    let gamePreview = '';
    if (IS_DUAL_SCREEN) {
        const myCurrentGame = SCREEN_MODE === 'left' ? state.leftGame : state.rightGame;

        if (myCurrentGame === 'memory' && state.memory) {
            // Show memory cards preview
            const previewCards = state.memory.cards.slice(0, 5).map((card, i) => `
                <div class="result-card-preview">
                    <img src="${card.char.img}" style="width: 60px; height: auto;">
                </div>
            `).join('');
            gamePreview = `<div style="display: flex; gap: 10px; justify-content: center; margin-top: 30px;">${previewCards}</div>`;
        } else if (myCurrentGame === 'wordsearch' && state.wordSearch) {
            // Show word search grid preview (smaller version)
            const previewGrid = Array.from({ length: 6 }, (_, r) =>
                Array.from({ length: 6 }, (_, c) =>
                    state.wordSearch.grid[r] && state.wordSearch.grid[r][c] ? state.wordSearch.grid[r][c] : 'A'
                ).join(' ')
            ).join('<br>');
            gamePreview = `<div style="font-size: 12px; font-family: monospace; color: rgba(255,255,255,0.4); margin-top: 30px; line-height: 1.8;">${previewGrid}</div>`;
        }
    }

    DOM.overlayContent.innerHTML = `
        <div class="overlay-mascots">
            <div class="mascot-bounce" style="animation-delay:0s"><svg width="120" height="126" viewBox="0 0 220 230"><use href="#char-teal"/></svg></div>
            <div class="mascot-bounce" style="animation-delay:0.2s"><svg width="132" height="120" viewBox="0 0 240 220"><use href="#char-purple"/></svg></div>
            <div class="mascot-bounce" style="animation-delay:0.4s"><svg width="140" height="124" viewBox="0 0 260 230"><use href="#char-orange"/></svg></div>
        </div>
        <p class="end-question">Did switching tasks make it harder to focus?</p>
        <p class="end-explanation">
            Executive functioning is about how the brain manages attention and task switching.<br><br>
            For many neurodivergent individuals, frequent switching can make tasks more challenging.
            This is not a limitation &mdash; it's simply how some brains process information differently.
        </p>
        <p style="font-size:22px; color:#8080a0; margin-top:20px;">Take a moment to reflect on how the experience felt.</p>
        ${gamePreview}
        <button class="overlay-btn" id="replay-btn">PLAY AGAIN</button>
    `;
    DOM.overlay.classList.add('active');

    const btn = document.getElementById('replay-btn');
    const handleReplay = () => {
        if (IS_DUAL_SCREEN) {
            broadcastSync('END_REPLAY');
        }
        DOM.overlay.classList.remove('active');
        state.started = false;
        state.round = 0;
        setTimeout(() => startGame(false), 500);
    };
    btn.addEventListener('click', handleReplay);
    btn.addEventListener('touchend', (e) => {
        e.preventDefault();
        handleReplay();
    });
}

// ========================================================
//  MEMORY MATCH GAME
// ========================================================
function initMemoryMatch(container, theme) {
    const ms = {
        cards: [],
        flipped: [],
        matched: 0,
        total: MEMORY_PAIR_COUNT,
        locked: false,
        complete: false,
    };

    // Build cards: exact order from reference image (20 cards, 10 pairs)
    // Grid layout: Row 1: Zaya-O, Aiden-P, Zaya-O, Lena-G, Aiden-P
    //              Row 2: Lena-G, Lena-G, Zaya-O, Zaya-O, Lena-G
    //              Row 3: Aiden-P, Aiden-P, Lena-G, Aiden-P, Aiden-P
    //              Row 4: Zaya-T, Lena-G, Lena-G, Zaya-T, Aiden-P
    const cardData = [
        // Row 1
        { pairId: 1, char: { img: './Assets/PNG Assets/Flip Zaya.png', bg: 'orange-bg' } },
        { pairId: 2, char: { img: './Assets/PNG Assets/Flip Aiden.png', bg: 'pink-bg' } },
        { pairId: 1, char: { img: './Assets/PNG Assets/Flip Zaya.png', bg: 'orange-bg' } },
        { pairId: 3, char: { img: './Assets/PNG Assets/Flip Lena.png', bg: 'green-bg' } },
        { pairId: 2, char: { img: './Assets/PNG Assets/Flip Aiden.png', bg: 'pink-bg' } },
        // Row 2
        { pairId: 3, char: { img: './Assets/PNG Assets/Flip Lena.png', bg: 'green-bg' } },
        { pairId: 4, char: { img: './Assets/PNG Assets/Flip Lena.png', bg: 'green-bg' } },
        { pairId: 5, char: { img: './Assets/PNG Assets/Flip Zaya.png', bg: 'orange-bg' } },
        { pairId: 5, char: { img: './Assets/PNG Assets/Flip Zaya.png', bg: 'orange-bg' } },
        { pairId: 4, char: { img: './Assets/PNG Assets/Flip Lena.png', bg: 'green-bg' } },
        // Row 3
        { pairId: 6, char: { img: './Assets/PNG Assets/Flip Aiden.png', bg: 'pink-bg' } },
        { pairId: 7, char: { img: './Assets/PNG Assets/Flip Aiden.png', bg: 'pink-bg' } },
        { pairId: 8, char: { img: './Assets/PNG Assets/Flip Lena.png', bg: 'green-bg' } },
        { pairId: 6, char: { img: './Assets/PNG Assets/Flip Aiden.png', bg: 'pink-bg' } },
        { pairId: 7, char: { img: './Assets/PNG Assets/Flip Aiden.png', bg: 'pink-bg' } },
        // Row 4
        { pairId: 9, char: { img: './Assets/PNG Assets/Flip Zaya.png', bg: 'teal-bg' } },
        { pairId: 8, char: { img: './Assets/PNG Assets/Flip Lena.png', bg: 'green-bg' } },
        { pairId: 10, char: { img: './Assets/PNG Assets/Flip Lena.png', bg: 'green-bg' } },
        { pairId: 9, char: { img: './Assets/PNG Assets/Flip Zaya.png', bg: 'teal-bg' } },
        { pairId: 10, char: { img: './Assets/PNG Assets/Flip Aiden.png', bg: 'pink-bg' } }
    ];

    ms.cards = cardData; // Use exact order, don't shuffle

    // Build DOM
    const header = document.createElement('div');
    header.className = 'screen-header fade-in-up';
    const themeClass = theme === 'teal' ? 'task-label-teal' : 'task-label-purple';
    header.innerHTML = `
        <h2 class="${themeClass}">MEMORY MATCH</h2>
        <p>Tap to flip cards. Find matching pairs!</p>
    `;
    container.appendChild(header);

    // Progress
    const progress = document.createElement('div');
    progress.className = 'game-progress';
    const fillClass = theme === 'teal' ? 'fill-teal' : 'fill-purple';
    progress.innerHTML = `
        <div class="progress-track"><div class="progress-fill ${fillClass}" style="width:0%"></div></div>
        <div class="progress-text">0 / ${ms.total}</div>
    `;
    container.appendChild(progress);
    ms.progressEl = progress.querySelector('.progress-fill');
    ms.scoreEl = progress.querySelector('.progress-text');

    // Grid (5 columns x 4 rows = 20 cards)
    const grid = document.createElement('div');
    grid.className = 'memory-grid fade-in-up';
    container.appendChild(grid);
    ms.gridEl = grid;

    ms.cards.forEach((card, i) => {
        const el = document.createElement('div');
        el.className = 'memory-card';
        el.dataset.index = i;

        el.innerHTML = `
            <div class="memory-card-inner">
                <div class="card-face card-face-back ${card.char.bg}">
                    <img src="${card.char.img}" class="card-char-img" alt="Character">
                </div>
                <div class="card-face card-face-front">
                    <div class="card-number">${card.pairId + 1}</div>
                </div>
            </div>
        `;

        el.addEventListener('click', () => onMemoryCardClick(ms, i, el));
        el.addEventListener('touchend', (e) => {
            e.preventDefault();
            onMemoryCardClick(ms, i, el);
        });

        grid.appendChild(el);
    });

    return ms;
}

function onMemoryCardClick(ms, index, el) {
    if (ms.locked || ms.complete) return;
    if (el.classList.contains('flipped') || el.classList.contains('matched')) return;
    if (ms.flipped.length >= 2) return;

    el.classList.add('flipped');
    playTone(440 + index * 30, 0.1, 'sine', 0.06);
    ms.flipped.push({ index, el, card: ms.cards[index] });

    if (ms.flipped.length === 2) {
        ms.locked = true;
        const [a, b] = ms.flipped;

        if (a.card.pairId === b.card.pairId) {
            // Match!
            setTimeout(() => {
                a.el.classList.add('matched');
                b.el.classList.add('matched');
                ms.matched++;
                updateMemoryProgress(ms);
                playMatchSound();
                ms.flipped = [];
                ms.locked = false;

                if (ms.matched === ms.total) {
                    ms.complete = true;
                    onGameComplete(ms.gridEl.parentElement, 'memory');
                }
            }, 400);
        } else {
            // No match
            setTimeout(() => {
                a.el.classList.add('wrong');
                b.el.classList.add('wrong');
                playWrongSound();
            }, 300);

            setTimeout(() => {
                a.el.classList.remove('flipped', 'wrong');
                b.el.classList.remove('flipped', 'wrong');
                ms.flipped = [];
                ms.locked = false;
            }, CONFIG.FLIP_DELAY + 300);
        }
    }
}

function updateMemoryProgress(ms) {
    const pct = (ms.matched / ms.total) * 100;
    ms.progressEl.style.width = pct + '%';
    ms.scoreEl.textContent = `${ms.matched} / ${ms.total}`;
}

// ========================================================
//  WORD SEARCH GAME
// ========================================================
function initWordSearch(container, theme) {
    const ws = {
        grid: [],
        wordPositions: [],
        foundWords: [],
        totalWords: WORD_LIST.length,
        cellElements: [],
        complete: false,
    };

    // Generate grid
    ws.grid = generateWordGrid(ws);

    // Build DOM
    const header = document.createElement('div');
    header.className = 'screen-header fade-in-up';
    const themeClass = theme === 'teal' ? 'task-label-teal' : 'task-label-purple';
    header.innerHTML = `
        <h2 class="${themeClass}">WORD SEARCH</h2>
        <p>Tap any letter of a hidden word to reveal it!</p>
    `;
    container.appendChild(header);

    // Progress
    const progress = document.createElement('div');
    progress.className = 'game-progress';
    const fillClass = theme === 'teal' ? 'fill-teal' : 'fill-purple';
    progress.innerHTML = `
        <div class="progress-track"><div class="progress-fill ${fillClass}" id="ws-progress-${theme}" style="width:0%"></div></div>
        <div class="progress-text" id="ws-score-${theme}">0 / ${ws.totalWords}</div>
    `;
    container.appendChild(progress);
    ws.progressEl = progress.querySelector('.progress-fill');
    ws.scoreEl = progress.querySelector('.progress-text');

    // Container for grid + word list
    const wsContainer = document.createElement('div');
    wsContainer.className = 'wordsearch-container fade-in-up';
    container.appendChild(wsContainer);

    // Grid
    const gridWrap = document.createElement('div');
    gridWrap.className = 'word-grid-wrap';
    const gridEl = document.createElement('div');
    gridEl.className = 'word-grid';
    gridWrap.appendChild(gridEl);
    wsContainer.appendChild(gridWrap);
    ws.gridEl = gridEl;

    // Create cells with tap-to-find interaction
    ws.cellElements = [];
    for (let r = 0; r < CONFIG.GRID_SIZE; r++) {
        ws.cellElements[r] = [];
        for (let c = 0; c < CONFIG.GRID_SIZE; c++) {
            const cell = document.createElement('div');
            cell.className = 'word-cell';
            cell.textContent = ws.grid[r][c];
            cell.addEventListener('click', () => onWSCellTap(ws, r, c));
            gridEl.appendChild(cell);
            ws.cellElements[r][c] = cell;
        }
    }

    // Word list panel
    const listPanel = document.createElement('div');
    listPanel.className = 'word-list-panel';
    listPanel.innerHTML = '<h3>WORDS TO FIND</h3>';
    wsContainer.appendChild(listPanel);
    ws.listEl = listPanel;

    ws.wordItemEls = {};
    WORD_LIST.forEach(word => {
        const item = document.createElement('div');
        item.className = 'word-item';
        item.innerHTML = `<span class="check-icon"></span><span class="word-text">${word}</span>`;
        listPanel.appendChild(item);
        ws.wordItemEls[word] = item;
    });

    return ws;
}

function generateWordGrid(ws) {
    const size = CONFIG.GRID_SIZE;
    const grid = Array.from({ length: size }, () => Array(size).fill(''));
    const directions = [
        [0, 1], [1, 0], [1, 1], [0, -1], [-1, 0], [-1, -1], [1, -1], [-1, 1]
    ];

    // Sort words longest first for better placement
    const sortedWords = [...WORD_LIST].sort((a, b) => b.length - a.length);

    for (const word of sortedWords) {
        let placed = false;
        let attempts = 0;

        while (!placed && attempts < 500) {
            const dir = directions[Math.floor(Math.random() * directions.length)];
            const startR = Math.floor(Math.random() * size);
            const startC = Math.floor(Math.random() * size);

            const endR = startR + dir[0] * (word.length - 1);
            const endC = startC + dir[1] * (word.length - 1);

            if (endR < 0 || endR >= size || endC < 0 || endC >= size) {
                attempts++;
                continue;
            }

            let canPlace = true;
            const cells = [];
            for (let i = 0; i < word.length; i++) {
                const r = startR + dir[0] * i;
                const c = startC + dir[1] * i;
                if (grid[r][c] !== '' && grid[r][c] !== word[i]) {
                    canPlace = false;
                    break;
                }
                cells.push({ row: r, col: c });
            }

            if (canPlace) {
                for (let i = 0; i < word.length; i++) {
                    grid[cells[i].row][cells[i].col] = word[i];
                }
                ws.wordPositions.push({ word, cells, found: false });
                placed = true;
            }
            attempts++;
        }

        if (!placed) {
            console.warn('Could not place word:', word);
        }
    }

    // Fill empty cells with random letters
    const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    for (let r = 0; r < size; r++) {
        for (let c = 0; c < size; c++) {
            if (grid[r][c] === '') {
                grid[r][c] = letters[Math.floor(Math.random() * 26)];
            }
        }
    }

    return grid;
}

// ===== WORD SEARCH TAP HANDLING =====
function onWSCellTap(ws, row, col) {
    if (ws.complete) return;

    // Check if this cell belongs to any unfound word
    for (const wp of ws.wordPositions) {
        if (wp.found) continue;
        const isPartOfWord = wp.cells.some(c => c.row === row && c.col === col);
        if (isPartOfWord) {
            // Found the word — mark it
            wp.found = true;
            ws.foundWords.push(wp.word);
            markWordFound(ws, wp);
            return;
        }
    }

    // Not part of any unfound word — wrong tap feedback
    const cell = ws.cellElements[row][col];
    cell.classList.add('wrong');
    playTone(180, 0.15, 'triangle', 0.04);
    setTimeout(() => cell.classList.remove('wrong'), 350);
}

function markWordFound(ws, wp) {
    playWordFound();

    // Mark cells as found with staggered animation
    wp.cells.forEach((cell, i) => {
        setTimeout(() => {
            const el = ws.cellElements[cell.row][cell.col];
            el.classList.add('found', 'found-flash');
        }, i * 80);
    });

    // Mark word in list
    const item = ws.wordItemEls[wp.word];
    if (item) {
        item.classList.add('found');
        item.querySelector('.check-icon').textContent = '\u2713';
    }

    // Update progress
    const pct = (ws.foundWords.length / ws.totalWords) * 100;
    ws.progressEl.style.width = pct + '%';
    ws.scoreEl.textContent = `${ws.foundWords.length} / ${ws.totalWords}`;

    if (ws.foundWords.length === ws.totalWords) {
        ws.complete = true;
        onGameComplete(ws.gridEl.closest('.screen-inner'), 'wordsearch');
    }
}

// ===== GAME COMPLETE =====
function onGameComplete(containerEl, gameType) {
    playCompleteSound();

    const badge = document.createElement('div');
    badge.className = 'task-complete-badge';
    const charInfo = gameType === 'memory'
        ? { id: 'char-orange', vb: '0 0 220 230' }
        : { id: 'char-purple', vb: '0 0 260 230' };
    badge.innerHTML = `
        <div style="margin-bottom:12px">
            <svg width="80" height="84" viewBox="${charInfo.vb}"><use href="#${charInfo.id}"/></svg>
        </div>
        <h3>WELL DONE!</h3>
        <p>You completed the ${gameType === 'memory' ? 'Memory Match' : 'Word Search'}!</p>
        <p style="font-size:18px; color:#8080a0; margin-top:8px;">Wait for the timer to finish...</p>
    `;
    containerEl.appendChild(badge);
}

// ========================================================
//  CONFETTI
// ========================================================
function launchConfetti() {
    const canvas = DOM.confettiCanvas;
    canvas.width = CONFIG.CANVAS_W;
    canvas.height = CONFIG.CANVAS_H;
    const ctx = canvas.getContext('2d');

    const colors = ['#f5a623', '#4ecdc4', '#9b85c8', '#e84393', '#ff6b9d', '#00d2d3', '#f783ac'];
    const particles = [];

    for (let i = 0; i < 200; i++) {
        particles.push({
            x: Math.random() * CONFIG.CANVAS_W,
            y: Math.random() * -CONFIG.CANVAS_H,
            w: 8 + Math.random() * 12,
            h: 6 + Math.random() * 8,
            color: colors[Math.floor(Math.random() * colors.length)],
            vx: (Math.random() - 0.5) * 4,
            vy: 2 + Math.random() * 6,
            rotation: Math.random() * 360,
            rotSpeed: (Math.random() - 0.5) * 10,
            opacity: 1,
        });
    }

    let frame = 0;
    function animate() {
        ctx.clearRect(0, 0, CONFIG.CANVAS_W, CONFIG.CANVAS_H);
        let alive = false;

        for (const p of particles) {
            p.x += p.vx;
            p.y += p.vy;
            p.vy += 0.1;
            p.rotation += p.rotSpeed;

            if (p.y > CONFIG.CANVAS_H + 50) {
                p.opacity -= 0.02;
            }

            if (p.opacity <= 0) continue;
            alive = true;

            ctx.save();
            ctx.translate(p.x, p.y);
            ctx.rotate((p.rotation * Math.PI) / 180);
            ctx.globalAlpha = p.opacity;
            ctx.fillStyle = p.color;
            ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
            ctx.restore();
        }

        frame++;
        if (alive && frame < 300) {
            requestAnimationFrame(animate);
        } else {
            ctx.clearRect(0, 0, CONFIG.CANVAS_W, CONFIG.CANVAS_H);
        }
    }

    requestAnimationFrame(animate);
}
