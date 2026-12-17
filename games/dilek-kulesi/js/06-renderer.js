// =====================================================================
//  WEBGL RENDERER (PixiJS v8)
//  The visual layer only READS game state. Physics and game rules stay
//  inside updateGame(). The fx object translates game events into
//  purely visual effects (shake, squash & stretch, flashes).
// =====================================================================

const QUALITY_STORAGE_KEY = 'maw_dilekkulesi_quality_v1';
const QUALITY_PRESETS = {
    high:   { label: 'Yüksek', short: 'Y', bloom: true,  maxRes: 2,   bgStars: 150, maxParticles: 520, clouds: 7 },
    medium: { label: 'Orta',   short: 'O', bloom: false, maxRes: 1.5, bgStars: 100, maxParticles: 320, clouds: 5 },
    low:    { label: 'Düşük',  short: 'D', bloom: false, maxRes: 1,   bgStars: 60,  maxParticles: 160, clouds: 3 }
};
const QUALITY_ORDER = ['high', 'medium', 'low'];
const ALTITUDE_FULL_SPACE = 18000; // climbed px until the sky turns into deep space
const PLAT_PAD_X = 14;
const PLAT_PAD_TOP = 8;

const lerp = (a, b, t) => a + (b - a) * t;
const smoothstep = (a, b, v) => { const t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const easeOutBack = (t) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };
const hexToRgb = (hex) => { const n = parseInt(hex.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };

// ---------- Procedural texture factory (drawn once, cached on GPU) ----------
function makeCanvasTexture(w, h, draw, res = 2) {
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.ceil(w * res));
    c.height = Math.max(1, Math.ceil(h * res));
    const g = c.getContext('2d');
    g.scale(res, res);
    draw(g, w, h);
    const source = new PIXI.CanvasSource({ resource: c, resolution: res });
    return new PIXI.Texture({ source });
}

function roundRectPath(g, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    g.beginPath();
    g.moveTo(x + r, y);
    g.arcTo(x + w, y, x + w, y + h, r);
    g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r);
    g.arcTo(x, y, x + w, y, r);
    g.closePath();
}

