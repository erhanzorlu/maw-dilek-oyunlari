// Virtual coordinate system for consistent physics across all screen sizes
const V_WIDTH = 480;
const V_HEIGHT = 740;
const WALL_WIDTH = 28;
const FLOOR_SPACING = 84; // Vertical distance between consecutive floors (comfortable for kids)
const BASE_GROUND_Y = 660; // Floor 0 Y coordinate

const MILESTONE_MESSAGES = {
    50: "50. KAT - UMUT YÜKSELİYOR!",
    100: "100. KAT - BİR DİLEK GERÇEKLEŞTİ!",
    150: "150. KAT - MUCİZELER YOLDA!",
    200: "200. KAT - YILDIZLARIN ÖTESİNDE!",
    250: "250. KAT - DİLEK KULESİ EFSANESİ!",
    300: "300. KAT - SONSUZ UMUT GALAKSİSİ!"
};

const INSPIRING_QUOTES = [
    "\"Bir dilek gerçekleştiğinde, umut kanatlanır ve gökyüzünü aydınlatır.\"",
    "\"En karanlık gecede bile bir Umut Yıldızı tüm gökyüzünü parlatmaya yeter.\"",
    "\"Her tırmanış, bir çocuğun hayaline giden ışıltılı bir köprüdür.\"",
    "\"Umut paylaştıkça çoğalır, dilekler yıldızlara ulaştıkça gerçek olur.\""
];

const canvas = document.getElementById('gameCanvas');

const hudFloor = document.getElementById('hudFloor');
const hudScore = document.getElementById('hudScore');
const hudWishes = document.getElementById('hudWishes');
const hudHighScore = document.getElementById('hudHighScore');
const hudSpeedLevel = document.getElementById('hudSpeedLevel');
const momentumBar = document.getElementById('momentumBar');
const momentumReadyBadge = document.getElementById('momentumReadyBadge');

const comboHudContainer = document.getElementById('comboHudContainer');
const comboCountText = document.getElementById('comboCountText');
const comboFeverFill = document.getElementById('comboFeverFill');
const comboFloorsBadge = document.getElementById('comboFloorsBadge');
const speedUpBanner = document.getElementById('speedUpBanner');

const startScreen = document.getElementById('startScreen');
const pauseScreen = document.getElementById('pauseScreen');
const gameOverScreen = document.getElementById('gameOverScreen');

const STORAGE_KEY_SCORE = 'maw_icytower_highscore_v1';
const STORAGE_KEY_FLOOR = 'maw_icytower_highfloor_v1';
const STORAGE_KEY_WISHES = 'maw_icytower_wishes_v1';
const STORAGE_KEY_PLAYER_NAME = 'maw_icytower_player_name_v1';
const STORAGE_KEY_BREAK_ENABLED = 'maw_icytower_break_enabled_v1';
const STORAGE_KEY_BREAK_INTERVAL = 'maw_icytower_break_interval_v1';
const STORAGE_KEY_HAPTICS = 'maw_dilekkulesi_haptics_v1';
const STORAGE_KEY_AUTO_JUMP = 'maw_dilekkulesi_autojump_v1';

let savedHighScore = parseInt(localStorage.getItem(STORAGE_KEY_SCORE) || '0', 10);
let savedHighFloor = parseInt(localStorage.getItem(STORAGE_KEY_FLOOR) || '0', 10);
let savedTotalWishes = parseInt(localStorage.getItem(STORAGE_KEY_WISHES) || '0', 10);
let currentPlayerName = localStorage.getItem(STORAGE_KEY_PLAYER_NAME) || '';
let isBreakFeatureEnabled = localStorage.getItem(STORAGE_KEY_BREAK_ENABLED) !== 'false';
let breakIntervalSeconds = parseInt(localStorage.getItem(STORAGE_KEY_BREAK_INTERVAL) || '150', 10);
let isHapticsEnabled = localStorage.getItem(STORAGE_KEY_HAPTICS) !== 'false';
let isAutoJumpEnabled = localStorage.getItem(STORAGE_KEY_AUTO_JUMP) === 'true';
let touchJumpHoldTimer = 0; // Sustained jump arc guarantee for mobile taps

// Haptic Feedback Engine
function triggerHaptic(duration = 10) {
    if (!isHapticsEnabled || typeof navigator === 'undefined' || !navigator.vibrate) return;
    try {
        navigator.vibrate(duration);
    } catch (_) {}
}

function triggerHapticForSound(name) {
    if (!isHapticsEnabled || typeof navigator === 'undefined' || !navigator.vibrate) return;
    try {
        if (name === 'jump') navigator.vibrate(10);
        else if (name === 'spin_jump') navigator.vibrate(20);
        else if (name === 'bounce') navigator.vibrate(8);
        else if (name === 'star') navigator.vibrate(15);
        else if (name === 'rocket') navigator.vibrate([20, 30, 20]);
        else if (name === 'combo') navigator.vibrate([15, 35, 15]);
        else if (name === 'milestone' || name === 'celebration') navigator.vibrate([25, 40, 25]);
    } catch (_) {}
}

let activePlayTime = 0;
let lastBreakFloor = 0;
let isBreakScreenActive = false;

function updatePlayerNameDisplay(name) {
    currentPlayerName = name || 'Kahraman';
    const mainNameEl = document.getElementById('mainPlayerName');
    const pauseNameEl = document.getElementById('pausePlayerName');
    const breakNameEl = document.getElementById('breakPlayerName');
    const settingsNameEl = document.getElementById('settingsCurrentName');
    if (mainNameEl) mainNameEl.textContent = currentPlayerName;
    if (pauseNameEl) pauseNameEl.textContent = currentPlayerName;
    if (breakNameEl) breakNameEl.textContent = currentPlayerName;
    if (settingsNameEl) settingsNameEl.textContent = currentPlayerName;
}

if (document.getElementById('startHighScore')) document.getElementById('startHighScore').textContent = savedHighScore.toLocaleString('tr-TR');
if (document.getElementById('startHighFloor')) document.getElementById('startHighFloor').textContent = `${savedHighFloor} Kat`;
if (document.getElementById('startTotalWishes')) document.getElementById('startTotalWishes').textContent = `★ ${savedTotalWishes}`;
hudHighScore.textContent = savedHighScore.toLocaleString('tr-TR');
updatePlayerNameDisplay(currentPlayerName);

