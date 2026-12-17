// =====================================================================
//  PLUGIN 01: DIFFICULTY SYSTEM (Kolay / Orta / Zor)
//  Centralized presets for platforms, scroll tempo, scoring & mechanics.
// =====================================================================

const STORAGE_KEY_DIFFICULTY = 'maw_dilekkulesi_difficulty_v1';

const DILEK_DIFFICULTIES = {
    easy: {
        id: 'easy',
        name: 'Kolay Mod',
        subtitle: 'Dilek Kaşifi',
        emoji: '🟢',
        unlocked: true,
        badgeLabel: 'KOLAY',
        menuBadgeHtml: '<span>🟢</span> KOLAY MOD <span class="text-sky-300/80 ml-0.5 text-[10px]">▾</span>',
        scoreMultiplier: 1.0,
        platformMinW: 145,
        platformMaxW: 210,
        reachSpan: 160,
        rocketChance: 0.08,
        starChance: 0.52,
        scrollStartFloor: 7,
        scrollBaseSpeed: 30,
        scrollStepSpeed: 12,
        scrollIntervalSec: 45,
        // Moving platforms (disabled in Easy)
        movingStartFloor: Infinity,
        movingChanceBase: 0,
        movingChanceMax: 0,
        movingChancePerFloor: 0,
        movingSpeedMin: 0,
        movingSpeedMax: 0,
        // Cloud (one-use) platforms (disabled in Easy)
        cloudStartFloor: Infinity,
        cloudChanceBase: 0,
        cloudChanceMax: 0,
        cloudChancePerFloor: 0,
        // Spring (trampoline) platforms (disabled in Easy)
        springStartFloor: Infinity,
        springChance: 0,
        // Wind gust mechanic (disabled in Easy)
        windEnabled: false,
        windStartFloor: Infinity,
        windCooldownMin: 99,
        windCooldownMax: 99,
        windWarnSec: 1.5,
        windDurationSec: 0,
        windForce: 0,
        // Enemy NPCs (disabled in Easy)
        enemyStartFloor: Infinity,
        enemyChanceBase: 0,
        enemyChanceMax: 0,
        enemyChancePerFloor: 0,
        meteorStartFloor: Infinity,
        meteorChanceBase: 0,
        meteorChanceMax: 0,
        meteorChancePerFloor: 0
    },
    medium: {
        id: 'medium',
        name: 'Orta Mod',
        subtitle: 'Yıldız Gezgini',
        emoji: '🟡',
        unlocked: true,
        badgeLabel: 'ORTA · 1.5x',
        menuBadgeHtml: '<span>🟡</span> ORTA MOD · 1.5x <span class="text-amber-300/90 ml-0.5 text-[10px]">▾</span>',
        scoreMultiplier: 1.5,
        platformMinW: 118,
        platformMaxW: 168,
        reachSpan: 172,
        rocketChance: 0.06,
        starChance: 0.48,
        scrollStartFloor: 5,
        scrollBaseSpeed: 38,
        scrollStepSpeed: 15,
        scrollIntervalSec: 36,
        // Moving platforms (Step 2)
        movingStartFloor: 6,
        movingChanceBase: 0.24,
        movingChanceMax: 0.52,
        movingChancePerFloor: 0.004,
        movingSpeedMin: 48,
        movingSpeedMax: 92,
        // Cloud (one-use) platforms (Step 3)
        cloudStartFloor: 10,
        cloudChanceBase: 0.14,
        cloudChanceMax: 0.28,
        cloudChancePerFloor: 0.002,
        // Spring (trampoline) platforms (Step 4)
        springStartFloor: 8,
        springChance: 0.11,
        // Wind gust mechanic (Step 5)
        windEnabled: true,
        windStartFloor: 15,
        windCooldownMin: 12,
        windCooldownMax: 18,
        windWarnSec: 1.5,
        windDurationSec: 3.6,
        windForce: 230,
        // Enemy NPCs (calibrated for 180+ floor runs: smooth ramp across chapters)
        enemyStartFloor: 18,
        enemyChanceBase: 0.08,
        enemyChanceMax: 0.34,
        enemyChancePerFloor: 0.0014,
        meteorStartFloor: 30,
        meteorChanceBase: 0.07,
        meteorChanceMax: 0.28,
        meteorChancePerFloor: 0.0013
    },
    hard: {
        id: 'hard',
        name: 'Zor Mod',
        subtitle: 'Dilek Ustası',
        emoji: '🔴',
        unlocked: false,
        badgeLabel: 'ZOR · 2x',
        menuBadgeHtml: '<span>🔴</span> ZOR MOD · 2x <span class="text-rose-300/90 ml-0.5 text-[10px]">▾</span>',
        scoreMultiplier: 2.0,
        platformMinW: 96,
        platformMaxW: 140,
        reachSpan: 185,
        rocketChance: 0.05,
        starChance: 0.44,
        scrollStartFloor: 4,
        scrollBaseSpeed: 46,
        scrollStepSpeed: 18,
        scrollIntervalSec: 30,
        movingStartFloor: 3,
        movingChanceBase: 0.38,
        movingChanceMax: 0.68,
        movingChancePerFloor: 0.005,
        movingSpeedMin: 68,
        movingSpeedMax: 122,
        cloudStartFloor: 6,
        cloudChanceBase: 0.22,
        cloudChanceMax: 0.38,
        cloudChancePerFloor: 0.003,
        springStartFloor: 8,
        springChance: 0.09,
        windEnabled: true,
        windStartFloor: 8,
        windCooldownMin: 8,
        windCooldownMax: 13,
        windWarnSec: 1.2,
        windDurationSec: 4.2,
        windForce: 320,
        enemyStartFloor: 10,
        enemyChanceBase: 0.14,
        enemyChanceMax: 0.44,
        enemyChancePerFloor: 0.0018,
        meteorStartFloor: 18,
        meteorChanceBase: 0.12,
        meteorChanceMax: 0.36,
        meteorChancePerFloor: 0.0016
    }
};