function buildTextures() {
    const T = {};

    T.glow = makeCanvasTexture(128, 128, (g) => {
        const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
        r.addColorStop(0, 'rgba(255,255,255,1)');
        r.addColorStop(0.22, 'rgba(255,255,255,0.6)');
        r.addColorStop(0.55, 'rgba(255,255,255,0.16)');
        r.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = r;
        g.fillRect(0, 0, 128, 128);
    }, 1);

    T.dot = makeCanvasTexture(16, 16, (g) => {
        const r = g.createRadialGradient(8, 8, 0, 8, 8, 8);
        r.addColorStop(0, 'rgba(255,255,255,1)');
        r.addColorStop(0.45, 'rgba(255,255,255,0.85)');
        r.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = r;
        g.fillRect(0, 0, 16, 16);
    });

    T.sparkle = makeCanvasTexture(32, 32, (g) => {
        const r = g.createRadialGradient(16, 16, 0, 16, 16, 16);
        r.addColorStop(0, 'rgba(255,255,255,0.55)');
        r.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = r;
        g.fillRect(0, 0, 32, 32);
        g.fillStyle = '#FFFFFF';
        drawStarShape(g, 16, 16, 4, 14, 3);
        g.fill();
    });

    T.ring = makeCanvasTexture(64, 64, (g) => {
        g.strokeStyle = 'rgba(255,255,255,0.95)';
        g.lineWidth = 2.4;
        g.setLineDash([9, 6]);
        g.beginPath();
        g.arc(32, 32, 28, 0, Math.PI * 2);
        g.stroke();
        g.setLineDash([]);
        g.fillStyle = '#FFFFFF';
        for (let i = 0; i < 4; i++) {
            const a = i * Math.PI / 2 + Math.PI / 4;
            drawStarShape(g, 32 + Math.cos(a) * 28, 32 + Math.sin(a) * 28, 4, 4.5, 1.4);
            g.fill();
        }
    });

    T.playerStar = makeCanvasTexture(64, 64, (g) => {
        const body = g.createRadialGradient(28, 22, 2, 32, 32, 26);
        body.addColorStop(0.00, '#FFFFE8');
        body.addColorStop(0.22, '#FFE962');
        body.addColorStop(0.65, '#FFBF1A');
        body.addColorStop(0.88, '#F59E0B');
        body.addColorStop(1.00, '#D97706');

        drawChubbyStar(g, 32, 32, 5, 25, 14, 4.5, 4.5);
        g.fillStyle = body;
        g.fill();

        g.save();
        drawChubbyStar(g, 32, 32, 5, 25, 14, 4.5, 4.5);
        g.clip();

        // 3D spherical top gloss
        const gloss = g.createRadialGradient(31, 20, 2, 31, 22, 16);
        gloss.addColorStop(0.0, 'rgba(255,255,255,0.65)');
        gloss.addColorStop(0.45, 'rgba(255,255,255,0.20)');
        gloss.addColorStop(1.0, 'rgba(255,255,255,0)');
        g.fillStyle = gloss;
        g.beginPath();
        g.ellipse(31, 21, 14, 9, -0.15, 0, Math.PI * 2);
        g.fill();

        // Warm bottom cushion shade
        const rim = g.createLinearGradient(0, 36, 0, 58);
        rim.addColorStop(0.0, 'rgba(180,83,9,0)');
        rim.addColorStop(1.0, 'rgba(180,83,9,0.42)');
        g.fillStyle = rim;
        g.fillRect(0, 36, 64, 28);
        g.restore();

        // Warm golden-amber plush contour
        drawChubbyStar(g, 32, 32, 5, 25, 14, 4.5, 4.5);
        g.lineJoin = 'round';
        g.lineCap = 'round';
        g.lineWidth = 2.4;
        g.strokeStyle = '#B45309';
        g.stroke();

        // Delicate inner top rim highlight
        g.lineWidth = 1.0;
        g.strokeStyle = 'rgba(255,255,240,0.55)';
        g.stroke();
    }, 3);

    T.wishStar = makeCanvasTexture(32, 32, (g) => {
        const grad = g.createRadialGradient(14, 13, 1, 16, 16, 14);
        grad.addColorStop(0, '#FFFFFF');
        grad.addColorStop(0.4, '#FFE55C');
        grad.addColorStop(1, '#F59E0B');
        drawStarShape(g, 16, 16, 5, 12, 5.4);
        g.fillStyle = grad;
        g.fill();
        g.lineJoin = 'round';
        g.lineWidth = 1.4;
        g.strokeStyle = '#FFFBEB';
        g.stroke();
    }, 3);

    T.rocketOuter = makeCanvasTexture(36, 36, (g) => {
        const grad = g.createRadialGradient(18, 18, 2, 18, 18, 16);
        grad.addColorStop(0, '#E6FAFF');
        grad.addColorStop(0.5, '#7CE0FF');
        grad.addColorStop(1, '#1F8FD6');
        drawStarShape(g, 18, 18, 6, 15, 6.5);
        g.fillStyle = grad;
        g.fill();
        g.lineWidth = 1.2;
        g.strokeStyle = 'rgba(255,255,255,0.9)';
        g.stroke();
    }, 3);

    T.plasmaFlame = makeCanvasTexture(48, 80, (g) => {
        // Outer plasma aura
        const outerGrad = g.createRadialGradient(24, 18, 4, 24, 40, 36);
        outerGrad.addColorStop(0.0, 'rgba(65, 182, 230, 0.95)');
        outerGrad.addColorStop(0.5, 'rgba(0, 163, 224, 0.65)');
        outerGrad.addColorStop(1.0, 'rgba(0, 87, 184, 0)');
        g.fillStyle = outerGrad;
        g.beginPath();
        g.moveTo(12, 10);
        g.quadraticCurveTo(4, 42, 24, 76);
        g.quadraticCurveTo(44, 42, 36, 10);
        g.closePath();
        g.fill();

        // Core brilliant cyan-white flame
        const coreGrad = g.createLinearGradient(24, 10, 24, 58);
        coreGrad.addColorStop(0.0, '#FFFFFF');
        coreGrad.addColorStop(0.3, '#E0F7FF');
        coreGrad.addColorStop(0.7, '#41B6E6');
        coreGrad.addColorStop(1.0, 'rgba(0, 163, 224, 0)');
        g.fillStyle = coreGrad;
        g.beginPath();
        g.moveTo(16, 10);
        g.quadraticCurveTo(12, 32, 24, 56);
        g.quadraticCurveTo(36, 32, 32, 10);
        g.closePath();
        g.fill();

        // Inner hot needle point
        g.fillStyle = '#FFFFFF';
        g.beginPath();
        g.moveTo(20, 10);
        g.lineTo(24, 38);
        g.lineTo(28, 10);
        g.closePath();
        g.fill();
    }, 2);

    T.rocketInner = makeCanvasTexture(20, 20, (g) => {
        drawStarShape(g, 10, 10, 5, 9, 4);
        g.fillStyle = '#FFD700';
        g.fill();
        g.lineWidth = 1;
        g.strokeStyle = '#FFFBEB';
        g.stroke();
    }, 3);

    T.vGradient = makeCanvasTexture(4, 128, (g) => {
        const lg = g.createLinearGradient(0, 0, 0, 128);
        lg.addColorStop(0, 'rgba(255,255,255,0)');
        lg.addColorStop(1, 'rgba(255,255,255,1)');
        g.fillStyle = lg;
        g.fillRect(0, 0, 4, 128);
    }, 1);

    T.hGradient = makeCanvasTexture(64, 4, (g) => {
        const lg = g.createLinearGradient(0, 0, 64, 0);
        lg.addColorStop(0, 'rgba(255,255,255,1)');
        lg.addColorStop(0.15, 'rgba(255,255,255,0.55)');
        lg.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = lg;
        g.fillRect(0, 0, 64, 4);
    }, 1);

    T.streak = makeCanvasTexture(4, 96, (g) => {
        const lg = g.createLinearGradient(0, 0, 0, 96);
        lg.addColorStop(0, 'rgba(255,255,255,0)');
        lg.addColorStop(0.5, 'rgba(255,255,255,1)');
        lg.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = lg;
        g.fillRect(0, 0, 4, 96);
    }, 1);

    T.vignette = makeCanvasTexture(256, 256, (g) => {
        const r = g.createRadialGradient(128, 128, 60, 128, 128, 182);
        r.addColorStop(0, 'rgba(0,4,20,0)');
        r.addColorStop(1, 'rgba(0,4,20,0.85)');
        g.fillStyle = r;
        g.fillRect(0, 0, 256, 256);
    }, 1);

    T.edgeGlow = makeCanvasTexture(256, 256, (g) => {
        const r = g.createRadialGradient(128, 128, 80, 128, 128, 182);
        r.addColorStop(0, 'rgba(255,255,255,0)');
        r.addColorStop(1, 'rgba(255,255,255,1)');
        g.fillStyle = r;
        g.fillRect(0, 0, 256, 256);
    }, 1);

    // Tapered ribbon: thin/transparent at x=0 (oldest), thick/bright at x=64 (newest)
    T.trail = makeCanvasTexture(64, 18, (g) => {
        const lg = g.createLinearGradient(0, 0, 64, 0);
        lg.addColorStop(0, 'rgba(255,255,255,0)');
        lg.addColorStop(1, 'rgba(255,255,255,0.9)');
        g.fillStyle = lg;
        g.beginPath();
        g.moveTo(0, 9);
        g.quadraticCurveTo(40, 1, 64, 1);
        g.lineTo(64, 17);
        g.quadraticCurveTo(40, 17, 0, 9);
        g.closePath();
        g.fill();
    });

    // Cape ribbon: narrow at the shoulder (x=0), forked tail at x=64
    T.cape = makeCanvasTexture(64, 16, (g) => {
        const lg = g.createLinearGradient(0, 0, 64, 0);
        lg.addColorStop(0, '#0057B8');
        lg.addColorStop(0.6, '#41B6E6');
        lg.addColorStop(1, '#FFD700');
        g.fillStyle = lg;
        g.beginPath();
        g.moveTo(0, 5);
        g.lineTo(58, 0);
        g.lineTo(64, 4);
        g.lineTo(59, 8);
        g.lineTo(64, 12);
        g.lineTo(58, 16);
        g.lineTo(0, 11);
        g.closePath();
        g.fill();
        g.fillStyle = 'rgba(255,255,255,0.35)';
        g.beginPath();
        g.moveTo(0, 5);
        g.lineTo(58, 0);
        g.lineTo(58, 2);
        g.lineTo(0, 6.5);
        g.closePath();
        g.fill();
    });

    T.wall = makeCanvasTexture(WALL_WIDTH, 112, (g, w, h) => {
        const lg = g.createLinearGradient(0, 0, w, 0);
        lg.addColorStop(0, '#000a24');
        lg.addColorStop(0.6, '#001d57');
        lg.addColorStop(1, '#0a3d8f');
        g.fillStyle = lg;
        g.fillRect(0, 0, w, h);
        g.fillStyle = 'rgba(255,255,255,0.06)';
        for (let row = 0; row < 4; row++) g.fillRect(0, row * 28 + 1, w, 6);
        g.strokeStyle = 'rgba(65,182,230,0.3)';
        g.lineWidth = 1;
        for (let y = 0; y < h; y += 28) {
            g.beginPath();
            g.moveTo(0, y + 0.5);
            g.lineTo(w, y + 0.5);
            g.stroke();
        }
        for (let row = 0; row < 4; row++) {
            const x = row % 2 === 0 ? w * 0.35 : w * 0.75;
            g.beginPath();
            g.moveTo(x + 0.5, row * 28);
            g.lineTo(x + 0.5, row * 28 + 28);
            g.stroke();
        }
        g.save();
        g.shadowColor = '#FFD700';
        g.shadowBlur = 6;
        g.fillStyle = 'rgba(255,215,0,0.75)';
        drawStarShape(g, w / 2, 56, 4, 5, 1.8);
        g.fill();
        g.restore();
    }, 2);

    T.cloud = makeCanvasTexture(256, 110, (g) => {
        const blobs = [[60, 70, 42], [110, 52, 50], [165, 60, 46], [205, 74, 34], [132, 82, 40], [85, 84, 32]];
        for (const [x, y, r] of blobs) {
            const rg = g.createRadialGradient(x, y, 0, x, y, r);
            rg.addColorStop(0, 'rgba(255,255,255,0.9)');
            rg.addColorStop(0.6, 'rgba(255,255,255,0.55)');
            rg.addColorStop(1, 'rgba(255,255,255,0)');
            g.fillStyle = rg;
            g.beginPath();
            g.arc(x, y, r, 0, Math.PI * 2);
            g.fill();
        }
    }, 1);

    T.galaxy = makeCanvasTexture(512, 256, (g) => {
        g.translate(256, 128);
        g.rotate(-0.35);
        const cols = ['rgba(140,90,255,0.10)', 'rgba(65,182,230,0.10)', 'rgba(255,102,204,0.08)', 'rgba(255,215,0,0.06)'];
        for (let i = 0; i < 70; i++) {
            const x = (Math.random() - 0.5) * 520;
            const y = (Math.random() - 0.5) * 60 * (1 - Math.abs(x) / 320);
            const r = 18 + Math.random() * 46;
            const rg = g.createRadialGradient(x, y, 0, x, y, r);
            rg.addColorStop(0, cols[i % cols.length]);
            rg.addColorStop(1, 'rgba(0,0,0,0)');
            g.fillStyle = rg;
            g.beginPath();
            g.arc(x, y, r, 0, Math.PI * 2);
            g.fill();
        }
        for (let i = 0; i < 520; i++) {
            const x = (Math.random() - 0.5) * 520;
            const y = (Math.random() - 0.5) * 80 * (1 - Math.abs(x) / 340) + (Math.random() - 0.5) * 14;
            const s = Math.random() < 0.9 ? 1 : 1.8;
            g.fillStyle = `rgba(255,255,255,${0.25 + Math.random() * 0.6})`;
            g.fillRect(x, y, s, s);
        }
    }, 1);

    const skyCanvas = document.createElement('canvas');
    skyCanvas.width = 2;
    skyCanvas.height = 256;
    T.skyCanvas = skyCanvas;
    T.sky = new PIXI.Texture({ source: new PIXI.CanvasSource({ resource: skyCanvas, resolution: 1 }) });

    // ── Huysuz Kara Bulut (Storm Cloud NPC — high-DPI illustrated texture) ──
    T.stormCloud = makeCanvasTexture(68, 56, (g) => {
        const cx = 34;
        const cy = 28;

        // Soft ambient storm aura behind cloud
        const aura = g.createRadialGradient(cx, cy + 2, 6, cx, cy + 2, 30);
        aura.addColorStop(0, 'rgba(139, 92, 246, 0.35)');
        aura.addColorStop(1, 'rgba(15, 23, 42, 0)');
        g.fillStyle = aura;
        g.beginPath();
        g.arc(cx, cy + 2, 30, 0, Math.PI * 2);
        g.fill();

        // Multi-lobed plush storm-cloud silhouette
        const drawCloudBody = () => {
            g.beginPath();
            g.arc(19, 31, 12.5, Math.PI * 0.55, Math.PI * 1.48);
            g.arc(27, 20, 12.5, Math.PI * 1.05, Math.PI * 1.88);
            g.arc(41, 20, 13.0, Math.PI * 1.15, Math.PI * 1.98);
            g.arc(50, 31, 12.0, Math.PI * 1.52, Math.PI * 0.48);
            g.quadraticCurveTo(34, 46, 19, 43.5);
            g.closePath();
        };

        // Deep 3D storm-indigo gradient fill
        const bodyGrad = g.createLinearGradient(cx, 8, cx, 45);
        bodyGrad.addColorStop(0, '#64748B');
        bodyGrad.addColorStop(0.38, '#334155');
        bodyGrad.addColorStop(0.78, '#1E293B');
        bodyGrad.addColorStop(1, '#0F172A');
        drawCloudBody();
        g.fillStyle = bodyGrad;
        g.fill();

        // Soft silver-violet top rim highlight (clipped inside cloud)
        g.save();
        drawCloudBody();
        g.clip();
        const rimGrad = g.createRadialGradient(31, 11, 2, 34, 18, 24);
        rimGrad.addColorStop(0, 'rgba(226, 232, 240, 0.55)');
        rimGrad.addColorStop(0.55, 'rgba(148, 163, 184, 0.16)');
        rimGrad.addColorStop(1, 'rgba(15, 23, 42, 0)');
        g.fillStyle = rimGrad;
        g.fillRect(4, 4, 60, 34);

        // Warm golden under-bounce from lightning underneath
        const underGlow = g.createRadialGradient(cx, 44, 2, cx, 44, 18);
        underGlow.addColorStop(0, 'rgba(253, 224, 71, 0.42)');
        underGlow.addColorStop(1, 'rgba(253, 224, 71, 0)');
        g.fillStyle = underGlow;
        g.fillRect(10, 28, 48, 20);
        g.restore();

        // Crisp dark outline
        drawCloudBody();
        g.strokeStyle = '#090E1A';
        g.lineWidth = 2.2;
        g.lineJoin = 'round';
        g.stroke();

        // Rosy-violet grumpy cheeks
        g.fillStyle = 'rgba(244, 114, 182, 0.32)';
        g.beginPath();
        g.ellipse(21, 33, 4.2, 2.5, 0, 0, Math.PI * 2);
        g.ellipse(47, 33, 4.2, 2.5, 0, 0, Math.PI * 2);
        g.fill();

        // Glowing amber-gold expressive eyes
        const drawEye = (ex) => {
            g.fillStyle = '#FEF08A';
            g.beginPath();
            g.ellipse(ex, 28.5, 4.4, 5.0, 0, 0, Math.PI * 2);
            g.fill();
            g.strokeStyle = '#0F172A';
            g.lineWidth = 1.3;
            g.stroke();

            // Pupil (slightly looking forward-right)
            g.fillStyle = '#0F172A';
            g.beginPath();
            g.arc(ex + 1.0, 29.0, 2.1, 0, Math.PI * 2);
            g.fill();

            // Crisp white specular catchlight
            g.fillStyle = '#FFFFFF';
            g.beginPath();
            g.arc(ex + 0.1, 27.3, 1.05, 0, Math.PI * 2);
            g.fill();
        };
        drawEye(26.5);
        drawEye(41.5);

        // Furrowed grumpy eyebrows angled inward
        g.strokeStyle = '#090E1A';
        g.lineWidth = 2.6;
        g.lineCap = 'round';
        g.beginPath();
        g.moveTo(21.5, 22.0);
        g.lineTo(31.2, 25.4);
        g.moveTo(46.5, 22.0);
        g.lineTo(36.8, 25.4);
        g.stroke();

        // Cute grumpy frown mouth
        g.strokeStyle = '#E2E8F0';
        g.lineWidth = 1.8;
        g.lineCap = 'round';
        g.beginPath();
        g.moveTo(30.5, 36.2);
        g.quadraticCurveTo(34, 33.4, 37.5, 36.2);
        g.stroke();
    }, 3);

    T.stormBolt = makeCanvasTexture(22, 26, (g) => {
        const boltGrad = g.createLinearGradient(11, 2, 11, 24);
        boltGrad.addColorStop(0, '#FFFBEB');
        boltGrad.addColorStop(0.45, '#FDE047');
        boltGrad.addColorStop(1, '#F59E0B');
        g.fillStyle = boltGrad;
        g.strokeStyle = '#B45309';
        g.lineWidth = 1.4;
        g.lineJoin = 'round';
        g.beginPath();
        g.moveTo(13, 2);
        g.lineTo(5, 13);
        g.lineTo(11, 13);
        g.lineTo(8, 24);
        g.lineTo(17, 11);
        g.lineTo(11.5, 11);
        g.closePath();
        g.fill();
        g.stroke();
    }, 3);

    // ── Yaramaz Göktaşı (Mischievous Flying Meteor NPC — 3x illustrated texture) ──
    T.meteorBody = makeCanvasTexture(56, 56, (g) => {
        const cx = 28;
        const cy = 28;

        // Warm fiery cosmic halo
        const halo = g.createRadialGradient(cx, cy, 8, cx, cy, 26);
        halo.addColorStop(0, 'rgba(251, 146, 60, 0.45)');
        halo.addColorStop(1, 'rgba(251, 146, 60, 0)');
        g.fillStyle = halo;
        g.beginPath();
        g.arc(cx, cy, 26, 0, Math.PI * 2);
        g.fill();

        // Rounded chunky asteroid silhouette
        const drawRock = () => {
            g.beginPath();
            g.moveTo(cx + 18, cy - 2);
            g.quadraticCurveTo(cx + 17, cy - 16, cx + 3, cy - 18);
            g.quadraticCurveTo(cx - 14, cy - 19, cx - 18, cy - 4);
            g.quadraticCurveTo(cx - 20, cy + 14, cx - 4, cy + 18);
            g.quadraticCurveTo(cx + 15, cy + 18, cx + 18, cy - 2);
            g.closePath();
        };

        // 3D cosmic plum-to-terracotta rock gradient
        const rockGrad = g.createRadialGradient(cx - 5, cy - 7, 3, cx, cy, 22);
        rockGrad.addColorStop(0, '#FDBA74');
        rockGrad.addColorStop(0.35, '#EA580C');
        rockGrad.addColorStop(0.75, '#7C2D12');
        rockGrad.addColorStop(1, '#3B112B');
        drawRock();
        g.fillStyle = rockGrad;
        g.fill();

        // Subtle craters
        g.fillStyle = 'rgba(45, 10, 28, 0.38)';
        g.beginPath();
        g.arc(cx - 9, cy - 9, 3.6, 0, Math.PI * 2);
        g.arc(cx + 9, cy + 9, 3.0, 0, Math.PI * 2);
        g.arc(cx - 10, cy + 7, 2.2, 0, Math.PI * 2);
        g.fill();

        // Crisp dark outline
        drawRock();
        g.strokeStyle = '#2A0A18';
        g.lineWidth = 2.2;
        g.stroke();

        // Playful mischievous glowing eyes
        const drawEye = (ex) => {
            g.fillStyle = '#FEF9C3';
            g.beginPath();
            g.ellipse(ex, cy - 1, 3.8, 4.4, 0, 0, Math.PI * 2);
            g.fill();
            g.strokeStyle = '#2A0A18';
            g.lineWidth = 1.2;
            g.stroke();

            g.fillStyle = '#1E1B4B';
            g.beginPath();
            g.arc(ex + 1.1, cy - 0.5, 1.9, 0, Math.PI * 2);
            g.fill();

            g.fillStyle = '#FFFFFF';
            g.beginPath();
            g.arc(ex + 0.2, cy - 2.2, 0.95, 0, Math.PI * 2);
            g.fill();
        };
        drawEye(cx - 5.5);
        drawEye(cx + 6.5);

        // Cheeky mischievous grin
        g.strokeStyle = '#FEF08A';
        g.lineWidth = 2.0;
        g.lineCap = 'round';
        g.beginPath();
        g.moveTo(cx - 4.5, cy + 7.2);
        g.quadraticCurveTo(cx + 1, cy + 11.4, cx + 6.5, cy + 6.8);
        g.stroke();
    }, 3);

    T.meteorFlame = makeCanvasTexture(44, 30, (g) => {
        // Tapered fiery comet tail pointing left (flipped when dir < 0)
        const grad = g.createLinearGradient(42, 15, 2, 15);
        grad.addColorStop(0, 'rgba(254, 240, 138, 0.95)');
        grad.addColorStop(0.45, 'rgba(251, 146, 60, 0.78)');
        grad.addColorStop(1, 'rgba(192, 132, 252, 0)');
        g.fillStyle = grad;
        g.beginPath();
        g.moveTo(42, 6);
        g.quadraticCurveTo(18, 2, 2, 15);
        g.quadraticCurveTo(18, 28, 42, 24);
        g.closePath();
        g.fill();
    }, 3);

    return T;
}

