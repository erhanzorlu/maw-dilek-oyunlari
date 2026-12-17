let lastPlatformCenterX = V_WIDTH / 2;

function createPlatform(floorIndex) {
    const y = BASE_GROUND_Y - floorIndex * FLOOR_SPACING;
    const isBaseOrMilestone = (floorIndex === 0 || floorIndex % 50 === 0);

    if (isBaseOrMilestone) {
        lastPlatformCenterX = V_WIDTH / 2;
        return {
            floor: floorIndex,
            x: WALL_WIDTH,
            y: y,
            w: V_WIDTH - WALL_WIDTH * 2,
            h: 20,
            isMilestone: true,
            bannerText: floorIndex === 0
                ? "BAŞLANGIÇ KATI - DİLEK KULESİ"
                : (MILESTONE_MESSAGES[floorIndex] || `${floorIndex}. KAT - YILDIZLARA DOĞRU!`),
            item: null
        };
    }

    const diff = getActiveDifficulty();

    // Difficulty-scaled platform width
    const minW = diff.platformMinW;
    const maxW = diff.platformMaxW;
    const w = minW + Math.random() * (maxW - minW);

    // Reachability clamp: next platform stays within comfortable horizontal jumping range of previous one
    const reach = diff.reachSpan || 160;
    const minX = Math.max(WALL_WIDTH + 14, lastPlatformCenterX - reach);
    const maxX = Math.min(V_WIDTH - WALL_WIDTH - w - 14, lastPlatformCenterX + reach);
    const x = minX <= maxX ? (minX + Math.random() * (maxX - minX)) : (WALL_WIDTH + Math.random() * (V_WIDTH - WALL_WIDTH * 2 - w));
    lastPlatformCenterX = x + w / 2;

    // Collectibles
    let item = null;
    const roll = Math.random();
    if (roll < diff.rocketChance && floorIndex > 4) {
        item = {
            type: 'ROCKET', // Kayan Yıldız (Shooting Star Boost)
            x: x + w / 2,
            y: y - 22,
            collected: false,
            phase: Math.random() * Math.PI * 2
        };
    } else if (roll < diff.starChance) {
        item = {
            type: 'WISH_STAR', // Dilek Yıldızı
            x: x + w / 2,
            y: y - 20,
            collected: false,
            phase: Math.random() * Math.PI * 2
        };
    }

    const isTenth = floorIndex % 10 === 0;
    const moveChance = !isTenth ? getMovingPlatformChance(floorIndex) : 0;
    const isMoving = moveChance > 0 && Math.random() < moveChance;
    const cloudChance = (!isTenth && !isMoving) ? getCloudPlatformChance(floorIndex) : 0;
    const isCloud = cloudChance > 0 && Math.random() < cloudChance;
    const springChance = (!isTenth && !isMoving && !isCloud) ? getSpringPlatformChance(floorIndex) : 0;
    const isSpring = springChance > 0 && Math.random() < springChance;
    const altitudeBoost = 1 + Math.min(0.25, floorIndex * 0.002);
    const moveSpeed = isMoving
        ? (diff.movingSpeedMin + Math.random() * (diff.movingSpeedMax - diff.movingSpeedMin)) * altitudeBoost
        : 0;

    const plat = {
        floor: floorIndex,
        x: x,
        y: y,
        w: w,
        h: 18,
        isMilestone: false,
        isTenth: isTenth,
        isMoving: isMoving,
        isCloud: isCloud,
        isSpring: isSpring,
        springBounceTimer: 0,
        cloudState: isCloud ? 'IDLE' : null,
        cloudTimer: 0,
        moveMinX: WALL_WIDTH + 12,
        moveMaxX: V_WIDTH - WALL_WIDTH - w - 12,
        moveDir: Math.random() < 0.5 ? 1 : -1,
        moveSpeed: moveSpeed,
        dx: 0,
        item: item
    };
    if (typeof maybeSpawnEnemyOnPlatform === 'function') {
        maybeSpawnEnemyOnPlatform(plat);
    }
    return plat;
}

function initGame() {
    score = 0;
    bonusScore = 0;
    maxFloorReached = 0;
    currentFloor = 0;
    wishesCollected = 0;
    maxComboFloors = 0;

    comboActive = false;
    comboJumps = 0;
    comboTotalFloors = 0;
    comboTimer = 0;

    activePlayTime = 0;
    lastBreakFloor = 0;
    isBreakScreenActive = false;

    cameraY = 0;
    scrollStarted = false;
    scrollSpeedLevel = 1;
    survivalTimer = 0;
    speedWarningTimer = 0;
    wallGlowLeft = 0;
    wallGlowRight = 0;

    windState = { phase: 'IDLE', dir: 1, timer: 6, strength: 0 };
    const windBannerEl = document.getElementById('windBanner');
    if (windBannerEl) windBannerEl.classList.add('hidden');

    particles = [];
    impactRings = [];
    wallSparks = [];
    fireworks = [];
    if (typeof resetEnemies === 'function') resetEnemies();
    if (typeof resetChapters === 'function') resetChapters();
    floatingTexts = [];
    platforms = [];
    highestGeneratedFloor = 0;

    // Generate initial 25 floors
    for (let i = 0; i <= 25; i++) {
        platforms.push(createPlatform(i));
        highestGeneratedFloor = i;
    }

    lastPlatformCenterX = V_WIDTH / 2;

    // Initialize "Umut Yıldızı" player character (Child-friendly fluid dynamics)
    player = {
        x: V_WIDTH / 2,
        y: BASE_GROUND_Y - 20,
        vx: 0,
        vy: 0,
        radius: 20,
        onGround: true,
        currentPlatform: platforms[0],
        stunTimer: 0,
        invulnTimer: 0,
        lastGroundedFloor: 0,
        facing: 1,
        isSpinning: false,
        spinAngle: 0,
        rocketTimer: 0,
        wallBounceTimer: 0,
        coyoteTimer: 0,
        livesRecovered: 0,
        capeNodes: Array.from({ length: 6 }, (_, i) => ({ x: V_WIDTH / 2 - (i + 1) * 3, y: BASE_GROUND_Y - 20 + i * 1.5 }))
    };

    hudSpeedLevel.textContent = 'Hız x1.00';
    fx.reset();
    updateHudUI();
}

