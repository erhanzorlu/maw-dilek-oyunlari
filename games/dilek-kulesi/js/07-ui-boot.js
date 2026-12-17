// =====================================================================
//  BOOT, LIFECYCLE & UI BINDINGS
// =====================================================================
let renderer = null;

function showRendererError(message) {
    const el = document.getElementById('rendererError');
    if (el) {
        el.textContent = message;
        el.classList.remove('hidden');
    }
}

let toastTimer = null;
function showDifficultyToast(msg) {
    const toast = document.getElementById('difficultyToast');
    const text = document.getElementById('difficultyToastText');
    if (!toast || !text) return;
    text.textContent = msg;
    toast.classList.remove('hidden', 'animate-toast');
    void toast.offsetWidth; // force reflow for CSS animation
    toast.classList.add('animate-toast');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
        toast.classList.add('hidden');
    }, 2600);
}

const modeSelectScreen = document.getElementById('modeSelectScreen');
const howToPlayModal = document.getElementById('howToPlayModal');

function wiggleElement(el) {
    if (!el) return;
    el.classList.remove('animate-wiggle');
    void el.offsetWidth;
    el.classList.add('animate-wiggle');
}

function openModeSelect() {
    sfx.playPop();
    startScreen.classList.add('hidden');
    if (modeSelectScreen) modeSelectScreen.classList.remove('hidden');
}

function closeModeSelect() {
    sfx.playPop();
    if (modeSelectScreen) modeSelectScreen.classList.add('hidden');
    startScreen.classList.remove('hidden');
}

function openHowToPlay() {
    sfx.playPop();
    if (howToPlayModal) howToPlayModal.classList.remove('hidden');
}

function closeHowToPlay() {
    sfx.playPop();
    if (howToPlayModal) howToPlayModal.classList.add('hidden');
}

function startNewGame() {
    sfx.init();
    sfx.playJump(0.5);
    if (typeof confetti === 'function') {
        try {
            confetti({
                particleCount: 55,
                spread: 65,
                origin: { y: 0.65 }
            });
        } catch (_) {}
    }
    startScreen.classList.add('hidden');
    if (modeSelectScreen) modeSelectScreen.classList.add('hidden');
    if (howToPlayModal) howToPlayModal.classList.add('hidden');
    pauseScreen.classList.add('hidden');
    gameOverScreen.classList.add('hidden');
    updateDifficultyBadgesUI();
    initGame();
    gameState = 'PLAYING';
    lastTime = performance.now();
}

function togglePause() {
    if (isBreakScreenActive) return;
    if (gameState === 'PLAYING') {
        gameState = 'PAUSED';
        pauseScreen.classList.remove('hidden');
    } else if (gameState === 'PAUSED') {
        gameState = 'PLAYING';
        pauseScreen.classList.add('hidden');
        lastTime = performance.now();
    }
}

// Release held inputs (and auto-pause) when the window loses focus,
// otherwise a key held during Alt+Tab keeps the player running.
function releaseInputs() {
    keys.left = false;
    keys.right = false;
    keys.jump = false;
    keys.jumpBuffer = 0;
    dirTouchId = null;
    jumpTouchId = null;
    if (canvasTouchMap) canvasTouchMap.clear();
    document.querySelectorAll('.active-press').forEach((b) => b.classList.remove('active-press'));
    if (gameState === 'PLAYING') togglePause();
}
window.addEventListener('blur', releaseInputs);
document.addEventListener('visibilitychange', () => {
    if (document.hidden) releaseInputs();
});

// 1. Main Menu Navigation Listeners
const btnPlayMain = document.getElementById('btnPlayMain');
if (btnPlayMain) btnPlayMain.addEventListener('click', openModeSelect);

const btnCurrentModeBadge = document.getElementById('btnCurrentModeBadge');
if (btnCurrentModeBadge) btnCurrentModeBadge.addEventListener('click', openModeSelect);

const btnOpenModeSelectModal = document.getElementById('btnOpenModeSelectModal');
if (btnOpenModeSelectModal) btnOpenModeSelectModal.addEventListener('click', openModeSelect);

const btnOpenHowToPlayModal = document.getElementById('btnOpenHowToPlayModal');
if (btnOpenHowToPlayModal) btnOpenHowToPlayModal.addEventListener('click', openHowToPlay);