const platformTextureCache = new Map();

function getPlatformTexture(kind, width) {
    const bw = Math.max(40, Math.round(width / 6) * 6);
    const key = `${kind}_${bw}`;
    const cached = platformTextureCache.get(key);
    if (cached) return cached;

    const slabH = kind === 'milestone' ? 18 : 12;
    const puffDepth = kind === 'milestone' ? 16 : 14;
    const texW = bw + PLAT_PAD_X * 2;
    const texH = PLAT_PAD_TOP + slabH + puffDepth + 10;
    const palette = {
        normal: {
            slab: ['#3DB4F2', '#1474C4', '#0A4B92'],
            slabStroke: '#073B75',
            slabTopRim: '#A0E3FF',
            puffTop: '#68B6E0',
            puffBottom: '#18558A',
            puffShadow: 'rgba(3, 20, 48, 0.5)',
            sparkle: '#E8F6FF'
        },
        spring: {
            slab: ['#F472B6', '#DB2777', '#9D174D'],
            slabStroke: '#6B0F38',
            slabTopRim: '#FDE047',
            puffTop: '#F9A8D4',
            puffBottom: '#9D174D',
            puffShadow: 'rgba(55, 8, 30, 0.45)',
            sparkle: '#FEF08A'
        },
        cloud: {
            slab: ['#FFFFFF', '#E0F2FE', '#BAE6FD'],
            slabStroke: '#7DD3FC',
            slabTopRim: '#FFFFFF',
            puffTop: '#FFFFFF',
            puffBottom: '#93C5FD',
            puffShadow: 'rgba(15, 45, 90, 0.35)',
            sparkle: '#FFFFFF'
        },
        moving: {
            slab: ['#2EE6C5', '#0D9488', '#065F5B'],
            slabStroke: '#043F3C',
            slabTopRim: '#B8FFF1',
            puffTop: '#5EEAD4',
            puffBottom: '#0F766E',
            puffShadow: 'rgba(2, 32, 30, 0.5)',
            sparkle: '#E6FFFA'
        },
        tenth: {
            slab: ['#FDC830', '#E6820E', '#A14E04'],
            slabStroke: '#7A3800',
            slabTopRim: '#FFF0B0',
            puffTop: '#DE9F35',
            puffBottom: '#803A00',
            puffShadow: 'rgba(40, 15, 0, 0.5)',
            sparkle: '#FFF8D6'
        },
        milestone: {
            slab: ['#FFE066', '#38B6FF', '#A055E8', '#FFE066'],
            slabStroke: '#052C60',
            slabTopRim: '#FFFFFF',
            puffTop: '#8AD0FA',
            puffBottom: '#1E5899',
            puffShadow: 'rgba(2, 16, 42, 0.55)',
            sparkle: '#FFE600'
        }
    }[kind];

    const tex = makeCanvasTexture(texW, texH, (g) => {
        const x0 = PLAT_PAD_X;
        const y0 = PLAT_PAD_TOP;

        // 1. Soft atmospheric cloud underside
        const count = Math.max(3, Math.round(bw / 13));
        const puffY = y0 + slabH + puffDepth * 0.38;

        // Soft ambient drop shadow underneath cloud
        g.fillStyle = palette.puffShadow;
        g.beginPath();
        for (let i = 0; i <= count; i++) {
            const px = x0 + (i / count) * bw;
            const edge = (i === 0 || i === count) ? 0.7 : 1;
            const pr = (8 + ((i * 7919) % 5)) * edge;
            g.moveTo(px + pr, puffY + 3);
            g.arc(px, puffY + 3, pr, 0, Math.PI * 2);
        }
        g.fill();

        // Main cloud body gradient
        const pg = g.createLinearGradient(0, y0 + slabH * 0.5, 0, y0 + slabH + puffDepth);
        pg.addColorStop(0, palette.puffTop);
        pg.addColorStop(1, palette.puffBottom);
        g.fillStyle = pg;
        g.beginPath();
        for (let i = 0; i <= count; i++) {
            const px = x0 + (i / count) * bw;
            const edge = (i === 0 || i === count) ? 0.7 : 1;
            const pr = (8 + ((i * 7919) % 5)) * edge;
            g.moveTo(px + pr, puffY);
            g.arc(px, puffY, pr, 0, Math.PI * 2);
        }
        g.fill();

        // Gentle top highlight on cloud puffs (soft, NOT blinding white!)
        g.fillStyle = 'rgba(255,255,255,0.18)';
        g.beginPath();
        for (let i = 0; i <= count; i++) {
            const px = x0 + (i / count) * bw - 1;
            const edge = (i === 0 || i === count) ? 0.6 : 1;
            const pr = (5 + ((i * 31) % 3)) * edge;
            g.moveTo(px + pr, puffY - 2.5);
            g.arc(px, puffY - 2.5, pr, 0, Math.PI * 2);
        }
        g.fill();

        // 2. Crystal slab (the actual standing surface)
        let sg;
        if (kind === 'milestone') {
            sg = g.createLinearGradient(x0, 0, x0 + bw, 0);
            sg.addColorStop(0.0, '#FFD700');
            sg.addColorStop(0.3, '#38B6FF');
            sg.addColorStop(0.7, '#A055E8');
            sg.addColorStop(1.0, '#FFD700');
        } else {
            sg = g.createLinearGradient(0, y0, 0, y0 + slabH);
            sg.addColorStop(0.0, palette.slab[0]);
            sg.addColorStop(0.5, palette.slab[1]);
            sg.addColorStop(1.0, palette.slab[2]);
        }
        roundRectPath(g, x0, y0, bw, slabH, Math.min(6, slabH / 2));
        g.fillStyle = sg;
        g.fill();

        // Crisp dark contrasting outline
        g.lineWidth = 1.4;
        g.strokeStyle = palette.slabStroke;
        g.stroke();

        // Clip inner highlights
        g.save();
        roundRectPath(g, x0, y0, bw, slabH, Math.min(6, slabH / 2));
        g.clip();

        // Elegant fine top rim reflection
        g.fillStyle = palette.slabTopRim;
        g.fillRect(x0 + 2, y0 + 0.8, bw - 4, 1.4);

        // Gentle subtle crystal facet reflections (soft, NOT white stripes!)
        g.fillStyle = 'rgba(255,255,255,0.08)';
        for (let sx = x0 + 12; sx < x0 + bw; sx += 40) {
            g.beginPath();
            g.moveTo(sx, y0 + slabH);
            g.lineTo(sx + 7, y0);
            g.lineTo(sx + 14, y0);
            g.lineTo(sx + 7, y0 + slabH);
            g.closePath();
            g.fill();
        }
        g.restore();

        // 3. Tiny sparkles embedded in the cloud
        g.fillStyle = palette.sparkle;
        const sparkCount = Math.max(2, Math.round(bw / 45));
        for (let i = 0; i < sparkCount; i++) {
            const sx = x0 + ((i + 0.5) / sparkCount) * bw + ((i * 37) % 11) - 5;
            const sy = y0 + slabH + 4 + ((i * 53) % 7);
            drawStarShape(g, sx, sy, 4, 2.5, 0.9);
            g.fill();
        }
    }, 2);

    platformTextureCache.set(key, tex);
    return tex;
}

