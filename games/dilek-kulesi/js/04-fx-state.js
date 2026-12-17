let gameState = 'START'; // START, PLAYING, PAUSED, GAMEOVER
let lastTime = performance.now();

// Background parallax stars & nebulae
const bgStars = [];
const bgShootingStars = [];
for (let i = 0; i < 85; i++) {
    bgStars.push({
        x: Math.random() * V_WIDTH,
        y: Math.random() * V_HEIGHT,
        size: 0.8 + Math.random() * 2.2,
        depth: 0.1 + Math.random() * 0.5,
        twinkleSpeed: 1.5 + Math.random() * 3.5,
        phase: Math.random() * Math.PI * 2,
        isGold: Math.random() < 0.28
    });
}

// Core game objects
let player = null;
let platforms = [];
let highestGeneratedFloor = 0;
let particles = [];
let floatingTexts = [];

let wallSparks = [];
let impactRings = [];

let fireworks = [];

function spawnFireworkRocket(startX, startY, targetY, colors, shellSize = 32) {
    fireworks.push({
        x: startX,
        y: startY,
        targetY: targetY,
        vx: (Math.random() - 0.5) * 80,
        vy: -(480 + Math.random() * 240),
        colors: colors,
        shellSize: shellSize,
        trailTimer: 0,
        life: 0.95
    });
}

function explodeFirework(x, y, colors, count = 36) {
    fx.addShake(0.4);
    spawnImpactRing(x, y, 1.0, 1.0, colors[0], 52, 0.26);

    for (let i = 0; i < count; i++) {
        const angle = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.22;
        const speed = 120 + Math.random() * 240;
        particles.push({
            x: x,
            y: y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed - 25,
            size: 2.8 + Math.random() * 3.4,
            color: colors[i % colors.length],
            life: 0.65 + Math.random() * 0.45,
            maxLife: 1.1,
            isStar: true,
            gravity: 360
        });
    }
}

function spawnImpactRing(x, y, scaleX, scaleY, color, maxRadius = 38, duration = 0.32, rotation = 0) {
    impactRings.push({
        x: x,
        y: y,
        scaleX: scaleX,
        scaleY: scaleY,
        color: color,
        maxRadius: maxRadius,
        duration: duration,
        life: duration,
        rotation: rotation
    });
}

// Session statistics
let score = 0;
let bonusScore = 0;
let maxFloorReached = 0;
let currentFloor = 0;
let wishesCollected = 0;
let maxComboFloors = 0;

// Combo state
let comboActive = false;
let comboJumps = 0;
let comboTotalFloors = 0;
let comboTimer = 0;
const COMBO_MAX_TIME = 3.6; // seconds before combo expires

// Camera & Scroll Speed state
let cameraY = 0;
let scrollStarted = false;
let scrollSpeedLevel = 1;
let survivalTimer = 0;
let speedWarningTimer = 0;
let wallGlowLeft = 0;
let wallGlowRight = 0;

// Wind gust state (Step 5)
let windState = {
    phase: 'IDLE', // IDLE | WARNING | ACTIVE
    dir: 1,        // 1 = right, -1 = left
    timer: 6,
    strength: 0
};

// Visual fx event hub (consumed by WebGL renderer)
const REDUCED_MOTION = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const colorNumCache = new Map();
function colorNum(hex) {
    let v = colorNumCache.get(hex);
    if (v === undefined) {
        v = parseInt(hex.slice(1), 16);
        colorNumCache.set(hex, v);
    }
    return v;
}