function spawnParticles(x, y, count, colors, speedRange = [40, 180], sizeRange = [2.5, 6]) {
    for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = speedRange[0] + Math.random() * (speedRange[1] - speedRange[0]);
        particles.push({
            x: x,
            y: y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed - 30,
            size: sizeRange[0] + Math.random() * (sizeRange[1] - sizeRange[0]),
            color: colors[Math.floor(Math.random() * colors.length)],
            life: 0.45 + Math.random() * 0.45,
            maxLife: 0.9,
            isStar: Math.random() < 0.45
        });
    }
}

function addFloatingText(text, x, y, color = '#FFD700', scale = 1.0, isMega = false) {
    // Keep at most 2 floating texts active so the character is never blocked
    while (floatingTexts.length >= 2) {
        const dropIdx = floatingTexts.findIndex((ft) => !ft.isMega);
        floatingTexts.splice(dropIdx >= 0 ? dropIdx : 0, 1);
    }

    // Spawn cleanly above the character and avoid overlapping existing text
    let spawnY = y - 22;
    for (let i = 0; i < floatingTexts.length; i++) {
        if (Math.abs(floatingTexts[i].y - spawnY) < 26) {
            spawnY = floatingTexts[i].y - 28;
        }
    }

    floatingTexts.push({
        text: text,
        x: Math.max(84, Math.min(V_WIDTH - 84, x)),
        y: spawnY,
        vy: isMega ? -88 : -78,
        color: color,
        scale: Math.min(scale, 1.1),
        life: isMega ? 1.05 : 0.78,
        maxLife: isMega ? 1.05 : 0.78,
        isMega: isMega,
        seed: Math.random() * 10
    });
}

function getComboPraiseTitle(floors) {
    if (floors >= 25) return { title: "EFSANEVİ DİLEK!", tier: 5, color: "#FF66CC" };
    if (floors >= 15) return { title: "DİLEK USTASI!", tier: 4, color: "#FFD700" };
    if (floors >= 10) return { title: "MUHTEŞEM!", tier: 3, color: "#41B6E6" };
    if (floors >= 6)  return { title: "HARİKA!", tier: 2, color: "#55FF99" };
    return { title: "İYİ KOMBO!", tier: 1, color: "#FFE55C" };
}

function cashInCombo() {
    if (!comboActive) return;
    if (comboJumps >= 2 && comboTotalFloors >= 4) {
        const reward = comboTotalFloors * comboTotalFloors * 12;
        bonusScore += reward;
        const praise = getComboPraiseTitle(comboTotalFloors);
        sfx.playComboCashIn(praise.tier);
        fx.onCombo(praise.tier, praise.color);

        // 1. WebGL Shockwave distortion ripple outward from mascot!
        fx.triggerShockwave(player.x, player.y, 340 + praise.tier * 60, 680 + praise.tier * 80, 24 + praise.tier * 4);

        // 2. Spectacular multi-stage fireworks rockets!
        const fwCount = Math.min(4, Math.max(1, praise.tier - 1));
        const fwPalettes = [
            ['#FFD700', '#FFA000', '#FFF8D6'],
            ['#38B6FF', '#00E5FF', '#FFFFFF'],
            ['#FF4081', '#E040FB', '#FFFFFF'],
            ['#00E676', '#69F0AE', '#FFE55C']
        ];
        for (let k = 0; k < fwCount; k++) {
            const sx = player.x + (k - (fwCount - 1) / 2) * 55;
            const sy = player.y;
            const targetY = player.y - (110 + Math.random() * 130);
            spawnFireworkRocket(sx, sy, targetY, fwPalettes[k % fwPalettes.length], 26 + praise.tier * 4);
        }

        // 3. Elastic Springing Mega Combo Praise Text
        addFloatingText(
            `${praise.title} +${reward.toLocaleString('tr-TR')}`,
            player.x,
            player.y - 48,
            praise.color,
            1.35 + praise.tier * 0.1,
            true
        );

        // 4. Radial celebratory starburst
        spawnParticles(player.x, player.y, 22 + praise.tier * 6, ['#FFD700', '#41B6E6', '#FFFFFF', praise.color], [80, 270], [3, 7.5]);
    }
    comboActive = false;
    comboJumps = 0;
    comboTotalFloors = 0;
    comboTimer = 0;
    updateComboUI();
}

