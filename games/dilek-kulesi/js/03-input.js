const keys = {
    left: false,
    right: false,
    jump: false,
    jumpBuffer: 0 // Responsive jump buffer for child-friendly platforming
};

window.addEventListener('keydown', (e) => {
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') keys.left = true;
    if (e.code === 'ArrowRight' || e.code === 'KeyD') keys.right = true;
    if (e.code === 'ArrowUp' || e.code === 'Space' || e.code === 'KeyW') {
        if (!keys.jump) keys.jumpBuffer = 0.15;
        keys.jump = true;
    }
    if (e.code === 'KeyP' || e.code === 'Escape') {
        if (gameState === 'PLAYING' || gameState === 'PAUSED') {
            togglePause();
        }
    }
});

window.addEventListener('keyup', (e) => {
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') keys.left = false;
    if (e.code === 'ArrowRight' || e.code === 'KeyD') keys.right = false;
    if (e.code === 'ArrowUp' || e.code === 'Space' || e.code === 'KeyW') keys.jump = false;
});

// ==========================================
// ADVANCED MOBILE TOUCH & GAMEPAD ENGINE
// ==========================================
const dirPad = document.getElementById('mobileDirPad');
const btnTouchLeft = document.getElementById('btnTouchLeft');
const btnTouchRight = document.getElementById('btnTouchRight');
const btnTouchJump = document.getElementById('btnTouchJump');
const canvasWrapper = document.getElementById('canvasWrapper');

let dirTouchId = null;
let jumpTouchId = null;
const canvasTouchMap = new Map();

function evaluateDirTouch(clientX, clientY) {
    if (!btnTouchLeft || !btnTouchRight) return;
    const leftRect = btnTouchLeft.getBoundingClientRect();
    const rightRect = btnTouchRight.getBoundingClientRect();

    // Generous touch boundary padding for small hands
    const marginY = 25;
    const marginX = 20;

    const isOverLeft = clientX >= (leftRect.left - marginX) &&
                       clientX <= (leftRect.right + 10) &&
                       clientY >= (leftRect.top - marginY) &&
                       clientY <= (leftRect.bottom + marginY);

    const isOverRight = clientX >= (rightRect.left - 10) &&
                        clientX <= (rightRect.right + marginX) &&
                        clientY >= (rightRect.top - marginY) &&
                        clientY <= (rightRect.bottom + marginY);

    if (isOverLeft) {
        if (!keys.left) {
            keys.left = true;
            btnTouchLeft.classList.add('active-press');
            triggerHaptic(8);
        }
        if (keys.right) {
            keys.right = false;
            btnTouchRight.classList.remove('active-press');
        }
    } else if (isOverRight) {
        if (!keys.right) {
            keys.right = true;
            btnTouchRight.classList.add('active-press');
            triggerHaptic(8);
        }
        if (keys.left) {
            keys.left = false;
            btnTouchLeft.classList.remove('active-press');
        }
    } else {
        releaseDirPad();
    }
}

function releaseDirPad() {
    if (keys.left) {
        keys.left = false;
        if (btnTouchLeft) btnTouchLeft.classList.remove('active-press');
    }
    if (keys.right) {
        keys.right = false;
        if (btnTouchRight) btnTouchRight.classList.remove('active-press');
    }
}