const fx = {
    shake: 0,
    rgbPunch: 0,
    addRgbPunch(amount) {
        if (REDUCED_MOTION) return;
        this.rgbPunch = Math.min(10, this.rgbPunch + amount);
    },
    squash: 0,
    squashVel: 0,
    comboFlash: 0,
    comboFlashColor: 0xFFD700,
    milestoneFlash: 0,
    resetTrail: true,
    addShake(amount) {
        if (REDUCED_MOTION) return;
        this.shake = Math.min(1.2, this.shake + amount * 0.15);
    },
                shockwaveTime: 999,
    shockwaveMaxTime: 0.65,
    shockwaveCenter: { x: V_WIDTH / 2, y: V_HEIGHT / 2 },
    shockwaveRadius: 460,
    shockwaveSpeed: 720,
    shockwaveAmplitude: 32,
    triggerShockwave(virtualX, virtualY, radius = 460, speed = 720, amplitude = 32) {
        if (REDUCED_MOTION) return;
        this.shockwaveCenter = { x: virtualX, y: virtualY };
        this.shockwaveTime = 0;
        this.shockwaveMaxTime = radius / speed;
        this.shockwaveRadius = radius;
        this.shockwaveSpeed = speed;
        this.shockwaveAmplitude = amplitude;
    },
    onJump(isSpin) {
        this.squashVel -= isSpin ? 5.2 : 3.6;
    },
    onLand(impactVy, floor, isMilestone, isTenth) {
        const k = clamp01(impactVy / 1100);
        this.squashVel += 2.5 + k * 7;

        // Color palette according to platform type
        const palette = isMilestone 
            ? ['#FFE066', '#38B6FF', '#A055E8', '#FFFFFF']
            : (isTenth 
                ? ['#FFD700', '#FFA000', '#FFF3B0', '#FF6584'] 
                : ['#3DB4F2', '#A0E3FF', '#FFE55C', '#FFFFFF']);

        const ringColor = isMilestone ? '#FFE066' : (isTenth ? '#FFD700' : '#41B6E6');

        // Dynamic particle burst based on landing force
        const count = Math.round(10 + k * 26);
        const spreadSpeed = 100 + k * 260;

        for (let i = 0; i < count; i++) {
            const dir = i % 2 === 0 ? -1 : 1;
            const angle = dir * (0.15 + Math.random() * 0.42) * Math.PI - Math.PI / 2;
            const spd = (0.55 + Math.random() * 0.9) * spreadSpeed;
            particles.push({
                x: player.x + (Math.random() - 0.5) * 16,
                y: player.y + player.radius - 2,
                vx: Math.cos(angle) * spd,
                vy: Math.sin(angle) * spd - (35 + k * 85),
                size: (2.2 + Math.random() * 3.6) * (1 + k * 0.7),
                color: palette[Math.floor(Math.random() * palette.length)],
                life: 0.38 + Math.random() * 0.35,
                maxLife: 0.73,
                isStar: Math.random() < (0.35 + k * 0.35),
                gravity: 520
            });
        }

        // Expanding horizontal impact shock ring
        spawnImpactRing(player.x, player.y + player.radius - 2, 1.8, 0.45, ringColor, 42 + k * 50, 0.32 + k * 0.15);

        // Steady camera on landings for eye comfort
    },
    onWallBounce(side, speed) {
        const k = clamp01(speed / 480);
        const wallX = side === 'left' ? WALL_WIDTH + 2 : V_WIDTH - WALL_WIDTH - 2;
        const dir = side === 'left' ? 1 : -1;
        const contactY = player ? player.y : V_HEIGHT / 2;

        // Steady camera on wall bounces for eye comfort

        // High-speed directional spark blast from wall
        const sparkCount = Math.round(16 + k * 22);
        const wallColors = ['#FFD700', '#41B6E6', '#FF5C8A', '#FFFFFF', '#FFF3B0'];

        for (let i = 0; i < sparkCount; i++) {
            const spreadAngle = (Math.random() - 0.5) * 1.25;
            const baseAngle = side === 'left' ? 0 : Math.PI;
            const angle = baseAngle + spreadAngle * dir;
            const spd = (140 + Math.random() * 320) * (0.8 + k * 0.75);

            particles.push({
                x: wallX,
                y: contactY + (Math.random() - 0.5) * 16,
                vx: Math.cos(angle) * spd,
                vy: Math.sin(angle) * spd - 30,
                size: (2.2 + Math.random() * 3.8) * (1 + k * 0.6),
                color: wallColors[Math.floor(Math.random() * wallColors.length)],
                life: 0.32 + Math.random() * 0.36,
                maxLife: 0.68,
                isStar: Math.random() < 0.55,
                gravity: 460
            });
        }

        // Vertical wall-impact shock ring
        spawnImpactRing(wallX, contactY, 0.45, 1.8, '#FFD700', 44 + k * 36, 0.30 + k * 0.1);
    },
    onCollect(type) {
        if (type === 'ROCKET') this.addShake(1.0);
        else this.squashVel -= 1.5;
    },
    onCombo(tier, color) {
        this.addShake(0.4 + tier * 0.15);
        this.comboFlash = 1;
        this.comboFlashColor = colorNum(color);
    },
    onMilestone() {
        this.addShake(1.0);
        this.milestoneFlash = 1;
    },
    onSpeedUp() {
        this.addShake(0.3);
    },
    onGameOver() {
        this.addShake(0.8);
    },
    reset() {
        this.shake = 0;
        this.squash = 0;
        this.squashVel = 0;
        this.comboFlash = 0;
        this.milestoneFlash = 0;
        this.resetTrail = true;
    }
};