function updateComboUI() {
    if (comboActive && comboTimer > 0) {
        comboHudContainer.style.opacity = '1';
        comboCountText.textContent = `${comboJumps}x`;
        if (comboTotalFloors >= 6) {
            comboFloorsBadge.textContent = `🔥 FEVER! +${comboTotalFloors} Kat`;
            comboFloorsBadge.style.background = 'linear-gradient(90deg, #FF4081, #FF9100)';
            comboFloorsBadge.style.color = '#FFFFFF';
            comboFeverFill.style.background = 'linear-gradient(to top, #FF4081, #7C4DFF, #00E5FF, #FFD700)';
        } else {
            comboFloorsBadge.textContent = `+${comboTotalFloors} Kat`;
            comboFloorsBadge.style.background = '';
            comboFloorsBadge.style.color = '';
            comboFeverFill.style.background = '';
        }
        const pct = Math.max(0, Math.min(100, (comboTimer / COMBO_MAX_TIME) * 100));
        comboFeverFill.style.height = `${pct}%`;
    } else {
        comboHudContainer.style.opacity = '0.35';
        comboCountText.textContent = `0x`;
        comboFloorsBadge.textContent = `+0 Kat`;
        comboFloorsBadge.style.background = '';
        comboFloorsBadge.style.color = '';
        comboFeverFill.style.background = '';
        comboFeverFill.style.height = `0%`;
    }
}