// 2. Mode Select Screen Listeners
const btnBackFromModeSelect = document.getElementById('btnBackFromModeSelect');
if (btnBackFromModeSelect) btnBackFromModeSelect.addEventListener('click', closeModeSelect);

const btnStartGameKolay = document.getElementById('btnStartGameKolay');
if (btnStartGameKolay) btnStartGameKolay.addEventListener('click', () => {
    setActiveDifficulty('easy');
    startNewGame();
});

const mediumGuideModal = document.getElementById('mediumGuideModal');

function openMediumGuide() {
    sfx.playPop();
    if (modeSelectScreen) modeSelectScreen.classList.add('hidden');
    if (mediumGuideModal) mediumGuideModal.classList.remove('hidden');
}

function closeMediumGuide() {
    sfx.playPop();
    if (mediumGuideModal) mediumGuideModal.classList.add('hidden');
    if (modeSelectScreen) modeSelectScreen.classList.remove('hidden');
}

function startMediumMode() {
    if (mediumGuideModal) mediumGuideModal.classList.add('hidden');
    setActiveDifficulty('medium');
    startNewGame();
}

function triggerHardLocked() {
    sfx.playLock();
    wiggleElement(document.getElementById('cardHardMode'));
    showDifficultyToast('🔒 Zor Mod (Dilek Ustası) Çok Yakında! Yeni bölümlerle açılacak!');
}

const btnSelectMedium = document.getElementById('btnSelectMedium');
if (btnSelectMedium) btnSelectMedium.addEventListener('click', (e) => { e.stopPropagation(); openMediumGuide(); });
const cardMediumMode = document.getElementById('cardMediumMode');
if (cardMediumMode) cardMediumMode.addEventListener('click', openMediumGuide);

const btnConfirmStartMedium = document.getElementById('btnConfirmStartMedium');
if (btnConfirmStartMedium) btnConfirmStartMedium.addEventListener('click', startMediumMode);
const btnBackFromMediumGuide = document.getElementById('btnBackFromMediumGuide');
if (btnBackFromMediumGuide) btnBackFromMediumGuide.addEventListener('click', closeMediumGuide);

const btnSelectHard = document.getElementById('btnSelectHard');
if (btnSelectHard) btnSelectHard.addEventListener('click', (e) => { e.stopPropagation(); triggerHardLocked(); });
const cardHardMode = document.getElementById('cardHardMode');
if (cardHardMode) cardHardMode.addEventListener('click', triggerHardLocked);

// 3. How To Play Modal Listeners
const btnCloseHowToPlay = document.getElementById('btnCloseHowToPlay');
if (btnCloseHowToPlay) btnCloseHowToPlay.addEventListener('click', closeHowToPlay);

const btnGotItHowToPlay = document.getElementById('btnGotItHowToPlay');
if (btnGotItHowToPlay) btnGotItHowToPlay.addEventListener('click', () => {
    closeHowToPlay();
    openModeSelect();
});

// 4. In-Game & Game Over Screen Listeners
document.getElementById('btnRetryGame').addEventListener('click', startNewGame);
document.getElementById('btnResumeGame').addEventListener('click', togglePause);
document.getElementById('btnRestartFromPause').addEventListener('click', startNewGame);

// HUD buttons drop focus after click so Space (jump) does not re-trigger them.
document.getElementById('btnPause').addEventListener('click', (e) => {
    e.currentTarget.blur();
    if (gameState === 'PLAYING' || gameState === 'PAUSED') {
        togglePause();
    }
});

document.getElementById('btnMute').addEventListener('click', (e) => {
    e.currentTarget.blur();
    const isMuted = sfx.toggleMute();
    document.getElementById('iconSoundOn').classList.toggle('hidden', isMuted);
    document.getElementById('iconSoundOff').classList.toggle('hidden', !isMuted);
});

document.getElementById('btnQuality').addEventListener('click', (e) => {
    e.currentTarget.blur();
    if (renderer) renderer.cycleQuality();
});

// ==========================================
// 5. BREAK SYSTEM (DİLEK MOLASI & COUNTDOWN)
// ==========================================
let countdownInterval = null;

