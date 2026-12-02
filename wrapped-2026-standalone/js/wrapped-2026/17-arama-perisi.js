/* ==========================================================================
   @module 17-arama-perisi.js
   @owns   "Arama Perisi" (Aile Araması) — 9:16 dikey mobil Story animasyonu.
           Yukarıdan kıvrımlı retro kablo ile sarkan, ritmik olarak titreşip
           çalan ahize ve her titreşimde aşağı doğru ışıldayarak dökülen
           peri tozu (pixie dust) şelalesi.
   @usage  var ap = AramaPerisi.mount(el, { theme: "night", speed: 1 });
           ap.play(); ap.pause(); ap.toggle();
           ap.setSpeed(1.3); ap.setTheme("night" | "paper" | "solo");
           ap.destroy();
   ========================================================================== */
(function (global) {
  "use strict";

  var SVG_NS = "http://www.w3.org/2000/svg";
  var instanceCount = 0;

  var PALETTE = {
    ink: "#2E1918",
    phoneLight: "#FF8B76",
    phoneMain: "#F25A48",
    phoneDeep: "#C93628",
    phoneCream: "#FFF3D8",
    brass: "#FFD25A",
    brassDark: "#C78612",
    cordMain: "#E84C3B",
    cordHi: "#FF9B87",
    dustGold: ["#FFFBE0", "#FFE584", "#FFD046", "#FFB52E", "#FFFFFF"],
    dustMagic: ["#8CE0FF", "#FFA8CC", "#C9B0FF", "#88F2D6"]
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
    var n = points || 4;
    var d = "";
    for (var i = 0; i < n * 2; i++) {
      var ang = ((rotDeg || 0) - 90 + (i * 180) / n) * (Math.PI / 180);
      var rad = i % 2 ? r : R;
      d += (i ? "L" : "M") + f(cx + Math.cos(ang) * rad) + " " + f(cy + Math.sin(ang) * rad);
    }
    return d + "Z";
  }

  /* ---------- Classic Vintage Rotary-Phone Handset ("Çevirmeli Telefon Ahizesi") ----------
     Iconic 1960s Bakelite rotary handset proportions:
     - Sleek, sculpted narrower arched bridge handle across the center
     - Crisp stepped collar necks flaring into two classic wide trumpet bell-cups
     - Wide circular perforated earpiece & mouthpiece caps angled gently inward
  --------------------------------------------------------------------------------------- */
  var HANDSET_BODY_PATH =
    // Left bell outer flare -> stepped neck -> sleek arched handle -> right neck -> right bell flare
    "M -154 24 " +
    "C -152 6, -138 -6, -124 -16 " +
    "C -112 -24, -104 -34, -92 -42 " +
    "C -64 -58, -30 -64, 0 -64 " +
    "C 30 -64, 64 -58, 92 -42 " +
    "C 104 -34, 112 -24, 124 -16 " +
    "C 138 -6, 152 6, 154 24 " +
    // Right bell flared bottom lip curving smoothly into inner neck
    "C 155 40, 134 52, 108 46 " +
    "C 84 40, 74 26, 76 12 " +
    "C 78 -2, 70 -14, 52 -20 " +
    // Sleek narrow arched inner underside of handle
    "C 34 -26, 18 -28, 0 -28 " +
    "C -18 -28, -34 -26, -52 -20 " +
    "C -70 -14, -78 -2, -76 12 " +
    // Left bell inner curve -> flared bottom lip
    "C -74 26, -84 40, -108 46 " +
    "C -134 52, -155 40, -154 24 Z";

  function buildDefs(id) {
    return (
      "<defs>" +
        // Signature hand-drawn crayon wobble (130ms line-boil)
        '<filter id="apCrayon-' + id + '" x="-15%" y="-15%" width="130%" height="130%" color-interpolation-filters="sRGB">' +
          '<feTurbulence class="ap-boil" type="fractalNoise" baseFrequency="0.036" numOctaves="2" seed="5" result="noise"/>' +
          '<feDisplacementMap in="SourceGraphic" in2="noise" scale="2.8" xChannelSelector="R" yChannelSelector="G"/>' +
        "</filter>" +
        '<filter id="apBlur-' + id + '" x="-30%" y="-25%" width="160%" height="150%">' +
          '<feGaussianBlur stdDeviation="12"/>' +
        "</filter>" +
        '<filter id="apSparkGlow-' + id + '" x="-60%" y="-60%" width="220%" height="220%">' +
          '<feGaussianBlur stdDeviation="2.6" result="b"/>' +
          '<feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>' +
        "</filter>" +
        // Warm vintage coral-red handset gradient
        '<linearGradient id="apPhoneGrad-' + id + '" x1="0.18" y1="0" x2="0.82" y2="1">' +
          '<stop offset="0" stop-color="#FF8872"/>' +
          '<stop offset="0.46" stop-color="#F25846"/>' +
          '<stop offset="1" stop-color="#C63226"/>' +
        "</linearGradient>" +
        // Magical warm ringing halo behind handset
        '<radialGradient id="apAuraGrad-' + id + '" cx="0.5" cy="0.5" r="0.5">' +
          '<stop offset="0" stop-color="#FFE68A" stop-opacity="0.58"/>' +
          '<stop offset="0.46" stop-color="#FFBF42" stop-opacity="0.22"/>' +
          '<stop offset="1" stop-color="#FFBF42" stop-opacity="0"/>' +
        "</radialGradient>" +
        // Cascading vertical fairy-dust waterfall veil pouring downward from handset
        '<linearGradient id="apVeilGrad-' + id + '" x1="0.5" y1="0" x2="0.5" y2="1">' +
          '<stop offset="0" stop-color="#FFF4BA" stop-opacity="0.72"/>' +
          '<stop offset="0.34" stop-color="#FFD452" stop-opacity="0.38"/>' +
          '<stop offset="0.72" stop-color="#89D8FF" stop-opacity="0.16"/>' +
          '<stop offset="1" stop-color="#FFD452" stop-opacity="0"/>' +
        "</linearGradient>" +
        '<clipPath id="apPhoneClip-' + id + '"><path d="' + HANDSET_BODY_PATH + '"/></clipPath>' +
      "</defs>"
    );
  }

  /* ---------- Colored-pencil hatching texture inside the handset ---------- */
  function buildPhoneHatching(rnd) {
    var out = "";
    // Warm cream-peach pencil highlights along upper curved arch
    for (var i = 0; i < 34; i++) {
      var x = -128 + rnd() * 256;
      var y = -52 + rnd() * 92;
      var len = 12 + rnd() * 24;
      var ang = -0.82 + (rnd() - 0.5) * 0.36;
      out +=
        '<line x1="' + f(x) + '" y1="' + f(y) + '" x2="' + f(x + Math.cos(ang) * len) + '" y2="' + f(y + Math.sin(ang) * len) +
        '" stroke="' + (rnd() > 0.38 ? "#FFB6A6" : "#FFF1D6") + '" stroke-width="' + f(1.3 + rnd() * 1.9) +
        '" stroke-linecap="round" opacity="' + f(0.2 + rnd() * 0.3) + '"/>';
    }
    // Deep crimson crayon shading strokes along lower underside
    for (var j = 0; j < 24; j++) {
      var sx = -132 + rnd() * 264;
      var sy = -10 + rnd() * 58;
      var slen = 12 + rnd() * 22;
      var sang = -0.7 + (rnd() - 0.5) * 0.3;
      out +=
        '<line x1="' + f(sx) + '" y1="' + f(sy) + '" x2="' + f(sx + Math.cos(sang) * slen) + '" y2="' + f(sy + Math.sin(sang) * slen) +
        '" stroke="' + PALETTE.phoneDeep + '" stroke-width="' + f(1.6 + rnd() * 2) +
        '" stroke-linecap="round" opacity="' + f(0.26 + rnd() * 0.3) + '"/>';
    }
    return out;
  }

  /* ---------- Dynamic Springy Coiled Retro Phone Cord (Top -> Handset Plug) ---------- */
  function computeCoiledCordPath(topX, topY, plugX, plugY, t, ringIntensity) {
    var steps = 92;
    var numCoils = 11.5;
    var coilRadius = 15.5;

    // Cubic Bezier spine curving gently from top-center down to the handset's left socket
    var c1x = topX - 18 + Math.sin(t * 2.2) * 8;
    var c1y = topY + (plugY - topY) * 0.36;
    var c2x = plugX - 36 + Math.sin(t * 2.2 - 0.8) * 10;
    var c2y = plugY - (plugY - topY) * 0.24;

    var d = "";
    for (var i = 0; i <= steps; i++) {
      var u = i / steps;
      var m = 1 - u;
      // Spine point
      var sx = m * m * m * topX + 3 * m * m * u * c1x + 3 * m * u * u * c2x + u * u * u * plugX;
      var sy = m * m * m * topY + 3 * m * m * u * c1y + 3 * m * u * u * c2y + u * u * u * plugY;

      // Taper coil radius smoothly to 0 right at the plug entry & tiny bit at top
      var env = Math.sin(Math.min(1, u / 0.08) * Math.PI * 0.5) * Math.sin(Math.min(1, (1 - u) / 0.1) * Math.PI * 0.5);
      // Slight vibration ripple traveling up the springy cord when ringing!
      var buzz = ringIntensity * Math.sin(u * 14 - t * 38) * 3.4 * env;

      var theta = u * numCoils * Math.PI * 2;
      var px = sx + Math.cos(theta) * coilRadius * env + buzz;
      var py = sy + Math.sin(theta) * (coilRadius * 0.34) * env;

      d += (i === 0 ? "M " : " L ") + f(px) + " " + f(py);
    }
    return d;
  }

  /* ---------- Dynamic Shimmering Fairy-Dust Waterfall Veil Beneath Handset ---------- */
  function computeDustVeilPath(t, cx, topY, ringIntensity) {
    var segs = 12;
    var h = 510;
    var leftPts = [];
    var rightPts = [];
    for (var i = 0; i <= segs; i++) {
      var u = i / segs;
      var y = topY + u * h;
      var sway = Math.sin(u * 4.2 - t * 2.4) * (10 + u * 20);
      var halfW = 84 + Math.pow(u, 0.82) * (112 + ringIntensity * 14);
      leftPts.push([cx - halfW + sway, y]);
      rightPts.push([cx + halfW + sway, y]);
    }
    var d = "M " + f(leftPts[0][0]) + " " + f(leftPts[0][1]);
    for (var j = 1; j <= segs; j++) d += " L " + f(leftPts[j][0]) + " " + f(leftPts[j][1]);
    for (var k = segs; k >= 0; k--) d += " L " + f(rightPts[k][0]) + " " + f(rightPts[k][1]);
    return d + " Z";
  }

  /* ---------- Ambient Background (Night Stars & Paper Clouds) ---------- */
  function buildBackground(rnd) {
    var nightStars = "";
    for (var i = 0; i < 66; i++) {
      var x = f(rnd() * 540);
      var y = f(rnd() * 960);
      var r = f(0.75 + rnd() * 2.1);
      var warm = rnd() > 0.42;
      nightStars +=
        '<circle class="ap-night-star" data-ph="' + f(rnd() * 6.28) + '" data-sp="' + f(1.1 + rnd() * 2.4) + '" ' +
          'cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + (warm ? "#FFF2B2" : "#BAE6FD") + '" opacity="0.62"/>';
    }

    var paperDoodles = "";
    var cloudSpecs = [
      { x: 96, y: 185, s: 0.92 },
      { x: 452, y: 245, s: 0.78 },
      { x: 112, y: 745, s: 1.05 },
      { x: 438, y: 690, s: 0.86 }
    ];
    for (var c = 0; c < cloudSpecs.length; c++) {
      var cl = cloudSpecs[c];
      paperDoodles +=
        '<g transform="translate(' + cl.x + " " + cl.y + ") scale(" + cl.s + ')">' +
          '<path d="M -46 10 C -58 10, -60 -6, -42 -9 C -36 -26, -12 -30, 0 -16 C 12 -28, 38 -20, 36 -4 C 52 -4, 54 10, 38 10 Z" ' +
            'fill="#FFFFFF" stroke="#F4D7B0" stroke-width="2" opacity="0.88"/>' +
        "</g>";
    }

    return (
      '<g class="ap-bg-layer">' +
        '<g class="ap-bg-night">' + nightStars + "</g>" +
        '<g class="ap-bg-paper">' + paperDoodles + "</g>" +
      "</g>"
    );
  }

  /* ---------- Classic Rotary Perforated Circular Speaker/Mic Cap ---------- */
  function buildSpeakerCup(cx, cy, rotDeg) {
    var holes = '<circle cx="0" cy="0" r="2.2" fill="' + PALETTE.ink + '" opacity="0.78"/>';
    for (var i = 0; i < 8; i++) {
      var a = (i / 8) * Math.PI * 2;
      holes += '<circle cx="' + f(Math.cos(a) * 14.5) + '" cy="' + f(Math.sin(a) * 6.8) + '" r="2.1" fill="' + PALETTE.ink + '" opacity="0.76"/>';
    }
    return (
      '<g transform="translate(' + cx + " " + cy + ") rotate(" + rotDeg + ')">' +
        // Outer Bakelite flared rim ring
        '<ellipse cx="0" cy="0" rx="40" ry="18.5" fill="' + PALETTE.phoneDeep + '" stroke="' + PALETTE.ink + '" stroke-width="2.6"/>' +
        // Screwed-on golden-brass vintage speaker cap
        '<ellipse cx="0" cy="1" rx="32" ry="14" fill="' + PALETTE.brass + '" stroke="' + PALETTE.ink + '" stroke-width="2.1"/>' +
        '<ellipse cx="0" cy="-0.5" rx="26" ry="10.5" fill="#FFEAA6" opacity="0.76"/>' +
        holes +
      "</g>"
    );
  }

  /* ---------- Full 9:16 Vertical SVG Markup ---------- */
  function buildMarkup(id, rnd) {
    return (
      '<svg class="ap-svg" viewBox="0 0 540 960" preserveAspectRatio="xMidYMid slice" role="img" ' +
        'aria-label="Arama Perisi: yukarıdan gelen kıvrımlı telefon kablosuna bağlı titreyen ahize ve aşağı dökülen peri tozu">' +
        buildDefs(id) +
        buildBackground(rnd) +

        // Glowing golden fairy-dust waterfall veil pouring downward from the ringing handset
        '<g class="ap-dust-veil" filter="url(#apBlur-' + id + ')">' +
          '<path class="ap-veil-path" fill="url(#apVeilGrad-' + id + ')" d=""/>' +
        "</g>" +

        // Falling fairy dust cascade (96 golden pixie sparkles, motes & tiny stars)
        '<g class="ap-dust-group"></g>' +

        // Coiled Retro Telephone Cord descending from top edge of screen!
        '<g filter="url(#apCrayon-' + id + ')">' +
          '<path class="ap-cord-outline" fill="none" stroke="' + PALETTE.ink + '" stroke-width="10.2" stroke-linecap="round" stroke-linejoin="round" d=""/>' +
          '<path class="ap-cord-main" fill="none" stroke="' + PALETTE.cordMain + '" stroke-width="5.6" stroke-linecap="round" stroke-linejoin="round" d=""/>' +
          '<path class="ap-cord-hi" fill="none" stroke="' + PALETTE.cordHi + '" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" opacity="0.72" d=""/>' +
        "</g>" +

        // Vibrating Retro Handset Rig (9:16 visual centerpiece around y=355)
        '<g class="ap-handset-rig" transform="translate(274 356)">' +
          // Warm pulsing golden aura behind the ringing handset
          '<ellipse class="ap-aura" cx="0" cy="4" rx="185" ry="132" fill="url(#apAuraGrad-' + id + ')"/>' +

          // Expanding hand-drawn acoustic ring waves around left & right flared bells!
          '<g class="ap-ring-waves" filter="url(#apSparkGlow-' + id + ')" fill="none" stroke-linecap="round">' +
            // Left outer & inner vibration arcs
            '<path class="ap-ring-wave ap-wave-1" d="M -172 -26 C -192 2, -190 34, -168 56" stroke-width="4.2"/>' +
            '<path class="ap-ring-wave ap-wave-2" d="M -194 -42 C -220 -4, -218 42, -190 72" stroke-width="3.2"/>' +
            // Right outer & inner vibration arcs
            '<path class="ap-ring-wave ap-wave-1" d="M 172 -26 C 192 2, 190 34, 168 56" stroke-width="4.2"/>' +
            '<path class="ap-ring-wave ap-wave-2" d="M 194 -42 C 220 -4, 218 42, 190 72" stroke-width="3.2"/>' +
          "</g>" +

          // Hand-drawn Crayon Classic Rotary-Phone Handset ("Çevirmeli Telefon Ahizesi")
          '<g filter="url(#apCrayon-' + id + ')">' +
            // Cord rubber strain-relief boot on left bell shoulder
            '<path d="M -134 -10 L -148 -24 L -136 -34 L -122 -20 Z" fill="' + PALETTE.ink + '" stroke="' + PALETTE.ink + '" stroke-width="2" stroke-linejoin="round"/>' +

            // Main rotary handset silhouette fill
            '<path d="' + HANDSET_BODY_PATH + '" fill="url(#apPhoneGrad-' + id + ')"/>' +

            // Colored-pencil texture + sculpted Bakelite bridge ridge & bell collars clipped inside
            '<g clip-path="url(#apPhoneClip-' + id + ')">' +
              buildPhoneHatching(rnd) +
              // Classic Bakelite top spine highlight along narrow arched handle
              '<path d="M -98 -38 C -52 -58, 52 -58, 98 -38" fill="none" stroke="#FFD2C4" stroke-width="6.5" stroke-linecap="round" opacity="0.72"/>' +
              '<path d="M -78 -44 C -36 -58, 36 -58, 78 -44" fill="none" stroke="#FFF6E8" stroke-width="2.8" stroke-linecap="round" opacity="0.78"/>' +
              // Stepped vintage Bakelite collar grooves separating narrow handle from flared bells
              '<path d="M -112 -22 Q -96 -6 -82 14" fill="none" stroke="' + PALETTE.phoneDeep + '" stroke-width="3.2" stroke-linecap="round" opacity="0.65"/>' +
              '<path d="M -107 -25 Q -92 -9 -78 10" fill="none" stroke="#FFB8A6" stroke-width="2" stroke-linecap="round" opacity="0.6"/>' +
              '<path d="M 112 -22 Q 96 -6 82 14" fill="none" stroke="' + PALETTE.phoneDeep + '" stroke-width="3.2" stroke-linecap="round" opacity="0.65"/>' +
              '<path d="M 107 -25 Q 92 -9 78 10" fill="none" stroke="#FFB8A6" stroke-width="2" stroke-linecap="round" opacity="0.6"/>' +
            "</g>" +

            // Classic wide circular perforated earpiece & mouthpiece caps on flared bells
            buildSpeakerCup(-114, 34, 16) +
            buildSpeakerCup(114, 34, -16) +

            // Decorative subtle golden Make-A-Wish star emblem right on the arched handle!
            '<path d="' + starPath(0, -45, 10.8, 4.7, 0, 5) + '" fill="#FFE68C" stroke="' + PALETTE.ink + '" stroke-width="1.8" stroke-linejoin="round"/>' +

            // Hand-drawn dark crayon outline
            '<path d="' + HANDSET_BODY_PATH + '" fill="none" stroke="' + PALETTE.ink + '" stroke-width="3.2" stroke-linejoin="round"/>' +
          "</g>" +
        "</g>" +
      "</svg>"
    );
  }

  /* ---------- Mount & Unified 60fps Ring + Fairy-Dust Engine ---------- */
  function mount(container, options) {
    if (!container) return null;
    var opts = options || {};
    var id = ++instanceCount;
    var rnd = seeded(202688 + id * 23);
    var reduced = Boolean(global.matchMedia && global.matchMedia("(prefers-reduced-motion: reduce)").matches);

    var stage = document.createElement("div");
    stage.className = "ap-stage ap-stage--night";
    stage.innerHTML =
      buildMarkup(id, rnd) +
      '<div class="ap-grain" aria-hidden="true"></div>' +
      '<div class="ap-halftone" aria-hidden="true"></div>';
    container.appendChild(stage);

    var handsetRig = stage.querySelector(".ap-handset-rig");
    var auraEl = stage.querySelector(".ap-aura");
    var cordOutline = stage.querySelector(".ap-cord-outline");
    var cordMain = stage.querySelector(".ap-cord-main");
    var cordHi = stage.querySelector(".ap-cord-hi");
    var veilPath = stage.querySelector(".ap-veil-path");
    var dustGroup = stage.querySelector(".ap-dust-group");
    var wave1Els = Array.prototype.slice.call(stage.querySelectorAll(".ap-wave-1"));
    var wave2Els = Array.prototype.slice.call(stage.querySelectorAll(".ap-wave-2"));
    var boilEls = Array.prototype.slice.call(stage.querySelectorAll(".ap-boil"));
    var nightStarEls = Array.prototype.slice.call(stage.querySelectorAll(".ap-night-star"));

    // --- 96 Pouring Fairy-Dust (Peri Tozu) Particles cascading downward from handset! ---
    var particles = [];
    var totalParticles = 96;
    for (var i = 0; i < totalParticles; i++) {
      var roll = rnd();
      var kind = "mote";
      if (roll < 0.36) kind = "spark4";
      else if (roll < 0.54) kind = "star5";
      else if (roll < 0.66) kind = "ringdot";

      var col = rnd() < 0.78
        ? PALETTE.dustGold[Math.floor(rnd() * PALETTE.dustGold.length)]
        : PALETTE.dustMagic[Math.floor(rnd() * PALETTE.dustMagic.length)];

      var node;
      var sz = 3.2 + rnd() * 7.8;
      if (kind === "spark4") {
        node = el("path", {
          d: starPath(0, 0, sz * 1.35, sz * 0.25, 0, 4),
          fill: col
        }, dustGroup);
      } else if (kind === "star5") {
        node = el("path", {
          d: starPath(0, 0, sz * 1.05, sz * 0.46, 0, 5),
          fill: col,
          stroke: "#D4880C",
          "stroke-width": "0.9",
          "stroke-linejoin": "round"
        }, dustGroup);
      } else if (kind === "ringdot") {
        node = el("circle", {
          r: f(2.2 + rnd() * 3.2),
          fill: "none",
          stroke: col,
          "stroke-width": "1.5"
        }, dustGroup);
      } else {
        node = el("circle", {
          r: f(1.4 + rnd() * 3.1),
          fill: col
        }, dustGroup);
      }

      // Spawn preferentially from left rotary bell (-114), right rotary bell (+114), or across underside!
      var sourceRoll = rnd();
      var spawnLocalX;
      var spawnLocalY;
      if (sourceRoll < 0.42) {
        spawnLocalX = -114 + (rnd() - 0.5) * 52;
        spawnLocalY = 38 + (rnd() - 0.5) * 14;
      } else if (sourceRoll < 0.84) {
        spawnLocalX = 114 + (rnd() - 0.5) * 52;
        spawnLocalY = 38 + (rnd() - 0.5) * 14;
      } else {
        spawnLocalX = (rnd() - 0.5) * 170;
        spawnLocalY = -8 + rnd() * 26;
      }

      particles.push({
        node: node,
        kind: kind,
        life: rnd(), // pre-warmed across full vertical fall!
        lifeSpeed: 0.22 + rnd() * 0.34,
        spawnLocalX: spawnLocalX,
        spawnLocalY: spawnLocalY,
        fallDist: 360 + rnd() * 240,
        driftX: (rnd() - 0.5) * 120,
        swayAmp: 10 + rnd() * 20,
        swayFreq: 2.5 + rnd() * 4.5,
        phase: rnd() * Math.PI * 2,
        rotSpeed: (rnd() - 0.5) * 130,
        scale: 0.55 + rnd() * 0.72
      });
    }

    // Start right inside an energetic ring burst so frame 0 & screenshots capture vibration + ring waves!
    var simTime = 0.55;
    var speed = Math.max(0.35, Math.min(2.2, Number(opts.speed) || 1));
    var paused = false;
    var rafId = null;
    var lastTs = performance.now();
    var boilTimer = null;
    var boilSeeds = [5, 9, 14, 21];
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
      // 1. Rhythmic Vintage Ringing Cadence:
      //    2.25s cycle -> 0.00..1.35s energetic ring buzz, 1.35..2.25s gentle hanging sway
      var cycle = (t % 2.25) / 2.25;
      var ringEnv = 0;
      if (cycle < 0.62) {
        // Smooth envelope peaking strongly during ring burst
        ringEnv = Math.sin((cycle / 0.62) * Math.PI);
        ringEnv = Math.pow(ringEnv, 0.55);
      }

      // Gentle hanging pendulum sway + rapid high-frequency ring vibration!
      var swayX = Math.sin(t * 1.9) * 8;
      var swayY = Math.cos(t * 1.9) * 5;
      var baseTilt = -8 + Math.sin(t * 1.9) * 3.2;

      var buzzRot = ringEnv * Math.sin(t * 46) * 7.2;
      var buzzX = ringEnv * Math.cos(t * 58) * 4.5;
      var buzzY = ringEnv * Math.sin(t * 64) * 3.2;

      var hx = 270 + swayX + buzzX;
      var hy = 356 + swayY + buzzY;
      var hRot = baseTilt + buzzRot;
      var hScale = 0.88;

      handsetRig.setAttribute("transform", "translate(" + f(hx) + " " + f(hy) + ") rotate(" + f(hRot) + ") scale(" + hScale + ")");

      // Warm golden aura swells gently during each ring burst
      var auraScale = 0.94 + ringEnv * 0.16;
      auraEl.setAttribute("transform", "scale(" + f(auraScale) + ")");
      auraEl.setAttribute("opacity", f(0.72 + ringEnv * 0.28));

      // Expanding acoustic ring-wave arcs pulsing outward when handset rings
      var w1Pulse = ringEnv * (0.45 + 0.55 * Math.sin(t * 20));
      var w2Pulse = ringEnv * (0.45 + 0.55 * Math.sin(t * 20 - 1.2));
      var w1Scale = 0.96 + ringEnv * 0.07;
      var w2Scale = 0.98 + ringEnv * 0.12;
      for (var w1 = 0; w1 < wave1Els.length; w1++) {
        wave1Els[w1].setAttribute("opacity", f(Math.max(0, w1Pulse)));
        wave1Els[w1].setAttribute("transform", "scale(" + f(w1Scale) + ")");
      }
      for (var w2 = 0; w2 < wave2Els.length; w2++) {
        wave2Els[w2].setAttribute("opacity", f(Math.max(0, w2Pulse * 0.85)));
        wave2Els[w2].setAttribute("transform", "scale(" + f(w2Scale) + ")");
      }

      // 2. Compute exact world coordinates of handset's top-left cord socket (-138, -24) scaled by hScale
      var rad = (hRot * Math.PI) / 180;
      var cosR = Math.cos(rad);
      var sinR = Math.sin(rad);
      var plugLocalX = -138 * hScale;
      var plugLocalY = -24 * hScale;
      var plugX = hx + plugLocalX * cosR - plugLocalY * sinR;
      var plugY = hy + plugLocalX * sinR + plugLocalY * cosR;

      // Update live springy coiled cord descending from the very top edge (x=254, y=-18)
      var cordD = computeCoiledCordPath(254, -18, plugX, plugY, t, ringEnv);
      cordOutline.setAttribute("d", cordD);
      cordMain.setAttribute("d", cordD);
      cordHi.setAttribute("d", cordD);

      // 3. Shimmering vertical fairy-dust waterfall veil pouring straight down beneath handset
      veilPath.setAttribute("d", computeDustVeilPath(t, hx, hy + 26, ringEnv));

      // 4. Cascade 96 Fairy-Dust Particles pouring downward from the vibrating handset!
      for (var pi = 0; pi < particles.length; pi++) {
        var p = particles[pi];
        var u = p.life; // 0 (shaken loose from handset) -> 1 (faded out near bottom)

        // Start point follows the handset's live world position
        var sx = hx + (p.spawnLocalX * hScale) * cosR - (p.spawnLocalY * hScale) * sinR;
        var sy = hy + (p.spawnLocalX * hScale) * sinR + (p.spawnLocalY * hScale) * cosR;

        // Gentle fairy-dust gravity acceleration + dreamy horizontal S-curve flutter
        var fall = Math.pow(u, 1.18) * p.fallDist;
        var px = sx + u * p.driftX + Math.sin(u * p.swayFreq + p.phase) * p.swayAmp * u;
        var py = sy + fall;

        var alpha;
        if (u < 0.08) alpha = u / 0.08;
        else if (u > 0.68) alpha = Math.max(0, (1 - u) / 0.32);
        else alpha = 1;

        var twinkle = (p.kind === "spark4" || p.kind === "mote")
          ? (0.52 + 0.48 * Math.sin(t * 10.5 + p.phase))
          : (0.72 + 0.28 * Math.sin(t * 7 + p.phase));

        // Extra bright golden pop right near the handset during ring bursts!
        var ringBoost = u < 0.25 ? (1 + ringEnv * 0.32) : 1;
        var sc = p.scale * (0.45 + Math.sin(u * Math.PI) * 0.72) * ringBoost;
        var rot = t * p.rotSpeed + p.phase * 40;

        p.node.setAttribute("transform", "translate(" + f(px) + " " + f(py) + ") rotate(" + f(rot) + ") scale(" + f(sc) + ")");
        p.node.setAttribute("opacity", f(Math.min(1, alpha * twinkle)));
      }

      // 5. Distant night sky stars twinkle gently
      for (var ni = 0; ni < nightStarEls.length; ni++) {
        var ns = nightStarEls[ni];
        var ph = Number(ns.getAttribute("data-ph"));
        var nsp = Number(ns.getAttribute("data-sp"));
        var na = 0.2 + 0.72 * (0.5 + 0.5 * Math.sin(t * nsp + ph));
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
          if (particles[i].life >= 1) particles[i].life -= 1;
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
        speed = Math.max(0.35, Math.min(2.2, Number(mult) || 1));
      },
      setTheme: function (themeName) {
        var t = themeName === "paper" || themeName === "solo" ? themeName : "night";
        stage.classList.remove("ap-stage--night", "ap-stage--paper", "ap-stage--solo");
        stage.classList.add("ap-stage--" + t);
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

    api.setTheme(opts.theme || "night");
    renderFrame(simTime);

    if (reduced || opts.autoplay === false) {
      api.pause();
    } else {
      api.play();
    }

    return api;
  }

  global.AramaPerisi = { mount: mount, palette: PALETTE };
})(window);