if (dirPad) {
    dirPad.addEventListener('touchstart', (e) => {
        e.preventDefault();
        for (let i = 0; i < e.changedTouches.length; i++) {
            const t = e.changedTouches[i];
            dirTouchId = t.identifier;
            evaluateDirTouch(t.clientX, t.clientY);
            break;
        }
    }, { passive: false });

    window.addEventListener('touchmove', (e) => {
        if (dirTouchId === null) return;
        for (let i = 0; i < e.touches.length; i++) {
            const t = e.touches[i];
            if (t.identifier === dirTouchId) {
                evaluateDirTouch(t.clientX, t.clientY);
                break;
            }
        }
    }, { passive: false });

    const onDirTouchEnd = (e) => {
        if (dirTouchId === null) return;
        for (let i = 0; i < e.changedTouches.length; i++) {
            if (e.changedTouches[i].identifier === dirTouchId) {
                dirTouchId = null;
                releaseDirPad();
                break;
            }
        }
    };
    window.addEventListener('touchend', onDirTouchEnd, { passive: false });
    window.addEventListener('touchcancel', onDirTouchEnd, { passive: false });

    // Desktop Mouse Support for D-Pad
    let isDirMouseDown = false;
    dirPad.addEventListener('mousedown', (e) => {
        e.preventDefault();
        isDirMouseDown = true;
        evaluateDirTouch(e.clientX, e.clientY);
    });
    window.addEventListener('mousemove', (e) => {
        if (!isDirMouseDown) return;
        evaluateDirTouch(e.clientX, e.clientY);
    });
    window.addEventListener('mouseup', () => {
        if (isDirMouseDown) {
            isDirMouseDown = false;
            releaseDirPad();
        }
    });
}

// Multi-touch Independent Jump Button (Sustained Jump Arc Guaranteed)
if (btnTouchJump) {
    btnTouchJump.addEventListener('touchstart', (e) => {
        e.preventDefault();
        if (jumpTouchId === null && e.changedTouches.length > 0) {
            jumpTouchId = e.changedTouches[0].identifier;
            keys.jump = true;
            keys.jumpBuffer = 0.28;
            touchJumpHoldTimer = 0.28; // Guarantees full, buoyant jump arc!
            btnTouchJump.classList.add('active-press');
            triggerHaptic(12);
        }
    }, { passive: false });

    const onJumpTouchEnd = (e) => {
        if (jumpTouchId === null) return;
        for (let i = 0; i < e.changedTouches.length; i++) {
            if (e.changedTouches[i].identifier === jumpTouchId) {
                jumpTouchId = null;
                keys.jump = false;
                btnTouchJump.classList.remove('active-press');
                break;
            }
        }
    };
    window.addEventListener('touchend', onJumpTouchEnd, { passive: false });
    window.addEventListener('touchcancel', onJumpTouchEnd, { passive: false });

    // Desktop Mouse Support for Jump Button
    btnTouchJump.addEventListener('mousedown', (e) => {
        e.preventDefault();
        keys.jump = true;
        keys.jumpBuffer = 0.28;
        touchJumpHoldTimer = 0.28;
        btnTouchJump.classList.add('active-press');
        triggerHaptic(12);
    });
    window.addEventListener('mouseup', () => {
        keys.jump = false;
        btnTouchJump.classList.remove('active-press');
    });
}