function triggerBreakScreen() {
    if (isBreakScreenActive) return;
    isBreakScreenActive = true;
    gameState = 'PAUSED';
    releaseInputs();
    lastBreakFloor = maxFloorReached;
    activePlayTime = 0;

    if (sfx && sfx.playPowerup) sfx.playPowerup();

    const breakEl = document.getElementById('breakScreen');
    if (breakEl) {
        breakEl.classList.remove('hidden');
    }
    const breakNameEl = document.getElementById('breakPlayerName');
    if (breakNameEl) breakNameEl.textContent = currentPlayerName || 'Küçük Kahraman';
}

function resumeFromBreak() {
    const breakEl = document.getElementById('breakScreen');
    if (breakEl) breakEl.classList.add('hidden');

    const overlay = document.getElementById('countdownOverlay');
    const numberEl = document.getElementById('countdownNumber');
    if (!overlay || !numberEl) {
        isBreakScreenActive = false;
        gameState = 'PLAYING';
        lastTime = performance.now();
        return;
    }

    overlay.classList.remove('hidden');
    let count = 3;
    numberEl.textContent = '3';
    numberEl.style.transform = 'scale(1.2)';
    if (sfx && sfx.playPop) sfx.playPop();

    if (countdownInterval) clearInterval(countdownInterval);
    countdownInterval = setInterval(() => {
        count--;
        if (count > 0) {
            numberEl.textContent = String(count);
            numberEl.style.transform = 'scale(1.2)';
            setTimeout(() => { if (numberEl) numberEl.style.transform = 'scale(1)'; }, 150);
            if (sfx && sfx.playPop) sfx.playPop();
        } else if (count === 0) {
            numberEl.textContent = 'BAŞLA! 🚀';
            numberEl.style.transform = 'scale(1.3)';
            if (sfx && sfx.playJump) sfx.playJump(0.6);
        } else {
            clearInterval(countdownInterval);
            countdownInterval = null;
            overlay.classList.add('hidden');
            isBreakScreenActive = false;
            gameState = 'PLAYING';
            lastTime = performance.now();
        }
    }, 650);
}

const btnResumeFromBreak = document.getElementById('btnResumeFromBreak');
if (btnResumeFromBreak) btnResumeFromBreak.addEventListener('click', resumeFromBreak);

// ==========================================
// 6. QUIT TO HOME & SAFETY CONFIRMATION
// ==========================================
const btnQuitToHome = document.getElementById('btnQuitToHome');
const confirmQuitModal = document.getElementById('confirmQuitModal');
const btnConfirmQuitYes = document.getElementById('btnConfirmQuitYes');
const btnConfirmQuitCancel = document.getElementById('btnConfirmQuitCancel');
const btnHomeFromGameOver = document.getElementById('btnHomeFromGameOver');

function openConfirmQuit() {
    if (sfx && sfx.playPop) sfx.playPop();
    if (confirmQuitModal) confirmQuitModal.classList.remove('hidden');
}

function closeConfirmQuit() {
    if (sfx && sfx.playPop) sfx.playPop();
    if (confirmQuitModal) confirmQuitModal.classList.add('hidden');
}

function returnToStartScreen() {
    if (confirmQuitModal) confirmQuitModal.classList.add('hidden');
    if (pauseScreen) pauseScreen.classList.add('hidden');
    if (gameOverScreen) gameOverScreen.classList.add('hidden');
    if (modeSelectScreen) modeSelectScreen.classList.add('hidden');
    if (howToPlayModal) howToPlayModal.classList.add('hidden');
    const breakEl = document.getElementById('breakScreen');
    if (breakEl) breakEl.classList.add('hidden');
    const overlay = document.getElementById('countdownOverlay');
    if (overlay) overlay.classList.add('hidden');
    if (countdownInterval) {
        clearInterval(countdownInterval);
        countdownInterval = null;
    }

    initGame();
    gameState = 'START';
    if (sfx && sfx.playPop) sfx.playPop();

    if (startScreen) startScreen.classList.remove('hidden');

    // Refresh start screen badges
    if (document.getElementById('startHighScore')) document.getElementById('startHighScore').textContent = savedHighScore.toLocaleString('tr-TR');
    if (document.getElementById('startHighFloor')) document.getElementById('startHighFloor').textContent = `${savedHighFloor} Kat`;
    if (document.getElementById('startTotalWishes')) document.getElementById('startTotalWishes').textContent = `★ ${savedTotalWishes}`;
    updatePlayerNameDisplay(currentPlayerName);
}

