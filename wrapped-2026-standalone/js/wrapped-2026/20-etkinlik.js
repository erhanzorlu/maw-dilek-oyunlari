/* ==========================================================================
   @module 20-etkinlik.js
   @owns   "Etkinlik" — 9:16 dikey mobil Story animasyonu.
           "Dilek Kaşifi" ile birebir aynı risograf + kuru boya el çizimi
           tekniği: birleşik sıcak renkli kontur (feMorphology dilate +
           feDisplacementMap line-boil), hacimli organik silüetler, kuru
           boya gölge/parlaklık taramaları, parlak oval gözler, resimsel
           ışık izi, kayan çiçekli çayır ve dalgalanan ipek kurdeleler.
   @usage  var et = EtkinlikAnimasyon.mount(el, { speed: 1 });
           et.play(); et.pause(); et.toggle(); et.setSpeed(1.3); et.destroy();
   ========================================================================== */
(function (global) {
  "use strict";

  var instanceCount = 0;
  var TILE = 300;

  var C = {
    ink: "#C45322",
    inkSoft: "#9A3F1B",
    eye: "#33201A",
    mouth: "#D83430",
    tongue: "#FF949A",
    cheek: "#FF6B93",
    skin: "#FFE0C6",
    skinShade: "#F2B892",
    skinWarm: "#D89A70",
    skinWarmShade: "#B87A52",
    // Vibrant Dilek Kaşifi-family risograph palette
    star: "#FFCF3F",
    starHi: "#FFF4B8",
    starShade: "#F29A22",
    lantern: "#FFE65A",
    lanternHi: "#FFFCE2",
    lanternShade: "#F5A822",
    lanternCap: "#D97420",
    cape: "#E8362B",
    capeDark: "#B9221C",
    capeHi: "#FF7668",
    crown: "#FF9224",
    crownHi: "#FFE078",
    tunicTeal: "#33BFA9",
    tunicTealDark: "#1F9382",
    tunicTealHi: "#70E6D2",
    elfGreen: "#2EB872",
    elfDark: "#1B8A54",
    elfLight: "#76E6AC",
    bear: "#9C5A2B",
    bearDark: "#753E18",
    bearHi: "#C77D46",
    bearSnout: "#D99C6B",
    princessRose: "#E05282",
    princessDark: "#B43662",
    princessPink: "#FF9EC4",
    princessHi: "#FFD2E4",
    pilotRed: "#F04838",
    pilotDark: "#C42E22",
    pilotGold: "#FFBF38",
    pilotCap: "#B88C5A",
    tutuPink: "#FF9EC4",
    tutuLight: "#FFD4E6",
    tutuDeep: "#EB6A9C",
    cowgirlPink: "#FF669B",
    cowgirlDark: "#D63F76",
    cowgirlHat: "#D98A3B",
    cowgirlHatHi: "#F7BE6D",
    horseBody: "#FFF5E8",
    horseShade: "#DEC9B2",
    ribbonTeal: "#29C7B8",
    ribbonPink: "#FF7EB0",
    ribbonCoral: "#FF6847",
    magic: ["#FF8FB8", "#8E7CF2", "#3FE0C4", "#FF8A2A", "#9BEA6A", "#FFE34D", "#FFFFFF", "#C9A8FF"]
  };

  /* ---------- helpers (matching 14-dilek-kasifi.js) ---------- */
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
      '" stroke-width="' + f(R * 0.32) + '" stroke-linejoin="round"' + (extra || "") + "/>"
    );
  }

  function sparkle(cx, cy, s, fill) {
    return '<path d="' + starPath(cx, cy, s, s * 0.22, 0, 4) + '" fill="' + fill + '"/>';
  }

  function bezier(p0, p1, p2, p3, t) {
    var m = 1 - t;
    return {
      x: m * m * m * p0.x + 3 * m * m * t * p1.x + 3 * m * t * t * p2.x + t * t * t * p3.x,
      y: m * m * m * p0.y + 3 * m * m * t * p1.y + 3 * m * t * t * p2.y + t * t * t * p3.y
    };
  }

  // Expressive Dilek Kaşifi-style glossy blinking oval eyes + rosy cheeks + happy smile
  function buildCuteFace(cx, cy, dir, blinkDelay, openMouth) {
    var ox = dir || 1;
    var e1x = f(cx + ox * 2.5);
    var e2x = f(cx + ox * 10.5);
    var ey = f(cy - 1);
    var smile = openMouth
      ? '<path d="M' + f(cx + ox * 3) + " " + f(cy + 6.5) + " Q" + f(cx + ox * 7.5) + " " + f(cy + 14.5) + " " + f(cx + ox * 12) + " " + f(cy + 6.5) + " Q" + f(cx + ox * 7.5) + " " + f(cy + 8.5) + " " + f(cx + ox * 3) + " " + f(cy + 6.5) + 'Z" fill="' + C.mouth + '"/>' +
        '<path d="M' + f(cx + ox * 5.2) + " " + f(cy + 10.2) + " Q" + f(cx + ox * 7.5) + " " + f(cy + 13.2) + " " + f(cx + ox * 9.8) + " " + f(cy + 10.2) + 'Z" fill="' + C.tongue + '"/>'
      : '<path d="M' + f(cx + ox * 4) + " " + f(cy + 7) + " Q" + f(cx + ox * 7.5) + " " + f(cy + 11.2) + " " + f(cx + ox * 11) + " " + f(cy + 7) + '" fill="none" stroke="' + C.eye + '" stroke-width="2.1" stroke-linecap="round"/>';

    return (
      '<g>' +
        '<path d="M' + f(e1x - 3) + " " + f(ey - 6.8) + " Q" + e1x + " " + f(ey - 9.2) + " " + f(e1x + 3) + " " + f(ey - 6.8) +
        " M" + f(e2x - 2.6) + " " + f(ey - 6.8) + " Q" + e2x + " " + f(ey - 9.2) + " " + f(e2x + 2.6) + " " + f(ey - 6.8) +
        '" fill="none" stroke="' + C.eye + '" stroke-width="1.6" stroke-linecap="round"/>' +
        '<g class="et-eyes" style="animation-delay:' + (blinkDelay || "0s") + '">' +
          '<ellipse cx="' + e1x + '" cy="' + ey + '" rx="3.1" ry="4.5" fill="' + C.eye + '"/>' +
          '<ellipse cx="' + e2x + '" cy="' + ey + '" rx="2.8" ry="4.2" fill="' + C.eye + '"/>' +
          '<circle cx="' + f(e1x + 1.1) + '" cy="' + f(ey - 1.8) + '" r="1.3" fill="#fff"/>' +
          '<circle cx="' + f(e2x + 1.0) + '" cy="' + f(ey - 1.7) + '" r="1.2" fill="#fff"/>' +
          '<circle cx="' + f(e1x - 0.9) + '" cy="' + f(ey + 1.5) + '" r="0.7" fill="#fff" opacity="0.85"/>' +
          '<circle cx="' + f(e2x - 0.8) + '" cy="' + f(ey + 1.4) + '" r="0.65" fill="#fff" opacity="0.85"/>' +
        "</g>" +
        '<ellipse cx="' + f(cx - ox * 1.5) + '" cy="' + f(cy + 5.6) + '" rx="4.6" ry="2.8" fill="' + C.cheek + '" opacity="0.62"/>' +
        '<ellipse cx="' + f(cx + ox * 13.5) + '" cy="' + f(cy + 5.2) + '" rx="3.4" ry="2.3" fill="' + C.cheek + '" opacity="0.52"/>' +
        smile +
      "</g>"
    );
  }

  // Hand-drawn crayon diagonal hatch marks (signature Dilek Kaşifi texture)
  function buildHatch(x0, y0, count, dx, dy, color, opacity) {
    var out = "";
    for (var i = 0; i < count; i++) {
      out +=
        '<path d="M' + f(x0 + i * dx) + " " + f(y0 + i * dy) +
        ' l6 -8" stroke="' + color + '" stroke-width="2.2" stroke-linecap="round" opacity="' + (opacity || 0.42) + '"/>';
    }
    return out;
  }

  /* ---------- defs (Dilek Kaşifi unified ink + painterly glow + wobble) ---------- */
  function detectIOS() {
    var nav = global.navigator || {};
    return /iP(ad|hone|od)/.test(nav.userAgent || "") ||
      (nav.platform === "MacIntel" && (nav.maxTouchPoints || 0) > 1);
  }

  function buildDefs(id, lite) {
    var filters = lite
      ? ""
      : (
        // Unified warm crayon ink outline + 8fps hand-drawn line-boil (exact Dilek Kaşifi method!)
        '<filter id="etInk-' + id + '" x="-18%" y="-18%" width="136%" height="136%" color-interpolation-filters="sRGB">' +
          '<feTurbulence class="et-boil" type="fractalNoise" baseFrequency="0.036" numOctaves="1" seed="2" result="warp"/>' +
          '<feDisplacementMap in="SourceGraphic" in2="warp" scale="3.4" xChannelSelector="R" yChannelSelector="G" result="wob"/>' +
          '<feMorphology in="wob" operator="dilate" radius="2.0" result="fat"/>' +
          '<feFlood flood-color="' + C.ink + '" result="inkColor"/>' +
          '<feComposite in="inkColor" in2="fat" operator="in" result="outline"/>' +
          '<feMerge><feMergeNode in="outline"/><feMergeNode in="wob"/></feMerge>' +
        "</filter>" +
        // Softer midground ink for back-row figures
        '<filter id="etInkBack-' + id + '" x="-18%" y="-18%" width="136%" height="136%" color-interpolation-filters="sRGB">' +
          '<feTurbulence class="et-boil" type="fractalNoise" baseFrequency="0.036" numOctaves="1" seed="5" result="warp"/>' +
          '<feDisplacementMap in="SourceGraphic" in2="warp" scale="3.0" xChannelSelector="R" yChannelSelector="G" result="wob"/>' +
          '<feMorphology in="wob" operator="dilate" radius="1.8" result="fat"/>' +
          '<feFlood flood-color="' + C.inkSoft + '" result="inkColor"/>' +
          '<feComposite in="inkColor" in2="fat" operator="in" result="outline"/>' +
          '<feMerge><feMergeNode in="outline"/><feMergeNode in="wob"/></feMerge>' +
        "</filter>" +
        // Painterly magic wake & lantern burst edges (exact Dilek Kaşifi dkGlow!)
        '<filter id="etGlow-' + id + '" x="-35%" y="-45%" width="170%" height="190%" color-interpolation-filters="sRGB">' +
          '<feTurbulence type="fractalNoise" baseFrequency="0.018" numOctaves="2" seed="7" result="n"/>' +
          '<feDisplacementMap in="SourceGraphic" in2="n" scale="36" xChannelSelector="R" yChannelSelector="G" result="d"/>' +
          '<feGaussianBlur in="d" stdDeviation="5"/>' +
        "</filter>" +
        // Hand-drawn wobbly crayon streaks & ribbons (exact Dilek Kaşifi dkWobble!)
        '<filter id="etWobble-' + id + '" x="-12%" y="-12%" width="124%" height="124%">' +
          '<feTurbulence class="et-boil" type="fractalNoise" baseFrequency="0.048" numOctaves="1" seed="2" result="w"/>' +
          '<feDisplacementMap in="SourceGraphic" in2="w" scale="3.5" xChannelSelector="R" yChannelSelector="G"/>' +
        "</filter>"
      );
    return (
      "<defs>" +
        filters +
        // Painterly magic festival tail gradient
        '<linearGradient id="etTail-' + id + '" gradientUnits="userSpaceOnUse" x1="425" y1="365" x2="20" y2="210">' +
          '<stop offset="0" stop-color="#FFE866" stop-opacity="0.92"/>' +
          '<stop offset="0.45" stop-color="#66F0D2" stop-opacity="0.65"/>' +
          '<stop offset="1" stop-color="#FF9EC4" stop-opacity="0"/>' +
        "</linearGradient>" +
        // Warm radial lantern sun aura
        '<radialGradient id="etLanternAura-' + id + '" cx="0.5" cy="0.5" r="0.5">' +
          '<stop offset="0" stop-color="#FFFFFF" stop-opacity="0.96"/>' +
          '<stop offset="0.42" stop-color="#FFF294" stop-opacity="0.68"/>' +
          '<stop offset="0.75" stop-color="#FFD44A" stop-opacity="0.22"/>' +
          '<stop offset="1" stop-color="#FFD44A" stop-opacity="0"/>' +
        "</radialGradient>" +
        // Lantern spherical fill
        '<radialGradient id="etLanternFill-' + id + '" cx="0.42" cy="0.38" r="0.62">' +
          '<stop offset="0" stop-color="#FFFEE8"/>' +
          '<stop offset="0.55" stop-color="#FFE65E"/>' +
          '<stop offset="1" stop-color="#F2A422"/>' +
        "</radialGradient>" +
        // Floral risograph dot pattern for Princess gown
        '<pattern id="etFloral-' + id + '" width="12" height="12" patternUnits="userSpaceOnUse">' +
          '<rect width="12" height="12" fill="' + C.princessRose + '"/>' +
          '<circle cx="3.5" cy="3.5" r="1.8" fill="#FFE0EC" opacity="0.88"/>' +
          '<circle cx="9.2" cy="8.6" r="1.5" fill="#FFCF5C" opacity="0.82"/>' +
        "</pattern>" +
        // Risograph teal plaid for Prince bloomers
        '<pattern id="etPlaidTeal-' + id + '" width="9" height="9" patternUnits="userSpaceOnUse">' +
          '<rect width="9" height="9" fill="#6FE2CF"/>' +
          '<path d="M0 4.5 H9 M4.5 0 V9" stroke="#229987" stroke-width="1.8" opacity="0.58"/>' +
        "</pattern>" +
        // Risograph pink plaid for Cowgirl shirt
        '<pattern id="etPlaidPink-' + id + '" width="8" height="8" patternUnits="userSpaceOnUse">' +
          '<rect width="8" height="8" fill="#FF92B8"/>' +
          '<path d="M0 4 H8 M4 0 V8" stroke="#D94579" stroke-width="1.6" opacity="0.55"/>' +
        "</pattern>" +
      "</defs>"
    );
  }

  /* ---------- Sculpted Plump Organic Leg & Boot Helper (ZERO stick lines!) ---------- */
  function buildPlumpLeg(cls, x, y, legFill, bootFill, bootHi, scale, delayStyle) {
    var sc = scale || 1;
    return (
      '<g transform="translate(' + f(x) + " " + f(y) + ") scale(" + f(sc) + ')">' +
        '<g class="et-leg ' + cls + '"' + (delayStyle ? ' style="' + delayStyle + '"' : "") + ">" +
          // Plump tapered leg silhouette
          '<path d="M-8 -4 C-9 12 -7 24 -5 32 Q0 36 6 32 C8 24 9 12 8 -4 Z" fill="' + legFill + '"/>' +
          // Chunky rounded storybook boot facing right
          '<path d="M-7 28 Q0 31 7 28 C7 34 8 39 10 42 Q20 44 21 50 Q14 54 1 53 Q-9 53 -9 45 C-9 38 -8 33 -7 28 Z" fill="' + bootFill + '"/>' +
          '<path d="M-5 32 Q0 34 5 32" fill="none" stroke="' + (bootHi || "#FFF4D6") + '" stroke-width="2.4" stroke-linecap="round" opacity="0.75"/>' +
        "</g>" +
      "</g>"
    );
  }

  /* ---------- 1. BACK ROW: FRIENDLY PLUMP BROWN BEAR + PIRATE + SAILOR ---------- */
  function buildBearAndRiders(id) {
    return (
      // Soft ground shadow outside ink filter
      '<g transform="translate(298 674)"><ellipse class="et-shadow" cx="0" cy="0" rx="88" ry="12" fill="#D98A14" opacity="0.24"/></g>' +
      '<g filter="url(#etInkBack-' + id + ')">' +
        '<g transform="translate(296 588)"><g class="et-bob--bear">' +

          // Bear plump back legs (far pair)
          '<g transform="translate(-52 38)"><g class="et-leg--bear">' +
            '<path d="M-13 -8 C-16 14 -14 34 -12 46 Q-2 52 12 46 C14 32 14 12 12 -8 Z" fill="' + C.bearDark + '"/>' +
          "</g></g>" +
          '<g transform="translate(38 38)"><g class="et-leg--bear et-leg--bear-b">' +
            '<path d="M-13 -8 C-14 14 -12 34 -10 46 Q2 52 15 46 C16 32 15 12 12 -8 Z" fill="' + C.bearDark + '"/>' +
          "</g></g>" +

          // --- PIRATE GIRL (Chunky risograph rider on bear's back) ---
          '<g transform="translate(-18 -34)"><g class="et-rider-bob" style="animation-delay:-0.18s">' +
            // Riding leg & boot tucked onto bear side
            '<path d="M-5 24 C-3 40 0 50 4 58 Q12 62 16 56 C14 46 11 34 9 22 Z" fill="#6E442A"/>' +
            '<path d="M1 52 Q12 52 18 62 Q10 67 -2 65 Z" fill="#D98A3B"/>' +
            // Plump mint-striped sailor-pirate tunic
            '<path d="M-16 -12 Q0 -16 16 -12 C19 4 18 18 14 28 Q0 32 -14 28 C-18 18 -19 4 -16 -12 Z" fill="#3FE0C4"/>' +
            '<path d="M-16 -2 H16 M-16 7 H16 M-15 16 H15" stroke="#FFFDF5" stroke-width="3" opacity="0.82"/>' +
            // Bright red bandana neckerchief
            '<path d="M-14 -14 Q0 -8 14 -14 L2 4 Z" fill="' + C.cape + '"/>' +
            '<circle cx="1" cy="-6" r="1.6" fill="#FFF4D6"/>' +
            // Flowing brown hair + plump head
            '<path d="M-14 -28 C-22 -14 -22 -2 -16 4 C-10 2 -8 -8 -8 -20 Z" fill="#6B3D24"/>' +
            '<circle cx="2" cy="-29" r="16.5" fill="' + C.skin + '"/>' +
            '<path d="M-12 -32 C-10 -44 10 -46 16 -36 C6 -38 -4 -34 -12 -32 Z" fill="#6B3D24"/>' +
            // Cute eye + playful pirate eyepatch + big smile
            '<path d="M-13 -34 L17 -26" stroke="' + C.eye + '" stroke-width="2.2"/>' +
            '<ellipse cx="5" cy="-30" rx="4.6" ry="3.8" fill="#2A1F5C"/>' +
            '<g class="et-eyes" style="animation-delay:-1.2s"><ellipse cx="13.5" cy="-29.5" rx="2.7" ry="4" fill="' + C.eye + '"/><circle cx="14.4" cy="-31" r="1.1" fill="#fff"/></g>' +
            '<ellipse cx="1" cy="-22" rx="4.2" ry="2.4" fill="' + C.cheek + '" opacity="0.58"/>' +
            '<path d="M5 -22 Q9 -18 13 -22" fill="none" stroke="' + C.eye + '" stroke-width="2" stroke-linecap="round"/>' +
            // Chunky midnight-indigo Pirate Tricorne Hat with golden star emblem!
            '<path d="M-25 -36 C-16 -60 18 -62 28 -38 Q2 -30 -25 -36 Z" fill="#2A1F5C"/>' +
            '<path d="M-16 -44 Q2 -52 18 -43" fill="none" stroke="#534696" stroke-width="3" stroke-linecap="round" opacity="0.65"/>' +
            roundStar(2, -46, 6.2, 2.8, 0, C.starHi) +
          "</g></g>" +

          // --- SAILOR BOY WITH GOLDEN SPYGLASS (Front rider on bear!) ---
          '<g transform="translate(26 -40)"><g class="et-rider-bob">' +
            // Plump blue-white striped sailor shirt
            '<path d="M-16 -10 Q0 -14 16 -10 C19 4 17 18 14 28 Q0 32 -14 28 C-17 18 -19 4 -16 -10 Z" fill="#FFFDF6"/>' +
            '<path d="M-16 -2 H16 M-16 7 H16 M-15 16 H15" stroke="#2D7DD2" stroke-width="3.6"/>' +
            // Plump head + expressive cute face
            '<circle cx="4" cy="-29" r="16.5" fill="' + C.skin + '"/>' +
            buildCuteFace(0, -28, 1, "-0.6s", false) +
            // Floppy creamy sailor hood cap
            '<path d="M-20 -28 C-18 -52 12 -54 20 -38 C8 -40 -4 -30 -14 -14 Z" fill="#FFF8E8"/>' +
            '<path d="M-14 -36 Q2 -45 14 -38" fill="none" stroke="#90D4F8" stroke-width="3" stroke-linecap="round" opacity="0.7"/>' +
            // Raised plump arm holding GOLDEN BRASS SPYGLASS scanning the horizon!
            '<g transform="translate(12 -8)"><g class="et-spyglass-scan">' +
              '<path d="M-4 4 C6 0 18 -4 25 -16 C28 -22 20 -26 15 -20 C10 -12 2 -8 -6 -6 Z" fill="#2D7DD2"/>' +
              '<circle cx="22" cy="-20" r="6" fill="' + C.skin + '"/>' +
              '<path d="M4 -24 L46 -30 L48 -17 L4 -18 Z" fill="' + C.star + '"/>' +
              '<path d="M8 -22 L43 -26" stroke="' + C.starHi + '" stroke-width="2.6" stroke-linecap="round"/>' +
              '<path d="M22 -27 L22 -18 M35 -29 L35 -17" stroke="' + C.starShade + '" stroke-width="2.4"/>' +
            "</g></g>" +
          "</g></g>" +

          // --- PLUMP FURRY FRIENDLY BROWN BEAR BODY (Risograph crayon modeled!) ---
          '<path d="M-74 20 C-78 -18 -38 -32 18 -26 C48 -24 68 -42 88 -42 C110 -42 122 -24 126 -12 ' +
            'C130 -2 122 14 106 20 C90 34 66 52 38 56 L-50 56 C-70 52 -76 38 -74 20 Z" fill="' + C.bear + '"/>' +
          // Bear crayon sunlit top highlight + belly shade + hatch texture
          '<path d="M-56 6 C-34 -16 14 -20 50 -14" fill="none" stroke="' + C.bearHi + '" stroke-width="7" stroke-linecap="round" opacity="0.65"/>' +
          '<path d="M-52 46 Q8 54 64 42" fill="none" stroke="' + C.bearDark + '" stroke-width="10" stroke-linecap="round" opacity="0.45"/>' +
          buildHatch(-38, 34, 5, 9, -2, C.bearDark, 0.38) +
          // Bear round ear, warm snout, shiny nose, Dilek Kaşifi glossy eye & rosy cheek!
          '<circle cx="78" cy="-40" r="10.5" fill="' + C.bearDark + '"/>' +
          '<circle cx="78" cy="-40" r="5" fill="' + C.bearSnout + '"/>' +
          '<ellipse cx="114" cy="-12" rx="13" ry="9.5" fill="' + C.bearSnout + '"/>' +
          '<ellipse cx="123" cy="-15" rx="5.2" ry="4" fill="#33201A"/>' +
          '<circle cx="124.5" cy="-16.5" r="1.4" fill="#fff" opacity="0.75"/>' +
          '<g class="et-eyes" style="animation-delay:-2.1s">' +
            '<ellipse cx="99" cy="-22" rx="4" ry="5.5" fill="' + C.eye + '"/>' +
            '<circle cx="100.3" cy="-24" r="1.6" fill="#fff"/>' +
          "</g>" +
          '<ellipse cx="94" cy="-13" rx="6" ry="3.5" fill="' + C.cheek + '" opacity="0.58"/>' +
          '<path d="M106 -6 Q113 -2 119 -7" fill="none" stroke="' + C.eye + '" stroke-width="2" stroke-linecap="round"/>' +

          // Bear plump foreground legs
          '<g transform="translate(-32 42)"><g class="et-leg--bear et-leg--bear-b">' +
            '<path d="M-13 -8 C-16 14 -14 34 -10 46 Q2 52 14 46 C16 32 15 12 12 -8 Z" fill="' + C.bear + '"/>' +
            '<path d="M-6 2 Q-8 20 -5 36" fill="none" stroke="' + C.bearHi + '" stroke-width="4" stroke-linecap="round" opacity="0.55"/>' +
          "</g></g>" +
          '<g transform="translate(54 42)"><g class="et-leg--bear">' +
            '<path d="M-13 -8 C-14 14 -12 34 -8 46 Q4 52 16 46 C18 32 16 12 12 -8 Z" fill="' + C.bear + '"/>' +
            '<path d="M-4 2 Q-6 20 -3 36" fill="none" stroke="' + C.bearHi + '" stroke-width="4" stroke-linecap="round" opacity="0.55"/>' +
          "</g></g>" +

        "</g></g>" +
      "</g>"
    );
  }

  /* ---------- 2. BACK ROW: PRINCESS WITH TALL PINK HAT & HERALD TRUMPET ---------- */
  function buildPrincess(id) {
    return (
      '<g transform="translate(154 684)"><ellipse class="et-shadow" cx="0" cy="0" rx="40" ry="8" fill="#D98A14" opacity="0.22"/></g>' +
      '<g filter="url(#etInkBack-' + id + ')">' +
        '<g transform="translate(156 592)"><g class="et-bob" style="animation-delay:-0.25s"><g class="et-sway" style="animation-delay:-0.25s">' +
          // Plump rose-berry polka-dot medieval gown with crayon fold shading
          '<path d="M-22 -26 C-42 18 -52 64 -46 94 Q-6 104 28 92 C34 56 24 8 12 -26 Q-4 -32 -22 -26 Z" fill="url(#etFloral-' + id + ')"/>' +
          '<path d="M-36 88 Q-6 98 22 87" fill="none" stroke="' + C.princessHi + '" stroke-width="4.5" stroke-linecap="round" opacity="0.8"/>' +
          '<path d="M16 4 C24 34 26 62 20 86" fill="none" stroke="' + C.princessDark + '" stroke-width="8" stroke-linecap="round" opacity="0.38"/>' +
          // Cute hair bun & plump head
          '<circle cx="-15" cy="-48" r="7.5" fill="#6E3D26"/>' +
          '<circle cx="2" cy="-54" r="18" fill="' + C.skin + '"/>' +
          '<path d="M-16 -56 C-16 -74 6 -76 14 -64 C2 -64 -4 -50 -12 -42 Z" fill="#6E3D26"/>' +
          buildCuteFace(-1, -53, 1, "-1.8s", false) +
          // Iconic tall pastel-pink cone hat (ribbon anchor matches tip!)
          '<path d="M-16 -62 L-52 -128 L 12 -74 Q-2 -64 -16 -62 Z" fill="' + C.princessPink + '"/>' +
          '<path d="M-44 -116 L-12 -70" fill="none" stroke="' + C.princessHi + '" stroke-width="4.5" stroke-linecap="round" opacity="0.85"/>' +
          // Raised plump sleeve arm + golden-silver herald trumpet!
          '<g transform="translate(10 -24)"><g class="et-trumpet-bob">' +
            '<path d="M-4 4 C8 -2 18 -10 24 -24 C28 -30 18 -34 14 -26 C9 -16 2 -10 -8 -6 Z" fill="' + C.princessRose + '"/>' +
            '<circle cx="22" cy="-28" r="6" fill="' + C.skin + '"/>' +
            '<path d="M12 -33 L56 -47 L59 -25 L12 -27 Z" fill="#FFF2B8"/>' +
            '<path d="M16 -30 L52 -40" stroke="#FFFFFF" stroke-width="2.6" stroke-linecap="round"/>' +
            '<ellipse cx="57" cy="-36" rx="4.5" ry="11" fill="' + C.star + '"/>' +
          "</g></g>" +
        "</g></g></g>" +
      "</g>"
    );
  }

  /* ---------- 3. FRONT ROW: BALLERINA WITH GLOWING STAR WAND (Left Hero) ---------- */
  function buildBallerina(id) {
    return (
      '<g transform="translate(76 764)"><ellipse class="et-shadow" cx="0" cy="0" rx="34" ry="7" fill="#D98A14" opacity="0.24"/></g>' +
      '<g filter="url(#etInk-' + id + ')">' +
        '<g transform="translate(76 668)"><g class="et-bob--leap">' +
          // Extended graceful back arabesque leg (plump Bezier, zero sticks!)
          '<path d="M-6 14 C-24 18 -40 24 -54 28 C-58 30 -56 38 -48 37 C-34 34 -18 28 -2 24 Z" fill="#FFF7FA"/>' +
          '<ellipse cx="-54" cy="33" rx="9" ry="5" transform="rotate(-14 -54 33)" fill="' + C.tutuDeep + '"/>' +
          // Standing pointe leg (plump tapered leg + ballet slipper)
          '<path d="M-5 16 C-6 36 -5 54 -3 68 Q2 72 6 68 C7 54 7 36 6 16 Z" fill="#FFF7FA"/>' +
          '<ellipse cx="2" cy="72" rx="6" ry="10" fill="' + C.tutuDeep + '"/>' +
          // Back arm raising GLOWING STAR WAND!
          '<g transform="translate(10 -22)"><g class="et-wand-wave">' +
            '<path d="M-4 4 C8 -2 20 -10 28 -18 C32 -22 25 -28 20 -23 C12 -16 2 -10 -6 -4 Z" fill="' + C.skinWarm + '"/>' +
            '<path d="M26 -20 L16 -72" stroke="#FFF4D6" stroke-width="4.2" stroke-linecap="round"/>' +
            roundStar(15, -76, 15.5, 7, -10, C.star) +
            roundStar(15, -76, 8, 3.6, -10, C.starHi) +
          "</g></g>" +
          // Plump layered risograph ballet tutu skirt
          '<path d="M-32 4 C-44 20 -26 30 2 30 C30 30 42 18 30 2 Q0 12 -32 4 Z" fill="' + C.tutuPink + '"/>' +
          '<path d="M-24 14 Q0 24 24 14" fill="none" stroke="' + C.tutuLight + '" stroke-width="4" stroke-linecap="round"/>' +
          // Bodice + crayon highlight
          '<path d="M-13 -28 Q2 -33 16 -26 C19 -14 19 -4 17 8 Q2 13 -15 8 C-17 -4 -17 -14 -13 -28 Z" fill="' + C.tutuDeep + '"/>' +
          '<path d="M-8 -20 Q-10 -8 -7 2" fill="none" stroke="' + C.tutuLight + '" stroke-width="3.5" stroke-linecap="round" opacity="0.75"/>' +
          // Graceful outstretched front arm
          '<path d="M12 -18 C22 -16 32 -16 40 -19 C44 -20 44 -12 39 -10 C30 -8 20 -9 10 -10 Z" fill="' + C.skinWarm + '"/>' +
          // Hair bun + pink bow + plump warm-toned head & expressive Dilek Kaşifi face!
          '<circle cx="-13" cy="-58" r="9.5" fill="#3B241C"/>' +
          '<path d="M-6 -55 L5 -63 L7 -50 Z" fill="' + C.tutuPink + '"/>' +
          '<circle cx="4" cy="-48" r="17.5" fill="' + C.skinWarm + '"/>' +
          '<path d="M-13 -50 C-12 -68 14 -68 19 -52 C8 -56 -4 -54 -13 -50 Z" fill="#3B241C"/>' +
          buildCuteFace(1, -47, 1, "-0.3s", true) +
        "</g></g>" +
      "</g>"
    );
  }

  /* ---------- 4. FRONT ROW: LITTLE AVIATOR BOY WITH RED AIRPLANE ---------- */
  function buildAviator(id) {
    return (
      '<g transform="translate(166 764)"><ellipse class="et-shadow" cx="0" cy="0" rx="34" ry="7" fill="#D98A14" opacity="0.24"/></g>' +
      '<g filter="url(#etInk-' + id + ')">' +
        '<g transform="translate(166 680)"><g class="et-bob" style="animation-delay:-0.12s"><g class="et-sway" style="animation-delay:-0.12s">' +
          // Plump running legs + chunky boots
          buildPlumpLeg("et-leg--a", -8, 22, C.skinShade, "#A65C2E", "#E09A60", 0.96, "animation-delay:-0.1s") +
          buildPlumpLeg("et-leg--b", 9, 22, C.skin, "#B86834", "#F2B072", 0.96, "animation-delay:-0.6s") +
          // Fluttering cream pilot scarf behind
          '<g transform="translate(-8 -18)"><g class="et-scarf-flutter">' +
            '<path d="M0 0 C-26 -4 -44 8 -66 2 C-52 16 -28 14 2 10 Z" fill="#FFF8E6"/>' +
            '<path d="M-10 5 Q-32 10 -52 6" fill="none" stroke="#F0D090" stroke-width="2.6" stroke-linecap="round"/>' +
          "</g></g>" +
          // Golden ochre shorts
          '<path d="M-18 6 L18 8 C20 18 19 26 16 32 L-16 32 C-19 26 -20 18 -18 6 Z" fill="' + C.pilotGold + '"/>' +
          // Plump bright red aviator sweater + crayon shading & hatch
          '<path d="M-17 -26 Q1 -31 18 -24 C21 -12 20 2 18 12 L-18 10 C-20 0 -20 -14 -17 -26 Z" fill="' + C.pilotRed + '"/>' +
          '<path d="M-11 -18 Q-13 -4 -10 4" fill="none" stroke="#FF8474" stroke-width="4" stroke-linecap="round" opacity="0.8"/>' +
          buildHatch(2, 2, 3, 5, -3, C.pilotDark, 0.4) +
          // Raised arm zooming vintage RED PROPELLER AIRPLANE!
          '<g transform="translate(-10 -18)"><g class="et-plane-zoom">' +
            '<path d="M-5 4 C-10 -8 -16 -22 -20 -34 C-22 -40 -12 -43 -8 -36 C-3 -24 2 -12 6 0 Z" fill="' + C.pilotRed + '"/>' +
            '<circle cx="-16" cy="-38" r="6" fill="' + C.skin + '"/>' +
            // Chunky red risograph toy airplane
            '<g transform="translate(-14 -54) rotate(10)">' +
              '<path d="M-28 -4 L20 -9 L30 0 L20 9 L-28 6 Z" fill="' + C.capeDark + '"/>' +
              '<path d="M-8 -18 L11 -18 L13 18 L-6 18 Z" fill="' + C.pilotRed + '"/>' +
              '<path d="M-22 -1 L18 -4" stroke="#FF8C80" stroke-width="3" stroke-linecap="round"/>' +
              '<path d="M31 -12 L31 12" stroke="' + C.star + '" stroke-width="4" stroke-linecap="round"/>' +
            "</g>" +
          "</g></g>" +
          // Front swinging arm
          '<g transform="translate(14 -14)"><g class="et-arm-swing">' +
            '<path d="M-4 -4 C6 0 16 6 22 12 C26 16 20 22 14 18 C6 13 -2 8 -8 4 Z" fill="' + C.pilotRed + '"/>' +
            '<circle cx="20" cy="15" r="5.5" fill="' + C.skin + '"/>' +
          "</g></g>" +
          // Plump head + leather aviator helmet + big bright goggles!
          '<circle cx="4" cy="-42" r="17.5" fill="' + C.skin + '"/>' +
          '<path d="M-15 -42 C-17 -66 16 -70 25 -50 C14 -54 0 -48 -8 -32 Z" fill="' + C.pilotCap + '"/>' +
          '<ellipse cx="7" cy="-56" rx="7.5" ry="5.8" fill="#FFFDF4"/>' +
          '<ellipse cx="7" cy="-56" rx="4.5" ry="3.2" fill="#8CD8FF"/>' +
          '<ellipse cx="19" cy="-53" rx="6.5" ry="5.2" fill="#FFFDF4"/>' +
          '<ellipse cx="19" cy="-53" rx="3.8" ry="2.8" fill="#8CD8FF"/>' +
          buildCuteFace(1, -41, 1, "-1.5s", true) +
        "</g></g></g>" +
      "</g>"
    );
  }

  /* ---------- 5. FRONT ROW: COWGIRL ON WOODEN HOBBY HORSE ---------- */
  function buildCowgirl(id) {
    return (
      '<g transform="translate(266 764)"><ellipse class="et-shadow" cx="0" cy="0" rx="42" ry="8" fill="#D98A14" opacity="0.24"/></g>' +
      '<g filter="url(#etInk-' + id + ')">' +
        '<g transform="translate(266 682)"><g class="et-bob--gallop">' +
          // Hobby horse wooden stick + turquoise rolling wheel + cute dappled horse head!
          '<g class="et-hobby-rock">' +
            '<path d="M-44 64 L38 -14" stroke="#D99852" stroke-width="7.5" stroke-linecap="round"/>' +
            '<circle cx="-46" cy="66" r="8.5" fill="#33BFA9"/>' +
            '<circle cx="-46" cy="66" r="3" fill="#FFF8E6"/>' +
            '<g transform="translate(42 -18) rotate(12)">' +
              '<path d="M-14 16 L-8 -16 C2 -26 20 -18 26 -4 L20 14 L4 9 L-4 20 Z" fill="' + C.horseBody + '"/>' +
              '<path d="M-11 -12 L-19 8" stroke="#9C7A5B" stroke-width="7" stroke-linecap="round"/>' +
              '<circle cx="9" cy="-7" r="2.6" fill="' + C.eye + '"/>' +
              '<circle cx="10" cy="-8" r="0.9" fill="#fff"/>' +
              '<path d="M-4 -9 L20 -2 M6 -13 L10 5" stroke="' + C.cape + '" stroke-width="2.4" stroke-linecap="round"/>' +
            "</g>" +
          "</g>" +
          // Plump galloping pink pants legs & chunky cream cowboy boots
          buildPlumpLeg("et-leg--a", -7, 18, C.cowgirlDark, "#FFF7EC", "#FFE2B2", 1.0, "animation-delay:-0.35s") +
          buildPlumpLeg("et-leg--b", 9, 18, C.cowgirlPink, "#FFF7EC", "#FFE2B2", 1.0, "animation-delay:-0.85s") +
          // Plump pink plaid western shirt
          '<path d="M-15 -24 Q0 -28 16 -22 C19 -8 18 8 16 22 L-16 22 C-18 8 -18 -8 -15 -24 Z" fill="url(#etPlaidPink-' + id + ')"/>' +
          // Arm holding reins
          '<path d="M6 -14 C16 -12 24 -10 30 -8 C34 -6 32 2 26 1 C18 0 10 -2 4 -4 Z" fill="url(#etPlaidPink-' + id + ')"/>' +
          '<circle cx="30" cy="-4" r="5.5" fill="' + C.skin + '"/>' +
          // Flowing hair + plump head + cute Dilek Kaşifi face
          '<path d="M-14 -40 C-24 -26 -24 -12 -14 -8 C-8 -12 -8 -26 -8 -36 Z" fill="#7D4624"/>' +
          '<circle cx="2" cy="-40" r="17" fill="' + C.skin + '"/>' +
          buildCuteFace(0, -39, 1, "-2.4s", true) +
          // Big iconic warm straw Cowboy Hat with sunlit highlight!
          '<path d="M-32 -45 Q0 -40 32 -52 Q18 -57 14 -57 L8 -74 Q-8 -76 -16 -58 Q-26 -52 -32 -45 Z" fill="' + C.cowgirlHat + '"/>' +
          '<path d="M-12 -64 Q0 -69 8 -65" fill="none" stroke="' + C.cowgirlHatHi + '" stroke-width="3.6" stroke-linecap="round"/>' +
          '<path d="M-15 -56 Q0 -52 14 -56" fill="none" stroke="' + C.cape + '" stroke-width="3.2" stroke-linecap="round"/>' +
        "</g></g>" +
      "</g>"
    );
  }

  /* ---------- 6. FRONT ROW: GREEN ELF CARRYING ROYAL CAPE ---------- */
  function buildGreenElf(id) {
    return (
      '<g transform="translate(362 764)"><ellipse class="et-shadow" cx="0" cy="0" rx="34" ry="7" fill="#D98A14" opacity="0.24"/></g>' +
      '<g filter="url(#etInk-' + id + ')">' +
        '<g transform="translate(362 678)"><g class="et-bob" style="animation-delay:-0.32s"><g class="et-sway" style="animation-delay:-0.32s">' +
          // Plump marching emerald legs & warm ochre boots
          buildPlumpLeg("et-leg--a", -8, 20, C.elfDark, "#C46E2B", "#F5B86A", 1.0, "animation-delay:-0.25s") +
          buildPlumpLeg("et-leg--b", 9, 20, C.elfGreen, "#D97E34", "#FFD08A", 1.0, "animation-delay:-0.75s") +
          // Plump green elf tunic + Make-A-Wish golden star badge + crayon shading
          '<path d="M-17 -26 Q0 -30 17 -24 C20 -8 19 8 17 24 L-17 24 C-19 8 -20 -8 -17 -26 Z" fill="' + C.elfGreen + '"/>' +
          '<path d="M-11 -16 Q-13 0 -10 14" fill="none" stroke="' + C.elfLight + '" stroke-width="4" stroke-linecap="round" opacity="0.72"/>' +
          roundStar(7, 2, 6.2, 2.8, 8, C.star) +
          // Outstretched arm joyfully lifting the Prince's crimson cape!
          '<path d="M10 -12 C20 -10 28 -6 34 -3 C38 0 34 8 28 6 C20 4 12 0 6 -2 Z" fill="' + C.elfGreen + '"/>' +
          '<circle cx="33" cy="1" r="5.5" fill="' + C.skin + '"/>' +
          // Plump head + chestnut bangs + cute face
          '<circle cx="3" cy="-42" r="17" fill="' + C.skin + '"/>' +
          '<path d="M-13 -48 C-4 -58 10 -56 17 -46 L-4 -38 Z" fill="#7D4826"/>' +
          buildCuteFace(0, -41, 1, "-0.9s", true) +
          // Pointy striped mint-green elf hat with glowing cream pom-pom!
          '<path d="M-15 -47 L-30 -98 L19 -54 Q2 -45 -15 -47 Z" fill="' + C.elfLight + '"/>' +
          '<path d="M-19 -62 L10 -62 M-24 -76 L1 -74" stroke="' + C.elfGreen + '" stroke-width="3.6" stroke-linecap="round"/>' +
          '<circle cx="-31" cy="-100" r="7" fill="' + C.starHi + '"/>' +
        "</g></g></g>" +
      "</g>"
    );
  }

  /* ---------- 7. FRONT ROW LEADER: LITTLE PRINCE WITH CROWN, RED CAPE & GLOWING LANTERN ---------- */
  function buildPrinceLeader(id) {
    return (
      '<g transform="translate(454 764)"><ellipse class="et-shadow" cx="0" cy="0" rx="44" ry="8.5" fill="#D98A14" opacity="0.26"/></g>' +
      '<g filter="url(#etInk-' + id + ')">' +
        '<g transform="translate(454 666)"><g class="et-bob"><g class="et-sway">' +

          // Flowing Crimson Royal Cape trailing back to the Elf's hand!
          '<g transform="translate(-6 -26)"><g class="et-cape-flutter">' +
            '<path d="M0 0 C-22 30 -44 76 -76 74 C-92 72 -96 50 -78 24 C-64 2 -28 -16 0 0 Z" fill="' + C.cape + '"/>' +
            '<path d="M-10 14 C-28 40 -48 64 -74 64" fill="none" stroke="' + C.capeDark + '" stroke-width="5" stroke-linecap="round" opacity="0.52"/>' +
            '<path d="M-16 2 C-38 14 -58 32 -70 46" fill="none" stroke="' + C.capeHi + '" stroke-width="3.5" stroke-linecap="round" opacity="0.72"/>' +
          "</g></g>" +

          // Tall Rustic Wooden Lantern Pole & BIG SWINGING GLOWING YELLOW PAPER LANTERN!
          '<g transform="translate(18 14)">' +
            '<path d="M12 68 C7 -24 -4 -160 -20 -344" fill="none" stroke="#B87436" stroke-width="7.5" stroke-linecap="round"/>' +
            '<path d="M10 62 C5 -24 -6 -160 -22 -340" fill="none" stroke="#F0B870" stroke-width="2.4" stroke-linecap="round" opacity="0.65"/>' +
            // Swinging plump ribbed yellow paper lantern hanging near top of staff!
            '<g transform="translate(-38 -310)"><g class="et-lantern-swing">' +
              '<path d="M-12 -14 Q0 -34 16 -14" fill="none" stroke="' + C.lanternCap + '" stroke-width="3.5" stroke-linecap="round"/>' +
              '<ellipse cx="0" cy="28" rx="40" ry="44" fill="url(#etLanternFill-' + id + ')"/>' +
              // Warm crayon paper ribs & sunlit glow highlights
              '<path d="M-34 10 Q0 18 34 10 M-39 27 Q0 35 39 27 M-35 45 Q0 52 35 45" fill="none" stroke="' + C.lanternShade + '" stroke-width="2.6" stroke-linecap="round" opacity="0.68"/>' +
              '<path d="M-22 6 Q-26 26 -18 48" fill="none" stroke="' + C.lanternHi + '" stroke-width="5.5" stroke-linecap="round" opacity="0.88"/>' +
              // Glowing Make-A-Wish star motif right on the lantern face!
              roundStar(0, 27, 13, 5.8, 0, "#FFFDF2", ' opacity="0.92"') +
              // Lantern wooden caps & bright coral tassel!
              '<rect x="-15" y="-16" width="30" height="7" rx="3" fill="' + C.lanternCap + '"/>' +
              '<rect x="-14" y="69" width="28" height="7" rx="3" fill="' + C.lanternCap + '"/>' +
              '<path d="M0 76 L-8 98 L0 92 L8 98 Z" fill="' + C.cape + '"/>' +
            "</g></g>" +
          "</g>" +

          // Plump marching Prince legs (white socks + chunky buckled shoes)
          buildPlumpLeg("et-leg--a", -8, 30, "#FFFDF6", "#2A1F5C", "#FFE078", 1.06, "animation-delay:0s") +
          buildPlumpLeg("et-leg--b", 9, 30, "#FFFDF6", "#2A1F5C", "#FFE078", 1.06, "animation-delay:-0.5s") +

          // Plump teal-plaid royal bloomers
          '<path d="M-18 8 L20 8 C26 22 24 38 10 40 L-14 38 C-24 34 -24 20 -18 8 Z" fill="url(#etPlaidTeal-' + id + ')"/>' +
          // Plump turquoise tunic + crayon highlight + hatch
          '<path d="M-17 -28 Q0 -33 17 -26 C20 -12 19 4 17 16 L-17 16 C-19 4 -20 -12 -17 -28 Z" fill="' + C.tunicTeal + '"/>' +
          '<path d="M-10 -18 Q-12 -4 -9 8" fill="none" stroke="' + C.tunicTealHi + '" stroke-width="4" stroke-linecap="round" opacity="0.82"/>' +
          buildHatch(2, 4, 3, 5, -3, C.tunicTealDark, 0.36) +
          // Crimson cape neck clasp & bow
          '<path d="M-13 -30 Q2 -22 18 -27 L26 -18 L12 -20 Z" fill="' + C.cape + '"/>' +
          // Plump arm gripping the lantern pole
          '<path d="M6 -18 C14 -12 20 -2 24 6 C27 11 19 16 14 10 C10 2 4 -6 0 -10 Z" fill="' + C.tunicTeal + '"/>' +
          '<circle cx="22" cy="8" r="6" fill="' + C.skin + '"/>' +

          // Plump Prince head + sunny blonde curls + expressive Dilek Kaşifi face!
          '<circle cx="2" cy="-48" r="18.5" fill="' + C.skin + '"/>' +
          '<path d="M-17 -48 C-20 -70 8 -74 19 -58 C6 -60 -4 -50 -10 -36 Z" fill="#F2C85B"/>' +
          buildCuteFace(0, -47, 1, "-0.1s", true) +
          // Bold Regal Orange-Gold Crown perched proudly on top!
          '<path d="M-23 -60 L-32 -86 L-12 -76 L0 -96 L12 -76 L28 -86 L17 -60 Z" fill="' + C.crown + '"/>' +
          '<path d="M-18 -64 L12 -64" stroke="' + C.crownHi + '" stroke-width="3.4" stroke-linecap="round"/>' +
          '<circle cx="-13" cy="-70" r="2.8" fill="' + C.crownHi + '"/>' +
          '<circle cx="0" cy="-73" r="3.4" fill="#FFFBE2"/>' +
          '<circle cx="12" cy="-70" r="2.8" fill="' + C.crownHi + '"/>' +

        "</g></g></g>" +
      "</g>"
    );
  }

  /* ---------- Painterly Festival Magic Wake & Crayon Streaks (exact Dilek Kaşifi buildTail!) ---------- */
  function buildFestivalWake(id, rnd, lite) {
    var P0 = { x: 430, y: 392 }, P1 = { x: 320, y: 318 }, P2 = { x: 185, y: 268 }, P3 = { x: 18, y: 215 };
    var streaks = "";
    var cols = ["#FFFFFF", "#3FE0C4", "#FFE65A", "#FF8FB8", "#A68CFF", "#FF9A3C", "#9BEA6A"];
    var streakCount = lite ? 14 : 30;
    for (var i = 0; i < streakCount; i++) {
      var t = 0.06 + rnd() * 0.86;
      var p = bezier(P0, P1, P2, P3, t);
      var q = bezier(P0, P1, P2, P3, Math.min(1, t + 0.02));
      var ang = Math.atan2(q.y - p.y, q.x - p.x);
      var off = (rnd() - 0.5) * (28 + 130 * t);
      var px = p.x - Math.sin(ang) * off;
      var py = p.y + Math.cos(ang) * off;
      var len = 14 + rnd() * 34;
      var a2 = ang + (rnd() - 0.5) * 0.35;
      streaks +=
        '<line x1="' + f(px) + '" y1="' + f(py) + '" x2="' + f(px + Math.cos(a2) * len) + '" y2="' + f(py + Math.sin(a2) * len) +
        '" stroke="' + cols[Math.floor(rnd() * cols.length)] + '" stroke-width="' + f(2.6 + rnd() * 3.8) +
        '" stroke-linecap="round" opacity="' + f(0.5 + rnd() * 0.45) + '"/>';
    }
    var sparks = "";
    var sparkCount = lite ? 5 : 10;
    for (var k = 0; k < sparkCount; k++) {
      var pt = bezier(P0, P1, P2, P3, 0.08 + rnd() * 0.84);
      sparks +=
        '<g class="et-twinkle" style="animation-delay:-' + f(rnd() * 2.4) + 's">' +
          sparkle(f(pt.x + (rnd() - 0.5) * 95), f(pt.y + (rnd() - 0.5) * 85), f(4.5 + rnd() * 5.5), "#FFFFFF") +
        "</g>";
    }
    return (
      '<g class="et-tail">' +
        // Glowing sun-aura behind the swinging paper lantern
        '<circle class="et-lantern-glow"' + (lite ? "" : ' filter="url(#etGlow-' + id + ')"') + ' cx="432" cy="396" r="120" fill="url(#etLanternAura-' + id + ')"/>' +
        // Painterly sweeping festival magic stream
        '<path' + (lite ? ' opacity="0.82"' : ' filter="url(#etGlow-' + id + ')"') + ' fill="url(#etTail-' + id + ')" d="M442 362 C335 288 188 214 14 176 L0 318 C172 332 325 384 426 426 Z"/>' +
        '<g' + (lite ? "" : ' filter="url(#etWobble-' + id + ')"') + ">" + streaks + "</g>" +
        sparks +
      "</g>"
    );
  }

  /* ---------- Floating Magic Particles from Lantern, Trumpet & Ballerina Wand (CSS driven!) ---------- */
  function buildParticles(rnd, lite) {
    var sources = lite
      ? [
        { x: 428, y: 396, n: 8, dirX: -1 },
        { x: 222, y: 530, n: 4, dirX: 0.45 },
        { x: 102, y: 572, n: 5, dirX: -0.65 }
      ]
      : [
        { x: 428, y: 396, n: 18, dirX: -1 }, // Lantern trail
        { x: 222, y: 530, n: 9, dirX: 0.45 }, // Princess trumpet notes
        { x: 102, y: 572, n: 11, dirX: -0.65 } // Ballerina star wand
      ];
    var out = "";
    sources.forEach(function (src) {
      out += '<g transform="translate(' + src.x + " " + src.y + ')">';
      for (var i = 0; i < src.n; i++) {
        var dx = src.dirX * (90 + rnd() * 210);
        var dy = -(40 + rnd() * 130);
        var dur = 2.0 + rnd() * 1.9;
        var col = C.magic[Math.floor(rnd() * C.magic.length)];
        var type = rnd();
        var shape;
        if (type < 0.45) {
          var len = 12 + rnd() * 20;
          var deg = (Math.atan2(dy, dx) * 180) / Math.PI;
          shape = '<line x1="' + f(-len / 2) + '" y1="0" x2="' + f(len / 2) + '" y2="0" transform="rotate(' + f(deg) +
            ')" stroke="' + col + '" stroke-width="' + f(2.8 + rnd() * 2.6) + '" stroke-linecap="round"/>';
        } else if (type < 0.82) {
          var R = 4.5 + rnd() * 6;
          shape = roundStar(0, 0, R, R * 0.46, rnd() * 60, col === "#FFFFFF" ? "#FFE34D" : col);
        } else {
          shape = '<circle r="' + f(2 + rnd() * 1.8) + '" fill="#FFFFFF"/>';
        }
        out += '<g class="et-p" style="--dx:' + f(dx) + "px;--dy:" + f(dy) + "px;--dur:" + f(dur) + "s;animation-delay:-" + f(rnd() * dur) + 's">' + shape + "</g>";
      }
      out += "</g>";
    });
    return out;
  }

  /* ---------- Drifting Risograph Misprint Stars + Festive Overhead Bunting ---------- */
  function buildSkyAndBunting(id, rnd, lite) {
    var cols = ["#FF9EC4", "#FFCF3F", "#A68CFF", "#FF9A3C", "#3FE0C4", "#FF7FA8"];
    var out = "<g>";
    // Drifting spinning risograph offset-print stars (exact Dilek Kaşifi signature!)
    var driftCount = lite ? 5 : 9;
    for (var i = 0; i < driftCount; i++) {
      var y = 62 + rnd() * 255;
      var R = 12 + rnd() * 20;
      var col = cols[i % cols.length];
      var dur = 24 + rnd() * 22;
      out +=
        '<g class="et-drift" style="--dur:' + f(dur) + "s;animation-delay:-" + f(rnd() * dur) + 's">' +
          '<g transform="translate(720 ' + f(y) + ')">' +
            '<g class="et-spin" style="--spin:' + f(14 + rnd() * 18) + "s;animation-direction:" + (rnd() > 0.5 ? "normal" : "reverse") + '">' +
              roundStar(3, 2.5, R, R * 0.46, 0, col, ' opacity="0.44"') +
              roundStar(0, 0, R, R * 0.46, 0, col, ' opacity="0.82"') +
              '<path d="M' + f(-R * 0.25) + " " + f(-R * 0.35) + " l" + f(R * 0.18) + " " + f(R * 0.3) +
              '" stroke="#FFFFFF" stroke-width="' + f(R * 0.1) + '" stroke-linecap="round" opacity="0.78"/>' +
            "</g>" +
          "</g>" +
        "</g>";
    }
    // Twinkling 4-point white sparkles across sky
    var twinkleCount = lite ? 7 : 16;
    for (var k = 0; k < twinkleCount; k++) {
      out +=
        '<g class="et-twinkle" style="animation-delay:-' + f(rnd() * 2.6) + 's">' +
          sparkle(f(16 + rnd() * 508), f(36 + rnd() * 380), f(3.5 + rnd() * 5), "#FFFFFF") +
        "</g>";
    }

    // Celebratory hand-drawn Risograph Festival Bunting Pennants across top!
    var flagCols = ["#FF6B93", "#FFCF3F", "#33BFA9", "#FF8A2A", "#8E7CF2", "#E8362B", "#6FE2CF", "#FF9EC4"];
    var flags = "";
    var count = 10;
    for (var fi = 0; fi < count; fi++) {
      var u0 = (fi + 0.15) / count;
      var u1 = (fi + 0.85) / count;
      var um = (u0 + u1) * 0.5;
      var x0 = -10 + u0 * 560;
      var x1 = -10 + u1 * 560;
      var xm = -10 + um * 560;
      var sag0 = Math.sin(u0 * Math.PI) * 62 + 34;
      var sag1 = Math.sin(u1 * Math.PI) * 62 + 34;
      var sagM = Math.sin(um * Math.PI) * 62 + 76;
      var fc = flagCols[fi % flagCols.length];
      flags +=
        '<path d="M' + f(x0) + " " + f(sag0) + " L" + f(x1) + " " + f(sag1) + " L" + f(xm) + " " + f(sagM) + ' Z" fill="' + fc + '"/>' +
        '<circle cx="' + f(xm) + '" cy="' + f((sag0 + sag1) * 0.5 + 14) + '" r="2.6" fill="#FFFDF5" opacity="0.82"/>';
    }
    out +=
      '<g class="et-bunting-sway"' + (lite ? "" : ' filter="url(#etWobble-' + id + ')"') + ">" +
        '<path d="M-12 32 Q270 158 552 32" fill="none" stroke="' + C.ink + '" stroke-width="3.2" stroke-linecap="round"/>' +
        flags +
      "</g>";

    return out + "</g>";
  }

  /* ---------- Seamless Scrolling Sunlit Meadow Ground (exact Dilek Kaşifi buildGround!) ---------- */
  function buildGroundTile(x0) {
    var g = '<g transform="translate(' + x0 + ' 0)">';
    // Hand-drawn wavy crayon horizon line
    g += '<path d="M0 756 Q75 751 150 756 Q225 761 300 756" fill="none" stroke="#E0731A" stroke-width="3.8" stroke-linecap="round" opacity="0.9"/>';
    // Warm crayon ground texture dashes
    [[24, 780], [92, 796], [166, 776], [238, 790], [274, 808], [130, 814]].forEach(function (d) {
      g += '<path d="M' + d[0] + " " + d[1] + ' l16 -2.5" stroke="#E88B14" stroke-width="2.8" stroke-linecap="round" opacity="0.52"/>';
    });
    // Fresh green grass tufts
    [36, 138, 242].forEach(function (x) {
      g += '<path d="M' + x + " 756 q-2 -11 -7 -16 M" + x + " 756 q1 -14 3 -20 M" + x + ' 756 q3 -10 9 -13" fill="none" stroke="#36B357" stroke-width="2.8" stroke-linecap="round"/>';
    });
    // Cute 5-petal risograph wildflowers
    [[94, "#FF7EA8"], [194, "#8E7CF2"], [280, "#29C7B8"]].forEach(function (fl) {
      var x = fl[0];
      g += '<path d="M' + x + ' 756 q-1 -11 1 -18" fill="none" stroke="#36B357" stroke-width="2.5" stroke-linecap="round"/>';
      for (var p = 0; p < 5; p++) {
        var a = (p / 5) * Math.PI * 2;
        g += '<circle cx="' + f(x + 1 + Math.cos(a) * 4.8) + '" cy="' + f(736 + Math.sin(a) * 4.8) + '" r="3.6" fill="' + fl[1] + '"/>';
      }
      g += '<circle cx="' + (x + 1) + '" cy="736" r="2.7" fill="#FF9A1F"/>';
    });
    // Warm golden pebbles
    g += '<ellipse cx="64" cy="762" rx="6.5" ry="3.2" fill="#F0A524"/><ellipse cx="218" cy="763" rx="5" ry="2.6" fill="#F0A524"/>';
    return g + "</g>";
  }

  function buildGround() {
    var tiles = "";
    for (var k = -1; k <= 4; k++) tiles += buildGroundTile(k * TILE);
    return (
      "<g>" +
        '<rect x="-600" y="756" width="2000" height="420" fill="#FFC933" opacity="0.92"/>' +
        '<rect x="-600" y="756" width="2000" height="42" fill="#FFE066" opacity="0.55"/>' +
        '<g class="et-ground-scroll">' + tiles + "</g>" +
      "</g>"
    );
  }

  /* ---------- Dynamic Waving Silk Ribbon Path Generator ---------- */
  function waveRibbon(anchorX, anchorY, len, dirX, dirY, t, phase, amp, freq, segCount) {
    var segs = segCount || 12;
    var perpX = -dirY;
    var perpY = dirX;
    var d = "";
    for (var i = 0; i <= segs; i++) {
      var u = i / segs;
      var w = (Math.sin(u * freq - t * 4.8 + phase) + 0.35 * Math.sin(u * (freq * 1.8) - t * 7.4 + phase)) * amp * Math.pow(u, 1.12);
      var arch = Math.sin(u * Math.PI) * (amp * 0.5);
      var px = anchorX + dirX * (u * len) + perpX * (w - arch);
      var py = anchorY + dirY * (u * len) + perpY * (w - arch);
      d += (i === 0 ? "M " : " L ") + f(px) + " " + f(py);
    }
    return d;
  }

  /* ---------- Full 9:16 Risograph Parade SVG Assembly ---------- */
  function buildSvg(id, rnd, lite) {
    var figuresHtml =
      buildBearAndRiders(id) +
      buildPrincess(id) +
      buildBallerina(id) +
      buildAviator(id) +
      buildCowgirl(id) +
      buildGreenElf(id) +
      buildPrinceLeader(id);
    if (lite) {
      // Strip heavy feTurbulence+feMorphology ink filters on iOS Safari for buttery 60fps
      figuresHtml = figuresHtml
        .replace(/ filter="url\(#etInkBack-[^"]+\)"/g, "")
        .replace(/ filter="url\(#etInk-[^"]+\)"/g, "");
    }
    return (
      '<svg class="et-svg" viewBox="0 0 540 960" preserveAspectRatio="xMidYMid meet" role="img" ' +
        'aria-label="Etkinlik: Dilek Kaşifi risograf tekniğiyle parlayan fenerli küçük kral, yeşil elf, ayı sırtında korsan ve denizci, tahta atlı kovboy, trompetli prenses, pilot çocuk ve balerin birlikte yürüyor">' +
        buildDefs(id, lite) +
        buildSkyAndBunting(id, rnd, lite) +
        buildGround() +
        buildFestivalWake(id, rnd, lite) +
        // Real-time waving crayon-wobble silk ribbons from Lantern Pole & Princess Hat!
        '<g' + (lite ? "" : ' filter="url(#etWobble-' + id + ')"') + ' fill="none" stroke-linecap="round">' +
          '<path class="et-rib-lan-teal" stroke="' + C.ribbonTeal + '" stroke-width="8.5" opacity="0.92"/>' +
          '<path class="et-rib-lan-pink" stroke="' + C.ribbonPink + '" stroke-width="7" opacity="0.92"/>' +
          '<path class="et-rib-hat-pink" stroke="' + C.ribbonPink + '" stroke-width="6" opacity="0.92"/>' +
          '<path class="et-rib-hat-coral" stroke="' + C.ribbonCoral + '" stroke-width="5" opacity="0.9"/>' +
          '<path class="et-rib-hat-teal" stroke="' + C.ribbonTeal + '" stroke-width="5.2" opacity="0.86"/>' +
        "</g>" +
        buildParticles(rnd, lite) +
        figuresHtml +
      "</svg>"
    );
  }

  /* ---------- Public API (preserves full compatibility with etkinlik-animasyon.html) ---------- */
  function mount(container, options) {
    if (!container) return null;
    var opts = options || {};
    var id = ++instanceCount;
    var rnd = seeded(202644 + id * 31);
    var reduced = Boolean(global.matchMedia && global.matchMedia("(prefers-reduced-motion: reduce)").matches);
    var lite = detectIOS();

    var stage = document.createElement("div");
    stage.className = "et-stage" + (lite ? " et-stage--ios" : "");
    stage.innerHTML =
      buildSvg(id, rnd, lite) +
      '<div class="et-halftone" aria-hidden="true"></div>' +
      (lite ? "" : '<div class="et-grain" aria-hidden="true"></div>');
    container.appendChild(stage);

    var boilEls = lite ? [] : Array.prototype.slice.call(stage.querySelectorAll(".et-boil"));
    var ribLanTeal = stage.querySelector(".et-rib-lan-teal");
    var ribLanPink = stage.querySelector(".et-rib-lan-pink");
    var ribHatPink = stage.querySelector(".et-rib-hat-pink");
    var ribHatCoral = stage.querySelector(".et-rib-hat-coral");
    var ribHatTeal = stage.querySelector(".et-rib-hat-teal");

    var seeds = [2, 5, 9, 13];
    var seedIdx = 0;
    var boilTimer = null;
    var rafId = null;
    var paused = false;
    var speed = Math.max(0.4, Math.min(2.2, Number(opts.speed) || 1));
    var simTime = 0.8;
    var ribbonAcc = 0;
    var lastTs = performance.now();
    var ribSegs = lite ? 7 : 12;

    function paintRibbons(t) {
      var bob = Math.sin(t * Math.PI * 4) * -3.5;
      var lanTipX = 452;
      var lanTipY = 336 + bob;
      if (ribLanTeal) ribLanTeal.setAttribute("d", waveRibbon(lanTipX, lanTipY, 275, -0.96, 0.22, t, 0.2, 17, 5.2, ribSegs));
      if (ribLanPink) ribLanPink.setAttribute("d", waveRibbon(lanTipX - 3, lanTipY + 6, 232, -0.94, 0.34, t, 1.9, 20, 4.6, ribSegs));

      var hatTipX = 104;
      var hatTipY = 464 + Math.sin(t * Math.PI * 4 + 1.5) * -3.5;
      if (ribHatPink) ribHatPink.setAttribute("d", waveRibbon(hatTipX, hatTipY, 130, -0.96, -0.22, t, 0.7, 13, 5.4, ribSegs));
      if (ribHatCoral) ribHatCoral.setAttribute("d", waveRibbon(hatTipX, hatTipY + 4, 115, -0.98, 0.05, t, 2.2, 12, 6.0, ribSegs));
      if (ribHatTeal) ribHatTeal.setAttribute("d", waveRibbon(hatTipX, hatTipY + 8, 104, -0.94, 0.22, t, 3.6, 11, 5.0, ribSegs));
    }

    function startBoil() {
      if (boilTimer || reduced || lite || !boilEls.length) return;
      boilTimer = setInterval(function () {
        seedIdx = (seedIdx + 1) % seeds.length;
        for (var i = 0; i < boilEls.length; i++) {
          boilEls[i].setAttribute("seed", String(seeds[seedIdx]));
        }
      }, 130);
    }

    function stopBoil() {
      if (boilTimer) {
        clearInterval(boilTimer);
        boilTimer = null;
      }
    }

    function tick(now) {
      var dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;
      if (!paused) {
        simTime += dt * speed;
        if (!lite) {
          paintRibbons(simTime);
        } else {
          ribbonAcc += dt;
          if (ribbonAcc >= 0.042) {
            ribbonAcc = 0;
            paintRibbons(simTime);
          }
        }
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
        speed = Math.max(0.4, Math.min(2.2, Number(mult) || 1));
        stage.style.setProperty("--et-cycle", (1 / speed).toFixed(3) + "s");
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

    api.setSpeed(speed);
    paintRibbons(simTime);
    if (reduced || opts.autoplay === false) api.pause();
    else api.play();
    return api;
  }

  global.EtkinlikAnimasyon = { mount: mount, palette: C };
})(window);