function updateGame(dt) {
    if (gameState !== 'PLAYING') return;

    // Clamp dt to avoid huge jumps when switching tabs
    dt = Math.min(dt, 0.04);

    if (isBreakFeatureEnabled) {
        activePlayTime += dt;
    }

    // Update jump buffer
    if (keys.jumpBuffer > 0) {
        keys.jumpBuffer -= dt;
    }

    // Wall bounce glow decay
    if (wallGlowLeft > 0) wallGlowLeft = Math.max(0, wallGlowLeft - dt * 2.5);
    if (wallGlowRight > 0) wallGlowRight = Math.max(0, wallGlowRight - dt * 2.5);
    if (player.wallBounceTimer > 0) player.wallBounceTimer -= dt;
    if (player.stunTimer > 0) player.stunTimer = Math.max(0, player.stunTimer - dt);
    if (player.invulnTimer > 0) player.invulnTimer = Math.max(0, player.invulnTimer - dt);

    // Update moving platforms, cloud timers & spring animations
    for (let i = 0; i < platforms.length; i++) {
        const p = platforms[i];
        if (p.springBounceTimer > 0) {
            p.springBounceTimer = Math.max(0, p.springBounceTimer - dt);
        }
        if (p.isCloud && p.cloudState === 'SHAKING') {
            p.cloudTimer -= dt;
            if (p.cloudTimer <= 0) {
                poofCloudPlatform(p);
                if (player.currentPlatform === p) {
                    player.onGround = false;
                    player.currentPlatform = null;
                    player.coyoteTimer = 0.14;
                }
            }
        }
        if (!p.isMoving) continue;
        const prevX = p.x;
        p.x += p.moveDir * p.moveSpeed * dt;
        if (p.x <= p.moveMinX) {
            p.x = p.moveMinX;
            p.moveDir = 1;
        } else if (p.x >= p.moveMaxX) {
            p.x = p.moveMaxX;
            p.moveDir = -1;
        }
        p.dx = p.x - prevX;
        if (p.item && !p.item.collected) {
            p.item.x += p.dx;
        }
    }
    if (player.onGround && player.currentPlatform && player.currentPlatform.isMoving) {
        player.x += player.currentPlatform.dx;
        const minPX = WALL_WIDTH + player.radius;
        const maxPX = V_WIDTH - WALL_WIDTH - player.radius;
        if (player.x < minPX) player.x = minPX;
        if (player.x > maxPX) player.x = maxPX;
    }

    // Wind gust update (Step 5)
    const activeDiff = getActiveDifficulty();
    const windBannerEl = document.getElementById('windBanner');
    const windBannerText = document.getElementById('windBannerText');
    if (activeDiff.windEnabled && maxFloorReached >= activeDiff.windStartFloor) {
        windState.timer -= dt;
        if (windState.phase === 'IDLE') {
            windState.strength = 0;
            if (windState.timer <= 0) {
                windState.phase = 'WARNING';
                windState.dir = Math.random() < 0.5 ? 1 : -1;
                windState.timer = activeDiff.windWarnSec;
                if (windBannerEl && windBannerText) {
                    windBannerText.textContent = windState.dir > 0
                        ? '🌬️ RÜZGAR GELİYOR  → →'
                        : '← ←  RÜZGAR GELİYOR 🌬️';
                    windBannerEl.classList.remove('hidden');
                }
            }
        } else if (windState.phase === 'WARNING') {
            windState.strength = 0;
            if (windState.timer <= 0) {
                windState.phase = 'ACTIVE';
                windState.timer = activeDiff.windDurationSec;
                if (windBannerEl && windBannerText) {
                    windBannerText.textContent = windState.dir > 0
                        ? '💨 RÜZGAR ESİYOR!  → → →'
                        : '← ← ←  RÜZGAR ESİYOR! 💨';
                    windBannerEl.classList.remove('hidden');
                }
            }
        } else if (windState.phase === 'ACTIVE') {
            const elapsed = activeDiff.windDurationSec - windState.timer;
            const rampIn = Math.min(1, elapsed / 0.45);
            const rampOut = Math.min(1, Math.max(0, windState.timer) / 0.45);
            windState.strength = Math.min(rampIn, rampOut);

            // Apply gentle horizontal push (stronger in air, mild on ground)
            const groundFactor = player.onGround ? 0.36 : 1.0;
            player.vx += windState.dir * activeDiff.windForce * windState.strength * groundFactor * dt;

            // Spawn drifting wind-streak particles across camera view
            if (Math.random() < 0.55) {
                particles.push({
                    x: windState.dir > 0 ? WALL_WIDTH + 6 : V_WIDTH - WALL_WIDTH - 6,
                    y: cameraY + Math.random() * V_HEIGHT,
                    vx: windState.dir * (380 + Math.random() * 240),
                    vy: (Math.random() - 0.5) * 35,
                    size: 2.2 + Math.random() * 2.2,
                    color: Math.random() < 0.65 ? '#E0F2FE' : '#7DD3FC',
                    life: 0.55 + Math.random() * 0.35,
                    maxLife: 0.9,
                    isStar: false,
                    gravity: 0
                });
            }

            if (windState.timer <= 0) {
                windState.phase = 'IDLE';
                windState.strength = 0;
                windState.timer = activeDiff.windCooldownMin + Math.random() * (activeDiff.windCooldownMax - activeDiff.windCooldownMin);
                if (windBannerEl) windBannerEl.classList.add('hidden');
            }
        }
    } else if (windBannerEl && !windBannerEl.classList.contains('hidden')) {
        windBannerEl.classList.add('hidden');
    }

    if (typeof updateChapterBanner === 'function') {
        updateChapterBanner(dt);
    }

    // Update Enemy NPCs
    if (typeof updateEnemies === 'function') {
        updateEnemies(dt);
    }

    // Horizontal movement physics (Snappy, responsive, child-friendly grip!)
    const MAX_RUN_SPEED = 480;
    const isTurning = (player.vx > 40 && keys.left) || (player.vx < -40 && keys.right);
    // Instant grip turnaround so kids never slide off edges unintentionally:
    const ACCEL = isTurning
        ? (player.onGround ? 3100 : 2300)
        : (player.onGround ? 1580 : 1200);
    const FRICTION = player.onGround ? 1280 : 240;

    if (keys.left && !keys.right) {
        player.vx -= ACCEL * dt;
        player.facing = -1;
    } else if (keys.right && !keys.left) {
        player.vx += ACCEL * dt;
        player.facing = 1;
    } else {
        // Apply friction toward 0
        if (Math.abs(player.vx) <= FRICTION * dt) {
            player.vx = 0;
        } else {
            player.vx -= Math.sign(player.vx) * FRICTION * dt;
        }
    }

    player.vx = Math.max(-MAX_RUN_SPEED, Math.min(MAX_RUN_SPEED, player.vx));

    // Speed ratio (0.0 to 1.0) determines jump height and somersault spin!
    const speedRatio = Math.min(1, Math.abs(player.vx) / 380);

    // Update HUD Momentum Bar
    momentumBar.style.width = `${Math.round(speedRatio * 100)}%`;
    if (speedRatio >= 0.68) {
        momentumReadyBadge.style.opacity = '1';
    } else {
        momentumReadyBadge.style.opacity = '0.28';
    }

    // Shooting Star Rocket Boost active state
    if (player.rocketTimer > 0) {
        player.rocketTimer -= dt;
        player.vy = -880;
        player.onGround = false;
        player.isSpinning = true;
        player.spinAngle += 18 * dt;
        // High-speed downward plasma exhaust spray
        for (let i = 0; i < 3; i++) {
            particles.push({
                x: player.x + (Math.random() - 0.5) * 14,
                y: player.y + player.radius + 6,
                vx: (Math.random() - 0.5) * 60,
                vy: 260 + Math.random() * 420,
                size: 2.6 + Math.random() * 3.4,
                color: Math.random() < 0.65 ? '#7CE0FF' : (Math.random() < 0.5 ? '#FFFFFF' : '#FFD700'),
                life: 0.28 + Math.random() * 0.22,
                maxLife: 0.5,
                isStar: Math.random() < 0.45,
                gravity: -120
            });
        }
    } else {
        // Coyote timer decay
        if (player.coyoteTimer > 0) {
            player.coyoteTimer -= dt;
        }
        // Sustained touch jump timer decay
        if (touchJumpHoldTimer > 0) {
            touchJumpHoldTimer -= dt;
        }
        // Jump buffer timer decay
        if (keys.jumpBuffer > 0) {
            keys.jumpBuffer -= dt;
        }

        // Can jump if currently on ground OR within 140ms coyote grace window!
        const canJump = player.stunTimer <= 0 && (player.onGround || player.coyoteTimer > 0);

        // Auto-jump condition: When Doodle Jump mode is enabled and player is grounded
        const isAutoJumpTrigger = isAutoJumpEnabled && player.onGround;

        // Jump execution (Momentum-based!)
        if (canJump && (keys.jump || keys.jumpBuffer > 0 || isAutoJumpTrigger)) {
            const jumpedFrom = player.currentPlatform;
            keys.jumpBuffer = 0;
            player.coyoteTimer = 0;
            player.onGround = false;
            player.currentPlatform = null;
            if (jumpedFrom && jumpedFrom.isCloud && jumpedFrom.cloudState === 'SHAKING') {
                poofCloudPlatform(jumpedFrom);
            }
            touchJumpHoldTimer = 0.28; // Guarantees buoyant 280ms upward arc without early cut!

            // Base jump velocity + horizontal momentum bonus
            const baseJumpV = 575;
            const momentumBonusV = Math.pow(speedRatio, 1.35) * 415;
            player.vy = -(baseJumpV + momentumBonusV);

            if (speedRatio >= 0.68) {
                player.isSpinning = true;
                player.spinAngle = 0;
                sfx.playSpinJump();
                spawnParticles(player.x, player.y + 12, 16, ['#FFD700', '#41B6E6', '#FFFFFF'], [50, 170], [3, 6]);
                fx.onJump(true);
            } else {
                player.isSpinning = false;
                player.spinAngle = 0;
                sfx.playJump(speedRatio);
                spawnParticles(player.x, player.y + 14, 7, ['#41B6E6', '#FFFFFF'], [30, 100], [2, 4.5]);
                fx.onJump(false);
            }
        }

        // Variable Jump Cut: Releasing Space/Touch early softly dampens ascent (great for keyboard hops)
        // When touchJumpHoldTimer > 0, touch taps are guaranteed a full, soaring arc!
        const isJumpSustained = keys.jump || touchJumpHoldTimer > 0;
        if (!isJumpSustained && player.vy < -260) {
            player.vy += 1350 * dt;
        }

        // Gravity & Apex Float: Near the peak of a jump, reduce gravity for an airy, floaty hang-time
        if (!player.onGround) {
            let GRAVITY = 1440;
            if (Math.abs(player.vy) < 110) {
                GRAVITY = 740; // 48% lighter near jump peak!
            }
            player.vy += GRAVITY * dt;
        } else {
            player.vy = 0;
        }
    }

    // Integrate player position
    const prevY = player.y;
    player.x += player.vx * dt;
    player.y += player.vy * dt;

    // Update spin rotation in air
    if (!player.onGround && player.isSpinning) {
        player.spinAngle += player.facing * 13.5 * dt;
        if (Math.random() < 0.55) {
            particles.push({
                x: player.x + (Math.random() - 0.5) * 24,
                y: player.y + (Math.random() - 0.5) * 24,
                vx: (Math.random() - 0.5) * 40,
                vy: 20 + Math.random() * 40,
                size: 2.5 + Math.random() * 3.5,
                color: Math.random() < 0.6 ? '#FFD700' : '#41B6E6',
                life: 0.4,
                maxLife: 0.4,
                isStar: true
            });
        }
    } else if (player.onGround) {
        player.isSpinning = false;
        player.spinAngle = 0;
    }

    // Left and Right Starry Barrier Wall Collisions (Bounce WITHOUT losing speed!)
    const leftLimit = WALL_WIDTH + player.radius;
    const rightLimit = V_WIDTH - WALL_WIDTH - player.radius;

    if (player.x < leftLimit) {
        player.x = leftLimit;
        if (!player.onGround && Math.abs(player.vx) > 130) {
            // Preserve speed + slight energetic rebound boost
            player.vx = Math.min(MAX_RUN_SPEED, Math.abs(player.vx) * 1.04);
            player.facing = 1;
            player.wallBounceTimer = 0.2;
            wallGlowLeft = 1.0;
            sfx.playWallBounce();
            fx.onWallBounce('left', Math.abs(player.vx));
        } else {
            player.vx = 0;
        }
    } else if (player.x > rightLimit) {
        player.x = rightLimit;
        if (!player.onGround && Math.abs(player.vx) > 130) {
            player.vx = -Math.min(MAX_RUN_SPEED, Math.abs(player.vx) * 1.04);
            player.facing = -1;
            player.wallBounceTimer = 0.2;
            wallGlowRight = 1.0;
            sfx.playWallBounce();
            fx.onWallBounce('right', Math.abs(player.vx));
        } else {
            player.vx = 0;
        }
    }

    // If grounded on a platform, verify the player hasn't walked off its edges
    if (player.onGround && player.currentPlatform) {
        const p = player.currentPlatform;
        if (player.x + player.radius * 0.65 < p.x || player.x - player.radius * 0.65 > p.x + p.w) {
            player.onGround = false;
            player.currentPlatform = null;
            player.coyoteTimer = 0.14; // 140ms Coyote grace period!
        }
    }

    // One-way platform landing detection (only when falling downwards in the air: !player.onGround && player.vy >= 0)
    if (player.stunTimer <= 0 && !player.onGround && player.vy >= 0 && player.rocketTimer <= 0) {
        const footPrevY = prevY + player.radius;
        const footCurrY = player.y + player.radius;

        for (let i = 0; i < platforms.length; i++) {
            const p = platforms[i];
            if (p.cloudState === 'BROKEN') continue;
            if (
                footPrevY <= p.y + 10 &&
                footCurrY >= p.y &&
                player.x + player.radius * 0.68 >= p.x &&
                player.x - player.radius * 0.68 <= p.x + p.w
            ) {
                // Landed on platform p!
                const impactVy = player.vy;
                player.y = p.y - player.radius;
                player.vy = 0;
                player.onGround = true;
                player.coyoteTimer = 0;
                player.currentPlatform = p;
                player.isSpinning = false;
                player.spinAngle = 0;

                handleLandingOnFloor(p);
                if (impactVy > 120) {
                    fx.onLand(impactVy, p.floor, p.isMilestone, p.isTenth);
                }
                break;
            }
        }
    }

    // Check Collectible Items (Wish Stars & Shooting Star Rockets)
    for (let i = 0; i < platforms.length; i++) {
        const p = platforms[i];
        if (p.item && !p.item.collected) {
            p.item.phase += dt * 4;
            const dx = player.x - p.item.x;
            const dy = player.y - p.item.y;
            if (dx * dx + dy * dy < 34 * 34) {
                p.item.collected = true;
                if (p.item.type === 'WISH_STAR') {
                    wishesCollected++;
                    bonusScore += 250;
                    sfx.playStarCollect();
                    if (comboActive) {
                        comboTimer = COMBO_MAX_TIME; // Refills combo timer!
                        updateComboUI();
                    }
                    addFloatingText("★ +250", p.item.x, p.item.y - 12, "#FFD700", 0.92);
                    spawnParticles(p.item.x, p.item.y, 16, ['#FFD700', '#FFF7B2', '#41B6E6'], [50, 170], [3, 6]);
                    fx.onCollect('WISH_STAR');
                } else if (p.item.type === 'ROCKET') {
                    wishesCollected += 3;
                    bonusScore += 600;
                    player.rocketTimer = 1.05; // Rockets up ~8-10 floors!
                    sfx.playRocketBoost();
                    if (comboActive) {
                        comboTimer = COMBO_MAX_TIME;
                    }
                    addFloatingText("🌠 KAYAN YILDIZ GÜCÜ!", p.item.x, p.item.y - 18, "#41B6E6", 1.2);
                    spawnParticles(p.item.x, p.item.y, 26, ['#FFD700', '#41B6E6', '#FF66CC', '#FFFFFF'], [80, 240], [4, 7]);
                    fx.triggerShockwave(p.item.x, p.item.y, 460, 820, 32);
                    fx.onCollect('ROCKET');
                }
            }
        }
    }

    // Update Combo Fever Timer
    if (comboActive) {
        comboTimer -= dt;
        if (comboTimer <= 0) {
            cashInCombo();
        } else {
            updateComboUI();
        }
    }

    // Generate new platforms above camera
    const topVisibleY = cameraY - 300;
    while (BASE_GROUND_Y - highestGeneratedFloor * FLOOR_SPACING > topVisibleY) {
        highestGeneratedFloor++;
        platforms.push(createPlatform(highestGeneratedFloor));
    }

    // Remove platforms far below the screen to keep memory clean
    const bottomCullY = cameraY + V_HEIGHT + 220;
    while (platforms.length > 0 && platforms[0].y > bottomCullY) {
        platforms.shift();
    }

    // Camera upward tracking & continuous auto-scroll (difficulty-scaled)
    const diff = getActiveDifficulty();
    if (maxFloorReached >= diff.scrollStartFloor) {
        scrollStarted = true;
    }

    if (scrollStarted) {
        survivalTimer += dt;
        const newSpeedLevel = 1 + Math.floor(survivalTimer / diff.scrollIntervalSec);
        if (newSpeedLevel > scrollSpeedLevel) {
            scrollSpeedLevel = newSpeedLevel;
            speedWarningTimer = 3.2;
            sfx.playSpeedUp();
            fx.onSpeedUp();
            hudSpeedLevel.textContent = `Hız x${(1 + (scrollSpeedLevel - 1) * 0.18).toFixed(2)}`;
        }

        const autoScrollSpeed = diff.scrollBaseSpeed + (scrollSpeedLevel - 1) * diff.scrollStepSpeed;
        cameraY -= autoScrollSpeed * dt;
    }

    if (speedWarningTimer > 0) {
        speedWarningTimer -= dt;
        speedUpBanner.classList.remove('hidden');
    } else {
        speedUpBanner.classList.add('hidden');
    }

    // Smoothly follow player with look-ahead when jumping high
    const upwardLead = player.vy < -180 ? Math.min(110, -player.vy * 0.14) : 0;
    const targetCamY = player.y - upwardLead - V_HEIGHT * 0.42;
    if (targetCamY < cameraY) {
        cameraY += (targetCamY - cameraY) * Math.min(1, dt * 9.2);
    }

    // Update cape physics trail
    let leadX = player.x - player.facing * 6;
    let leadY = player.y + 4;
    for (let i = 0; i < player.capeNodes.length; i++) {
        const node = player.capeNodes[i];
        node.x += (leadX - node.x) * Math.min(1, dt * 18);
        node.y += (leadY + 5 - node.y) * Math.min(1, dt * 18);
        leadX = node.x - player.facing * 4;
        leadY = node.y;
    }

    // Update particles and floating texts
    for (let i = particles.length - 1; i >= 0; i--) {
        const pt = particles[i];
        if (pt.gravity) {
            pt.vy += pt.gravity * dt;
            pt.vx *= Math.pow(0.92, dt * 60);
        }
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.life -= dt;
        if (pt.life <= 0) particles.splice(i, 1);
    }

    for (let i = impactRings.length - 1; i >= 0; i--) {
        impactRings[i].life -= dt;
        if (impactRings[i].life <= 0) impactRings.splice(i, 1);
    }

    for (let i = fireworks.length - 1; i >= 0; i--) {
        const fw = fireworks[i];
        fw.x += fw.vx * dt;
        fw.y += fw.vy * dt;
        fw.life -= dt;
        fw.trailTimer += dt;

        // Sparkling rocket exhaust trail
        if (fw.trailTimer >= 0.035) {
            fw.trailTimer = 0;
            particles.push({
                x: fw.x + (Math.random() - 0.5) * 6,
                y: fw.y + 4,
                vx: (Math.random() - 0.5) * 35,
                vy: 40 + Math.random() * 55,
                size: 2.4 + Math.random() * 2.0,
                color: '#FFE55C',
                life: 0.22,
                maxLife: 0.22,
                isStar: false,
                gravity: 120
            });
        }

        if (fw.y <= fw.targetY || fw.vy >= -40 || fw.life <= 0) {
            explodeFirework(fw.x, fw.y, fw.colors, fw.shellSize);
            fireworks.splice(i, 1);
        }
    }

    for (let i = floatingTexts.length - 1; i >= 0; i--) {
        const ft = floatingTexts[i];
        ft.y += ft.vy * dt;
        ft.life -= dt;
        if (ft.life <= 0) floatingTexts.splice(i, 1);
    }

    // Update total score & HUD
    score = applyDifficultyScore(maxFloorReached * 10 + bonusScore);
    updateHudUI();

    // Check Game Over (player falls below the bottom of the camera view)
    if (player.y - player.radius > cameraY + V_HEIGHT + 36) {
        // Generous second-chance cloud for early floors (1-4)
        if (maxFloorReached <= 4 && (player.livesRecovered || 0) < 1) {
            player.livesRecovered = 1;
            player.y = cameraY + V_HEIGHT - 65;
            player.vy = -680;
            player.onGround = false;
            sfx.playJump(1.0);
            addFloatingText("✨ TEKRAR DENE!", player.x, player.y - 30, "#FFD700", 1.25, true);
            spawnParticles(player.x, player.y + 10, 16, ['#FFD700', '#41B6E6', '#FFFFFF'], [60, 180], [3, 6]);
        } else if (maxFloorReached > 0 || scrollStarted) {
            triggerGameOver();
        } else {
            // Safety net if still on floor 0
            player.y = BASE_GROUND_Y - player.radius;
            player.vy = 0;
            player.onGround = true;
        }
    }
}

