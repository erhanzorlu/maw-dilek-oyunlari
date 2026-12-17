// =====================================================================
//  PLUGIN 02: ENEMY NPCs (Huysuz Kara Bulut & future NPCs)
// =====================================================================

let enemies = [];

function resetEnemies() {
    enemies = [];
}

function getEnemySpawnChance(floorIndex) {
    const diff = getActiveDifficulty();
    if (!diff.enemyChanceBase || floorIndex < diff.enemyStartFloor) return 0;
    const progress = Math.max(0, floorIndex - diff.enemyStartFloor);
    return Math.min(diff.enemyChanceMax, diff.enemyChanceBase + progress * diff.enemyChancePerFloor);
}

function getMeteorSpawnChance(floorIndex) {
    const diff = getActiveDifficulty();
    if (!diff.meteorChanceBase || floorIndex < diff.meteorStartFloor) return 0;
    const progress = Math.max(0, floorIndex - diff.meteorStartFloor);
    return Math.min(diff.meteorChanceMax, diff.meteorChanceBase + progress * diff.meteorChancePerFloor);
}

function maybeSpawnEnemyOnPlatform(platform) {
    if (!platform || platform.isMilestone || platform.isTenth) return;

    // 1. Try spawning a patrolling Storm Cloud on stationary wide platforms
    if (!platform.isCloud && !platform.isSpring && platform.w >= 105) {
        const chance = getEnemySpawnChance(platform.floor);
        if (chance > 0 && Math.random() < chance) {
            const radius = 21;
            const pad = radius + 6;
            const minX = platform.x + pad;
            const maxX = platform.x + platform.w - pad;
            if (maxX > minX + 16) {
                const startX = minX + Math.random() * (maxX - minX);
                const speed = 42 + Math.random() * 34 + Math.min(24, platform.floor * 0.25);
                enemies.push({
                    type: 'STORM_CLOUD',
                    platform: platform,
                    x: startX,
                    y: platform.y - radius - 2,
                    radius: radius,
                    dir: Math.random() < 0.5 ? 1 : -1,
                    speed: speed,
                    phase: Math.random() * Math.PI * 2,
                    alive: true
                });
                return;
            }
        }
    }

    // 2. Otherwise try spawning a flying Mischievous Meteor in the airspace above
    const mChance = getMeteorSpawnChance(platform.floor);
    if (mChance > 0 && Math.random() < mChance) {
        const radius = 19;
        const dir = Math.random() < 0.5 ? 1 : -1;
        const startX = WALL_WIDTH + 40 + Math.random() * (V_WIDTH - WALL_WIDTH * 2 - 80);
        const baseY = platform.y - FLOOR_SPACING * 0.54;
        const speed = 78 + Math.random() * 44 + Math.min(35, platform.floor * 0.25);
        enemies.push({
            type: 'METEOR',
            platform: null,
            x: startX,
            y: baseY,
            baseY: baseY,
            radius: radius,
            dir: dir,
            speed: speed,
            waveAmp: 15 + Math.random() * 7,
            waveFreq: 2.6 + Math.random() * 0.8,
            phase: Math.random() * Math.PI * 2,
            trailTimer: 0,
            alive: true
        });
    }
}

function defeatEnemy(e, viaRocket = false) {
    if (!e || !e.alive) return;
    e.alive = false;
    const isMeteor = e.type === 'METEOR';
    const pts = isMeteor ? 450 : 350;
    bonusScore += pts;
    sfx.playStarCollect();
    sfx.playWallBounce();
    spawnImpactRing(e.x, e.y, 1.35, 1.35, isMeteor ? '#FB923C' : '#FDE047', 48, 0.34);
    spawnParticles(
        e.x,
        e.y,
        20,
        isMeteor ? ['#FB923C', '#FDE047', '#C084FC', '#FFFFFF'] : ['#FDE047', '#A78BFA', '#94A3B8', '#FFFFFF'],
        [70, 230],
        [3, 6.5]
    );
    addFloatingText(
        viaRocket ? `🚀 +${pts}` : (isMeteor ? `☄️ GÖKTAŞI YENİLDİ! +${pts}` : `⚡ BULUT YENİLDİ! +${pts}`),
        e.x,
        e.y - 24,
        isMeteor ? '#FDBA74' : '#FDE047',
        1.12,
        true
    );
}