if (btnQuitToHome) btnQuitToHome.addEventListener('click', openConfirmQuit);
if (btnConfirmQuitCancel) btnConfirmQuitCancel.addEventListener('click', closeConfirmQuit);
if (btnConfirmQuitYes) btnConfirmQuitYes.addEventListener('click', returnToStartScreen);
if (btnHomeFromGameOver) btnHomeFromGameOver.addEventListener('click', returnToStartScreen);

// ==========================================
// 7. NAME ENTRY & EDITING
// ==========================================
const nameEntryModal = document.getElementById('nameEntryModal');
const inputPlayerName = document.getElementById('inputPlayerName');
const btnSaveName = document.getElementById('btnSaveName');
const btnEditNameQuick = document.getElementById('btnEditNameQuick');
const btnEditNameFromSettings = document.getElementById('btnEditNameFromSettings');

function openNameModal() {
    if (sfx && sfx.playPop) sfx.playPop();
    if (inputPlayerName) {
        inputPlayerName.value = (!currentPlayerName || currentPlayerName === 'Kahraman') ? '' : currentPlayerName;
    }
    if (nameEntryModal) nameEntryModal.classList.remove('hidden');
    setTimeout(() => {
        if (inputPlayerName) inputPlayerName.focus();
    }, 100);
}

function savePlayerName() {
    let val = inputPlayerName ? inputPlayerName.value.trim() : '';
    if (!val) val = 'Kahraman';
    currentPlayerName = val;
    localStorage.setItem(STORAGE_KEY_PLAYER_NAME, currentPlayerName);
    updatePlayerNameDisplay(currentPlayerName);
    if (nameEntryModal) nameEntryModal.classList.add('hidden');
    if (sfx && sfx.playPop) sfx.playPop();
    showDifficultyToast(`✨ Hoş geldin, ${currentPlayerName}!`);
}

if (btnSaveName) btnSaveName.addEventListener('click', savePlayerName);
if (inputPlayerName) {
    inputPlayerName.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            savePlayerName();
        }
    });
}
if (btnEditNameQuick) btnEditNameQuick.addEventListener('click', openNameModal);
if (btnEditNameFromSettings) {
    btnEditNameFromSettings.addEventListener('click', () => {
        if (settingsModal) settingsModal.classList.add('hidden');
        openNameModal();
    });
}

// ==========================================
// 8. VOLUNTEER SETTINGS MODAL
// ==========================================
const settingsModal = document.getElementById('settingsModal');
const btnOpenSettings = document.getElementById('btnOpenSettings');
const btnPauseSettings = document.getElementById('btnPauseSettings');
const btnCloseSettings = document.getElementById('btnCloseSettings');
const btnSaveSettings = document.getElementById('btnSaveSettings');
const chkBreakEnabled = document.getElementById('chkBreakEnabled');
const chkHapticsEnabled = document.getElementById('chkHapticsEnabled');
const chkAutoJumpEnabled = document.getElementById('chkAutoJumpEnabled');
const intervalBtns = document.querySelectorAll('.btn-interval');

let tempInterval = breakIntervalSeconds;

function updateJumpButtonUI() {
    if (!btnTouchJump) return;
    if (isAutoJumpEnabled) {
        btnTouchJump.classList.add('border-2', 'border-emerald-400');
        btnTouchJump.innerHTML = `
            <span class="flex items-center gap-1.5">
                <span>OTO-ZIPLA</span>
                <span class="text-base">🦘</span>
            </span>
        `;
    } else {
        btnTouchJump.classList.remove('border-2', 'border-emerald-400');
        btnTouchJump.innerHTML = `
            <span>ZIPLA</span>
            <svg class="w-6 h-6 pointer-events-none" fill="none" stroke="currentColor" stroke-width="3.2" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" d="M5 10l7-7m0 0l7 7m-7-7v18"/>
            </svg>
        `;
    }
}
updateJumpButtonUI();

function updateIntervalButtonsUI(selectedVal) {
    tempInterval = selectedVal;
    intervalBtns.forEach(btn => {
        const val = parseInt(btn.getAttribute('data-interval') || '150', 10);
        if (val === selectedVal) {
            btn.className = 'btn-interval active py-1.5 rounded-xl border-2 border-emerald-400 bg-emerald-950/60 text-emerald-300 text-xs font-black shadow transition cursor-pointer';
        } else {
            btn.className = 'btn-interval py-1.5 rounded-xl border border-[#41B6E6]/50 bg-[#002266] text-white text-xs font-bold transition hover:border-[#FFD700] cursor-pointer';
        }
    });
}