function poofCloudPlatform(p) {
    if (!p || p.cloudState === 'BROKEN') return;
    p.cloudState = 'BROKEN';
    p.cloudTimer = 0;
    sfx.playPop();
    const puffs = Math.max(10, Math.round(p.w / 11));
    for (let i = 0; i < puffs; i++) {
        const px = p.x + (i / puffs) * p.w + (Math.random() - 0.5) * 10;
        particles.push({
            x: px,
            y: p.y + 6 + (Math.random() - 0.5) * 8,
            vx: (Math.random() - 0.5) * 90,
            vy: -30 - Math.random() * 80,
            size: 4 + Math.random() * 4.5,
            color: Math.random() < 0.7 ? '#FFFFFF' : '#BAE6FD',
            life: 0.35 + Math.random() * 0.25,
            maxLife: 0.6,
            isStar: false,
            gravity: 60
        });
    }
}

function handleLandingOnFloor(platform) {
    if (platform.isCloud && platform.cloudState === 'IDLE') {
        platform.cloudState = 'SHAKING';
        platform.cloudTimer = 0.55;
    }
    if (platform.isSpring) {
        platform.springBounceTimer = 0.34;
        player.onGround = false;
        player.currentPlatform = null;
        player.coyoteTimer = 0;
        player.vy = -1040;
        player.isSpinning = true;
        player.squashX = 0.72;
        player.squashY = 1.38;
        sfx.playJump(1.0);
        sfx.playStarCollect();
        spawnImpactRing(player.x, platform.y, 1.4, 0.5, '#FDE047', 48, 0.34);
        spawnParticles(player.x, platform.y, 16, ['#FDE047', '#F472B6', '#FFFFFF'], [70, 210], [3, 6.5]);
        addFloatingText('⚡ YAY!', player.x, platform.y - 26, '#FDE047', 1.0, false);
    }
    const landedFloor = platform.floor;
    const floorDiff = landedFloor - player.lastGroundedFloor;

    currentFloor = landedFloor;
    if (landedFloor > maxFloorReached) {
        if (typeof checkChapterProgression === 'function') {
            checkChapterProgression(landedFloor);
        }
        // Check if we passed a 50th floor milestone
        const prevMilestone = Math.floor(maxFloorReached / 50);
        const newMilestone = Math.floor(landedFloor / 50);
        if (newMilestone > prevMilestone && landedFloor >= 50) {
            const mFloor = newMilestone * 50;
            sfx.playMilestone();
            fx.onMilestone();
            bonusScore += 1000;

            // Grand WebGL Shockwave ripple across tower
            fx.triggerShockwave(V_WIDTH / 2, player.y, 520, 800, 36);

            // 4-rocket grand fireworks volley
            const fwPalettes = [
                ['#FFD700', '#FFA000', '#FFFFFF'],
                ['#38B6FF', '#00E5FF', '#FFFFFF'],
                ['#FF4081', '#E040FB', '#FFFFFF'],
                ['#00E676', '#69F0AE', '#FFE55C']
            ];
            for (let k = 0; k < 4; k++) {
                const sx = WALL_WIDTH + 40 + k * ((V_WIDTH - WALL_WIDTH * 2 - 80) / 3);
                spawnFireworkRocket(sx, player.y + 10, player.y - (150 + Math.random() * 110), fwPalettes[k], 38);
            }

            addFloatingText(
                MILESTONE_MESSAGES[mFloor] || `${mFloor}. KAT MUCİZESİ! +1000`,
                V_WIDTH / 2,
                player.y - 60,
                "#FFD700",
                1.5,
                true
            );
        }
        maxFloorReached = landedFloor;
    }

    // Combo Logic: Jumping 2 or more floors in a single leap starts/continues a Combo!
    if (floorDiff >= 2) {
        if (!comboActive) {
            comboActive = true;
            comboJumps = 1;
            comboTotalFloors = floorDiff;
        } else {
            comboJumps++;
            comboTotalFloors += floorDiff;
        }
        comboTimer = COMBO_MAX_TIME;
        if (comboTotalFloors > maxComboFloors) {
            maxComboFloors = comboTotalFloors;
        }
        addFloatingText(`+${floorDiff} KAT!`, player.x, player.y - 28, "#41B6E6", 0.95);
        updateComboUI();
    } else if (floorDiff === 1 || (floorDiff <= 0 && landedFloor !== player.lastGroundedFloor)) {
        // Making a single-floor jump or dropping down ends the active combo and awards points
        if (comboActive) {
            cashInCombo();
        }
    }

    player.lastGroundedFloor = landedFloor;

    // Dynamic Dilek Molası Trigger Check (Time OR Milestone reached on safe platform)
    if (isBreakFeatureEnabled && !isBreakScreenActive && gameState === 'PLAYING') {
        const timeReached = activePlayTime >= breakIntervalSeconds;
        const milestoneReached = (landedFloor >= lastBreakFloor + 35) && activePlayTime >= 90;
        if (timeReached || milestoneReached) {
            triggerBreakScreen();
        }
    }
}