let textResolution = 2;
function makeText(str, style) {
    const t = new PIXI.Text({ text: str, style, resolution: textResolution });
    t.anchor.set(0.5);
    return t;
}

const SKY_KEYS = [
    { p: 0.00, c: ['#041a52', '#08398a', '#1563b8'] },
    { p: 0.22, c: ['#0b1450', '#26338f', '#5b4bb0'] },
    { p: 0.50, c: ['#070a2e', '#171a5e', '#3a2a7a'] },
    { p: 1.00, c: ['#010108', '#04061c', '#0e0b30'] }
].map((k) => ({ p: k.p, c: k.c.map(hexToRgb) }));

function skyColorsAt(p) {
    let i = 0;
    while (i < SKY_KEYS.length - 2 && p > SKY_KEYS[i + 1].p) i++;
    const a = SKY_KEYS[i];
    const b = SKY_KEYS[i + 1];
    const t = clamp01((p - a.p) / (b.p - a.p));
    return a.c.map((ca, idx) => {
        const cb = b.c[idx];
        return `rgb(${Math.round(lerp(ca[0], cb[0], t))},${Math.round(lerp(ca[1], cb[1], t))},${Math.round(lerp(ca[2], cb[2], t))})`;
    });
}


function rainbowColor(hue) {
    const h = (hue % 360 + 360) % 360;
    const c = 1, x = 1 - Math.abs((h / 60) % 2 - 1);
    let r = 0, g = 0, b = 0;
    if (h < 60) { r = c; g = x; }
    else if (h < 120) { r = x; g = c; }
    else if (h < 180) { g = c; b = x; }
    else if (h < 240) { g = x; b = c; }
    else if (h < 300) { r = x; b = c; }
    else { r = c; b = x; }
    return ((Math.round(r * 255) << 16) | (Math.round(g * 255) << 8) | Math.round(b * 255));
}