function updateEnemies(dt) {
    const bottomCullY = cameraY + V_HEIGHT + 240;

    for (let i = enemies.length - 1; i >= 0; i--) {
        const e = enemies[i];
        if (!e.alive || e.y > bottomCullY) {
            enemies.splice(i, 1);
            continue;
        }

        if (e.type === 'METEOR') {
            e.phase += dt * e.waveFreq;
            e.x += e.dir * e.speed * dt;
            const minX = WALL_WIDTH + e.radius + 8;
            const maxX = V_WIDTH - WALL_WIDTH - e.radius - 8;
            if (e.x <= minX) {
                e.x = minX;
                e.dir = 1;
            } else if (e.x >= maxX) {
                e.x = maxX;
                e.dir = -1;
            }
            e.y = e.baseY + Math.sin(e.phase) * e.waveAmp;

            // Subtle fiery-gold ember trail behind flying meteor
            e.trailTimer += dt;
            if (e.trailTimer >= 0.065) {
                e.trailTimer = 0;
                particles.push({
                    x: e.x - e.dir * 16 + (Math.random() - 0.5) * 6,
                    y: e.y + (Math.random() - 0.5) * 8,
                    vx: -e.dir * (30 + Math.random() * 40),
                    vy: (Math.random() - 0.5) * 25,
                    size: 2.2 + Math.random() * 2.4,
                    color: Math.random() < 0.6 ? '#FB923C' : '#FDE047',
                    life: 0.25 + Math.random() * 0.15,
                    maxLife: 0.4,
                    isStar: false,
                    gravity: 0
                });
            }
        } else {
            const p = e.platform;
            if (p) {
                // Follow moving platform if host moves
                if (p.isMoving && p.dx) {
                    e.x += p.dx;
                }
                const pad = e.radius + 6;
                const minX = p.x + pad;
                const maxX = p.x + p.w - pad;

                e.x += e.dir * e.speed * dt;
                if (e.x <= minX) {
                    e.x = minX;
                    e.dir = 1;
                } else if (e.x >= maxX) {
                    e.x = maxX;
                    e.dir = -1;
                }
                e.y = p.y - e.radius - 2;
            }
        }

        // Player collision check
        if (!player || player.stunTimer > 0) continue;

        const dx = player.x - e.x;
        const dy = player.y - e.y;
        const hitDist = player.radius + e.radius - 9;

        if (dx * dx + dy * dy <= hitDist * hitDist) {
            // Rocket boost blasts right through enemies!
            if (player.rocketTimer > 0) {
                defeatEnemy(e, true);
                continue;
            }

            // Generous stomp check: player descending onto upper half of cloud
            const isStomp = player.vy >= -40 && (player.y + player.radius * 0.5) <= e.y + 10;
            if (isStomp) {
                const isMeteor = e.type === 'METEOR';
                defeatEnemy(e, false);
                player.vy = isMeteor ? -840 : -780;
                player.onGround = false;
                player.currentPlatform = null;
                player.isSpinning = true;
                player.squashX = 0.74;
                player.squashY = 1.32;
                continue;
            }

            // Post-hit invulnerability prevents chain-stuns
            if (player.invulnTimer > 0) continue;

            // Timed Stun Fall: drops 2-3 floors & breaks combo, but player can clutch-save!
            player.stunTimer = 0.52;
            player.invulnTimer = 1.35;
            player.onGround = false;
            player.currentPlatform = null;
            player.vy = -260;
            player.vx = player.x < e.x ? -160 : 160;
            player.isSpinning = true;
            if (comboActive) {
                comboActive = false;
                comboJumps = 0;
                comboTotalFloors = 0;
                comboTimer = 0;
                updateComboUI();
            }
            sfx.playLock();
            spawnImpactRing(player.x, player.y, 1.4, 1.4, '#FB7185', 52, 0.38);
            spawnParticles(player.x, player.y, 16, ['#FB7185', '#FDE047', '#FFFFFF'], [80, 220], [3, 6]);
            addFloatingText('⚡ SERSEMLEDİN!', player.x, player.y - 26, '#FB7185', 1.15, true);
        }
    }
}
