// =====================================================================
//  PLUGIN 03: CHAPTERS / BIOMES SYSTEM (Bölümler)
//  Defines tower chapters by floor range, sky palette, banners & bonuses.
// =====================================================================

const DILEK_CHAPTERS = [
    {
        id: 'cloud_kingdom',
        index: 1,
        startFloor: 0,
        emoji: '☁️',
        shortLabel: 'B1',
        name: 'Bulut Krallığı',
        subtitle: 'Dilek Kulesi yolculuğu başlıyor!',
        accentColor: '#38BDF8',
        sky: ['#041a52', '#08398a', '#1563b8']
    },
    {
        id: 'sunset_spire',
        index: 2,
        startFloor: 30,
        emoji: '🌅',
        shortLabel: 'B2',
        name: 'Gün Batımı Kulesi',
        subtitle: 'Altın ufukların arasından yüksel!',
        accentColor: '#FB923C',
        sky: ['#1e1045', '#6b215c', '#c2415c']
    },
    {
        id: 'aurora_peaks',
        index: 3,
        startFloor: 60,
        emoji: '🌌',
        shortLabel: 'B3',
        name: 'Kuzey Işıkları',
        subtitle: 'Büyülü ışıkların dansına katıl!',
        accentColor: '#34D399',
        sky: ['#031824', '#084c52', '#10897b']
    },
    {
        id: 'star_galaxy',
        index: 4,
        startFloor: 90,
        emoji: '✨',
        shortLabel: 'B4',
        name: 'Yıldız Galaksisi',
        subtitle: 'Sonsuz uzayda dileklerin parlıyor!',
        accentColor: '#C084FC',
        sky: ['#020210', '#120a38', '#311263']
    }
];

const CHAPTER_SPAN_FLOORS = 30;

let activeChapterStep = 0;
let chapterBannerTimer = 0;

function getChapterStateForFloor(floor) {
    const safeFloor = Math.max(0, Math.floor(floor));
    const stepIndex = Math.floor(safeFloor / CHAPTER_SPAN_FLOORS);
    const chapter = DILEK_CHAPTERS[stepIndex % DILEK_CHAPTERS.length];
    const cycle = Math.floor(stepIndex / DILEK_CHAPTERS.length) + 1;
    return { chapter, stepIndex, cycle };
}

function getChapterForFloor(floor) {
    return getChapterStateForFloor(floor).chapter;
}

function resetChapters() {
    activeChapterStep = 0;
    chapterBannerTimer = 0;
    const banner = document.getElementById('chapterBanner');
    if (banner) banner.classList.add('hidden');
    updateChapterHudBadge(DILEK_CHAPTERS[0], 1);
}

function updateChapterHudBadge(chapter, cycle = 1) {
    const badge = document.getElementById('hudChapterBadge');
    if (!badge || !chapter) return;
    badge.textContent = cycle > 1
        ? `${chapter.emoji} ${chapter.shortLabel}·T${cycle}`
        : `${chapter.emoji} ${chapter.shortLabel}`;
    badge.title = cycle > 1
        ? `Tur ${cycle} · Bölüm ${chapter.index}: ${chapter.name}`
        : `Bölüm ${chapter.index}: ${chapter.name}`;
}

function checkChapterProgression(floor) {
    const { chapter: ch, stepIndex, cycle } = getChapterStateForFloor(floor);
    if (stepIndex > activeChapterStep) {
        activeChapterStep = stepIndex;
        updateChapterHudBadge(ch, cycle);

        // Celebrate entering new chapter (including endless loop cycles!)
        bonusScore += 500;
        chapterBannerTimer = 3.2;
        sfx.playMilestone();
        if (player) {
            spawnParticles(player.x, player.y, 26, [ch.accentColor, '#FFD700', '#FFFFFF'], [80, 250], [3, 6.5]);
            addFloatingText(
                cycle > 1 ? `${ch.emoji} TUR ${cycle} · B${ch.index}! +500` : `${ch.emoji} BÖLÜM ${ch.index}! +500`,
                player.x,
                player.y - 36,
                ch.accentColor,
                1.2,
                true
            );
        }

        const banner = document.getElementById('chapterBanner');
        const titleEl = document.getElementById('chapterBannerTitle');
        const subEl = document.getElementById('chapterBannerSub');
        if (banner && titleEl && subEl) {
            titleEl.textContent = cycle > 1
                ? `${ch.emoji} TUR ${cycle} · BÖLÜM ${ch.index}: ${ch.name.toUpperCase()}`
                : `${ch.emoji} BÖLÜM ${ch.index}: ${ch.name.toUpperCase()}`;
            subEl.textContent = ch.subtitle;
            banner.classList.remove('hidden');
        }
    }
}

function updateChapterBanner(dt) {
    if (chapterBannerTimer > 0) {
        chapterBannerTimer -= dt;
        if (chapterBannerTimer <= 0) {
            const banner = document.getElementById('chapterBanner');
            if (banner) banner.classList.add('hidden');
        }
    }
}

function getChapterSkyColors(floorFloat) {
    // Smooth endless loop across all 4 chapters (8-floor blend window before each boundary)
    const safeFloor = Math.max(0, floorFloat);
    const stepIndex = Math.floor(safeFloor / CHAPTER_SPAN_FLOORS);
    const currIdx = stepIndex % DILEK_CHAPTERS.length;
    const nextIdx = (stepIndex + 1) % DILEK_CHAPTERS.length;
    const curr = DILEK_CHAPTERS[currIdx];
    const next = DILEK_CHAPTERS[nextIdx];

    const floorInChapter = safeFloor - stepIndex * CHAPTER_SPAN_FLOORS;
    const blendWindow = 8;
    const blendStart = CHAPTER_SPAN_FLOORS - blendWindow;
    if (floorInChapter <= blendStart) return curr.sky;

    const t = Math.max(0, Math.min(1, (floorInChapter - blendStart) / blendWindow));
    return curr.sky.map((hexA, i) => {
        const a = hexToRgb(hexA);
        const b = hexToRgb(next.sky[i]);
        return `rgb(${Math.round(lerp(a[0], b[0], t))},${Math.round(lerp(a[1], b[1], t))},${Math.round(lerp(a[2], b[2], t))})`;
    });
}