function updateHudUI() {
    hudFloor.textContent = maxFloorReached;
    hudScore.textContent = score.toLocaleString('tr-TR');
    hudWishes.textContent = wishesCollected;
    if (score > savedHighScore) {
        hudHighScore.textContent = score.toLocaleString('tr-TR');
    }
}

function triggerGameOver() {
    if (comboActive) {
        cashInCombo();
    }
    score = applyDifficultyScore(maxFloorReached * 10 + bonusScore);
    gameState = 'GAMEOVER';
    sfx.playGameOver();
    fx.onGameOver();

    let isNewRecord = false;
    if (score > savedHighScore) {
        savedHighScore = score;
        localStorage.setItem(getDifficultyScoreKey(), String(savedHighScore));
        isNewRecord = true;
    }
    if (maxFloorReached > savedHighFloor) {
        savedHighFloor = maxFloorReached;
        localStorage.setItem(getDifficultyFloorKey(), String(savedHighFloor));
    }

    if (wishesCollected > 0) {
        savedTotalWishes += wishesCollected;
        localStorage.setItem(STORAGE_KEY_WISHES, String(savedTotalWishes));
    }

    // Update start screen stats pills for next time
    if (document.getElementById('startHighScore')) document.getElementById('startHighScore').textContent = savedHighScore.toLocaleString('tr-TR');
    if (document.getElementById('startHighFloor')) document.getElementById('startHighFloor').textContent = `${savedHighFloor} Kat`;
    if (document.getElementById('startTotalWishes')) document.getElementById('startTotalWishes').textContent = `★ ${savedTotalWishes}`;

    document.getElementById('goScore').textContent = score.toLocaleString('tr-TR');
    document.getElementById('goFloor').textContent = maxFloorReached;
    document.getElementById('goMaxCombo').textContent = `${maxComboFloors} Kat`;
    document.getElementById('goWishes').textContent = `★ ${wishesCollected}`;
    document.getElementById('gameOverQuote').textContent =
        INSPIRING_QUOTES[Math.floor(Math.random() * INSPIRING_QUOTES.length)];

    const badge = document.getElementById('newRecordBadge');
    if (isNewRecord && score > 0) {
        const diff = getActiveDifficulty();
        badge.textContent = `🏆 YENİ ${diff.name.toUpperCase()} REKORU!`;
        badge.classList.remove('hidden');
    } else {
        badge.classList.add('hidden');
    }

    // Confetti celebration burst
    if (typeof confetti === 'function') {
        try {
            confetti({
                particleCount: isNewRecord ? 90 : 50,
                spread: 70,
                origin: { y: 0.58 }
            });
        } catch (_) {}
    }

    gameOverScreen.classList.remove('hidden');
}