let currentDifficultyId = (function loadSavedDifficulty() {
    try {
        const saved = localStorage.getItem(STORAGE_KEY_DIFFICULTY);
        if (saved && DILEK_DIFFICULTIES[saved] && DILEK_DIFFICULTIES[saved].unlocked) {
            return saved;
        }
    } catch (_) {}
    return 'easy';
})();

function getActiveDifficulty() {
    return DILEK_DIFFICULTIES[currentDifficultyId] || DILEK_DIFFICULTIES.easy;
}

function getDifficultyScoreKey(id = currentDifficultyId) {
    return id === 'easy' ? STORAGE_KEY_SCORE : `maw_icytower_highscore_${id}_v1`;
}

function getDifficultyFloorKey(id = currentDifficultyId) {
    return id === 'easy' ? STORAGE_KEY_FLOOR : `maw_icytower_highfloor_${id}_v1`;
}

function syncDifficultyRecords() {
    try {
        savedHighScore = parseInt(localStorage.getItem(getDifficultyScoreKey()) || '0', 10);
        savedHighFloor = parseInt(localStorage.getItem(getDifficultyFloorKey()) || '0', 10);
    } catch (_) {
        savedHighScore = 0;
        savedHighFloor = 0;
    }
    if (typeof hudHighScore !== 'undefined' && hudHighScore) {
        hudHighScore.textContent = savedHighScore.toLocaleString('tr-TR');
    }
    const shs = document.getElementById('startHighScore');
    const shf = document.getElementById('startHighFloor');
    if (shs) shs.textContent = savedHighScore.toLocaleString('tr-TR');
    if (shf) shf.textContent = `${savedHighFloor} Kat`;
}

function setActiveDifficulty(id) {
    const cfg = DILEK_DIFFICULTIES[id];
    if (!cfg || !cfg.unlocked) return false;
    currentDifficultyId = id;
    try {
        localStorage.setItem(STORAGE_KEY_DIFFICULTY, id);
    } catch (_) {}
    syncDifficultyRecords();
    updateDifficultyBadgesUI();
    return true;
}

function applyDifficultyScore(points) {
    const mult = getActiveDifficulty().scoreMultiplier || 1;
    return Math.round(points * mult);
}

function getMovingPlatformChance(floorIndex) {
    const diff = getActiveDifficulty();
    if (!diff.movingChanceBase || floorIndex < diff.movingStartFloor) return 0;
    const progress = Math.max(0, floorIndex - diff.movingStartFloor);
    return Math.min(diff.movingChanceMax, diff.movingChanceBase + progress * diff.movingChancePerFloor);
}

function getCloudPlatformChance(floorIndex) {
    const diff = getActiveDifficulty();
    if (!diff.cloudChanceBase || floorIndex < diff.cloudStartFloor) return 0;
    const progress = Math.max(0, floorIndex - diff.cloudStartFloor);
    return Math.min(diff.cloudChanceMax, diff.cloudChanceBase + progress * diff.cloudChancePerFloor);
}

function getSpringPlatformChance(floorIndex) {
    const diff = getActiveDifficulty();
    if (!diff.springChance || floorIndex < diff.springStartFloor) return 0;
    return diff.springChance;
}

function updateDifficultyBadgesUI() {
    const diff = getActiveDifficulty();

    // Start screen current mode pill
    const menuBadge = document.getElementById('btnCurrentModeBadge');
    if (menuBadge) {
        menuBadge.innerHTML = diff.menuBadgeHtml;
        if (diff.id === 'medium') {
            menuBadge.classList.remove('border-emerald-400/50', 'bg-emerald-500/20', 'text-emerald-200');
            menuBadge.classList.add('border-amber-400/60', 'bg-amber-500/20', 'text-amber-200');
        } else {
            menuBadge.classList.remove('border-amber-400/60', 'bg-amber-500/20', 'text-amber-200');
            menuBadge.classList.add('border-emerald-400/50', 'bg-emerald-500/20', 'text-emerald-200');
        }
    }

    // In-game HUD difficulty badge
    const hudDiffBadge = document.getElementById('hudDifficultyBadge');
    if (hudDiffBadge) {
        if (diff.id === 'easy') {
            hudDiffBadge.classList.add('hidden');
        } else {
            hudDiffBadge.textContent = `${diff.emoji} ${diff.badgeLabel}`;
            hudDiffBadge.classList.remove('hidden');
        }
    }
}