async function createRenderer(canvasEl, wrapper) {
    const savedQuality = localStorage.getItem(QUALITY_STORAGE_KEY);
    let quality = QUALITY_PRESETS[savedQuality] ? savedQuality : 'high';
    let qualityLocked = !!QUALITY_PRESETS[savedQuality]; // manual choice disables auto-downgrade
    const dpr = window.devicePixelRatio || 1;
    const resFor = (q) => Math.min(dpr, QUALITY_PRESETS[q].maxRes);

    const app = new PIXI.Application();
    await app.init({
        canvas: canvasEl,
        width: Math.max(1, wrapper.clientWidth),
        height: Math.max(1, wrapper.clientHeight),
        backgroundColor: 0x000814,
        antialias: true,
        autoDensity: true,
        resolution: resFor(quality),
        preference: 'webgl',
        powerPreference: 'high-performance'
    });

    const T = buildTextures();
    const stage = app.stage;

    // ---------- Layer tree ----------
    const bgLayer = new PIXI.Container();   // screen space: sky, stars, nebulae, clouds
    const game = new PIXI.Container();      // uniformly scaled V_WIDTH x V_HEIGHT playfield
    const overlay = new PIXI.Container();   // screen space: vignette, fever edge, flashes
    stage.addChild(bgLayer, game, overlay);

    const sky = new PIXI.Sprite(T.sky);
    bgLayer.addChild(sky);

    const galaxy = new PIXI.Sprite(T.galaxy);
    galaxy.anchor.set(0.5);
    galaxy.blendMode = 'add';
    galaxy.alpha = 0;
    bgLayer.addChild(galaxy);

    const nebulae = [
        { tint: 0x41B6E6, alpha: 0.20, x: 0.28, y: 200, depth: 0.12, size: 420 },
        { tint: 0xFFD700, alpha: 0.12, x: 0.78, y: 520, depth: 0.18, size: 380 },
        { tint: 0xB46CFF, alpha: 0.16, x: 0.55, y: 860, depth: 0.09, size: 480 }
    ].map((n) => {
        const s = new PIXI.Sprite(T.glow);
        s.anchor.set(0.5);
        s.blendMode = 'add';
        s.tint = n.tint;
        bgLayer.addChild(s);
        return Object.assign(n, { sprite: s });
    });

    const starLayer = new PIXI.Container();
    bgLayer.addChild(starLayer);
    const bgStarSprites = [];
    for (let i = 0; i < QUALITY_PRESETS.high.bgStars; i++) {
        const s = new PIXI.Sprite(T.dot);
        s.anchor.set(0.5);
        s.blendMode = 'add';
        const roll = Math.random();
        s.tint = roll < 0.25 ? 0xFFE27A : (roll < 0.45 ? 0xBFE9FF : 0xFFFFFF);
        starLayer.addChild(s);
        bgStarSprites.push({
            sprite: s,
            u: Math.random(),
            v: Math.random(),
            size: 0.6 + Math.random() * 1.9,
            depth: 0.04 + Math.random() * 0.3,
            tw: 1.2 + Math.random() * 3.2,
            ph: Math.random() * Math.PI * 2
        });
    }

    const shooting = {
        streak: new PIXI.Sprite(T.streak),
        head: new PIXI.Sprite(T.dot),
        active: false,
        timer: 2 + Math.random() * 4,
        x: 0, y: 0, vx: 0, vy: 0, life: 0
    };
    shooting.streak.anchor.set(0.5, 1);
    shooting.streak.blendMode = 'add';
    shooting.head.anchor.set(0.5);
    shooting.head.blendMode = 'add';
    shooting.streak.visible = false;
    shooting.head.visible = false;
    bgLayer.addChild(shooting.streak, shooting.head);

    const cloudLayer = new PIXI.Container();
    bgLayer.addChild(cloudLayer);
    const clouds = [];
    for (let i = 0; i < QUALITY_PRESETS.high.clouds; i++) {
        const s = new PIXI.Sprite(T.cloud);
        s.anchor.set(0.5);
        s.tint = 0xCFE8FF;
        cloudLayer.addChild(s);
        clouds.push({
            sprite: s,
            u: Math.random(),
            v: i / QUALITY_PRESETS.high.clouds + Math.random() * 0.08,
            depth: 0.25 + Math.random() * 0.25,
            speed: (Math.random() < 0.5 ? -1 : 1) * (4 + Math.random() * 8),
            scale: 0.8 + Math.random() * 1.1,
            alpha: 0.06 + Math.random() * 0.08
        });
    }

    // ---------- Playfield ----------
    const sideShadeL = new PIXI.Sprite(T.hGradient);
    sideShadeL.tint = 0x000814;
    sideShadeL.alpha = 0.9;
    sideShadeL.scale.set(-700 / 64, V_HEIGHT / 4);
    sideShadeL.x = 0;
    const sideShadeR = new PIXI.Sprite(T.hGradient);
    sideShadeR.tint = 0x000814;
    sideShadeR.alpha = 0.9;
    sideShadeR.scale.set(700 / 64, V_HEIGHT / 4);
    sideShadeR.x = V_WIDTH;

    const world = new PIXI.Container();
    const platformLayer = new PIXI.Container();
    const itemLayer = new PIXI.Container();
    const enemyLayer = new PIXI.Container();
    const trailPoints = Array.from({ length: 18 }, () => new PIXI.Point(V_WIDTH / 2, BASE_GROUND_Y));
    const trailRope = new PIXI.MeshRope({ texture: T.trail, points: trailPoints, textureScale: 0 });
    trailRope.blendMode = 'add';
    trailRope.alpha = 0;
    const capePoints = Array.from({ length: 7 }, () => new PIXI.Point(V_WIDTH / 2, BASE_GROUND_Y));
    const capeRope = new PIXI.MeshRope({ texture: T.cape, points: capePoints, textureScale: 0 });
    const playerLayer = new PIXI.Container();
    const particleLayer = new PIXI.Container();
    const textLayer = new PIXI.Container();
    const ringLayer = new PIXI.Container();
    world.addChild(platformLayer, itemLayer, enemyLayer, ringLayer, trailRope, capeRope, playerLayer, particleLayer, textLayer);

    const worldMask = new PIXI.Graphics().rect(0, 0, V_WIDTH, V_HEIGHT).fill(0xFFFFFF);
    world.mask = worldMask;

    const speedLineLayer = new PIXI.Container();
    speedLineLayer.alpha = 0;
    speedLineLayer.visible = false;
    const speedLines = [];
    for (let i = 0; i < 48; i++) {
        const s = new PIXI.Sprite(T.streak);
        s.anchor.set(0.5);
        s.blendMode = 'add';
        const cols = [0x00E5FF, 0x41B6E6, 0xFFD700, 0xFFFFFF];
        s.tint = cols[i % cols.length];
        speedLineLayer.addChild(s);
        speedLines.push({
            sprite: s,
            x: WALL_WIDTH + 8 + Math.random() * (V_WIDTH - WALL_WIDTH * 2 - 16),
            y: Math.random() * V_HEIGHT,
            speed: 1500 + Math.random() * 1100,
            len: 1.4 + Math.random() * 1.8
        });
    }
    const wallL = new PIXI.TilingSprite({ texture: T.wall, width: WALL_WIDTH, height: V_HEIGHT });
    const wallR = new PIXI.TilingSprite({ texture: T.wall, width: WALL_WIDTH, height: V_HEIGHT });
    wallR.scale.x = -1;
    wallR.x = V_WIDTH;
    const edgeL = new PIXI.Sprite(T.hGradient);
    edgeL.blendMode = 'add';
    edgeL.x = WALL_WIDTH;
    edgeL.scale.set(22 / 64, V_HEIGHT / 4);
    const edgeR = new PIXI.Sprite(T.hGradient);
    edgeR.blendMode = 'add';
    edgeR.x = V_WIDTH - WALL_WIDTH;
    edgeR.scale.set(-22 / 64, V_HEIGHT / 4);
    const lineL = new PIXI.Graphics().rect(WALL_WIDTH - 1, 0, 2, V_HEIGHT).fill({ color: 0x41B6E6, alpha: 0.35 });
    const lineR = new PIXI.Graphics().rect(V_WIDTH - WALL_WIDTH - 1, 0, 2, V_HEIGHT).fill({ color: 0x41B6E6, alpha: 0.35 });

    const dangerGlow = new PIXI.Sprite(T.vGradient);
    dangerGlow.blendMode = 'add';
    dangerGlow.tint = 0xFF5C8A;
    dangerGlow.x = WALL_WIDTH;
    dangerGlow.y = V_HEIGHT - 170;
    dangerGlow.scale.set((V_WIDTH - WALL_WIDTH * 2) / 4, 170 / 128);
    dangerGlow.alpha = 0;

    game.addChild(sideShadeL, sideShadeR, world, worldMask, speedLineLayer, wallL, wallR, edgeL, edgeR, lineL, lineR, dangerGlow);

    const vignette = new PIXI.Sprite(T.vignette);
    vignette.alpha = 0.5;
    const feverEdge = new PIXI.Sprite(T.edgeGlow);
    feverEdge.blendMode = 'add';
    feverEdge.alpha = 0;
    const flashSprite = new PIXI.Sprite(PIXI.Texture.WHITE);
    flashSprite.blendMode = 'add';
    flashSprite.tint = 0xFFD700;
    flashSprite.alpha = 0;
    overlay.addChild(vignette, feverEdge, flashSprite);

    // ---------- Player ----------
    const playerOuter = new PIXI.Container();
    const playerGlow = new PIXI.Sprite(T.glow);
    playerGlow.anchor.set(0.5);
    playerGlow.blendMode = 'add';
    playerGlow.tint = 0xF59E0B;
    playerGlow.alpha = 0.22;
    const playerRing = new PIXI.Sprite(T.ring);
    playerRing.anchor.set(0.5);
    playerRing.blendMode = 'add';
    playerRing.tint = 0xFFE27A;
    playerRing.alpha = 0;

    const playerFlame = new PIXI.Sprite(T.plasmaFlame);
    playerFlame.anchor.set(0.5, 0);
    playerFlame.blendMode = 'add';
    playerFlame.visible = false;
    playerFlame.position.set(0, 14);

    const playerInner = new PIXI.Container();
    const playerBody = new PIXI.Sprite(T.playerStar);
    playerBody.anchor.set(0.5);

    const face = new PIXI.Container();
    const eyeL = new PIXI.Graphics()
        .ellipse(0, 0, 2.7, 3.8).fill(0x071D49)
        .ellipse(0, 1.2, 2.0, 1.3).fill({ color: 0x3AA8E0, alpha: 0.65 })
        .circle(-1.0, -1.6, 1.25).fill(0xFFFFFF)
        .circle(1.1, 1.2, 0.65).fill({ color: 0xFFFFFF, alpha: 0.85 });
    eyeL.position.set(-6.2, -1.5);

    const eyeR = new PIXI.Graphics()
        .ellipse(0, 0, 2.7, 3.8).fill(0x071D49)
        .ellipse(0, 1.2, 2.0, 1.3).fill({ color: 0x3AA8E0, alpha: 0.65 })
        .circle(-1.0, -1.6, 1.25).fill(0xFFFFFF)
        .circle(1.1, 1.2, 0.65).fill({ color: 0xFFFFFF, alpha: 0.85 });
    eyeR.position.set(6.2, -1.5);

    const eyes = new PIXI.Container();
    eyes.addChild(eyeL, eyeR);

    const cheeks = new PIXI.Graphics()
        .ellipse(-10.2, 2.2, 3.6, 2.1).fill({ color: 0xFF5C8A, alpha: 0.58 })
        .ellipse(10.2, 2.2, 3.6, 2.1).fill({ color: 0xFF5C8A, alpha: 0.58 });

    const mouthSmile = new PIXI.Graphics()
        .moveTo(-3.2, 1.6)
        .quadraticCurveTo(0, 4.2, 3.2, 1.6)
        .stroke({ width: 1.8, color: 0x071D49, cap: 'round' })
        .ellipse(0, 2.4, 1.6, 1.0).fill({ color: 0xFF6584, alpha: 0.8 });

    const mouthGrin = new PIXI.Graphics()
        .moveTo(-3.8, 0.8)
        .quadraticCurveTo(0, 0.2, 3.8, 0.8)
        .quadraticCurveTo(0, 5.2, -3.8, 0.8)
        .fill(0x071D49)
        .ellipse(0, 3.2, 2.2, 1.3).fill(0xFF6584);

    const mouthOh = new PIXI.Graphics()
        .ellipse(0, 2.6, 2.0, 2.8).fill(0x071D49)
        .ellipse(0, 3.2, 1.2, 1.4).fill(0xFF6584);

    face.addChild(cheeks, eyes, mouthSmile, mouthGrin, mouthOh);
    playerInner.addChild(playerBody, face);
    playerOuter.addChild(playerGlow, playerRing, playerFlame, playerInner);
    playerLayer.addChild(playerOuter);

    // ---------- Post-processing ----------
    let bloom = null;
    if (PIXI.filters && PIXI.filters.AdvancedBloomFilter) {
        try {
            bloom = new PIXI.filters.AdvancedBloomFilter({ threshold: 0.85, bloomScale: 0.32, brightness: 1.0, blur: 3.5, quality: 4 });
        } catch (e) {
            bloom = null;
        }
    }


    let shockwave = null;
    if (PIXI.filters && PIXI.filters.ShockwaveFilter) {
        try {
            shockwave = new PIXI.filters.ShockwaveFilter({
                center: { x: V_WIDTH / 2, y: V_HEIGHT / 2 },
                speed: 720,
                amplitude: 32,
                wavelength: 140,
                brightness: 1.15,
                radius: 460,
                time: 999
            });
            shockwave.enabled = false;
        } catch (e) {
            shockwave = null;
        }
    }

    let rgbSplit = null;
    if (PIXI.filters && PIXI.filters.RGBSplitFilter) {
        try {
            rgbSplit = new PIXI.filters.RGBSplitFilter({ red: { x: 0, y: 0 }, green: { x: 0, y: 0 }, blue: { x: 0, y: 0 } });
            rgbSplit.enabled = false;
        } catch (e) {
            rgbSplit = null;
        }
    }
    stage.filterArea = app.screen;

    // ---------- Runtime state ----------
    const activePlatformViews = new Set();
    const activeItemViews = new Set();
    const activeEnemyViews = new Set();
    const activeTextViews = new Set();
    const particlePool = [];
    const impactRingPool = [];
    const perf = { acc: 0, n: 0, grace: 1.5 };
    let frameStamp = 0;
    let gameScale = 1;
    let baseX = 0;
    let baseY = 0;
    let lastSkyP = -1;
    let blinkTimer = 2.5;
    let feverEmitterTimer = 0;
    let blinkT = 0;
    let faceX = 0;
    let feverAlpha = 0;
    let dangerAlpha = 0;

    function layout() {
        const W = app.screen.width;
        const H = app.screen.height;
        gameScale = Math.min(W / V_WIDTH, H / V_HEIGHT);
        baseX = (W - V_WIDTH * gameScale) / 2;
        baseY = (H - V_HEIGHT * gameScale) / 2;
        game.scale.set(gameScale);
        sky.width = W;
        sky.height = H;
        vignette.width = W;
        vignette.height = H;
        feverEdge.width = W;
        feverEdge.height = H;
        flashSprite.width = W;
        flashSprite.height = H;
        textResolution = Math.min(3, app.renderer.resolution * gameScale);
    }

    function resize() {
        const w = Math.max(1, wrapper.clientWidth);
        const h = Math.max(1, wrapper.clientHeight);
        app.renderer.resize(w, h, resFor(quality));
        layout();
    }

    function updateQualityButton() {
        const label = document.getElementById('qualityLabel');
        const btn = document.getElementById('btnQuality');
        if (label) label.textContent = QUALITY_PRESETS[quality].short;
        if (btn) btn.title = `Grafik Kalitesi: ${QUALITY_PRESETS[quality].label}`;
    }

    function applyQuality(q, persist) {
        quality = q;
        const preset = QUALITY_PRESETS[q];
        const activeFilters = [];
        if (preset.bloom && bloom) activeFilters.push(bloom);
        if (shockwave) activeFilters.push(shockwave);
        if (rgbSplit) activeFilters.push(rgbSplit);
        stage.filters = activeFilters.length > 0 ? activeFilters : null;
        bgStarSprites.forEach((s, i) => { s.sprite.visible = i < preset.bgStars; });
        clouds.forEach((c, i) => { c.sprite.visible = i < preset.clouds; });
        if (persist) {
            localStorage.setItem(QUALITY_STORAGE_KEY, q);
            qualityLocked = true;
        }
        resize();
        updateQualityButton();
    }

    function monitorPerformance(deltaMS) {
        if (qualityLocked || gameState !== 'PLAYING') {
            perf.acc = 0;
            perf.n = 0;
            return;
        }
        if (perf.grace > 0) {
            perf.grace -= deltaMS / 1000;
            return;
        }
        perf.acc += deltaMS;
        perf.n++;
        if (perf.n >= 150) {
            const avg = perf.acc / perf.n;
            perf.acc = 0;
            perf.n = 0;
            const idx = QUALITY_ORDER.indexOf(quality);
            if (avg > 24 && idx < QUALITY_ORDER.length - 1) {
                applyQuality(QUALITY_ORDER[idx + 1], false);
                perf.grace = 1.5;
            }
        }
    }

    function updateSky(p) {
        if (Math.abs(p - lastSkyP) < 0.002) return;
        lastSkyP = p;
        const camFloor = Math.max(0, (BASE_GROUND_Y - (cameraY + V_HEIGHT * 0.5)) / FLOOR_SPACING);
        const cols = (typeof getChapterSkyColors === 'function')
            ? getChapterSkyColors(camFloor)
            : skyColorsAt(p);
        const g = T.skyCanvas.getContext('2d');
        const lg = g.createLinearGradient(0, 0, 0, 256);
        lg.addColorStop(0, cols[0]);
        lg.addColorStop(0.55, cols[1]);
        lg.addColorStop(1, cols[2]);
        g.fillStyle = lg;
        g.fillRect(0, 0, 2, 256);
        T.sky.source.update();
    }

    function updateBackground(dt, time, altitude, W, H, S) {
        const preset = QUALITY_PRESETS[quality];
        const camShift = -cameraY * S;

        const starBoost = 0.65 + 0.35 * altitude;
        for (let i = 0; i < preset.bgStars && i < bgStarSprites.length; i++) {
            const st = bgStarSprites[i];
            const y = ((st.v * H + camShift * st.depth) % H + H) % H;
            st.sprite.position.set(st.u * W, y);
            const tw = REDUCED_MOTION ? 0.8 : 0.55 + 0.45 * Math.sin(time * st.tw + st.ph);
            st.sprite.alpha = tw * starBoost;
            st.sprite.scale.set((st.size * 2.4 * S) / 16);
        }

        for (const n of nebulae) {
            const span = H + 600 * S;
            const y = ((n.y * S + camShift * n.depth) % span + span) % span - 300 * S;
            n.sprite.position.set(n.x * W, y);
            n.sprite.scale.set((n.size * S) / 128);
            n.sprite.alpha = n.alpha * (0.8 + 0.4 * altitude);
        }

        galaxy.alpha = smoothstep(0.18, 0.7, altitude) * 0.95;
        galaxy.visible = galaxy.alpha > 0.01;
        if (galaxy.visible) {
            galaxy.position.set(W * 0.5, H * 0.36);
            galaxy.scale.set(Math.max(W / 512, H / 400) * 1.15);
            galaxy.rotation = -0.15 + altitude * 0.25;
        }

        const cloudFade = 1 - smoothstep(0.06, 0.38, altitude);
        cloudLayer.visible = cloudFade > 0.01;
        if (cloudLayer.visible) {
            const spanX = W + 320 * S;
            const spanY = H + 240 * S;
            for (let i = 0; i < preset.clouds && i < clouds.length; i++) {
                const c = clouds[i];
                const x = ((c.u * spanX + time * c.speed * S) % spanX + spanX) % spanX - 160 * S;
                const y = ((c.v * spanY + camShift * c.depth) % spanY + spanY) % spanY - 120 * S;
                c.sprite.position.set(x, y);
                c.sprite.scale.set(c.scale * S);
                c.sprite.alpha = c.alpha * cloudFade;
            }
        }

        // Occasional shooting star across the background
        if (!shooting.active) {
            shooting.timer -= dt;
            if (shooting.timer <= 0) {
                const dir = Math.random() < 0.5 ? -1 : 1;
                const angle = dir > 0 ? 0.55 : Math.PI - 0.55;
                const speed = (520 + Math.random() * 260) * S;
                shooting.active = true;
                shooting.life = 0.9;
                shooting.x = W * (0.2 + Math.random() * 0.6);
                shooting.y = H * (0.05 + Math.random() * 0.3);
                shooting.vx = Math.cos(angle) * speed;
                shooting.vy = Math.sin(angle) * speed;
                shooting.streak.rotation = Math.atan2(-shooting.vx, shooting.vy);
            }
        }
        if (shooting.active) {
            shooting.life -= dt;
            shooting.x += shooting.vx * dt;
            shooting.y += shooting.vy * dt;
            const a = Math.max(0, Math.sin(Math.PI * clamp01(shooting.life / 0.9)));
            shooting.streak.visible = true;
            shooting.head.visible = true;
            shooting.streak.position.set(shooting.x, shooting.y);
            shooting.streak.scale.set(1.1 * S, 1.4 * S);
            shooting.streak.alpha = a * 0.8;
            shooting.head.position.set(shooting.x, shooting.y);
            shooting.head.scale.set(0.35 * S);
            shooting.head.alpha = a;
            if (shooting.life <= 0) {
                shooting.active = false;
                shooting.timer = 3 + Math.random() * 6;
                shooting.streak.visible = false;
                shooting.head.visible = false;
            }
        }
    }

    function createPlatformView(p) {
        const kind = p.isMilestone ? 'milestone' : (p.isTenth ? 'tenth' : (p.isSpring ? 'spring' : (p.isCloud ? 'cloud' : (p.isMoving ? 'moving' : 'normal'))));
        const c = new PIXI.Container();

        // Soft atmospheric drop shadow (gives contrast against sky!)
        const shadow = new PIXI.Sprite(T.glow);
        shadow.anchor.set(0.5);
        shadow.tint = 0x000E26;
        shadow.alpha = kind === 'cloud' ? 0.35 : 0.55;
        shadow.width = p.w + 24;
        shadow.height = 34;
        shadow.position.set(p.w / 2, 16);

        // Gentle subtle ambient rim (NON-additive!)
        const rim = new PIXI.Sprite(T.glow);
        rim.anchor.set(0.5);
        rim.tint = kind === 'tenth' ? 0xF59E0B : (kind === 'spring' ? 0xF472B6 : (kind === 'moving' ? 0x2DD4BF : (kind === 'cloud' ? 0xE0F2FE : 0x00A3E0)));
        rim.alpha = kind === 'milestone' ? 0.35 : (kind === 'moving' || kind === 'cloud' || kind === 'spring' ? 0.30 : 0.20);
        rim.width = p.w + 36;
        rim.height = 36;
        rim.position.set(p.w / 2, 8);

        const body = new PIXI.Sprite(getPlatformTexture(kind, p.w));
        body.position.set(-PLAT_PAD_X, -PLAT_PAD_TOP);
        body.width = p.w + PLAT_PAD_X * 2;
        c.addChild(shadow, rim, body);

        if (kind === 'moving') {
            const arrows = makeText('‹   ›', {
                fontFamily: 'Nunito, sans-serif', fontWeight: '900', fontSize: 11, fill: 0xCCFBF1, letterSpacing: 1
            });
            arrows.alpha = 0.9;
            arrows.position.set(p.w / 2, 6);
            c.addChild(arrows);
        } else if (kind === 'spring') {
            const chevrons = makeText('▲  ▲  ▲', {
                fontFamily: 'Nunito, sans-serif', fontWeight: '900', fontSize: 9.5, fill: 0xFDE047, letterSpacing: 1
            });
            chevrons.alpha = 0.95;
            chevrons.position.set(p.w / 2, 6);
            c.addChild(chevrons);
        }

        if (kind === 'milestone') {
            const banner = makeText(p.bannerText, {
                fontFamily: 'Nunito, sans-serif', fontWeight: '900', fontSize: 11, fill: 0x002266, letterSpacing: 0.5
            });
            banner.position.set(p.w / 2, 10.5);
            c.addChild(banner);
        } else if (p.floor % 5 === 0) {
            const pill = new PIXI.Graphics()
                .roundRect(-15, -6.5, 30, 13, 6.5)
                .fill({ color: 0x001845, alpha: 0.9 })
                .stroke({ width: 1, color: kind === 'tenth' ? 0xFFD700 : 0x7CE0FF, alpha: 0.8 });
            pill.position.set(p.w / 2, 18);
            const label = makeText(String(p.floor), {
                fontFamily: 'Nunito, sans-serif', fontWeight: '800', fontSize: 9.5, fill: kind === 'tenth' ? 0xFFD700 : 0xE0F2FE
            });
            label.position.set(p.w / 2, 18);
            c.addChild(pill, label);
        }

        c.position.set(p.x, p.y);
        c._glow = rim;
        c._glowBase = kind === 'milestone' ? 0.35 : 0.20;
        return c;
    }

    function createItemView(item) {
        const c = new PIXI.Container();
        const glow = new PIXI.Sprite(T.glow);
        glow.anchor.set(0.5);
        glow.blendMode = 'add';
        if (item.type === 'WISH_STAR') {
            glow.tint = 0xFFD700;
            glow.scale.set(0.5);
            const star = new PIXI.Sprite(T.wishStar);
            star.anchor.set(0.5);
            c.addChild(glow, star);
            c._main = star;
        } else {
            glow.tint = 0x41B6E6;
            glow.scale.set(0.75);
            const tail = new PIXI.Sprite(T.streak);
            tail.anchor.set(0.5, 0);
            tail.blendMode = 'add';
            tail.tint = 0x7FE3FF;
            tail.alpha = 0.7;
            tail.scale.set(3.2, 0.5);
            tail.y = 4;
            const outer = new PIXI.Sprite(T.rocketOuter);
            outer.anchor.set(0.5);
            const inner = new PIXI.Sprite(T.rocketInner);
            inner.anchor.set(0.5);
            c.addChild(tail, glow, outer, inner);
            c._outer = outer;
            c._inner = inner;
        }
        c._glow = glow;
        return c;
    }

    function updateItemView(item, v, time) {
        v.position.set(item.x, item.y + Math.sin(item.phase) * 4.5);
        v._glow.alpha = 0.5 + 0.25 * Math.sin(item.phase * 1.3);
        if (item.type === 'WISH_STAR') {
            v._main.rotation = Math.sin(item.phase * 0.5) * 0.25;
            v._main.scale.set(1 + 0.06 * Math.sin(item.phase * 2));
        } else {
            v._outer.rotation = time * 3;
            v._inner.rotation = -time * 2;
            v._outer.scale.set(1 + 0.08 * Math.sin(time * 6));
        }
    }

    function createEnemyView(e) {
        const c = new PIXI.Container();

        if (e.type === 'METEOR') {
            const glow = new PIXI.Sprite(T.glow);
            glow.anchor.set(0.5);
            glow.tint = 0xFB923C;
            glow.alpha = 0.36;
            glow.width = 62;
            glow.height = 54;

            const flame = new PIXI.Sprite(T.meteorFlame);
            flame.anchor.set(0.95, 0.5);
            flame.position.set(-10, 0);

            const body = new PIXI.Sprite(T.meteorBody);
            body.anchor.set(0.5);

            c.addChild(glow, flame, body);
            c._flame = flame;
            c._body = body;
            c._glow = glow;
            c._type = 'METEOR';
            return c;
        }

        const glow = new PIXI.Sprite(T.glow);
        glow.anchor.set(0.5);
        glow.tint = 0x8B5CF6;
        glow.alpha = 0.34;
        glow.width = 66;
        glow.height = 54;

        const bolt = new PIXI.Sprite(T.stormBolt);
        bolt.anchor.set(0.5, 0);
        bolt.position.set(0, 12);

        const body = new PIXI.Sprite(T.stormCloud);
        body.anchor.set(0.5);

        c.addChild(glow, bolt, body);
        c._bolt = bolt;
        c._body = body;
        c._glow = glow;
        c._type = 'STORM_CLOUD';
        return c;
    }

    function syncEnemies(time) {
        if (typeof enemies === 'undefined') return;
        const top = cameraY - 120;
        const bottom = cameraY + V_HEIGHT + 120;

        for (let i = 0; i < enemies.length; i++) {
            const e = enemies[i];
            if (!e.alive) continue;
            if (!e.view) {
                e.view = createEnemyView(e);
                enemyLayer.addChild(e.view);
                activeEnemyViews.add(e.view);
            }
            const v = e.view;
            v._stamp = frameStamp;
            v.visible = e.y > top && e.y < bottom;
            if (v.visible) {
                if (e.type === 'METEOR') {
                    v.position.set(e.x, e.y);
                    const face = e.dir >= 0 ? 1 : -1;
                    v._body.scale.set(face, 1);
                    v._body.rotation = Math.sin(time * 6 + e.phase) * 0.14;
                    v._flame.scale.set(face * (0.85 + Math.sin(time * 28 + e.phase) * 0.18), 0.9 + Math.cos(time * 22) * 0.12);
                    v._flame.position.set(-face * 10, 0);
                    v._glow.alpha = 0.3 + Math.sin(time * 14 + e.phase) * 0.1;
                } else {
                    const bob = Math.sin(time * 7.5 + e.phase) * 2.4;
                    const squish = 1 + Math.sin(time * 7.5 + e.phase) * 0.045;
                    v.position.set(e.x, e.y + bob);
                    v._body.scale.set((e.dir >= 0 ? 1 : -1) * squish, 2 - squish);
                    // Crackling lightning flicker underneath
                    const flicker = Math.sin(time * 24 + e.phase * 3);
                    v._bolt.alpha = flicker > -0.25 ? 0.95 : 0.25;
                    v._bolt.scale.set(0.85 + Math.max(0, flicker) * 0.22);
                    v._glow.alpha = 0.28 + Math.max(0, flicker) * 0.18;
                }
            }
        }

        for (const v of activeEnemyViews) {
            if (v._stamp !== frameStamp) {
                activeEnemyViews.delete(v);
                v.destroy({ children: true });
            }
        }
    }

    function syncPlatforms(time) {
        const top = cameraY - 100;
        const bottom = cameraY + V_HEIGHT + 100;
        for (let i = 0; i < platforms.length; i++) {
            const p = platforms[i];
            if (!p.view) {
                p.view = createPlatformView(p);
                platformLayer.addChild(p.view);
                activePlatformViews.add(p.view);
            }
            const v = p.view;
            v._stamp = frameStamp;
            v.visible = p.cloudState !== 'BROKEN' && p.y > top && p.y < bottom;
            if (v.visible) {
                if (p.cloudState === 'SHAKING') {
                    v.x = p.x + Math.sin(time * 55) * 2.6;
                    v.alpha = Math.max(0.28, p.cloudTimer / 0.55);
                } else {
                    v.x = p.x;
                    v.alpha = 1;
                }
                if (p.springBounceTimer > 0) {
                    v.scale.y = 1 + Math.sin(p.springBounceTimer * 28) * 0.24;
                } else {
                    v.scale.y = 1;
                }
                v._glow.alpha = v._glowBase * (0.82 + 0.18 * Math.sin(time * 2.2 + p.floor * 0.9));
            }

            const item = p.item;
            if (item && !item.collected) {
                if (!item.view) {
                    item.view = createItemView(item);
                    itemLayer.addChild(item.view);
                    activeItemViews.add(item.view);
                }
                const iv = item.view;
                iv._stamp = frameStamp;
                iv.visible = v.visible;
                if (iv.visible) {
                    iv.x = item.x;
                    updateItemView(item, iv, time);
                }
            }
        }
        // Release views of culled platforms / collected items
        for (const v of activePlatformViews) {
            if (v._stamp !== frameStamp) {
                activePlatformViews.delete(v);
                v.destroy({ children: true });
            }
        }
        for (const v of activeItemViews) {
            if (v._stamp !== frameStamp) {
                activeItemViews.delete(v);
                v.destroy({ children: true });
            }
        }
    }

    function syncPlayer(dt, time) {
        if (!player) {
            playerOuter.visible = false;
            return;
        }
        playerOuter.visible = true;

        // Squash & stretch spring + organic breathing pulse
        const target = player.onGround ? 0 : -Math.min(0.13, Math.abs(player.vy) / 6500);
        const acc = (target - fx.squash) * 260 - fx.squashVel * 17;
        fx.squashVel += acc * dt;
        fx.squash = Math.max(-0.3, Math.min(0.36, fx.squash + fx.squashVel * dt));
        const s = fx.squash;
        const breathe = player.onGround ? Math.sin(time * 3.8) * 0.032 : 0;
        playerOuter.scale.set(1 + s - breathe, 1 - s + breathe);
        playerOuter.position.set(player.x, player.y + (player.onGround ? s * 19 : 0));
        playerInner.rotation = player.isSpinning ? player.spinAngle : (player.vx / 490) * 0.22;

        const rocketOn = player.rocketTimer > 0;
        const feverActive = (comboActive && comboTotalFloors >= 6) || rocketOn;
        const feverTier = rocketOn ? 3 : (comboTotalFloors >= 15 ? 3 : (comboTotalFloors >= 10 ? 2 : (comboTotalFloors >= 6 ? 1 : 0)));
        const energetic = player.isSpinning || rocketOn || feverActive;

        let currentRainbow = 0xFFD700;
        let secondaryRainbow = 0x41B6E6;
        if (feverActive) {
            const rainbowHue = (time * (220 + feverTier * 40)) % 360;
            currentRainbow = rainbowColor(rainbowHue);
            secondaryRainbow = rainbowColor(rainbowHue + 90);
        }

        const glowTarget = rocketOn ? 1.6 : (feverActive ? (1.3 + feverTier * 0.12) : (player.isSpinning ? 1.25 : 0.9));
        const gs = playerGlow.scale.x + (glowTarget - playerGlow.scale.x) * Math.min(1, dt * 8);
        playerGlow.scale.set(gs);
        playerGlow.alpha = feverActive
            ? (0.35 + 0.15 * Math.sin(time * 6))
            : (0.22 + 0.08 * Math.sin(time * 3.2) + (energetic ? 0.15 : 0));
        playerGlow.tint = rocketOn ? 0x9BE8FF : (feverActive ? currentRainbow : 0xF59E0B);

        const ringTarget = feverActive ? 0.85 : (player.isSpinning ? 0.9 : 0);
        playerRing.alpha += (ringTarget - playerRing.alpha) * Math.min(1, dt * 10);
        playerRing.rotation -= dt * (feverActive ? 6.5 : 5);
        playerRing.scale.set(0.85 + (feverActive ? 0.08 : 0.05) * Math.sin(time * 10));
        playerRing.tint = feverActive ? secondaryRainbow : 0xFFE27A;

        // Face: look direction, blinking, mood
        faceX += (player.facing * 2.5 - faceX) * Math.min(1, dt * 12);
        face.x = faceX;
        blinkTimer -= dt;
        if (blinkTimer <= 0) {
            blinkT = 0.14;
            blinkTimer = 2.2 + Math.random() * 3;
        }
        if (blinkT > 0) blinkT -= dt;
        const falling = !player.onGround && player.vy > 650;
        const joyful = rocketOn || player.isSpinning || comboActive;
        const mood = (gameState === 'GAMEOVER' || falling) ? 'oh' : (joyful ? 'grin' : 'smile');
        eyes.scale.y = blinkT > 0 ? 0.15 : (mood === 'oh' ? 1.2 : 1);
        mouthSmile.visible = mood === 'smile';
        mouthGrin.visible = mood === 'grin';
        mouthOh.visible = mood === 'oh';

        // Cape ribbon follows the existing cape node chain
        capePoints[0].set(player.x - player.facing * 7, player.y + 2);
        for (let i = 0; i < player.capeNodes.length && i + 1 < capePoints.length; i++) {
            capePoints[i + 1].set(player.capeNodes[i].x, player.capeNodes[i].y + i * 1.5);
        }

        // Motion trail ribbon & fever cape aura
        if (fx.resetTrail) {
            for (const pt of trailPoints) pt.set(player.x, player.y);
            fx.resetTrail = false;
        }
        for (let i = 0; i < trailPoints.length - 1; i++) trailPoints[i].copyFrom(trailPoints[i + 1]);
        trailPoints[trailPoints.length - 1].set(player.x, player.y);
        const speedRatio = Math.min(1, Math.abs(player.vx) / 380);
        let trailTarget = 0;
        if (rocketOn) trailTarget = 1;
        else if (feverActive) trailTarget = 0.85;
        else if (player.isSpinning) trailTarget = 0.8;
        else if (!player.onGround && speedRatio > 0.68) trailTarget = 0.45;
        trailRope.alpha += (trailTarget - trailRope.alpha) * Math.min(1, dt * 9);
        trailRope.tint = rocketOn ? 0x8FE9FF : (feverActive ? currentRainbow : 0xFFD54A);
        trailRope.visible = trailRope.alpha > 0.01;
        capeRope.tint = feverActive ? rainbowColor((time * 260 + 160) % 360) : 0xFFD700;

        // Plasma thruster flame under star mascot
        if (rocketOn) {
            playerFlame.visible = true;
            playerFlame.alpha = 0.85 + 0.15 * Math.sin(time * 30);
            playerFlame.scale.set(
                0.9 + 0.18 * Math.sin(time * 25),
                1.5 + 0.45 * Math.sin(time * 35)
            );
        } else {
            playerFlame.visible = false;
        }

        // Neon Footstep Stardust Emitter during Fever Mode
        if (feverActive && gameState === 'PLAYING') {
            feverEmitterTimer -= dt;
            if (feverEmitterTimer <= 0) {
                feverEmitterTimer = player.onGround ? 0.055 : 0.035;
                const neonPalettes = ['#FF3366', '#FF9900', '#FFEA00', '#33FF66', '#00E5FF', '#7C4DFF'];
                const pCol = neonPalettes[Math.floor(Math.random() * neonPalettes.length)];
                particles.push({
                    x: player.x - player.facing * 8 + (Math.random() - 0.5) * 14,
                    y: player.y + player.radius - (player.onGround ? 2 : 8),
                    vx: -player.vx * 0.16 + (Math.random() - 0.5) * 45,
                    vy: (Math.random() - 0.5) * 30 + (player.onGround ? -22 : 18),
                    size: 2.2 + Math.random() * 2.8,
                    color: pCol,
                    life: 0.35 + Math.random() * 0.25,
                    maxLife: 0.6,
                    isStar: Math.random() < 0.65,
                    gravity: 280
                });
            }
        }
    }

    function syncImpactRings() {
        for (let i = 0; i < impactRings.length; i++) {
            const r = impactRings[i];
            let s = impactRingPool[i];
            if (!s) {
                s = new PIXI.Sprite(T.ring);
                s.anchor.set(0.5);
                s.blendMode = 'add';
                ringLayer.addChild(s);
                impactRingPool.push(s);
            }
            s.visible = true;
            s.position.set(r.x, r.y);
            s.rotation = r.rotation || 0;
            const progress = 1 - Math.max(0, r.life / r.duration);
            const scaleFactor = (progress * r.maxRadius) / 28;
            s.scale.set(scaleFactor * r.scaleX, scaleFactor * r.scaleY);
            s.alpha = Math.pow(1 - progress, 1.4) * 0.95;
            s.tint = colorNum(r.color);
        }
        for (let i = impactRings.length; i < impactRingPool.length; i++) {
            impactRingPool[i].visible = false;
        }
    }

    function syncParticles(time) {
        const max = QUALITY_PRESETS[quality].maxParticles;
        const n = Math.min(particles.length, max);
        const start = particles.length - n; // newest particles win when capped
        for (let i = 0; i < n; i++) {
            const pt = particles[start + i];
            let s = particlePool[i];
            if (!s) {
                s = new PIXI.Sprite(T.dot);
                s.anchor.set(0.5);
                s.blendMode = 'add';
                particleLayer.addChild(s);
                particlePool.push(s);
            }
            s.visible = true;
            const tex = pt.isStar ? T.sparkle : T.dot;
            if (s.texture !== tex) s.texture = tex;
            s.tint = colorNum(pt.color);
            s.alpha = Math.max(0, pt.life / pt.maxLife);
            s.position.set(pt.x, pt.y);
            if (pt.isStar) {
                if (pt.rot === undefined) {
                    pt.rot = Math.random() * Math.PI;
                    pt.spin = (Math.random() - 0.5) * 8;
                }
                s.rotation = pt.rot + time * pt.spin;
                s.scale.set((pt.size * 2.4) / 32);
            } else {
                s.rotation = 0;
                s.scale.set((pt.size * 2.6) / 16);
            }
        }
        for (let i = n; i < particlePool.length; i++) particlePool[i].visible = false;
    }

    function syncTexts() {
        for (let i = 0; i < floatingTexts.length; i++) {
            const ft = floatingTexts[i];
            if (!ft.view) {
                const fontSize = ft.isMega ? Math.round(15 * ft.scale) : Math.round(12.5 * ft.scale);
                ft.view = makeText(ft.text, {
                    fontFamily: 'Fredoka, Nunito, sans-serif',
                    fontWeight: '700',
                    fontSize: fontSize,
                    fill: ft.color,
                    stroke: { color: 0x001845, width: ft.isMega ? 3.5 : 3, join: 'round' },
                    dropShadow: { color: 0x000000, alpha: 0.45, blur: 3, distance: 2, angle: Math.PI / 2 }
                });
                textLayer.addChild(ft.view);
                activeTextViews.add(ft.view);
            }
            const v = ft.view;
            v._stamp = frameStamp;
            const age = ft.maxLife - ft.life;

            // Elastic spring overshoot animation
            if (age < 0.32) {
                const t = age / 0.32;
                const springScale = ft.scale * (1 + 0.45 * Math.sin(t * Math.PI) * Math.pow(1 - t, 0.7));
                v.scale.set(springScale, springScale);
                v.rotation = Math.sin(age * 16 + (ft.seed || 0)) * 0.08 * (1 - t * 0.7);
            } else {
                v.scale.set(ft.scale, ft.scale);
                v.rotation = 0;
            }

            v.alpha = Math.min(1, ft.life / 0.45);
            v.position.set(ft.x, ft.y);
        }
        for (const v of activeTextViews) {
            if (v._stamp !== frameStamp) {
                activeTextViews.delete(v);
                v.destroy();
            }
        }
    }

    function updateFrameAndOverlays(dt, time) {
        // Walls scroll 1:1 with the tower
        wallL.tilePosition.y = -cameraY;
        wallR.tilePosition.y = -cameraY;
        const feverActive = (comboActive && comboTotalFloors >= 6) || !!(player && player.rocketTimer > 0);
        if (feverActive) {
            const wallRainbow = rainbowColor((time * 180) % 360);
            edgeL.alpha = 0.5 + 0.25 * Math.sin(time * 5);
            edgeR.alpha = 0.5 + 0.25 * Math.sin(time * 5);
            edgeL.tint = wallRainbow;
            edgeR.tint = wallRainbow;
            lineL.tint = wallRainbow;
            lineR.tint = wallRainbow;
            feverEdge.tint = wallRainbow;
            feverEdge.alpha = 0.35 + 0.20 * Math.sin(time * 5);
        } else {
            edgeL.alpha = 0.3 + wallGlowLeft * 0.7;
            edgeR.alpha = 0.3 + wallGlowRight * 0.7;
            edgeL.tint = wallGlowLeft > 0.05 ? 0xFFD700 : 0x41B6E6;
            edgeR.tint = wallGlowRight > 0.05 ? 0xFFD700 : 0x41B6E6;
            lineL.tint = edgeL.tint;
            lineR.tint = edgeR.tint;
        }

        // Danger glow when the player nears the bottom edge of the view
        let danger = 0;
        if (gameState === 'PLAYING' && scrollStarted && player) {
            danger = smoothstep(0.62, 0.95, (player.y - cameraY) / V_HEIGHT);
        }
        dangerAlpha += (danger - dangerAlpha) * Math.min(1, dt * 6);
        dangerGlow.alpha = dangerAlpha * (REDUCED_MOTION ? 0.7 : 0.55 + 0.25 * Math.sin(time * 7));

        // Speed lines during the shooting-star boost
        const rocketOn = !!(player && player.rocketTimer > 0);
        speedLineLayer.alpha += ((rocketOn ? 0.75 : 0) - speedLineLayer.alpha) * Math.min(1, dt * 7);
        speedLineLayer.visible = speedLineLayer.alpha > 0.01;
        if (speedLineLayer.visible) {
            for (const d of speedLines) {
                d.y += d.speed * dt;
                if (d.y > V_HEIGHT + 60) {
                    d.y = -60;
                    d.x = WALL_WIDTH + 10 + Math.random() * (V_WIDTH - WALL_WIDTH * 2 - 20);
                }
                d.sprite.position.set(d.x, d.y);
                d.sprite.scale.set(1.2, d.len);
            }
        }

        // Combo fever edge glow + cash-in / milestone flashes
        const comboK = comboActive ? Math.min(1, 0.35 + comboTotalFloors / 30) : 0;
        const feverTarget = comboK * (REDUCED_MOTION ? 0.6 : 0.75 + 0.25 * Math.sin(time * 8));
        feverAlpha += (feverTarget - feverAlpha) * Math.min(1, dt * 6);
        fx.comboFlash = Math.max(0, fx.comboFlash - dt * 1.6);
        fx.milestoneFlash = Math.max(0, fx.milestoneFlash - dt * 1.2);
        feverEdge.alpha = Math.min(1, feverAlpha * 0.55 + fx.comboFlash * 0.7);
        feverEdge.tint = fx.comboFlash > 0.05
            ? fx.comboFlashColor
            : colorNum(getComboPraiseTitle(Math.max(4, comboTotalFloors)).color);
        flashSprite.alpha = fx.milestoneFlash * (REDUCED_MOTION ? 0.12 : 0.3);
    }

    function render(dt, time, deltaMS) {
        frameStamp++;
        const W = app.screen.width;
        const H = app.screen.height;
        const altitude = clamp01(-cameraY / ALTITUDE_FULL_SPACE);

        updateSky(altitude);
        updateBackground(dt, time, altitude, W, H, gameScale);

        fx.shake = Math.max(0, fx.shake - dt * 26);
        const shX = fx.shake > 0.04 ? (Math.random() - 0.5) * 0.8 * fx.shake : 0;
        const shY = fx.shake > 0.04 ? (Math.random() - 0.5) * 0.8 * fx.shake : 0;
        game.position.set(baseX + shX * gameScale, baseY + shY * gameScale);

        // WebGL Shockwave ripple filter update
        if (shockwave) {
            if (fx.shockwaveTime < fx.shockwaveMaxTime) {
                fx.shockwaveTime += dt;
                const screenX = baseX + fx.shockwaveCenter.x * gameScale;
                const screenY = baseY + (fx.shockwaveCenter.y - cameraY) * gameScale;
                shockwave.center = { x: screenX, y: screenY };
                shockwave.radius = fx.shockwaveRadius * gameScale;
                shockwave.speed = fx.shockwaveSpeed * gameScale;
                shockwave.amplitude = fx.shockwaveAmplitude;
                shockwave.time = fx.shockwaveTime;
                shockwave.enabled = true;
            } else if (shockwave.enabled) {
                shockwave.enabled = false;
            }
        }

        // Chromatic aberration kick decay
        fx.rgbPunch = Math.max(0, fx.rgbPunch - dt * 22);
        if (rgbSplit) {
            if (fx.rgbPunch > 0.08 && !REDUCED_MOTION) {
                const angle = (time * 19) % (Math.PI * 2);
                const d = Math.min(1.0, fx.rgbPunch * 0.2) * gameScale;
                rgbSplit.red = { x: Math.cos(angle) * d, y: Math.sin(angle) * d };
                rgbSplit.blue = { x: -Math.cos(angle) * d, y: -Math.sin(angle) * d };
                rgbSplit.enabled = true;
            } else if (rgbSplit.enabled) {
                rgbSplit.red = { x: 0, y: 0 };
                rgbSplit.blue = { x: 0, y: 0 };
                rgbSplit.enabled = false;
            }
        }
        world.position.set(0, -cameraY);

        syncPlatforms(time);
        syncEnemies(time);
        syncPlayer(dt, time);
        syncImpactRings();
        syncParticles(time);
        syncTexts();
        updateFrameAndOverlays(dt, time);
        monitorPerformance(deltaMS);
    }

    if (typeof ResizeObserver !== 'undefined') {
        new ResizeObserver(() => resize()).observe(wrapper);
    } else {
        window.addEventListener('resize', resize);
    }
    applyQuality(quality, false);

    return {
        app,
        render,
        cycleQuality() {
            const next = QUALITY_ORDER[(QUALITY_ORDER.indexOf(quality) + 1) % QUALITY_ORDER.length];
            applyQuality(next, true);
        }
    };
}