function drawStarShape(ctx, cx, cy, spikes, outerRadius, innerRadius, rotation = -Math.PI / 2) {
    let step = Math.PI / spikes;
    ctx.beginPath();
    for (let i = 0; i < spikes * 2; i++) {
        const r = i % 2 === 0 ? outerRadius : innerRadius;
        const angle = rotation + i * step;
        const x = cx + Math.cos(angle) * r;
        const y = cy + Math.sin(angle) * r;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
    }
    ctx.closePath();
}
function drawChubbyStar(ctx, cx, cy, spikes, outerR, innerR, tipR = 4.2, valleyR = 4.2, rotation = -Math.PI / 2) {
    const total = spikes * 2;
    const step = Math.PI / spikes;
    const pts = [];
    for (let i = 0; i < total; i++) {
        const isTip = (i % 2 === 0);
        const r = isTip ? outerR : innerR;
        const a = rotation + i * step;
        pts.push({
            x: cx + Math.cos(a) * r,
            y: cy + Math.sin(a) * r,
            rad: isTip ? tipR : valleyR
        });
    }
    const last = pts[total - 1];
    const first = pts[0];
    ctx.beginPath();
    ctx.moveTo((last.x + first.x) / 2, (last.y + first.y) / 2);
    for (let i = 0; i < total; i++) {
        const curr = pts[i];
        const next = pts[(i + 1) % total];
        ctx.arcTo(curr.x, curr.y, next.x, next.y, curr.rad);
    }
    ctx.closePath();
}