// Direct On-Canvas Touch Zones:
// Left half (normX < 0.50): Steering Left / Right (Slideable)
// Right half (normX >= 0.50): Giant Jump Touch Zone with Sustained Jump Arc!
if (canvasWrapper) {
    canvasWrapper.addEventListener('touchstart', (e) => {
        if (gameState !== 'PLAYING') return;
        if (e.target.closest('button') || e.target.closest('#comboHudContainer')) return;
        e.preventDefault();

        const rect = canvasWrapper.getBoundingClientRect();
        for (let i = 0; i < e.changedTouches.length; i++) {
            const t = e.changedTouches[i];
            const normX = (t.clientX - rect.left) / rect.width;

            let side = 'jump';
            if (normX < 0.50) {
                // Left Half of Screen: Direction control
                if (normX < 0.25) {
                    side = 'left';
                    keys.left = true;
                    keys.right = false;
                    if (btnTouchLeft) btnTouchLeft.classList.add('active-press');
                    if (btnTouchRight) btnTouchRight.classList.remove('active-press');
                    triggerHaptic(8);
                } else {
                    side = 'right';
                    keys.right = true;
                    keys.left = false;
                    if (btnTouchRight) btnTouchRight.classList.add('active-press');
                    if (btnTouchLeft) btnTouchLeft.classList.remove('active-press');
                    triggerHaptic(8);
                }
            } else {
                // Right Half of Screen: Full Jump Zone!
                side = 'jump';
                keys.jump = true;
                keys.jumpBuffer = 0.28;
                touchJumpHoldTimer = 0.28;
                if (btnTouchJump) btnTouchJump.classList.add('active-press');
                triggerHaptic(12);
            }

            // Multi-finger tap: 2nd finger anywhere on screen triggers sustained jump!
            if (canvasTouchMap.size >= 1 && side !== 'jump') {
                keys.jump = true;
                keys.jumpBuffer = 0.28;
                touchJumpHoldTimer = 0.28;
                if (btnTouchJump) btnTouchJump.classList.add('active-press');
                triggerHaptic(12);
            }

            canvasTouchMap.set(t.identifier, {
                startX: t.clientX,
                startY: t.clientY,
                side
            });
        }
    }, { passive: false });

    canvasWrapper.addEventListener('touchmove', (e) => {
        if (gameState !== 'PLAYING') return;
        const rect = canvasWrapper.getBoundingClientRect();
        for (let i = 0; i < e.touches.length; i++) {
            const t = e.touches[i];
            const entry = canvasTouchMap.get(t.identifier);
            if (!entry) continue;

            // Swipe up detection anywhere on screen to launch high jump!
            const dy = t.clientY - entry.startY;
            if (dy < -30 && !keys.jump) {
                keys.jump = true;
                keys.jumpBuffer = 0.28;
                touchJumpHoldTimer = 0.28;
                if (btnTouchJump) btnTouchJump.classList.add('active-press');
                triggerHaptic(12);
            }

            // Seamless slide across left half of screen
            const normX = (t.clientX - rect.left) / rect.width;
            if (normX < 0.50) {
                if (normX < 0.25 && !keys.left) {
                    keys.left = true;
                    keys.right = false;
                    if (btnTouchLeft) btnTouchLeft.classList.add('active-press');
                    if (btnTouchRight) btnTouchRight.classList.remove('active-press');
                    entry.side = 'left';
                } else if (normX >= 0.25 && !keys.right) {
                    keys.right = true;
                    keys.left = false;
                    if (btnTouchRight) btnTouchRight.classList.add('active-press');
                    if (btnTouchLeft) btnTouchLeft.classList.remove('active-press');
                    entry.side = 'right';
                }
            } else if (entry.side !== 'jump') {
                // Moved into right half: trigger jump!
                entry.side = 'jump';
                keys.jump = true;
                keys.jumpBuffer = 0.28;
                touchJumpHoldTimer = 0.28;
                if (btnTouchJump) btnTouchJump.classList.add('active-press');
                triggerHaptic(12);
            }
        }
    }, { passive: false });

    const onCanvasTouchEnd = (e) => {
        for (let i = 0; i < e.changedTouches.length; i++) {
            const t = e.changedTouches[i];
            const entry = canvasTouchMap.get(t.identifier);
            if (entry) {
                if (entry.side === 'left') {
                    keys.left = false;
                    if (btnTouchLeft) btnTouchLeft.classList.remove('active-press');
                } else if (entry.side === 'right') {
                    keys.right = false;
                    if (btnTouchRight) btnTouchRight.classList.remove('active-press');
                } else if (entry.side === 'jump') {
                    keys.jump = false;
                    if (btnTouchJump) btnTouchJump.classList.remove('active-press');
                }
                canvasTouchMap.delete(t.identifier);
            }
        }
        if (canvasTouchMap.size === 0) {
            if (dirTouchId === null) releaseDirPad();
            if (jumpTouchId === null) {
                keys.jump = false;
                if (btnTouchJump) btnTouchJump.classList.remove('active-press');
            }
        }
    };
    canvasWrapper.addEventListener('touchend', onCanvasTouchEnd, { passive: false });
    canvasWrapper.addEventListener('touchcancel', onCanvasTouchEnd, { passive: false });
}

