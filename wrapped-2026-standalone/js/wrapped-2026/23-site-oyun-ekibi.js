/* ==========================================================================
   @module 23-site-oyun-ekibi.js
   @owns   "Site Oyun Ekibi" — 9:16 dikey mobil Story formatı.
           "Oyunun İçindeki Yıldız": Dilek Kaşifi ile birebir aynı risograf +
           kuru boya el çizimi tekniğinde, masalsı tarayıcı penceresi içinde
           koşan, zıplayan, yıldız toplayan ve "?" dilek bloğuna vuran
           Yıldız'ın canlı 2D platform oyunu animasyonu.
   @usage  var so = SiteOyunEkibiAnimasyon.mount(el, { speed: 1 });
           so.pause(); so.play(); so.toggle(); so.setSpeed(1.2); so.destroy();
   ========================================================================== */
(function (global) {
  "use strict";

  var SVG_NS = "http://www.w3.org/2000/svg";
  var instanceCount = 0;

  var W = 540;
  var H = 960;
  var HERO_X = 186;
  var TRACK_W = 1440;
  var BASE_SPEED = 178; // px / sec at speed = 1

  var C = {
    // Dilek Kaşifi core palette
    star: "#FFCF3F",
    starFar: "#F4B42E",
    starHi: "#FFF4B8",
    starShade: "#F29A22",
    ink: "#D9661A",
    navy: "#2A1F5C",
    navySoft: "#3F4E84",
    shirt: "#33BFA9",
    shirtFar: "#27A893",
    shirtLight: "#65DFCA",
    shirtInk: "#1B7A6E",
    scarf: "#E8362B",
    scarfDark: "#B9221C",
    shoe: "#F2782A",
    shoeFar: "#DC631D",
    shoeSole: "#FFF6E0",
    eye: "#33201A",
    mouth: "#D2302B",
    tongue: "#FF8C8C",
    cheek: "#FF6B93",
    // Game world risograph palette
    grass: "#58CC6B",
    grassLight: "#86E27E",
    grassShade: "#3AA356",
    earth: "#DC8D47",
    earthDark: "#B5672A",
    brick: "#F0834A",
    brickDark: "#C85B2A",
    brickLight: "#FFAE76",
    wood: "#DF9248",
    woodDark: "#A96024",
    cloud: "#FFFDF5",
    cloudShade: "#C5E8FF",
    heart: "#FF6283",
    spark: ["#FFCF3F", "#FF85B3", "#3FE0C4", "#8E7CF2", "#FF8A2A", "#FFFFFF", "#7DE874"]
  };

  /* ---------- Deterministic Level Layout (period = 1440px) ---------- */
  // Platforms: [x0, x1, surfaceY, type]
  var PLATFORMS = [
    { x0: 0,    x1: 334,  y: 676, type: "meadow" },
    { x0: 406,  x1: 632,  y: 572, type: "brick" },
    { x0: 696,  x1: 942,  y: 472, type: "cloud" },
    { x0: 1018, x1: 1188, y: 590, type: "wood" },
    { x0: 1284, x1: 1440, y: 676, type: "meadow" }
  ];

  // Exact parabolic jump arcs connecting the platforms
  var JUMPS = [
    { u0: 312,  u1: 428,  y0: 676, y1: 572, peakY: 480, kind: "jump" },
    { u0: 610,  u1: 722,  y0: 572, y1: 472, peakY: 384, kind: "jump" },
    { u0: 780,  u1: 858,  y0: 472, y1: 472, peakY: 416, kind: "bonk" }, // playful hop under "?" block
    { u0: 920,  u1: 1046, y0: 472, y1: 590, peakY: 418, kind: "jump" },
    { u0: 1138, u1: 1318, y0: 590, y1: 676, peakY: 356, kind: "spring" } // big spring launch!
  ];

  // Special interactive props
  var QBLOCK = { x: 819, y: 280, size: 54 };
  var SPRING = { x: 1138, y: 590 };
  var FLAG   = { x: 1368, y: 676 };

  // Collectible golden wish stars along the jump arcs
  var COINS = [
    { id: 0, x: 352,  y: 486, color: "#FFCF3F" },
    { id: 1, x: 386,  y: 454, color: "#FF85B3" },
    { id: 2, x: 420,  y: 474, color: "#3FE0C4" },
    { id: 3, x: 650,  y: 388, color: "#FFCF3F" },
    { id: 4, x: 686,  y: 362, color: "#8E7CF2" },
    { id: 5, x: 984,  y: 404, color: "#FFCF3F" },
    { id: 6, x: 1188, y: 364, color: "#3FE0C4" },
    { id: 7, x: 1228, y: 332, color: "#FFCF3F" },
    { id: 8, x: 1268, y: 362, color: "#FF85B3" }
  ];

  /* ---------- helpers ---------- */
  function f(n) {
    return Math.round(n * 10) / 10;
  }

  function seeded(seed) {
    var s = seed >>> 0;
    return function () {
      s = (s + 0x6d2b79f5) >>> 0;
      var t = s;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function starPath(cx, cy, R, r, rotDeg, points) {
    var n = points || 5;
    var d = "";
    for (var i = 0; i < n * 2; i++) {
      var ang = ((rotDeg || 0) - 90 + (i * 180) / n) * (Math.PI / 180);
      var rad = i % 2 ? r : R;
      d += (i ? "L" : "M") + f(cx + Math.cos(ang) * rad) + " " + f(cy + Math.sin(ang) * rad);
    }
    return d + "Z";
  }

  function roundStar(cx, cy, R, r, rot, fill, extra) {
    return (
      '<path d="' + starPath(cx, cy, R, r, rot) + '" fill="' + fill + '" stroke="' + fill +
      '" stroke-width="' + f(R * 0.3) + '" stroke-linejoin="round"' + (extra || "") + "/>"
    );
  }

  function sparkle(cx, cy, s, fill) {
    return '<path d="' + starPath(cx, cy, s, s * 0.24, 0, 4) + '" fill="' + fill + '"/>';
  }

  function heartPath(cx, cy, s) {
    return (
      "M" + f(cx) + " " + f(cy + s * 0.72) +
      " C" + f(cx - s * 1.15) + " " + f(cy + s * 0.05) + " " + f(cx - s * 1.05) + " " + f(cy - s * 0.85) + " " + f(cx) + " " + f(cy - s * 0.28) +
      " C" + f(cx + s * 1.05) + " " + f(cy - s * 0.85) + " " + f(cx + s * 1.15) + " " + f(cy + s * 0.05) + " " + f(cx) + " " + f(cy + s * 0.72) + "Z"
    );
  }

  function evalJump(j, u) {
    var t = (u - j.u0) / (j.u1 - j.u0);
    if (t < 0) t = 0;
    if (t > 1) t = 1;
    var s0 = Math.sqrt(Math.max(0, j.y0 - j.peakY));
    var s1 = Math.sqrt(Math.max(0, j.y1 - j.peakY));
    var a = (s0 + s1) * (s0 + s1);
    var b = j.y1 - j.y0 - a;
    var y = a * t * t + b * t + j.y0;
    var vy = (2 * a * t + b) / (j.u1 - j.u0); // dy/du
    return { t: t, y: y, vy: vy };
  }

  function surfaceYAt(u) {
    for (var i = 0; i < PLATFORMS.length; i++) {
      var p = PLATFORMS[i];
      if (u >= p.x0 && u <= p.x1) return p.y;
    }
    return null;
  }

  function sampleHeroState(u) {
    // Check if inside any jump arc
    for (var i = 0; i < JUMPS.length; i++) {
      var j = JUMPS[i];
      if (u >= j.u0 && u <= j.u1) {
        var r = evalJump(j, u);
        return {
          mode: j.kind,
          jumpIdx: i,
          t: r.t,
          y: r.y,
          vy: r.vy,
          groundY: surfaceYAt(u)
        };
      }
    }
    var gy = surfaceYAt(u);
    if (gy === null) gy = 676;
    return {
      mode: "run",
      jumpIdx: -1,
      t: 0,
      y: gy,
      vy: 0,
      groundY: gy
    };
  }

  /* ---------- defs ---------- */
  // Local hero star body (feet bottom at y = 0; total height ~128px)
  var HERO_BODY =
    "M-20 -72 Q-7 -109 -2 -118 Q0 -122 2 -118 Q7 -109 20 -72 Q29 -51 26 -34 " +
    "Q18 -14 0 -12 Q-18 -14 -26 -34 Q-29 -51 -20 -72Z";
  var HERO_ARM = "M-9 -4 C-10 8 -6 22 -4 28 Q0 35 4 28 C6 22 10 8 9 -4Z";
  var HERO_LEG = "M-10 -5 C-10 7 -6 19 -4 24 Q0 30 4 24 C6 19 10 7 10 -5Z";
  var HERO_SLEEVE = "M-11 -5 C-12 3 -11 8 -10 13 Q0 16 10 13 C11 8 12 3 11 -5 Q0 -8 -11 -5Z";

  function buildDefs(id) {
    return (
      "<defs>" +
        // Unified warm crayon ink outline + 8fps hand-drawn line-boil (Dilek Kaşifi DNA)
        '<filter id="soInk-' + id + '" x="-20%" y="-20%" width="140%" height="140%" color-interpolation-filters="sRGB">' +
          '<feTurbulence class="so-boil" type="fractalNoise" baseFrequency="0.036" numOctaves="1" seed="3" result="warp"/>' +
          '<feDisplacementMap in="SourceGraphic" in2="warp" scale="3.4" xChannelSelector="R" yChannelSelector="G" result="wob"/>' +
          '<feMorphology in="wob" operator="dilate" radius="2.1" result="fat"/>' +
          '<feFlood flood-color="' + C.ink + '" result="inkColor"/>' +
          '<feComposite in="inkColor" in2="fat" operator="in" result="outline"/>' +
          '<feMerge><feMergeNode in="outline"/><feMergeNode in="wob"/></feMerge>' +
        "</filter>" +
        // Soft hand-drawn wobble for scenery & browser chrome
        '<filter id="soWobble-' + id + '" x="-8%" y="-8%" width="116%" height="116%">' +
          '<feTurbulence class="so-boil" type="fractalNoise" baseFrequency="0.032" numOctaves="1" seed="5" result="w"/>' +
          '<feDisplacementMap in="SourceGraphic" in2="w" scale="2.6" xChannelSelector="R" yChannelSelector="G"/>' +
        "</filter>" +
        // Painterly soft glow for wish block & jump aura
        '<filter id="soGlow-' + id + '" x="-40%" y="-40%" width="180%" height="180%">' +
          '<feGaussianBlur stdDeviation="5"/>' +
        "</filter>" +
        // Game sky gradient inside the browser viewport
        '<linearGradient id="soSky-' + id + '" x1="0" y1="88" x2="0" y2="812" gradientUnits="userSpaceOnUse">' +
          '<stop offset="0" stop-color="#4EB9FF"/>' +
          '<stop offset="0.38" stop-color="#89D8FF"/>' +
          '<stop offset="0.72" stop-color="#CFF2FF"/>' +
          '<stop offset="1" stop-color="#FFF2B8"/>' +
        "</linearGradient>" +
        // Sunlit radial glow
        '<radialGradient id="soSunGlow-' + id + '" cx="0.5" cy="0.5" r="0.5">' +
          '<stop offset="0" stop-color="#FFF9C4" stop-opacity="0.95"/>' +
          '<stop offset="0.52" stop-color="#FFE066" stop-opacity="0.45"/>' +
          '<stop offset="1" stop-color="#FFE066" stop-opacity="0"/>' +
        "</radialGradient>" +
        // Wish block radial aura
        '<radialGradient id="soBlockGlow-' + id + '" cx="0.5" cy="0.5" r="0.5">' +
          '<stop offset="0" stop-color="#FFF9CC" stop-opacity="0.92"/>' +
          '<stop offset="0.55" stop-color="#FFCF3F" stop-opacity="0.35"/>' +
          '<stop offset="1" stop-color="#FFCF3F" stop-opacity="0"/>' +
        "</radialGradient>" +
        // Browser game viewport clip
        '<clipPath id="soViewClip-' + id + '">' +
          '<rect x="22" y="88" width="496" height="722" rx="20"/>' +
        "</clipPath>" +
        // Hero body clip for crayon shading & hatching
        '<clipPath id="soHeroClip-' + id + '"><path d="' + HERO_BODY + '"/></clipPath>' +
      "</defs>"
    );
  }

  /* ---------- Outer Margin Risograph Stars ---------- */
  function buildOuterDecor() {
    var items = [
      { x: 52,  y: 868, r: 16, col: "#FF7F9E", off: "#3FE0C4", sp: 24 },
      { x: 486, y: 858, r: 19, col: "#33BFA9", off: "#FF8A2A", sp: 28 },
      { x: 96,  y: 924, r: 9,  col: "#8E7CF2", off: "#FFFFFF", sp: 19 },
      { x: 448, y: 926, r: 10, col: "#FF6B6B", off: "#FFF4B8", sp: 21 }
    ];
    var out = "";
    items.forEach(function (it) {
      out +=
        '<g transform="translate(' + it.x + " " + it.y + ')">' +
          '<g class="so-spin" style="--spin:' + it.sp + 's">' +
            '<g transform="translate(3.5 3)" opacity="0.52">' + roundStar(0, 0, it.r, it.r * 0.45, 0, it.off) + "</g>" +
            roundStar(0, 0, it.r, it.r * 0.45, 0, it.col) +
          "</g>" +
        "</g>";
    });
    return out;
  }

  /* ---------- Parallax Sky Clouds & Offset Stars (period = 720px) ---------- */
  function buildCloud(cx, cy, sc) {
    return (
      '<g transform="translate(' + cx + " " + cy + ") scale(" + sc + ')">' +
        '<path d="M-54 14 Q-64 14 -64 4 Q-64 -10 -46 -12 Q-40 -32 -16 -32 Q2 -34 14 -20 Q28 -26 42 -14 Q58 -12 58 4 Q58 14 44 14Z" fill="' + C.cloud + '" stroke="#7EC4EE" stroke-width="2.2" stroke-linejoin="round"/>' +
        '<path d="M-52 10 Q0 15 48 10" fill="none" stroke="' + C.cloudShade + '" stroke-width="6" stroke-linecap="round" opacity="0.8"/>' +
        '<path d="M-30 -6 l6 -8 M-14 -10 l6 -8 M16 -6 l6 -7" stroke="#A9DBF8" stroke-width="2" stroke-linecap="round" opacity="0.65"/>' +
      "</g>"
    );
  }

  function buildParallaxSkyTile() {
    var clouds =
      buildCloud(110, 212, 0.88) +
      buildCloud(332, 162, 0.68) +
      buildCloud(556, 236, 0.96) +
      buildCloud(678, 174, 0.56);

    var stars =
      '<g transform="translate(226 248)"><g class="so-spin" style="--spin:22s">' +
        '<g transform="translate(3 2.5)" opacity="0.55">' + roundStar(0, 0, 12, 5.4, 0, "#3FE0C4") + "</g>" +
        roundStar(0, 0, 12, 5.4, 0, "#FFF4B8") +
      "</g></g>" +
      '<g transform="translate(468 188)"><g class="so-spin" style="--spin:17s">' +
        '<g transform="translate(2.5 2)" opacity="0.5">' + roundStar(0, 0, 9.5, 4.2, 12, "#FF85B3") + "</g>" +
        roundStar(0, 0, 9.5, 4.2, 12, "#FFFFFF") +
      "</g></g>" +
      '<g class="so-twinkle" style="--tw:2.1s;animation-delay:-0.5s">' + sparkle(164, 152, 6, "#FFFFFF") + "</g>" +
      '<g class="so-twinkle" style="--tw:2.5s;animation-delay:-1.3s">' + sparkle(412, 266, 5.5, "#FFF6B8") + "</g>" +
      '<g class="so-twinkle" style="--tw:1.9s;animation-delay:-0.9s">' + sparkle(628, 146, 5, "#FFFFFF") + "</g>";

    return clouds + stars;
  }

  /* ---------- Parallax Rolling Hills, Rainbow & Toy Castle (period = 960px) ---------- */
  function buildTree(x, y, sc, col) {
    return (
      '<g transform="translate(' + x + " " + y + ") scale(" + sc + ')">' +
        '<rect x="-5" y="-18" width="10" height="22" rx="3" fill="#C97D3D"/>' +
        '<circle cx="0" cy="-36" r="22" fill="' + col + '"/>' +
        '<circle cx="-13" cy="-28" r="14" fill="' + col + '"/>' +
        '<circle cx="14" cy="-29" r="15" fill="' + col + '"/>' +
        '<path d="M-8 -44 l5 -6 M4 -40 l5 -6 M-2 -28 l5 -6" stroke="#C5F5B8" stroke-width="2.2" stroke-linecap="round" opacity="0.7"/>' +
      "</g>"
    );
  }

  function buildToyTower(x, y) {
    return (
      '<g transform="translate(' + x + " " + y + ')">' +
        // pastel toy block castle
        '<rect x="-24" y="-64" width="48" height="68" rx="6" fill="#FFE6B3" stroke="#C98A42" stroke-width="2.2"/>' +
        '<path d="M-28 -64 L0 -94 L28 -64 Z" fill="#FF7B7B" stroke="#C74444" stroke-width="2.2" stroke-linejoin="round"/>' +
        '<path d="M-12 -20 Q0 -34 12 -20 L12 4 L-12 4 Z" fill="#5D74B2"/>' +
        '<circle cx="0" cy="-46" r="6" fill="#5D74B2"/>' +
        // pennant on roof
        '<line x1="0" y1="-94" x2="0" y2="-118" stroke="#C74444" stroke-width="2.4" stroke-linecap="round"/>' +
        '<g transform="translate(0 -118)"><g class="so-flag-wave">' +
          '<path d="M0 0 L22 6 L0 13 Z" fill="#FFCF3F" stroke="#D9661A" stroke-width="1.6" stroke-linejoin="round"/>' +
        "</g></g>" +
      "</g>"
    );
  }

  function buildParallaxHillsTile() {
    // Soft pastel rainbow peaking behind the hills
    var rainbow =
      '<g opacity="0.62">' +
        '<path d="M510 660 A140 140 0 0 1 790 660" fill="none" stroke="#FF829E" stroke-width="14" stroke-linecap="round"/>' +
        '<path d="M524 660 A126 126 0 0 1 776 660" fill="none" stroke="#FFD04D" stroke-width="14" stroke-linecap="round"/>' +
        '<path d="M538 660 A112 112 0 0 1 762 660" fill="none" stroke="#6CE0B8" stroke-width="14" stroke-linecap="round"/>' +
        '<path d="M552 660 A98 98 0 0 1 748 660" fill="none" stroke="#78C8FF" stroke-width="12" stroke-linecap="round"/>' +
      "</g>";

    // Distant blue-mint hills
    var farHills =
      '<path d="M0 720 Q120 578 260 650 Q410 726 560 622 Q720 538 860 644 Q915 684 960 720 L960 825 L0 825 Z" fill="#8FDED2" opacity="0.88"/>' +
      '<path d="M84 654 l10 -12 M110 648 l10 -12 M640 606 l10 -12 M668 600 l10 -12" stroke="#5ABFAF" stroke-width="2.6" stroke-linecap="round" opacity="0.5"/>';

    // Closer soft sunny-green hills
    var nearHills =
      '<path d="M0 742 Q150 658 310 718 Q480 780 655 688 Q810 612 960 742 L960 825 L0 825 Z" fill="#A6E48D"/>' +
      buildToyTower(734, 676) +
      buildTree(144, 704, 0.86, "#58C870") +
      buildTree(200, 712, 0.65, "#42B466") +
      buildTree(636, 706, 0.78, "#58C870") +
      buildTree(858, 704, 0.84, "#42B466");

    return rainbow + farHills + nearHills;
  }

  /* ---------- Active Platformer Track Tile (TRACK_W = 1440px) ---------- */
  function buildFlower(x, y, petalCol) {
    return (
      '<g transform="translate(' + x + " " + y + ')">' +
        '<path d="M0 0 Q-2 -8 0 -15" fill="none" stroke="#318A46" stroke-width="2.4" stroke-linecap="round"/>' +
        '<circle cx="-5" cy="-16" r="3.6" fill="' + petalCol + '"/>' +
        '<circle cx="5" cy="-16" r="3.6" fill="' + petalCol + '"/>' +
        '<circle cx="0" cy="-21" r="3.6" fill="' + petalCol + '"/>' +
        '<circle cx="0" cy="-11" r="3.6" fill="' + petalCol + '"/>' +
        '<circle cx="0" cy="-16" r="3.2" fill="#FFD43B"/>' +
      "</g>"
    );
  }

  function buildMeadowPlatform(x0, x1, y, rnd) {
    var w = x1 - x0;
    var bottomY = 824;
    var hatches = "";
    var count = Math.floor(w / 28);
    for (var i = 0; i < count; i++) {
      var hx = x0 + 14 + i * 28 + (rnd() - 0.5) * 6;
      var hy = y + 48 + rnd() * 56;
      hatches += '<path d="M' + f(hx) + " " + f(hy) + ' l10 -12" stroke="' + C.earthDark + '" stroke-width="2.4" stroke-linecap="round" opacity="0.45"/>';
      if (i % 2 === 0) {
        hatches += '<ellipse cx="' + f(hx + 8) + '" cy="' + f(hy + 22) + '" rx="6" ry="3.5" fill="#C67837" opacity="0.55"/>';
      }
    }

    var tufts = "";
    var flowers = "";
    var fCols = ["#FFFFFF", "#FF85B3", "#FFE055", "#A594FF"];
    for (var tx = x0 + 18; tx < x1 - 18; tx += 34) {
      tufts += '<path d="M' + tx + " " + (y + 2) + " Q" + (tx - 5) + " " + (y - 9) + " " + (tx - 2) + " " + (y - 11) +
        " M" + (tx + 5) + " " + (y + 2) + " Q" + (tx + 9) + " " + (y - 8) + " " + (tx + 12) + " " + (y - 9) +
        '" fill="none" stroke="' + C.grassShade + '" stroke-width="2.4" stroke-linecap="round"/>';
      if (rnd() > 0.52) {
        flowers += buildFlower(tx + 10, y + 1, fCols[Math.floor(rnd() * fCols.length)]);
      }
    }

    // Wavy overhanging grass lip
    var lip = "M" + x0 + " " + y + " L" + x1 + " " + y + " L" + x1 + " " + (y + 26);
    for (var lx = x1; lx > x0; lx -= 24) {
      var nx = Math.max(x0, lx - 24);
      var mx = (lx + nx) / 2;
      lip += " Q" + f(mx) + " " + (y + 38) + " " + f(nx) + " " + (y + 24);
    }
    lip += " Z";

    return (
      "<g>" +
        '<rect x="' + x0 + '" y="' + (y + 12) + '" width="' + w + '" height="' + (bottomY - y) + '" rx="12" fill="' + C.earth + '" stroke="' + C.earthDark + '" stroke-width="2.6"/>' +
        hatches +
        '<path d="' + lip + '" fill="' + C.grass + '" stroke="' + C.grassShade + '" stroke-width="2.6" stroke-linejoin="round"/>' +
        '<path d="M' + (x0 + 10) + " " + (y + 8) + " L" + (x1 - 10) + " " + (y + 8) + '" stroke="' + C.grassLight + '" stroke-width="5" stroke-linecap="round" opacity="0.8"/>' +
        tufts +
        flowers +
      "</g>"
    );
  }

  function buildBrickIsland(x0, x1, y) {
    var w = x1 - x0;
    var h = 58;
    var bricks = "";
    var bw = 38;
    for (var row = 0; row < 2; row++) {
      var ry = y + 18 + row * 19;
      var offset = row % 2 ? 18 : 0;
      for (var bx = x0 + 8 + offset; bx < x1 - 14; bx += bw) {
        var cw = Math.min(bw - 4, x1 - 8 - bx);
        if (cw > 10) {
          bricks +=
            '<rect x="' + bx + '" y="' + ry + '" width="' + cw + '" height="14" rx="4" fill="' +
            (row === 0 ? C.brickLight : C.brick) + '" stroke="' + C.brickDark + '" stroke-width="1.8"/>';
        }
      }
    }
    return (
      "<g>" +
        // Floating underside shadow
        '<ellipse cx="' + f((x0 + x1) / 2) + '" cy="' + (y + h + 6) + '" rx="' + f(w * 0.42) + '" ry="7" fill="#3B82B8" opacity="0.16"/>' +
        // Brick base
        '<rect x="' + x0 + '" y="' + (y + 8) + '" width="' + w + '" height="' + h + '" rx="16" fill="' + C.brick + '" stroke="' + C.brickDark + '" stroke-width="2.8"/>' +
        bricks +
        // Mossy grass cap
        '<path d="M' + (x0 - 4) + " " + (y + 12) + " Q" + (x0 - 4) + " " + y + " " + (x0 + 12) + " " + y +
          " L" + (x1 - 12) + " " + y + " Q" + (x1 + 4) + " " + y + " " + (x1 + 4) + " " + (y + 12) +
          " Q" + (x1 - 18) + " " + (y + 24) + " " + (x1 - 44) + " " + (y + 16) +
          " Q" + (x0 + w * 0.5) + " " + (y + 26) + " " + (x0 + 48) + " " + (y + 16) +
          " Q" + (x0 + 18) + " " + (y + 24) + " " + (x0 - 4) + " " + (y + 12) + 'Z" fill="' + C.grass + '" stroke="' + C.grassShade + '" stroke-width="2.6" stroke-linejoin="round"/>' +
        '<path d="M' + (x0 + 14) + " " + (y + 6) + " L" + (x1 - 14) + " " + (y + 6) + '" stroke="' + C.grassLight + '" stroke-width="4.5" stroke-linecap="round" opacity="0.85"/>' +
        buildFlower(x0 + 36, y + 1, "#FFFFFF") +
        buildFlower(x1 - 42, y + 1, "#FF85B3") +
      "</g>"
    );
  }

  function buildCloudPlatform(x0, x1, y) {
    var w = x1 - x0;
    var cx = (x0 + x1) / 2;
    return (
      "<g>" +
        '<ellipse cx="' + f(cx) + '" cy="' + (y + 54) + '" rx="' + f(w * 0.43) + '" ry="8" fill="#3B82B8" opacity="0.14"/>' +
        // Fluffy plump cloud cushion whose flat-soft top sits cleanly at y
        '<path d="M' + (x0 + 18) + " " + y +
          " L" + (x1 - 18) + " " + y +
          " C" + (x1 + 14) + " " + y + " " + (x1 + 16) + " " + (y + 38) + " " + (x1 - 16) + " " + (y + 42) +
          " Q" + (x1 - 48) + " " + (y + 56) + " " + (cx + 26) + " " + (y + 44) +
          " Q" + cx + " " + (y + 58) + " " + (cx - 32) + " " + (y + 44) +
          " Q" + (x0 + 44) + " " + (y + 56) + " " + (x0 + 16) + " " + (y + 42) +
          " C" + (x0 - 16) + " " + (y + 38) + " " + (x0 - 14) + " " + y + " " + (x0 + 18) + " " + y + 'Z" fill="' + C.cloud + '" stroke="#6EBCEB" stroke-width="2.8" stroke-linejoin="round"/>' +
        '<path d="M' + (x0 + 22) + " " + (y + 34) + " Q" + cx + " " + (y + 46) + " " + (x1 - 22) + " " + (y + 34) + '" fill="none" stroke="' + C.cloudShade + '" stroke-width="9" stroke-linecap="round" opacity="0.8"/>' +
        '<path d="M' + (x0 + 26) + " " + (y + 10) + " L" + (x1 - 26) + " " + (y + 10) + '" stroke="#FFFFFF" stroke-width="5" stroke-linecap="round"/>' +
        '<path d="M' + (cx - 48) + " " + (y + 24) + ' l8 -9 M' + (cx - 28) + " " + (y + 25) + ' l8 -9 M' + (cx + 28) + " " + (y + 24) + ' l8 -9" stroke="#A6D9F7" stroke-width="2.2" stroke-linecap="round" opacity="0.7"/>' +
      "</g>"
    );
  }

  function buildWoodPlatform(x0, x1, y) {
    var w = x1 - x0;
    var planks = "";
    for (var px = x0 + 34; px < x1 - 14; px += 34) {
      planks += '<line x1="' + px + '" y1="' + (y + 2) + '" x2="' + px + '" y2="' + (y + 34) + '" stroke="' + C.woodDark + '" stroke-width="2.2" opacity="0.65"/>';
      planks += '<circle cx="' + (px - 17) + '" cy="' + (y + 18) + '" r="2.6" fill="' + C.woodDark + '" opacity="0.6"/>';
    }
    return (
      "<g>" +
        '<ellipse cx="' + f((x0 + x1) / 2) + '" cy="' + (y + 46) + '" rx="' + f(w * 0.42) + '" ry="7" fill="#3B82B8" opacity="0.16"/>' +
        '<rect x="' + x0 + '" y="' + y + '" width="' + w + '" height="36" rx="11" fill="' + C.wood + '" stroke="' + C.woodDark + '" stroke-width="2.8"/>' +
        '<path d="M' + (x0 + 10) + " " + (y + 7) + " L" + (x1 - 10) + " " + (y + 7) + '" stroke="#F6BE78" stroke-width="4.5" stroke-linecap="round" opacity="0.8"/>' +
        planks +
        // Cute coral-and-cream bouncy spring pad mounted at SPRING.x
        '<g class="so-spring" transform="translate(' + SPRING.x + " " + SPRING.y + ')">' +
          '<g class="so-spring-coil">' +
            '<path d="M-13 -2 L13 -7 L-13 -13 L13 -19" fill="none" stroke="' + C.navy + '" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/>' +
            '<rect x="-24" y="-27" width="48" height="12" rx="6" fill="#FF6259" stroke="#A62520" stroke-width="2.4"/>' +
            '<path d="M-16 -23 L16 -23" stroke="#FFAE9F" stroke-width="3" stroke-linecap="round"/>' +
            roundStar(0, -21, 5.2, 2.3, 0, "#FFE355") +
          "</g>" +
        "</g>" +
      "</g>"
    );
  }

  function buildQBlock(id) {
    var hs = QBLOCK.size / 2;
    return (
      '<g class="so-qblock" transform="translate(' + QBLOCK.x + " " + QBLOCK.y + ')">' +
        '<g class="so-qblock-inner">' +
          '<circle cx="0" cy="0" r="46" fill="url(#soBlockGlow-' + id + ')"/>' +
          '<rect x="' + (-hs) + '" y="' + (-hs) + '" width="' + QBLOCK.size + '" height="' + QBLOCK.size + '" rx="12" fill="#FFCF3F" stroke="' + C.ink + '" stroke-width="3.2"/>' +
          '<path d="M' + (-hs + 8) + " " + (-hs + 8) + " L" + (hs - 10) + " " + (-hs + 8) + '" stroke="#FFF6BF" stroke-width="4.5" stroke-linecap="round"/>' +
          '<circle cx="' + (-hs + 9) + '" cy="' + (-hs + 9) + '" r="2.2" fill="' + C.ink + '"/>' +
          '<circle cx="' + (hs - 9) + '" cy="' + (-hs + 9) + '" r="2.2" fill="' + C.ink + '"/>' +
          '<circle cx="' + (-hs + 9) + '" cy="' + (hs - 9) + '" r="2.2" fill="' + C.ink + '"/>' +
          '<circle cx="' + (hs - 9) + '" cy="' + (hs - 9) + '" r="2.2" fill="' + C.ink + '"/>' +
          '<text x="0" y="12" text-anchor="middle" font-family="Bricolage Grotesque, Plus Jakarta Sans, sans-serif" font-weight="800" font-size="33" fill="#FFFDF2" stroke="' + C.ink + '" stroke-width="2.2" paint-order="stroke">?</text>' +
        "</g>" +
      "</g>"
    );
  }

  function buildCheckpointFlag() {
    return (
      '<g class="so-flag" transform="translate(' + FLAG.x + " " + FLAG.y + ')">' +
        '<line x1="0" y1="0" x2="0" y2="-76" stroke="' + C.navy + '" stroke-width="4.4" stroke-linecap="round"/>' +
        '<circle cx="0" cy="-79" r="6" fill="#FFCF3F" stroke="' + C.ink + '" stroke-width="2"/>' +
        '<g transform="translate(2 -72)"><g class="so-flag-wave">' +
          '<path d="M0 0 Q18 -5 38 4 L30 14 L38 24 Q18 18 0 22 Z" fill="#FF6482" stroke="#B62544" stroke-width="2.2" stroke-linejoin="round"/>' +
          roundStar(15, 11, 6.2, 2.8, 0, "#FFF6B8") +
        "</g></g>" +
      "</g>"
    );
  }

  function buildCoinsMarkup(copyIdx) {
    var out = "";
    COINS.forEach(function (coin) {
      out +=
        '<g class="so-coin" data-coin="' + coin.id + '" data-copy="' + copyIdx + '" transform="translate(' + coin.x + " " + coin.y + ')">' +
          '<g class="so-coin-bob" style="animation-delay:-' + f(coin.id * 0.22) + 's">' +
            '<circle cx="0" cy="0" r="19" fill="#FFF9CC" opacity="0.48"/>' +
            '<g transform="translate(2.5 2)" opacity="0.45">' + roundStar(0, 0, 13.5, 6.2, 0, C.ink) + "</g>" +
            roundStar(0, 0, 13.5, 6.2, 0, coin.color) +
            '<circle cx="-3" cy="-3.5" r="2.2" fill="#FFFFFF" opacity="0.9"/>' +
          "</g>" +
        "</g>";
    });
    return out;
  }

  function buildTrackTile(id, copyIdx) {
    var rnd = seeded(9201);
    return (
      buildMeadowPlatform(0, 334, 676, rnd) +
      buildBrickIsland(406, 632, 572) +
      buildCloudPlatform(696, 942, 472) +
      buildWoodPlatform(1018, 1188, 590) +
      buildMeadowPlatform(1284, 1440, 676, rnd) +
      buildQBlock(id) +
      buildCheckpointFlag() +
      buildCoinsMarkup(copyIdx)
    );
  }

  /* ---------- Hero: Yıldız Mascot (Dilek Kaşifi DNA, feet bottom at y = 0) ---------- */
  function buildHeroLeg(cls, x, y, far) {
    return (
      '<g transform="translate(' + x + " " + y + ')"><g class="' + cls + '">' +
        '<path d="' + HERO_LEG + '" fill="' + (far ? C.starFar : C.star) + '"/>' +
        '<path d="M5 -2 Q6 8 4 17" fill="none" stroke="' + C.starShade + '" stroke-width="3" stroke-linecap="round" opacity="0.45"/>' +
        // Sporty coral sneaker with cream rubber sole & mini yellow star
        '<path d="M-9 18 Q0 21 9 18 C9 23 10 27 12 31 Q21 33 22 38 Q14 41 2 40 Q-9 40 -9 34 C-9 28 -9 23 -9 18Z" fill="' + (far ? C.shoeFar : C.shoe) + '"/>' +
        '<path d="M-8 36 Q6 40 21 37 Q21 40 16 41 Q4 42 -8 39 Z" fill="' + C.shoeSole + '"/>' +
        '<path d="M3 26 L9 27 M4 30 L10 31" stroke="#FFF4D6" stroke-width="1.6" stroke-linecap="round"/>' +
        roundStar(-1, 31, 3.6, 1.6, 8, "#FFE34D") +
      "</g></g>"
    );
  }

  function buildHero(id) {
    var hatch = "";
    for (var i = 0; i < 5; i++) {
      hatch += '<path d="M' + (10 + i * 2.8) + " " + (-34 - i * 4) + ' l5 -7" stroke="' + C.starShade + '" stroke-width="1.8" stroke-linecap="round" opacity="0.42"/>';
    }

    return (
      '<g class="so-hero-root" transform="translate(' + HERO_X + ' 676)">' +
        '<g filter="url(#soInk-' + id + ')">' +
          '<g class="so-hero-squash">' +
            '<g class="so-hero-tilt">' +

              // 1. Far arm
              '<g transform="translate(-20 -58)"><g class="so-hero-arm-far">' +
                '<path d="' + HERO_ARM + '" fill="' + C.starFar + '"/>' +
                '<path d="' + HERO_SLEEVE + '" fill="' + C.shirtFar + '"/>' +
                '<path d="M-10 11 Q0 14 10 11" fill="none" stroke="' + C.shirtInk + '" stroke-width="1.6"/>' +
              "</g></g>" +

              // 2. Flowing coral adventurer scarf tail (behind body)
              '<g transform="translate(-14 -54)"><g class="so-hero-scarf">' +
                '<path d="M0 0 Q-22 -4 -38 8 L-30 14 L-39 22 Q-18 16 2 8 Z" fill="' + C.scarf + '"/>' +
                '<path d="M-4 6 Q-18 8 -30 14" fill="none" stroke="' + C.scarfDark + '" stroke-width="2" stroke-linecap="round" opacity="0.65"/>' +
              "</g></g>" +

              // 3. Legs + sneakers (hips at y = -41, sneaker soles reach y = 0!)
              buildHeroLeg("so-hero-leg-far", -10, -41, true) +
              buildHeroLeg("so-hero-leg-near", 10, -41, false) +

              // 4. Plump golden Star body + crayon shading & hatch
              '<path d="' + HERO_BODY + '" fill="' + C.star + '"/>' +
              '<g clip-path="url(#soHeroClip-' + id + ')">' +
                '<path d="M8 -108 Q21 -82 26 -52" fill="none" stroke="' + C.starShade + '" stroke-width="9" stroke-linecap="round" opacity="0.48"/>' +
                '<path d="M20 -74 Q29 -48 24 -24" fill="none" stroke="' + C.starShade + '" stroke-width="10" stroke-linecap="round" opacity="0.44"/>' +
                '<path d="M-5 -106 Q-12 -88 -16 -70" fill="none" stroke="' + C.starHi + '" stroke-width="4" stroke-linecap="round" opacity="0.95"/>' +
                '<path d="M-2 -114 Q-4 -106 -6 -98" fill="none" stroke="' + C.starHi + '" stroke-width="3" stroke-linecap="round"/>' +
                hatch +
              "</g>" +

              // 5. Mint-teal "Site Oyun Ekibi" cozy shirt + tiny gamepad-star badge
              '<path d="M-24 -52 Q0 -45 24 -52 Q28 -42 26 -33 Q19 -14 0 -12 Q-19 -14 -26 -33 Q-28 -42 -24 -52Z" fill="' + C.shirt + '"/>' +
              '<path d="M18 -47 Q25 -38 22 -26" fill="none" stroke="' + C.shirtInk + '" stroke-width="4.5" stroke-linecap="round" opacity="0.28"/>' +
              '<path d="M-19 -44 Q-22 -36 -20 -28" fill="none" stroke="' + C.shirtLight + '" stroke-width="3" stroke-linecap="round" opacity="0.8"/>' +
              '<path d="M-22 -22 Q0 -11 22 -22" fill="none" stroke="' + C.shirtInk + '" stroke-width="2" opacity="0.72"/>' +
              // Cute hand-drawn mini gamepad emblem on chest
              '<rect x="-11" y="-38" width="22" height="13" rx="6.5" fill="#FFF7DF" stroke="' + C.shirtInk + '" stroke-width="1.5"/>' +
              '<path d="M-6.5 -31.5 L-2.5 -31.5 M-4.5 -33.5 L-4.5 -29.5" stroke="' + C.shirtInk + '" stroke-width="1.6" stroke-linecap="round"/>' +
              '<circle cx="4.5" cy="-32.5" r="1.5" fill="' + C.scarf + '"/>' +
              '<circle cx="7.5" cy="-30.2" r="1.5" fill="' + C.star + '"/>' +

              // 6. Coral neck scarf collar
              '<path d="M-21 -55 Q0 -45 21 -55 Q23 -50 20 -46 Q0 -38 -20 -46 Q-23 -50 -21 -55Z" fill="' + C.scarf + '"/>' +
              '<path d="M-15 -52 Q0 -45 15 -52" fill="none" stroke="#FF786B" stroke-width="1.8" stroke-linecap="round" opacity="0.8"/>' +

              // 7. Expressive 3/4 face (looking ahead!)
              '<g transform="translate(3 0)">' +
                '<path d="M-12 -85 Q-8 -88 -5 -85 M5 -85 Q8 -88 12 -85" fill="none" stroke="' + C.eye + '" stroke-width="1.8" stroke-linecap="round"/>' +
                '<g class="so-eyes">' +
                  '<ellipse cx="-8" cy="-76" rx="3.8" ry="5.5" fill="' + C.eye + '"/>' +
                  '<ellipse cx="9" cy="-76" rx="3.8" ry="5.5" fill="' + C.eye + '"/>' +
                  '<circle cx="-6.6" cy="-78.4" r="1.5" fill="#FFFFFF"/>' +
                  '<circle cx="10.4" cy="-78.4" r="1.5" fill="#FFFFFF"/>' +
                  '<circle cx="-9.2" cy="-73.8" r="0.8" fill="#FFFFFF" opacity="0.8"/>' +
                  '<circle cx="7.8" cy="-73.8" r="0.8" fill="#FFFFFF" opacity="0.8"/>' +
                "</g>" +
                '<ellipse cx="-14" cy="-66" rx="5" ry="3.1" fill="' + C.cheek + '" opacity="0.58"/>' +
                '<ellipse cx="15.5" cy="-66" rx="5" ry="3.1" fill="' + C.cheek + '" opacity="0.58"/>' +
                '<path d="M-5.5 -68 Q0.5 -57 6.5 -68 Q0.5 -65.5 -5.5 -68Z" fill="' + C.mouth + '"/>' +
                '<path d="M-3 -63 Q0.5 -59.2 4 -63 Q0.5 -64.5 -3 -63Z" fill="' + C.tongue + '"/>' +
              "</g>" +

              // 8. Near arm
              '<g transform="translate(21 -58)"><g class="so-hero-arm-near">' +
                '<path d="' + HERO_ARM + '" fill="' + C.star + '"/>' +
                '<path d="' + HERO_SLEEVE + '" fill="' + C.shirt + '"/>' +
                '<path d="M-10 11 Q0 14 10 11" fill="none" stroke="' + C.shirtInk + '" stroke-width="1.6"/>' +
              "</g></g>" +

            "</g>" +
          "</g>" +
        "</g>" +
      "</g>"
    );
  }

  /* ---------- Hand-Drawn Storybook Browser Window Chrome + In-Game HUD ---------- */
  function buildBrowserChrome(id) {
    return (
      // Outer browser drop shadow
      '<rect x="24" y="32" width="496" height="786" rx="26" fill="#C48515" opacity="0.28"/>' +
      // Main browser window frame & top bar
      '<g filter="url(#soWobble-' + id + ')">' +
        '<rect x="20" y="26" width="500" height="786" rx="26" fill="none" stroke="' + C.navy + '" stroke-width="4"/>' +
        // Top browser bar background
        '<path d="M20 52 Q20 26 46 26 L494 26 Q520 26 520 52 L520 88 L20 88 Z" fill="#FFF8E6" stroke="' + C.navy + '" stroke-width="3.4"/>' +
        // Cute crayon traffic-light dots
        '<circle cx="48" cy="57" r="7.5" fill="#FF6B6B" stroke="' + C.navy + '" stroke-width="2.2"/>' +
        '<circle cx="71" cy="57" r="7.5" fill="#FFD039" stroke="' + C.navy + '" stroke-width="2.2"/>' +
        '<circle cx="94" cy="57" r="7.5" fill="#33BFA9" stroke="' + C.navy + '" stroke-width="2.2"/>' +
        // Address pill
        '<rect x="118" y="40" width="298" height="34" rx="17" fill="#FFFFFF" stroke="' + C.navySoft + '" stroke-width="2.4"/>' +
        roundStar(139, 57, 7.2, 3.3, 0, "#FFCF3F") +
        '<text x="157" y="62" font-family="Plus Jakarta Sans, -apple-system, sans-serif" font-weight="800" font-size="13.5" letter-spacing="0.01em" fill="' + C.navy + '">dilekoyunlari.org</text>' +
        // Mini gamepad icon pill on right
        '<rect x="430" y="40" width="72" height="34" rx="17" fill="#33BFA9" stroke="' + C.navy + '" stroke-width="2.4"/>' +
        '<path d="M446 57 L456 57 M451 52 L451 62" stroke="#FFF8E6" stroke-width="2.6" stroke-linecap="round"/>' +
        '<circle cx="477" cy="55" r="2.7" fill="#FFE34D"/>' +
        '<circle cx="485" cy="59" r="2.7" fill="#FF6B6B"/>' +
      "</g>"
    );
  }

  function buildInGameHUD() {
    // Purely visual storybook game HUD: 3 cozy bouncing hearts + pulsing wish-star badge (no misleading numbers)
    return (
      '<g class="so-hud">' +
        '<g transform="translate(56 122)"><g class="so-heart" style="animation-delay:0s">' +
          '<path d="' + heartPath(0, 0, 12.5) + '" fill="' + C.heart + '" stroke="' + C.navy + '" stroke-width="2.2" stroke-linejoin="round"/>' +
          '<circle cx="-4" cy="-3.5" r="2" fill="#FFFFFF" opacity="0.85"/>' +
        "</g></g>" +
        '<g transform="translate(88 122)"><g class="so-heart" style="animation-delay:-0.25s">' +
          '<path d="' + heartPath(0, 0, 12.5) + '" fill="' + C.heart + '" stroke="' + C.navy + '" stroke-width="2.2" stroke-linejoin="round"/>' +
          '<circle cx="-4" cy="-3.5" r="2" fill="#FFFFFF" opacity="0.85"/>' +
        "</g></g>" +
        '<g transform="translate(120 122)"><g class="so-heart" style="animation-delay:-0.5s">' +
          '<path d="' + heartPath(0, 0, 12.5) + '" fill="' + C.heart + '" stroke="' + C.navy + '" stroke-width="2.2" stroke-linejoin="round"/>' +
          '<circle cx="-4" cy="-3.5" r="2" fill="#FFFFFF" opacity="0.85"/>' +
        "</g></g>" +
        // Top-right playful star badge that pops when Yıldız collects a star
        '<g class="so-hud-star-wrap" transform="translate(464 122)">' +
          '<g class="so-hud-star-pop">' +
            '<rect x="-42" y="-17" width="68" height="34" rx="17" fill="#FFF8E6" fill-opacity="0.92" stroke="' + C.navy + '" stroke-width="2.4"/>' +
            roundStar(-19, 0, 10, 4.5, 0, "#FFCF3F") +
            '<path d="M-2 -4 L10 -4 M-2 4 L14 4" stroke="' + C.navy + '" stroke-width="2.6" stroke-linecap="round" opacity="0.72"/>' +
          "</g>" +
        "</g>" +
      "</g>"
    );
  }

  /* ---------- Full SVG Assembly ---------- */
  function buildSVG(id) {
    var skyTile = buildParallaxSkyTile();
    var hillsTile = buildParallaxHillsTile();
    var track0 = buildTrackTile(id, 0);
    var track1 = buildTrackTile(id, 1);

    return (
      '<svg class="so-svg" viewBox="0 0 ' + W + " " + H + '" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Site Oyun Ekibi — Oyunun içindeki Yıldız platform oyunu animasyonu">' +
        buildDefs(id) +

        // Outer sunny paper margin decorations
        buildOuterDecor() +

        // Clipped game world inside the browser window
        '<g clip-path="url(#soViewClip-' + id + ')">' +
          // 1. Sky gradient
          '<rect x="20" y="86" width="500" height="728" fill="url(#soSky-' + id + ')"/>' +

          // 2. Warm storybook sun with spinning crayon rays
          '<g transform="translate(446 184)">' +
            '<circle cx="0" cy="0" r="88" fill="url(#soSunGlow-' + id + ')"/>' +
            '<g class="so-sun-rays">' +
              '<path d="M0 -48 L0 -36 M0 36 L0 48 M-48 0 L-36 0 M36 0 L48 0 M-34 -34 L-25 -25 M25 25 L34 34 M34 -34 L25 -25 M-25 25 L-34 34" stroke="#FFF4B0" stroke-width="4.2" stroke-linecap="round"/>' +
            "</g>" +
            '<circle cx="0" cy="0" r="26" fill="#FFE666" stroke="#F4A825" stroke-width="2.5"/>' +
          "</g>" +

          // 3. Parallax sky clouds & risograph stars (2 tiles of 720px)
          '<g class="so-parallax-sky">' +
            "<g>" + skyTile + "</g>" +
            '<g transform="translate(720 0)">' + skyTile + "</g>" +
          "</g>" +

          // 4. Parallax rolling hills, rainbow & toy castle (2 tiles of 960px)
          '<g class="so-parallax-hills">' +
            "<g>" + hillsTile + "</g>" +
            '<g transform="translate(960 0)">' + hillsTile + "</g>" +
          "</g>" +

          // 5. Active platformer world track (2 seamless tiles of 1440px)
          '<g class="so-world-track">' +
            '<g class="so-track-copy-0">' + track0 + "</g>" +
            '<g class="so-track-copy-1" transform="translate(' + TRACK_W + ' 0)">' + track1 + "</g>" +
          "</g>" +

          // 6. Hero ground shadow (tracks platform right below hero)
          '<ellipse class="so-hero-shadow" cx="' + HERO_X + '" cy="677" rx="34" ry="7" fill="#2B5E42" opacity="0.24"/>' +

          // 7. Dynamic jump rainbow / star-dust ribbon trail behind hero
          '<g class="so-trail-layer"></g>' +

          // 8. Hero: Yıldız mascot!
          buildHero(id) +

          // 9. Dynamic foreground particles (landing dust puffs, star pops, "?" block confetti)
          '<g class="so-fx-layer"></g>' +

          // 10. In-game minimal storybook HUD
          buildInGameHUD() +
        "</g>" +

        // Hand-drawn browser window frame on top of clipped viewport
        buildBrowserChrome(id) +
      "</svg>"
    );
  }

  /* ---------- Mount & Live 60fps Platformer Engine ---------- */
  function mount(container, options) {
    var opts = options || {};
    var id = ++instanceCount;
    var speed = typeof opts.speed === "number" && opts.speed > 0 ? opts.speed : 1;

    var stage = document.createElement("div");
    stage.className = "so-stage";
    stage.style.setProperty("--so-speed", String(speed));
    stage.innerHTML =
      buildSVG(id) +
      '<div class="so-halftone" aria-hidden="true"></div>' +
      '<div class="so-grain" aria-hidden="true"></div>';

    container.innerHTML = "";
    container.appendChild(stage);

    // Grab SVG refs
    var skyLayer     = stage.querySelector(".so-parallax-sky");
    var hillsLayer   = stage.querySelector(".so-parallax-hills");
    var trackLayer   = stage.querySelector(".so-world-track");
    var heroRoot     = stage.querySelector(".so-hero-root");
    var heroSquash   = stage.querySelector(".so-hero-squash");
    var heroTilt     = stage.querySelector(".so-hero-tilt");
    var heroLegFar   = stage.querySelector(".so-hero-leg-far");
    var heroLegNear  = stage.querySelector(".so-hero-leg-near");
    var heroArmFar   = stage.querySelector(".so-hero-arm-far");
    var heroArmNear  = stage.querySelector(".so-hero-arm-near");
    var heroScarf    = stage.querySelector(".so-hero-scarf");
    var heroShadow   = stage.querySelector(".so-hero-shadow");
    var trailLayer   = stage.querySelector(".so-trail-layer");
    var fxLayer      = stage.querySelector(".so-fx-layer");
    var hudStarPop   = stage.querySelector(".so-hud-star-pop");

    var qblockInners = stage.querySelectorAll(".so-qblock-inner");
    var springCoils  = stage.querySelectorAll(".so-spring-coil");
    var boilNodes    = stage.querySelectorAll(".so-boil");

    // Map coin DOM groups by coin.id (each has 2 tiled copies)
    var coinEls = {};
    COINS.forEach(function (c) {
      coinEls[c.id] = stage.querySelectorAll('.so-coin[data-coin="' + c.id + '"]');
    });

    // Animation state
    var reducedMotion = !!(global.matchMedia && global.matchMedia("(prefers-reduced-motion: reduce)").matches);
    var isPaused = reducedMotion;
    if (isPaused) stage.classList.add("is-paused");

    var worldX = 40; // start nicely on meadow approaching first jump
    var prevU = (worldX + HERO_X) % TRACK_W;
    var prevMode = "run";
    var runPhase = 0;

    // Squash & impulse timers
    var landSquash = 0;   // > 0 decays smoothly
    var takeoffPop = 0;   // > 0 decays smoothly
    var qblockBump = 0;   // > 0 bounces "?" block
    var springAnim = 0;   // > 0 compresses/rebounds spring
    var hudPop = 0;       // > 0 bounces HUD star badge
    var coinCollected = {}; // coinId -> boolean for current lap

    // Live SVG FX particle pool (lightweight, capped)
    var particles = [];
    var trailDots = [];
    var trailAcc = 0;

    function addParticle(x, y, vx, vy, size, color, kind, life) {
      if (particles.length >= 42) {
        var old = particles.shift();
        if (old.el && old.el.parentNode) old.el.parentNode.removeChild(old.el);
      }
      var el;
      if (kind === "star") {
        el = document.createElementNS(SVG_NS, "path");
        el.setAttribute("d", starPath(0, 0, size, size * 0.44, 0));
        el.setAttribute("fill", color);
        el.setAttribute("stroke", C.ink);
        el.setAttribute("stroke-width", "1.1");
        el.setAttribute("stroke-linejoin", "round");
      } else if (kind === "spark") {
        el = document.createElementNS(SVG_NS, "path");
        el.setAttribute("d", starPath(0, 0, size, size * 0.24, 0, 4));
        el.setAttribute("fill", color);
      } else {
        el = document.createElementNS(SVG_NS, "circle");
        el.setAttribute("r", String(f(size)));
        el.setAttribute("fill", color);
      }
      fxLayer.appendChild(el);
      particles.push({
        el: el,
        x: x,
        y: y,
        vx: vx,
        vy: vy,
        rot: Math.random() * 360,
        vrot: (Math.random() - 0.5) * 320,
        age: 0,
        life: life,
        gravity: kind === "dust" ? -25 : 220
      });
    }

    function spawnDustPuff(sx, sy, count) {
      for (var i = 0; i < count; i++) {
        var dir = i % 2 === 0 ? -1 : 1;
        addParticle(
          sx + dir * (6 + Math.random() * 10),
          sy - 4 - Math.random() * 6,
          dir * (26 + Math.random() * 44) - 45,
          -22 - Math.random() * 38,
          4.5 + Math.random() * 4.5,
          "#FFF9E6",
          "dust",
          0.38 + Math.random() * 0.2
        );
      }
    }

    function spawnStarBurst(sx, sy, primaryCol, count) {
      for (var i = 0; i < count; i++) {
        var ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.35;
        var spd = 55 + Math.random() * 85;
        var col = i % 2 === 0 ? primaryCol : C.spark[i % C.spark.length];
        addParticle(
          sx,
          sy,
          Math.cos(ang) * spd - 35,
          Math.sin(ang) * spd - 55,
          i % 2 === 0 ? 7.5 : 5.5,
          col,
          i % 2 === 0 ? "star" : "spark",
          0.55 + Math.random() * 0.25
        );
      }
    }

    function addTrailDot(sx, sy, isSpring) {
      if (trailDots.length >= 22) {
        var old = trailDots.shift();
        if (old.el && old.el.parentNode) old.el.parentNode.removeChild(old.el);
      }
      var el = document.createElementNS(SVG_NS, "circle");
      var col = isSpring ? C.spark[Math.floor(Math.random() * 5)] : "#FFF8C8";
      var rad = isSpring ? (6 + Math.random() * 5) : (4 + Math.random() * 3.5);
      el.setAttribute("r", String(f(rad)));
      el.setAttribute("fill", col);
      trailLayer.appendChild(el);
      trailDots.push({
        el: el,
        x: sx,
        y: sy,
        age: 0,
        life: isSpring ? 0.48 : 0.34
      });
    }

    function setCoinVisibility(coinId, visible) {
      var list = coinEls[coinId];
      if (!list) return;
      for (var i = 0; i < list.length; i++) {
        list[i].style.opacity = visible ? "1" : "0";
      }
    }

    function resetCoins() {
      coinCollected = {};
      COINS.forEach(function (c) {
        setCoinVisibility(c.id, true);
      });
    }

    function renderFrame(dt) {
      var stepX = BASE_SPEED * speed * dt;
      worldX = (worldX + stepX) % TRACK_W;

      var u = (worldX + HERO_X) % TRACK_W;

      // Lap wrapped -> restore collectibles smoothly while offscreen
      if (u < prevU - 200) {
        resetCoins();
      }

      var state = sampleHeroState(u);

      // Detect mode transitions for tactile squash, dust puffs & spring launch!
      if (prevMode === "run" && state.mode !== "run") {
        takeoffPop = 1;
        spawnDustPuff(HERO_X, state.y, 4);
        if (state.mode === "spring") {
          springAnim = 1;
          spawnStarBurst(HERO_X, state.y - 16, "#FFCF3F", 8);
        }
      } else if (prevMode !== "run" && state.mode === "run") {
        landSquash = 1;
        spawnDustPuff(HERO_X, state.y, 5);
      }

      // Detect "?" Wish Block bonk right at the apex of jump #2 (kind === "bonk")
      if (state.mode === "bonk" && prevU < QBLOCK.x && u >= QBLOCK.x) {
        qblockBump = 1;
        hudPop = 1;
        var blockScreenX = QBLOCK.x - worldX;
        if (blockScreenX < -100) blockScreenX += TRACK_W;
        spawnStarBurst(blockScreenX, QBLOCK.y - 10, "#FFCF3F", 10);
      }

      // Collect floating Wish Stars as Hero passes near them
      var heroCenterY = state.y - 58;
      for (var ci = 0; ci < COINS.length; ci++) {
        var coin = COINS[ci];
        if (!coinCollected[coin.id]) {
          var dx = coin.x - u;
          if (dx > TRACK_W / 2) dx -= TRACK_W;
          if (dx < -TRACK_W / 2) dx += TRACK_W;
          var dy = coin.y - heroCenterY;
          if (dx * dx + dy * dy < 54 * 54) {
            coinCollected[coin.id] = true;
            setCoinVisibility(coin.id, false);
            hudPop = 1;
            var csx = HERO_X + dx;
            spawnStarBurst(csx, coin.y, coin.color, 6);
          }
        }
      }

      prevU = u;
      prevMode = state.mode;

      // Decay impulses
      landSquash = Math.max(0, landSquash - dt * 5.2);
      takeoffPop = Math.max(0, takeoffPop - dt * 6.0);
      qblockBump = Math.max(0, qblockBump - dt * 3.8);
      springAnim = Math.max(0, springAnim - dt * 3.4);
      hudPop     = Math.max(0, hudPop - dt * 4.2);

      // Update parallax & world scroll transforms
      var skyX = -((worldX * 0.22) % 720);
      var hillsX = -((worldX * 0.44) % 960);
      var trackX = -(worldX % TRACK_W);

      skyLayer.setAttribute("transform", "translate(" + f(skyX) + " 0)");
      hillsLayer.setAttribute("transform", "translate(" + f(hillsX) + " 0)");
      trackLayer.setAttribute("transform", "translate(" + f(trackX) + " 0)");

      // Update "?" block bump animation
      var qOffset = qblockBump > 0 ? -Math.sin(qblockBump * Math.PI) * 18 : 0;
      var qScale  = qblockBump > 0 ? 1 + Math.sin(qblockBump * Math.PI) * 0.14 : 1;
      for (var qi = 0; qi < qblockInners.length; qi++) {
        qblockInners[qi].setAttribute("transform", "translate(0 " + f(qOffset) + ") scale(" + f(qScale) + ")");
      }

      // Update spring pad squash & rebound
      var spSy = 1;
      if (springAnim > 0) {
        spSy = 1 + Math.sin(springAnim * Math.PI * 2.5) * 0.36 * springAnim;
      }
      for (var si = 0; si < springCoils.length; si++) {
        springCoils[si].setAttribute("transform", "scale(" + f(1 / Math.sqrt(Math.max(0.55, spSy))) + " " + f(spSy) + ")");
      }

      // Update HUD star bounce
      var hScale = 1 + Math.sin(hudPop * Math.PI) * 0.18;
      hudStarPop.setAttribute("transform", "scale(" + f(hScale) + ")");

      // Hero pose & articulation
      var runBob = 0;
      var legFarA = 0;
      var legNearA = 0;
      var armFarA = 0;
      var armNearA = 0;
      var tiltDeg = 4;
      var scarfDeg = 0;

      if (state.mode === "run") {
        runPhase += dt * speed * 11.5;
        var s = Math.sin(runPhase);
        runBob = -Math.abs(Math.cos(runPhase)) * 6.5;
        legNearA = s * 34;
        legFarA  = -s * 34;
        armNearA = -s * 30 - 10;
        armFarA  = s * 30 + 18;
        tiltDeg  = 4 + s * 2.4;
        scarfDeg = Math.sin(runPhase * 1.4) * 9 - 4;
      } else {
        // Joyful mid-air platformer pose!
        var rising = state.vy < 0;
        legNearA = rising ? -34 : -18;
        legFarA  = rising ? 32 : 22;
        armNearA = rising ? -128 : -96;
        armFarA  = rising ? 122 : 84;
        tiltDeg  = Math.max(-14, Math.min(14, state.vy * 14));
        scarfDeg = Math.max(-24, Math.min(28, -state.vy * 22));

        // Emit soft trail dots while airborne
        trailAcc += dt * speed;
        var interval = state.mode === "spring" ? 0.025 : 0.048;
        if (trailAcc >= interval) {
          trailAcc = 0;
          addTrailDot(HERO_X - 18, state.y - 44 + (Math.random() - 0.5) * 14, state.mode === "spring");
        }
      }

      // Squash & stretch
      var sx = 1 + landSquash * 0.16 - takeoffPop * 0.10;
      var sy = 1 - landSquash * 0.14 + takeoffPop * 0.12;

      heroRoot.setAttribute("transform", "translate(" + HERO_X + " " + f(state.y + runBob) + ")");
      heroSquash.setAttribute("transform", "scale(" + f(sx) + " " + f(sy) + ")");
      heroTilt.setAttribute("transform", "rotate(" + f(tiltDeg) + " 0 -46)");
      heroLegFar.setAttribute("transform", "rotate(" + f(legFarA) + ")");
      heroLegNear.setAttribute("transform", "rotate(" + f(legNearA) + ")");
      heroArmFar.setAttribute("transform", "rotate(" + f(armFarA) + ")");
      heroArmNear.setAttribute("transform", "rotate(" + f(armNearA) + ")");
      heroScarf.setAttribute("transform", "rotate(" + f(scarfDeg) + ")");

      // Ground shadow tracks the platform directly below Hero
      if (state.groundY !== null) {
        var dist = Math.max(0, state.groundY - state.y);
        var shFactor = Math.max(0.28, 1 - dist / 240);
        heroShadow.setAttribute("cy", String(f(state.groundY + 1)));
        heroShadow.setAttribute("rx", String(f(34 * shFactor)));
        heroShadow.setAttribute("ry", String(f(7 * shFactor)));
        heroShadow.setAttribute("opacity", String(f(0.24 * shFactor)));
      } else {
        heroShadow.setAttribute("opacity", "0");
      }

      // Update trail dots (scroll left with world)
      for (var ti = trailDots.length - 1; ti >= 0; ti--) {
        var td = trailDots[ti];
        td.age += dt;
        td.x -= stepX * 0.92;
        if (td.age >= td.life) {
          if (td.el.parentNode) td.el.parentNode.removeChild(td.el);
          trailDots.splice(ti, 1);
        } else {
          var tp = td.age / td.life;
          td.el.setAttribute("cx", String(f(td.x)));
          td.el.setAttribute("cy", String(f(td.y)));
          td.el.setAttribute("opacity", String(f((1 - tp) * 0.82)));
        }
      }

      // Update FX particles
      for (var pi = particles.length - 1; pi >= 0; pi--) {
        var pt = particles[pi];
        pt.age += dt;
        if (pt.age >= pt.life) {
          if (pt.el.parentNode) pt.el.parentNode.removeChild(pt.el);
          particles.splice(pi, 1);
        } else {
          pt.vy += pt.gravity * dt;
          pt.x += pt.vx * dt;
          pt.y += pt.vy * dt;
          pt.rot += pt.vrot * dt;
          var pp = pt.age / pt.life;
          var sc = Math.max(0.1, 1 - pp * 0.72);
          pt.el.setAttribute("transform", "translate(" + f(pt.x) + " " + f(pt.y) + ") rotate(" + f(pt.rot) + ") scale(" + f(sc) + ")");
          pt.el.setAttribute("opacity", String(f(1 - pp * pp)));
        }
      }
    }

    // Initial render so frame 0 looks crisp even when paused
    renderFrame(0);

    // 60fps RAF loop
    var rafId = null;
    var lastTime = null;
    function tick(now) {
      if (lastTime === null) lastTime = now;
      var dt = Math.min(0.05, Math.max(0, (now - lastTime) / 1000));
      lastTime = now;
      if (!isPaused) {
        renderFrame(dt);
      }
      rafId = global.requestAnimationFrame(tick);
    }
    rafId = global.requestAnimationFrame(tick);

    // 8 fps hand-drawn line-boil seed cycling (Dilek Kaşifi signature)
    var boilSeed = 3;
    var boilTimer = global.setInterval(function () {
      if (isPaused) return;
      boilSeed = (boilSeed % 7) + 1;
      for (var i = 0; i < boilNodes.length; i++) {
        boilNodes[i].setAttribute("seed", String(boilSeed));
      }
    }, 130);

    return {
      play: function () {
        isPaused = false;
        stage.classList.remove("is-paused");
        return true;
      },
      pause: function () {
        isPaused = true;
        stage.classList.add("is-paused");
        return false;
      },
      toggle: function () {
        return isPaused ? this.play() : this.pause();
      },
      setSpeed: function (v) {
        if (typeof v === "number" && v > 0) {
          speed = v;
          stage.style.setProperty("--so-speed", String(v));
        }
      },
      destroy: function () {
        if (rafId !== null) global.cancelAnimationFrame(rafId);
        global.clearInterval(boilTimer);
        container.innerHTML = "";
      }
    };
  }

  global.SiteOyunEkibiAnimasyon = { mount: mount };
})(window);