function openSettings() {
    if (sfx && sfx.playPop) sfx.playPop();
    const settingsNameEl = document.getElementById('settingsCurrentName');
    if (settingsNameEl) settingsNameEl.textContent = currentPlayerName || 'Kahraman';
    if (chkBreakEnabled) chkBreakEnabled.checked = isBreakFeatureEnabled;
    if (chkHapticsEnabled) chkHapticsEnabled.checked = isHapticsEnabled;
    if (chkAutoJumpEnabled) chkAutoJumpEnabled.checked = isAutoJumpEnabled;
    updateIntervalButtonsUI(breakIntervalSeconds);
    if (settingsModal) settingsModal.classList.remove('hidden');
}

function closeSettings() {
    if (sfx && sfx.playPop) sfx.playPop();
    if (settingsModal) settingsModal.classList.add('hidden');
}

function saveSettings() {
    if (chkBreakEnabled) {
        isBreakFeatureEnabled = chkBreakEnabled.checked;
        localStorage.setItem(STORAGE_KEY_BREAK_ENABLED, String(isBreakFeatureEnabled));
    }
    if (chkHapticsEnabled) {
        isHapticsEnabled = chkHapticsEnabled.checked;
        localStorage.setItem(STORAGE_KEY_HAPTICS, String(isHapticsEnabled));
    }
    if (chkAutoJumpEnabled) {
        isAutoJumpEnabled = chkAutoJumpEnabled.checked;
        localStorage.setItem(STORAGE_KEY_AUTO_JUMP, String(isAutoJumpEnabled));
        updateJumpButtonUI();
    }
    breakIntervalSeconds = tempInterval || 150;
    localStorage.setItem(STORAGE_KEY_BREAK_INTERVAL, String(breakIntervalSeconds));

    closeSettings();
    showDifficultyToast('✓ Ayarlar başarıyla güncellendi!');
}

if (btnOpenSettings) btnOpenSettings.addEventListener('click', openSettings);
if (btnPauseSettings) btnPauseSettings.addEventListener('click', openSettings);
if (btnCloseSettings) btnCloseSettings.addEventListener('click', closeSettings);
if (btnSaveSettings) btnSaveSettings.addEventListener('click', saveSettings);

intervalBtns.forEach(btn => {
    btn.addEventListener('click', () => {
        if (sfx && sfx.playPop) sfx.playPop();
        const val = parseInt(btn.getAttribute('data-interval') || '150', 10);
        updateIntervalButtonsUI(val);
    });
});

async function bootRenderer() {
    initGame();
    if (!localStorage.getItem(STORAGE_KEY_PLAYER_NAME)) {
        setTimeout(openNameModal, 400);
    }
    if (typeof PIXI === 'undefined') {
        showRendererError('Grafik motoru yüklenemedi. Sayfayı yenileyip tekrar deneyin.');
        return;
    }
    try {
        if (document.fonts && document.fonts.load) {
            await Promise.race([
                Promise.all([
                    document.fonts.load('700 16px Fredoka'),
                    document.fonts.load('900 16px Nunito'),
                    document.fonts.load('800 16px Nunito')
                ]),
                new Promise((resolve) => setTimeout(resolve, 1500))
            ]);
        }
    } catch (_) {
        // Fallback fonts are acceptable
    }
    try {
        renderer = await createRenderer(canvas, document.getElementById('canvasWrapper'));
    } catch (err) {
        console.error('WebGL renderer could not be initialised.', err);
        showRendererError('Bu cihazda WebGL başlatılamadı. Lütfen güncel bir tarayıcı ile tekrar deneyin.');
        return;
    }
    const btnPlay = document.getElementById('btnPlayMain');
    if (btnPlay) btnPlay.disabled = false;
    renderer.app.ticker.add((ticker) => {
        const dt = ticker.deltaMS / 1000;
        if (gameState === 'PLAYING') {
            updateGame(dt);
        }
        renderer.render(Math.min(dt, 0.05), performance.now() / 1000, ticker.deltaMS);
    });
}

syncDifficultyRecords();
updateDifficultyBadgesUI();
window.addEventListener('load', bootRenderer);
