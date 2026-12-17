class SoundManager {
    constructor() {
        this.ctx = null;
        this.muted = false;
        this.audioPool = {};
        this.audioSources = {
            jump: './sounds/jump.ogg',
            spin_jump: './sounds/spin_jump.ogg',
            bounce: './sounds/bounce.ogg',
            star: './sounds/star_collect.ogg',
            rocket: './sounds/rocket.ogg',
            combo: './sounds/combo.ogg',
            milestone: './sounds/milestone.ogg',
            speed_up: './sounds/speed_up.ogg',
            click: './sounds/click.ogg',
            select: './sounds/select.ogg',
            lock: './sounds/lock.ogg',
            celebration: './sounds/celebration.ogg'
        };
        this.filesLoaded = false;
    }

    init() {
        if (!this.ctx) {
            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            if (AudioCtx) {
                this.ctx = new AudioCtx();
            }
        }
        if (this.ctx && this.ctx.state === 'suspended') {
            this.ctx.resume();
        }

        if (!this.filesLoaded && typeof Audio !== 'undefined') {
            this.filesLoaded = true;
            try {
                for (const [key, path] of Object.entries(this.audioSources)) {
                    const a = new Audio();
                    a.preload = 'auto';
                    a.src = path;
                    this.audioPool[key] = a;
                }
            } catch (_) {}
        }
    }

    toggleMute() {
        this.muted = !this.muted;
        return this.muted;
    }

    playSample(name, vol = 0.5) {
        if (this.muted) return false;
        this.init();
        if (typeof triggerHapticForSound === 'function') {
            triggerHapticForSound(name);
        }
        const sample = this.audioPool[name];
        if (sample) {
            try {
                const clone = sample.cloneNode();
                clone.volume = Math.max(0, Math.min(1, vol));
                const playPromise = clone.play();
                if (playPromise !== undefined) {
                    playPromise.catch(() => {});
                }
                return true;
            } catch (_) {
                return false;
            }
        }
        return false;
    }

    playTone(freq, type, duration, startTime = 0, vol = 0.14, freqEnd = null) {
        if (this.muted || !this.ctx) return;
        try {
            const now = this.ctx.currentTime + startTime;
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = type;
            osc.frequency.setValueAtTime(freq, now);
            if (freqEnd !== null) {
                osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);
            }
            gain.gain.setValueAtTime(0.001, now);
            gain.gain.linearRampToValueAtTime(vol, now + 0.015);
            gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
            osc.connect(gain);
            gain.connect(this.ctx.destination);
            osc.start(now);
            osc.stop(now + duration + 0.02);
        } catch (e) {
            // Ignore audio context edge errors
        }
    }

    playJump(powerRatio = 0) {
        if (!this.playSample('jump', 0.45 + powerRatio * 0.2)) {
            const base = 260 + powerRatio * 120;
            this.playTone(base, 'sine', 0.18, 0, 0.14, base * 1.65);
        }
    }

    playSpinJump() {
        if (!this.playSample('spin_jump', 0.55)) {
            const notes = [440, 554.37, 659.25, 880, 1108.73];
            notes.forEach((n, i) => {
                this.playTone(n, 'triangle', 0.16, i * 0.045, 0.13, n * 1.15);
            });
        }
    }

    playWallBounce() {
        if (!this.playSample('bounce', 0.4)) {
            this.playTone(320, 'sine', 0.12, 0, 0.15, 580);
            this.playTone(640, 'triangle', 0.10, 0.03, 0.10, 880);
        }
    }

    playStarCollect() {
        if (!this.playSample('star', 0.5)) {
            this.playTone(587.33, 'sine', 0.14, 0, 0.15);
            this.playTone(880, 'triangle', 0.24, 0.06, 0.16);
            this.playTone(1174.66, 'sine', 0.28, 0.12, 0.12);
        }
    }

    playRocketBoost() {
        if (!this.playSample('rocket', 0.55)) {
            const scale = [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98];
            scale.forEach((n, i) => {
                this.playTone(n, 'triangle', 0.22, i * 0.055, 0.15);
            });
        }
    }

    playComboCashIn(tier = 1) {
        if (!this.playSample('combo', 0.5)) {
            const base = 440 + Math.min(tier, 5) * 60;
            this.playTone(base, 'triangle', 0.16, 0, 0.15);
            this.playTone(base * 1.25, 'triangle', 0.18, 0.07, 0.15);
            this.playTone(base * 1.5, 'sine', 0.30, 0.14, 0.18);
        }
    }

    playMilestone() {
        if (!this.playSample('milestone', 0.6)) {
            const fanfare = [523.25, 659.25, 783.99, 1046.5];
            fanfare.forEach((n, i) => {
                this.playTone(n, 'triangle', 0.28, i * 0.09, 0.16);
            });
        }
    }

    playSpeedUp() {
        if (!this.playSample('speed_up', 0.45)) {
            this.playTone(440, 'sawtooth', 0.14, 0, 0.08, 660);
            this.playTone(554.37, 'sawtooth', 0.18, 0.12, 0.08, 880);
        }
    }

    playGameOver() {
        if (!this.playSample('celebration', 0.6)) {
            const notes = [440, 554.37, 659.25, 880];
            notes.forEach((n, i) => {
                this.playTone(n, 'sine', 0.28, i * 0.12, 0.15, n * 1.05);
            });
        }
    }

    playPop() {
        if (!this.playSample('click', 0.45)) {
            this.playTone(600, 'sine', 0.08, 0, 0.18, 900);
        }
    }

    playSelect() {
        if (!this.playSample('select', 0.5)) {
            this.playTone(440, 'triangle', 0.10, 0, 0.16, 660);
        }
    }

    playLock() {
        if (!this.playSample('lock', 0.45)) {
            this.playTone(240, 'sawtooth', 0.14, 0, 0.12, 160);
        }
    }
}

const sfx = new SoundManager();

