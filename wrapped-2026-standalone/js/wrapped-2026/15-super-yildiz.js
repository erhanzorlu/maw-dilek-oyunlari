/* ==========================================================================
   @module 15-super-yildiz.js
   @owns   "Dilek Perisi" — Superman pozunda bir kolu önde uçan, turuncu-kırmızı
           şapkalı ve gözlüklü pastel/kuru boya Yıldız maskotu; gerçek zamanlı
           rüzgarda dalgalanan kumaş pelerin fiziği ve arkasında akan yıldız
           tozları (stardust stream).
   @usage  var sy = SuperYildiz.mount(el, { theme: "paper", speed: 1 });
           sy.play(); sy.pause(); sy.toggle();
           sy.setSpeed(1.4); sy.setTheme("night" | "paper" | "solo");
           sy.destroy();
   ========================================================================== */
(function (global) {
  "use strict";

  var SVG_NS = "http://www.w3.org/2000/svg";
  var instanceCount = 0;

  var PALETTE = {
    starBase: "#FFC62B",
    starLight: "#FFE36E",
    starDeep: "#EFA014",
    starCream: "#FFF8D2",
    ink: "#3F2618",
    capMain: "#F26422",
    capLight: "#FF8942",
    capDark: "#C94312",
    capeMain: "#EE551C",
    capeHi: "#FF7F3E",
    capeShadow: "#BD360E",
    cheek: "#FF92AE",
    dustGold: ["#FFD43B", "#FFB703", "#FFE885", "#FF9A2E", "#FFF5B8"],
    dustAccent: ["#7CC6FE", "#FF92B4", "#B69CFF", "#62E3CA"]
  };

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

  function f(n) {
    return Math.round(n * 10) / 10;
  }

  function el(tag, attrs, parent) {
    var node = document.createElementNS(SVG_NS, tag);
    if (attrs) {
      for (var k in attrs) {
        if (Object.prototype.hasOwnProperty.call(attrs, k)) {
          node.setAttribute(k, String(attrs[k]));
        }
      }
    }
    if (parent) parent.appendChild(node);
    return node;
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

  /* ---------- Hand-drawn Superman Star silhouette (local coords, flying right-up) ----------
     Built as one continuous chubby crayon 5-point star with:
     - Top head point pointing slightly forward-up for the orange cap
     - Front-right arm stretched heroically FORWARD like Superman!
     - Back-left arm swept back aerodynamically
     - Two trailing flying legs swept back-down
  --------------------------------------------------------------------------------------- */
  var STAR_BODY_PATH =
    // Start at top-left neck curve, climb to chubby rounded head tip (12, -88)
    "M -22 -44 " +
    "C -14 -68, -2 -94, 12 -96 " +
    "C 26 -98, 40 -68, 46 -40 " +
    // Superman outstretched front arm reaching boldly to (162, -74)!
    "C 76 -48, 122 -64, 152 -74 " +
    "C 168 -79, 174 -62, 160 -52 " +
    "C 132 -34, 88 -16, 54 2 " +
    // Right belly sweep down into lower-front trailing leg (-10, 102)
    "C 42 36, 22 76, 4 102 " +
    "C -8 118, -28 114, -28 94 " +
    "C -28 72, -24 52, -28 38 " +
    // Inner leg saddle -> rear trailing leg (-112, 82)
    "C -52 58, -86 78, -110 88 " +
    "C -128 95, -138 80, -124 66 " +
    "C -104 46, -78 24, -64 6 " +
    // Rear swept-back arm (-118, -14)
    "C -88 -2, -110 -8, -124 -16 " +
    "C -136 -23, -132 -38, -114 -40 " +
    "C -86 -44, -48 -42, -22 -44 Z";

  function buildDefs(id) {
    return (
      "<defs>" +
        // Subtle hand-drawn crayon wobble (animated line-boil via seed)
        '<filter id="syCrayon-' + id + '" x="-15%" y="-15%" width="130%" height="130%" color-interpolation-filters="sRGB">' +
          '<feTurbulence class="sy-boil" type="fractalNoise" baseFrequency="0.038" numOctaves="2" seed="3" result="noise"/>' +
          '<feDisplacementMap in="SourceGraphic" in2="noise" scale="3.4" xChannelSelector="R" yChannelSelector="G"/>' +
        "</filter>" +
        // Softer painterly glow for the stardust wake
        '<filter id="syDustBlur-' + id + '" x="-25%" y="-35%" width="150%" height="170%">' +
          '<feGaussianBlur stdDeviation="8"/>' +
        "</filter>" +
        '<filter id="sySparkGlow-' + id + '" x="-60%" y="-60%" width="220%" height="220%">' +
          '<feGaussianBlur stdDeviation="2.6" result="b"/>' +
          '<feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>' +
        "</filter>" +
        // Warm golden star body gradient
        '<linearGradient id="syStarGrad-' + id + '" x1="0.15" y1="0.05" x2="0.85" y2="0.95">' +
          '<stop offset="0" stop-color="#FFE056"/>' +
          '<stop offset="0.52" stop-color="#FFC226"/>' +
          '<stop offset="1" stop-color="#F29E12"/>' +
        "</linearGradient>" +
        // Cape orange-red crayon gradient
        '<linearGradient id="syCapeGrad-' + id + '" x1="1" y1="0.2" x2="0" y2="0.8">' +
          '<stop offset="0" stop-color="#F86B26"/>' +
          '<stop offset="0.55" stop-color="#EC511A"/>' +
          '<stop offset="1" stop-color="#D93D12"/>' +
        "</linearGradient>" +
        // Stardust comet ribbon gradient (fades smoothly into distance on left)
        '<linearGradient id="syWakeGrad-' + id + '" gradientUnits="userSpaceOnUse" x1="590" y1="255" x2="35" y2="395">' +
          '<stop offset="0" stop-color="#FFE46B" stop-opacity="0.82"/>' +
          '<stop offset="0.38" stop-color="#FFCA3A" stop-opacity="0.46"/>' +
          '<stop offset="0.72" stop-color="#8FD8FF" stop-opacity="0.24"/>' +
          '<stop offset="1" stop-color="#FFE46B" stop-opacity="0"/>' +
        "</linearGradient>" +
        '<linearGradient id="syWakeCore-' + id + '" gradientUnits="userSpaceOnUse" x1="620" y1="235" x2="90" y2="370">' +
          '<stop offset="0" stop-color="#FFFBE0" stop-opacity="0.92"/>' +
          '<stop offset="0.48" stop-color="#FFE066" stop-opacity="0.48"/>' +
          '<stop offset="1" stop-color="#FFE066" stop-opacity="0"/>' +
        "</linearGradient>" +
        // Subtle warm halo around flying hero
        '<radialGradient id="syHeroAura-' + id + '" cx="0.5" cy="0.5" r="0.5">' +
          '<stop offset="0" stop-color="#FFE56B" stop-opacity="0.36"/>' +
          '<stop offset="0.58" stop-color="#FFC736" stop-opacity="0.1"/>' +
          '<stop offset="1" stop-color="#FFC736" stop-opacity="0"/>' +
        "</radialGradient>" +
        '<clipPath id="syStarClip-' + id + '"><path d="' + STAR_BODY_PATH + '"/></clipPath>' +
      "</defs>"
    );
  }

  /* ---------- Colored-pencil hatching texture inside the star ---------- */
  function buildStarHatching(rnd) {
    var out = "";
    // Cream-white colored-pencil grain strokes (like the uploaded Super-STAR art!)
    for (var i = 0; i < 42; i++) {
      var x = -125 + rnd() * 290;
      var y = -98 + rnd() * 212;
      var len = 18 + rnd() * 34;
      var ang = -1.25 + (rnd() - 0.5) * 0.4;
      out +=
        '<line x1="' + f(x) + '" y1="' + f(y) + '" x2="' + f(x + Math.cos(ang) * len) + '" y2="' + f(y + Math.sin(ang) * len) +
        '" stroke="' + PALETTE.starCream + '" stroke-width="' + f(1.4 + rnd() * 2.2) +
        '" stroke-linecap="round" opacity="' + f(0.22 + rnd() * 0.34) + '"/>';
    }
    // Warm amber-ochre shading strokes along lower belly & rear edge
    for (var j = 0; j < 28; j++) {
      var sx = -128 + rnd() * 235;
      var sy = -22 + rnd() * 135;
      var slen = 16 + rnd() * 30;
      var sang = -1.18 + (rnd() - 0.5) * 0.35;
      out +=
        '<line x1="' + f(sx) + '" y1="' + f(sy) + '" x2="' + f(sx + Math.cos(sang) * slen) + '" y2="' + f(sy + Math.sin(sang) * slen) +
        '" stroke="' + PALETTE.starDeep + '" stroke-width="' + f(1.8 + rnd() * 2.4) +
        '" stroke-linecap="round" opacity="' + f(0.24 + rnd() * 0.32) + '"/>';
    }
    return out;
  }

  /* ---------- Cute Orange Baseball Cap from uploaded art ---------- */
  function buildCap() {
    return (
      '<g transform="translate(12 -86) rotate(14)">' +
        // Cap dome
        '<path d="M -27 2 C -26 -24, -12 -36, 3 -36 C 20 -36, 31 -22, 30 2 Z" ' +
          'fill="' + PALETTE.capMain + '" stroke="' + PALETTE.ink + '" stroke-width="2.6" stroke-linejoin="round"/>' +
        // Crayon highlight & panel seam lines on dome
        '<path d="M -14 -31 Q -18 -14 -16 0 M 3 -35 Q 5 -16 4 0 M 18 -29 Q 22 -14 21 0" ' +
          'fill="none" stroke="' + PALETTE.capDark + '" stroke-width="1.8" stroke-linecap="round" opacity="0.65"/>' +
        '<path d="M -10 -24 Q -4 -28 6 -27 M -18 -12 Q -8 -16 2 -15" ' +
          'fill="none" stroke="#FFB27A" stroke-width="2.2" stroke-linecap="round" opacity="0.62"/>' +
        // Top button knob
        '<circle cx="2" cy="-38.5" r="4.6" fill="' + PALETTE.capMain + '" stroke="' + PALETTE.ink + '" stroke-width="2.4"/>' +
        // Forward-pointing curved visor/brim (into the wind!)
        '<path d="M -28 2 C -10 -5, 24 -7, 46 0 C 52 2, 50 11, 36 12 C 16 14, -14 11, -28 6 Z" ' +
          'fill="' + PALETTE.capLight + '" stroke="' + PALETTE.ink + '" stroke-width="2.6" stroke-linejoin="round"/>' +
        '<path d="M -16 4 Q 14 2 41 6" fill="none" stroke="' + PALETTE.capDark + '" stroke-width="1.7" stroke-linecap="round" opacity="0.6"/>' +
      "</g>"
    );
  }

  /* ---------- Cute Glasses & Joyful Face from uploaded art ---------- */
  function buildFace() {
    return (
      '<g transform="translate(15 -45) rotate(8)">' +
        // Joyful squinted eyes inside glasses (blinkable)
        '<g class="sy-eyes">' +
          '<path d="M -16 -2 Q -11.5 -7.5 -7 -2" fill="none" stroke="' + PALETTE.ink + '" stroke-width="2.3" stroke-linecap="round"/>' +
          '<path d="M 7 -2 Q 11.5 -7.5 16 -2" fill="none" stroke="' + PALETTE.ink + '" stroke-width="2.3" stroke-linecap="round"/>' +
        "</g>" +
        // Round hand-drawn wire glasses (o-o)
        '<circle cx="-11.5" cy="-2" r="8.6" fill="rgba(255,255,255,0.22)" stroke="' + PALETTE.ink + '" stroke-width="2.2"/>' +
        '<circle cx="11.5" cy="-2" r="8.6" fill="rgba(255,255,255,0.22)" stroke="' + PALETTE.ink + '" stroke-width="2.2"/>' +
        '<path d="M -2.9 -2 Q 0 -4.8 2.9 -2" fill="none" stroke="' + PALETTE.ink + '" stroke-width="2.2" stroke-linecap="round"/>' +
        '<path d="M -20.1 -3 L -24.5 -5 M 20.1 -3 L 24.5 -5" stroke="' + PALETTE.ink + '" stroke-width="2" stroke-linecap="round"/>' +
        // Tiny lens glints
        '<path d="M -15 -5.8 L -13 -7.8 M 8 -5.8 L 10 -7.8" stroke="#FFFFFF" stroke-width="1.6" stroke-linecap="round" opacity="0.85"/>' +
        // Cute pink blush cheeks
        '<ellipse cx="-19.5" cy="9.5" rx="5.8" ry="4" fill="' + PALETTE.cheek + '" opacity="0.78"/>' +
        '<ellipse cx="20.5" cy="9.5" rx="5.8" ry="4" fill="' + PALETTE.cheek + '" opacity="0.78"/>' +
        // Sweet confident little smile
        '<path d="M -4 9.5 Q 0.5 15.2 5 9.5" fill="none" stroke="' + PALETTE.ink + '" stroke-width="2.3" stroke-linecap="round"/>' +
      "</g>"
    );
  }

  /* ---------- Dynamic Multi-Wave Cloth Cape Generator (called at 60fps) ---------- */
  function computeCapePaths(t, speedScale) {
    var segs = 16;
    var len = 292; // generous hero cape streaming majestically behind
    // Flight slipstream vector pointing back-left & slightly downward
    var dirX = -0.968;
    var dirY = 0.25;
    // Perpendicular vector pointing UP-LEFT (away from belly, toward sky)
    var upX = -0.25;
    var upY = -0.968;

    // Anchor at star's neck/upper shoulders
    var anchorX = -10;
    var anchorY = -20;

    var freq = 6.8;
    var topPts = [];
    var botPts = [];
    var underTopPts = [];
    var underBotPts = [];

    for (var i = 0; i <= segs; i++) {
      var u = i / segs;
      var amp = Math.pow(u, 1.25) * (20 + speedScale * 4);
      // Primary & secondary traveling fabric wave
      var centerWave =
        Math.sin(u * 4.8 - t * freq) * amp +
        Math.sin(u * 9.2 - t * (freq * 1.55) + 1.1) * (amp * 0.32);
      // Independent hem ripple gives lively flutter without pinching cloth
      var hemRipple = Math.sin(u * 6.4 - t * (freq * 1.2) - 0.8) * (7 * u);

      // Centerline lifts heroically up-back over shoulder then trails gracefully
      var archLift = Math.sin(u * Math.PI) * 34 + u * 8;
      // Full, lush cape breadth (matches uploaded Super-STAR billowing cape!)
      // Starts snug at neck (12px half-width), blooms wide mid-cape (48px), tapers gently to 22px fluttering tip
      var halfWidth = 11 + Math.sin(Math.pow(u, 0.72) * Math.PI) * 40 + (1 - Math.abs(u - 0.85)) * 6 * u;

      var cx = anchorX + dirX * (u * len) + upX * (archLift + centerWave);
      var cy = anchorY + dirY * (u * len) + upY * (archLift + centerWave);

      var topX = cx + upX * (halfWidth + hemRipple * 0.45);
      var topY = cy + upY * (halfWidth + hemRipple * 0.45);
      var botX = cx - upX * (halfWidth - hemRipple * 0.55);
      var botY = cy - upY * (halfWidth - hemRipple * 0.55);

      topPts.push([topX, topY]);
      botPts.push([botX, botY]);

      // Billowing underside shadow fold peeking below lower hem
      var underDrop = 10 + Math.sin(u * 5.2 - t * freq - 1.3) * (10 * u);
      underTopPts.push([cx, cy]);
      underBotPts.push([botX - upX * underDrop, botY - upY * underDrop]);
    }

    // Main billowing cape polygon (top edge -> dynamic flutter tail -> bottom edge)
    var mainD = "M " + f(topPts[0][0]) + " " + f(topPts[0][1]);
    for (var a = 1; a <= segs; a++) {
      mainD += " L " + f(topPts[a][0]) + " " + f(topPts[a][1]);
    }
    var tipMidX = (topPts[segs][0] + botPts[segs][0]) * 0.5 + dirX * 22;
    var tipMidY = (topPts[segs][1] + botPts[segs][1]) * 0.5 + dirY * 22 + Math.sin(t * freq) * 6;
    mainD += " Q " + f(tipMidX) + " " + f(tipMidY) + " " + f(botPts[segs][0]) + " " + f(botPts[segs][1]);
    for (var b = segs - 1; b >= 0; b--) {
      mainD += " L " + f(botPts[b][0]) + " " + f(botPts[b][1]);
    }
    mainD += " Z";

    // Underside 3D shadow cloth layer
    var underD = "M " + f(underTopPts[2][0]) + " " + f(underTopPts[2][1]);
    for (var c = 3; c <= segs; c++) {
      underD += " L " + f(underTopPts[c][0]) + " " + f(underTopPts[c][1]);
    }
    for (var d = segs; d >= 2; d--) {
      underD += " L " + f(underBotPts[d][0]) + " " + f(underBotPts[d][1]);
    }
    underD += " Z";

    // Flowing fabric crease folds & crayon pencil texture lines riding the wave!
    var foldD = "";
    var ribbons = [0.24, 0.48, 0.72, 0.86];
    for (var rIdx = 0; rIdx < ribbons.length; rIdx++) {
      var frac = ribbons[rIdx];
      var startI = rIdx % 2 === 0 ? 2 : 1;
      var endI = rIdx === 3 ? segs - 3 : segs - 1;
      for (var p = startI; p <= endI; p++) {
        var rx = topPts[p][0] * (1 - frac) + botPts[p][0] * frac;
        var ry = topPts[p][1] * (1 - frac) + botPts[p][1] * frac;
        foldD += (p === startI ? "M " : " L ") + f(rx) + " " + f(ry);
      }
      foldD += " ";
    }

    // Warm sunlit crayon highlight ridge along upper billowing crest
    var hiD = "";
    for (var h = 1; h <= segs - 1; h++) {
      var hx = topPts[h][0] * 0.82 + botPts[h][0] * 0.18;
      var hy = topPts[h][1] * 0.82 + botPts[h][1] * 0.18;
      hiD += (h === 1 ? "M " : " L ") + f(hx) + " " + f(hy);
    }

    return { mainD: mainD, underD: underD, foldD: foldD, hiD: hiD };
  }

  /* ---------- Dynamic Undulating Stardust Wake Ribbon ---------- */
  function computeWakePath(t, heroX, heroY) {
    var segs = 12;
    var startX = heroX - 18;
    var startY = heroY + 4;
    var length = 560;
    var dirX = -0.955;
    var dirY = 0.255;
    var perpX = -dirY;
    var perpY = dirX;
    var top = [];
    var bot = [];

    for (var i = 0; i <= segs; i++) {
      var u = i / segs;
      var wave = Math.sin(u * 4.5 - t * 3.8) * (10 + u * 22);
      var halfW = 14 + Math.pow(u, 0.85) * 68;
      var cx = startX + dirX * (u * length) + perpX * wave;
      var cy = startY + dirY * (u * length) + perpY * wave;
      top.push([cx + perpX * halfW, cy + perpY * halfW]);
      bot.push([cx - perpX * halfW, cy - perpY * halfW]);
    }

    var d = "M " + f(top[0][0]) + " " + f(top[0][1]);
    for (var j = 1; j <= segs; j++) d += " L " + f(top[j][0]) + " " + f(top[j][1]);
    for (var k = segs; k >= 0; k--) d += " L " + f(bot[k][0]) + " " + f(bot[k][1]);
    return d + " Z";
  }

  /* ---------- Soft Drifting Background Elements (Paper clouds & Night stars) ---------- */
  function buildBackgroundLayers(rnd) {
    // 1. Paper mode: subtle storybook crayon clouds drifting slowly
    var paperClouds = "";
    var cloudSpecs = [
      { x: 160, y: 112, s: 1.05 },
      { x: 780, y: 92, s: 0.82 },
      { x: 380, y: 448, s: 1.18 },
      { x: 840, y: 416, s: 0.92 }
    ];
    for (var c = 0; c < cloudSpecs.length; c++) {
      var cl = cloudSpecs[c];
      paperClouds +=
        '<g class="sy-cloud" data-bx="' + cl.x + '" data-by="' + cl.y + '" data-sp="' + f(14 + c * 5) + '" transform="translate(' + cl.x + " " + cl.y + ") scale(" + cl.s + ')">' +
          '<path d="M -46 10 C -58 10, -60 -8, -42 -10 C -38 -28, -12 -32, -2 -18 C 12 -30, 38 -22, 36 -4 C 54 -4, 56 12, 40 12 Z" ' +
            'fill="#FFFFFF" stroke="#D9ECFF" stroke-width="2.2" opacity="0.88"/>' +
        "</g>";
    }

    // 2. Night mode: distant twinkling midnight sky stars
    var nightStars = "";
    for (var n = 0; n < 44; n++) {
      var nx = f(rnd() * 960);
      var ny = f(rnd() * 540);
      var nr = f(0.9 + rnd() * 2.1);
      var warm = rnd() > 0.45;
      nightStars +=
        '<circle class="sy-night-star" data-ph="' + f(rnd() * 6.28) + '" data-sp="' + f(1.2 + rnd() * 2.4) + '" ' +
          'cx="' + nx + '" cy="' + ny + '" r="' + nr + '" fill="' + (warm ? "#FFF2B2" : "#BAE6FD") + '" opacity="0.65"/>';
    }

    return (
      '<g class="sy-bg-layer">' +
        '<g class="sy-bg-paper">' + paperClouds + "</g>" +
        '<g class="sy-bg-night">' + nightStars + "</g>" +
      "</g>"
    );
  }

  /* ---------- Build Full SVG Shell ---------- */
  function buildMarkup(id, rnd) {
    return (
      '<svg class="sy-svg" viewBox="0 0 960 540" preserveAspectRatio="xMidYMid meet" role="img" ' +
        'aria-label="Dilek Perisi: Superman pozunda bir kolu önde, pelerini rüzgarda dalgalanarak ve arkasından yıldız tozları akarak uçuyor">' +
        buildDefs(id) +
        buildBackgroundLayers(rnd) +

        // Wind speed streaks (dynamic group)
        '<g class="sy-speed-group"></g>' +

        // Glowing stardust wake ribbons behind the flying hero
        '<g class="sy-trail-glow" filter="url(#syDustBlur-' + id + ')">' +
          '<path class="sy-wake-outer" fill="url(#syWakeGrad-' + id + ')" d=""/>' +
          '<path class="sy-wake-core" fill="url(#syWakeCore-' + id + ')" d=""/>' +
        "</g>" +

        // Live streaming stardust particles + mini stars + storybook doodles
        '<g class="sy-dust-group"></g>' +

        // Flying Super-Star Rig (translated + gently pitched in rAF)
        '<g class="sy-hero-rig" transform="translate(575 262)">' +
          '<ellipse cx="0" cy="0" rx="175" ry="130" fill="url(#syHeroAura-' + id + ')"/>' +

          // Dynamic waving cloth cape BEHIND the star body
          '<g class="sy-cape-group" filter="url(#syCrayon-' + id + ')">' +
            '<path class="sy-cape-under" fill="' + PALETTE.capeShadow + '" stroke="' + PALETTE.ink + '" stroke-width="2.2" stroke-linejoin="round" d=""/>' +
            '<path class="sy-cape-main" fill="url(#syCapeGrad-' + id + ')" stroke="' + PALETTE.ink + '" stroke-width="2.8" stroke-linejoin="round" d=""/>' +
            '<path class="sy-cape-folds" fill="none" stroke="' + PALETTE.capeShadow + '" stroke-width="2.2" stroke-linecap="round" opacity="0.52" d=""/>' +
            '<path class="sy-cape-hi" fill="none" stroke="' + PALETTE.capeHi + '" stroke-width="3.2" stroke-linecap="round" opacity="0.65" d=""/>' +
          "</g>" +

          // Crayon-textured Golden Star Hero + Cap + Glasses + Cape Collar
          '<g filter="url(#syCrayon-' + id + ')">' +
            // Star silhouette fill
            '<path d="' + STAR_BODY_PATH + '" fill="url(#syStarGrad-' + id + ')"/>' +
            // Colored-pencil hatch strokes clipped cleanly inside body
            '<g clip-path="url(#syStarClip-' + id + ')">' +
              buildStarHatching(rnd) +
              // Soft bright highlight along leading Superman arm & forehead
              '<path d="M 10 -84 C 24 -76, 36 -56, 44 -42 C 74 -48, 120 -63, 148 -71" ' +
                'fill="none" stroke="#FFF9D6" stroke-width="7" stroke-linecap="round" opacity="0.68"/>' +
            "</g>" +
            // Hand-drawn dark crayon outline over star body
            '<path d="' + STAR_BODY_PATH + '" fill="none" stroke="' + PALETTE.ink + '" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>' +

            // Cape collar wrap across front neck + cute clasp knot (cleanly below smile & cheeks!)
            '<path d="M -28 -25 Q 10 -1 47 -22 Q 45 -10 35 -4 Q 8 9 -30 -12 Z" ' +
              'fill="' + PALETTE.capeMain + '" stroke="' + PALETTE.ink + '" stroke-width="2.5" stroke-linejoin="round"/>' +
            '<path d="M -21 -18 Q 10 -1 39 -15" fill="none" stroke="' + PALETTE.capeHi + '" stroke-width="2" stroke-linecap="round" opacity="0.72"/>' +
            '<circle cx="11" cy="-3" r="4.8" fill="' + PALETTE.capDark + '" stroke="' + PALETTE.ink + '" stroke-width="2.2"/>' +
            '<circle cx="10" cy="-4" r="1.5" fill="#FFB27A"/>' +

            // Face & Orange Cap
            buildFace() +
            buildCap() +
          "</g>" +

          // Leading superhero sparkle glinting off the outstretched Superman fist!
          '<g class="sy-fist-glint" filter="url(#sySparkGlow-' + id + ')" transform="translate(166 -66)">' +
            '<path d="' + starPath(0, 0, 14, 3.2, 12, 4) + '" fill="#FFFBE0"/>' +
            '<circle cx="0" cy="0" r="3.4" fill="#FFFFFF"/>' +
          "</g>" +
        "</g>" +
      "</svg>"
    );
  }

  /* ---------- Mount & Live 60fps Engine ---------- */
  function mount(container, options) {
    if (!container) return null;
    var opts = options || {};
    var id = ++instanceCount;
    var rnd = seeded(202699 + id * 17);
    var reduced = Boolean(global.matchMedia && global.matchMedia("(prefers-reduced-motion: reduce)").matches);

    var stage = document.createElement("div");
    stage.className = "sy-stage sy-stage--paper";
    stage.innerHTML =
      buildMarkup(id, rnd) +
      '<div class="sy-paper-grain" aria-hidden="true"></div>' +
      '<div class="sy-halftone" aria-hidden="true"></div>';
    container.appendChild(stage);

    var heroRig = stage.querySelector(".sy-hero-rig");
    var capeUnder = stage.querySelector(".sy-cape-under");
    var capeMain = stage.querySelector(".sy-cape-main");
    var capeFolds = stage.querySelector(".sy-cape-folds");
    var capeHi = stage.querySelector(".sy-cape-hi");
    var wakeOuter = stage.querySelector(".sy-wake-outer");
    var wakeCore = stage.querySelector(".sy-wake-core");
    var dustGroup = stage.querySelector(".sy-dust-group");
    var speedGroup = stage.querySelector(".sy-speed-group");
    var fistGlint = stage.querySelector(".sy-fist-glint");
    var boilEls = Array.prototype.slice.call(stage.querySelectorAll(".sy-boil"));
    var cloudEls = Array.prototype.slice.call(stage.querySelectorAll(".sy-cloud"));
    var nightStarEls = Array.prototype.slice.call(stage.querySelectorAll(".sy-night-star"));

    // --- Create 78 reusable flowing stardust particles (golden sparkles, crayon mini stars, glowing dust motes, & uploaded-art doodles!) ---
    var particles = [];
    var totalParticles = 78;
    for (var i = 0; i < totalParticles; i++) {
      var kindRoll = rnd();
      var kind = "mote";
      if (kindRoll < 0.36) kind = "spark4";
      else if (kindRoll < 0.56) kind = "star5";
      else if (kindRoll < 0.65) kind = "loop";
      else if (kindRoll < 0.73) kind = "zigzag";

      var col = rnd() < 0.74
        ? PALETTE.dustGold[Math.floor(rnd() * PALETTE.dustGold.length)]
        : PALETTE.dustAccent[Math.floor(rnd() * PALETTE.dustAccent.length)];

      var node;
      var baseSize = 4 + rnd() * 9;
      if (kind === "spark4") {
        node = el("path", {
          d: starPath(0, 0, baseSize * 1.25, baseSize * 0.28, 0, 4),
          fill: col,
          stroke: "#E08E0B",
          "stroke-width": "0.6"
        }, dustGroup);
      } else if (kind === "star5") {
        node = el("path", {
          d: starPath(0, 0, baseSize * 1.15, baseSize * 0.5, 0, 5),
          fill: col,
          stroke: "#C7790A",
          "stroke-width": "1.1",
          "stroke-linejoin": "round"
        }, dustGroup);
      } else if (kind === "loop") {
        // Playful curly yellow loop from uploaded Super-STAR illustration!
        node = el("path", {
          class: "sy-doodle-loop",
          d: "M -14 2 C -10 -10, -2 -10, -3 0 C -4 8, -10 5, -6 -2 C -2 -9, 6 -9, 5 1 C 4 8, 0 5, 4 -1 C 8 -7, 14 -6, 16 1",
          fill: "none",
          stroke: "#F4C41B",
          "stroke-width": "2.2",
          "stroke-linecap": "round"
        }, dustGroup);
      } else if (kind === "zigzag") {
        // Playful light-blue crayon zigzag from uploaded Super-STAR illustration!
        node = el("path", {
          class: "sy-doodle-zig",
          d: "M -9 -6 L 4 -7 L -5 5 L 9 6",
          fill: "none",
          stroke: "#6EB6EE",
          "stroke-width": "2.3",
          "stroke-linecap": "round",
          "stroke-linejoin": "round"
        }, dustGroup);
      } else {
        node = el("circle", {
          r: f(2.2 + rnd() * 3.8),
          fill: col
        }, dustGroup);
      }

      particles.push({
        node: node,
        kind: kind,
        life: rnd(), // pre-warmed across full wake so frame 0 is already lush!
        lifeSpeed: 0.28 + rnd() * 0.42,
        spawnOffX: -12 + (rnd() - 0.5) * 90,
        spawnOffY: -12 + (rnd() - 0.5) * 105,
        dist: 340 + rnd() * 340,
        driftY: (rnd() - 0.5) * 115,
        waveAmp: 8 + rnd() * 18,
        waveFreq: 3 + rnd() * 5,
        phase: rnd() * Math.PI * 2,
        rotSpeed: (rnd() - 0.5) * 140,
        scale: kind === "loop" || kind === "zigzag" ? (0.7 + rnd() * 0.48) : (0.65 + rnd() * 0.65)
      });
    }

    // --- 14 Crisp Aerodynamic Wind Speed Lines ---
    var speedLines = [];
    for (var s = 0; s < 14; s++) {
      var slLen = 45 + rnd() * 88;
      var slNode = el("line", {
        class: "sy-speed-line",
        x1: "0",
        y1: "0",
        x2: f(slLen),
        y2: f(-slLen * 0.24),
        stroke: "rgba(145, 196, 236, 0.42)",
        "stroke-width": f(1.6 + rnd() * 1.6),
        "stroke-linecap": "round"
      }, speedGroup);
      speedLines.push({
        node: slNode,
        progress: rnd(),
        speed: 0.48 + rnd() * 0.55,
        yBase: 65 + rnd() * 410,
        opacity: 0.25 + rnd() * 0.4
      });
    }

    // --- Animation State ---
    var simTime = 1.25; // start mid-wave for rich initial pose
    var speed = Math.max(0.35, Math.min(2.4, Number(opts.speed) || 1));
    var paused = false;
    var rafId = null;
    var lastTs = performance.now();
    var boilTimer = null;
    var boilSeeds = [3, 7, 11, 17];
    var boilIdx = 0;

    function startBoil() {
      if (boilTimer || reduced) return;
      boilTimer = setInterval(function () {
        boilIdx = (boilIdx + 1) % boilSeeds.length;
        for (var bi = 0; bi < boilEls.length; bi++) {
          boilEls[bi].setAttribute("seed", String(boilSeeds[boilIdx]));
        }
      }, 130);
    }

    function stopBoil() {
      if (boilTimer) {
        clearInterval(boilTimer);
        boilTimer = null;
      }
    }

    function renderFrame(t) {
      // 1. Hero smooth buoyant flying bob + gentle aerodynamic pitch
      var heroX = 576 + Math.cos(t * 1.35) * 9;
      var heroY = 264 + Math.sin(t * 2.4) * 13;
      var pitch = Math.sin(t * 2.4 - 0.6) * 2.6;
      heroRig.setAttribute("transform", "translate(" + f(heroX) + " " + f(heroY) + ") rotate(" + f(pitch) + ")");

      // 2. Leading fist glint pulse
      var glintScale = 0.72 + 0.36 * (0.5 + 0.5 * Math.sin(t * 6.2));
      var glintRot = t * 48;
      fistGlint.setAttribute("transform", "translate(166 -66) rotate(" + f(glintRot) + ") scale(" + f(glintScale) + ")");

      // 3. Real-time waving cloth cape
      var cape = computeCapePaths(t, speed);
      capeUnder.setAttribute("d", cape.underD);
      capeMain.setAttribute("d", cape.mainD);
      capeFolds.setAttribute("d", cape.foldD);
      capeHi.setAttribute("d", cape.hiD);

      // 4. Undulating luminous stardust wake behind the star
      wakeOuter.setAttribute("d", computeWakePath(t, heroX, heroY));
      wakeCore.setAttribute("d", computeWakePath(t * 1.15 + 0.4, heroX + 18, heroY - 6));

      // 5. Flowing stardust stream (particles travel right-to-left along flight slipstream!)
      for (var pi = 0; pi < particles.length; pi++) {
        var p = particles[pi];
        var u = p.life; // 0 (spawn behind star) -> 1 (faded out far left)
        var ease = 1 - Math.pow(1 - u, 1.35);
        var px = (heroX + p.spawnOffX) - ease * p.dist;
        var py = (heroY + p.spawnOffY) + ease * (p.dist * 0.25 + p.driftY) + Math.sin(u * p.waveFreq + p.phase) * p.waveAmp * u;

        var alpha;
        if (u < 0.12) alpha = u / 0.12;
        else if (u > 0.72) alpha = Math.max(0, (1 - u) / 0.28);
        else alpha = 1;

        var twinkle = p.kind === "spark4" || p.kind === "mote"
          ? (0.62 + 0.38 * Math.sin(t * 9.5 + p.phase))
          : 1;
        var sc = p.scale * (0.55 + Math.sin(u * Math.PI) * 0.6);
        var rot = (p.kind === "loop" || p.kind === "zigzag")
          ? Math.sin(t * 2 + p.phase) * 14
          : (t * p.rotSpeed + p.phase * 40);

        p.node.setAttribute("transform", "translate(" + f(px) + " " + f(py) + ") rotate(" + f(rot) + ") scale(" + f(sc) + ")");
        p.node.setAttribute("opacity", f(alpha * twinkle));
      }

      // 6. Crisp wind speed lines flying past
      for (var si = 0; si < speedLines.length; si++) {
        var sl = speedLines[si];
        var sx = 1040 - sl.progress * 1180;
        var sy = sl.yBase + sl.progress * 260;
        var slAlpha = Math.sin(sl.progress * Math.PI) * sl.opacity;
        sl.node.setAttribute("transform", "translate(" + f(sx) + " " + f(sy) + ")");
        sl.node.setAttribute("opacity", f(slAlpha));
      }

      // 7. Drifting paper clouds (parallax)
      for (var ci = 0; ci < cloudEls.length; ci++) {
        var ce = cloudEls[ci];
        var bx = Number(ce.getAttribute("data-bx"));
        var by = Number(ce.getAttribute("data-by"));
        var csp = Number(ce.getAttribute("data-sp"));
        var cx = ((bx - t * csp) % 1160 + 1160) % 1160 - 100;
        ce.setAttribute("transform", "translate(" + f(cx) + " " + f(by) + ")");
      }

      // 8. Night-mode distant stars twinkle
      for (var ni = 0; ni < nightStarEls.length; ni++) {
        var ns = nightStarEls[ni];
        var ph = Number(ns.getAttribute("data-ph"));
        var nsp = Number(ns.getAttribute("data-sp"));
        var na = 0.25 + 0.7 * (0.5 + 0.5 * Math.sin(t * nsp + ph));
        ns.setAttribute("opacity", f(na));
      }
    }

    function tick(now) {
      var dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;

      if (!paused) {
        var step = dt * speed;
        simTime += step;

        for (var i = 0; i < particles.length; i++) {
          particles[i].life += step * particles[i].lifeSpeed;
          if (particles[i].life >= 1) {
            particles[i].life -= 1;
          }
        }
        for (var j = 0; j < speedLines.length; j++) {
          speedLines[j].progress += step * speedLines[j].speed;
          if (speedLines[j].progress >= 1) {
            speedLines[j].progress -= 1;
          }
        }
        renderFrame(simTime);
      }

      rafId = requestAnimationFrame(tick);
    }

    var api = {
      el: stage,
      play: function () {
        paused = false;
        stage.classList.remove("is-paused");
        lastTs = performance.now();
        startBoil();
        if (!rafId && !reduced) {
          rafId = requestAnimationFrame(tick);
        }
      },
      pause: function () {
        paused = true;
        stage.classList.add("is-paused");
        stopBoil();
      },
      toggle: function () {
        if (paused) api.play();
        else api.pause();
        return !paused;
      },
      setSpeed: function (mult) {
        speed = Math.max(0.35, Math.min(2.4, Number(mult) || 1));
      },
      setTheme: function (themeName) {
        var t = themeName === "night" || themeName === "solo" ? themeName : "paper";
        stage.classList.remove("sy-stage--paper", "sy-stage--night", "sy-stage--solo");
        stage.classList.add("sy-stage--" + t);
      },
      destroy: function () {
        stopBoil();
        if (rafId) {
          cancelAnimationFrame(rafId);
          rafId = null;
        }
        if (stage.parentNode) stage.parentNode.removeChild(stage);
      }
    };

    api.setTheme(opts.theme || "paper");
    renderFrame(simTime);

    if (reduced || opts.autoplay === false) {
      api.pause();
    } else {
      api.play();
    }

    return api;
  }

  global.SuperYildiz = { mount: mount, palette: PALETTE };
  global.DilekPerisi = global.SuperYildiz;
})(window);
