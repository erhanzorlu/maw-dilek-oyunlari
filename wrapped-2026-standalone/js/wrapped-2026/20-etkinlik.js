/* ==========================================================================
   @module 20-etkinlik.js
   @owns   "Etkinlik" — 9:16 dikey mobil Story animasyonu.
           Referans masal geçidi illüstrasyonunun tüm karakterleriyle canlı hali:
           Balerin (parlayan yıldız değneğiyle), Pilot çocuk (uçak & atkı),
           Prenses (trompet & dalgalanan kurdeleler), Kovboy kız (tahta at),
           Korsan kız & Denizci çocuk (dürbün) + Dost canlısı kahverengi ayı,
           Yeşil şapkalı elf (pelerin taşıyan) ve Taçlı küçük kral (parlayan fener).
   @usage  var et = EtkinlikAnimasyon.mount(el, { speed: 1 });
           et.play(); et.pause(); et.toggle(); et.setSpeed(1.3); et.destroy();
   ========================================================================== */
(function (global) {
  "use strict";

  var SVG_NS = "http://www.w3.org/2000/svg";
  var instanceCount = 0;

  var P = {
    ink: "#3E2D28",
    skin: "#F8D8C4",
    skinWarm: "#C99674",
    cheek: "#E99A94",
    lantern: "#FFE670",
    lanternCore: "#FFFCE0",
    lanternRim: "#D99422",
    capeRed: "#C42230",
    capeDark: "#961824",
    crown: "#EE7D2C",
    crownGold: "#F5B83D",
    elfGreen: "#3A8738",
    elfLight: "#7DC28C",
    bear: "#7D4C26",
    bearDark: "#5A3316",
    bearSnout: "#A36B3F",
    princessRose: "#B55D76",
    princessPink: "#F2A5BE",
    pilotRed: "#DE463B",
    pilotGold: "#D4A446",
    tutuPink: "#F9C2D4",
    cowgirlPink: "#EE6B9E",
    cowgirlHat: "#A68454",
    ribbonTeal: "#2A98A8",
    ribbonPink: "#E87BA5",
    ribbonCoral: "#DE4C42"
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

  function snowflakeStar(cx, cy, r) {
    var d = "";
    for (var i = 0; i < 8; i++) {
      var a = (i * Math.PI) / 4;
      var len = i % 2 === 0 ? r : r * 0.62;
      d += "M " + f(cx) + " " + f(cy) + " L " + f(cx + Math.cos(a) * len) + " " + f(cy + Math.sin(a) * len) + " ";
    }
    return d;
  }

  function buildDefs(id) {
    return (
      "<defs>" +
        // Delicate storybook hand-drawn pencil line-boil
        '<filter id="etDraw-' + id + '" x="-10%" y="-10%" width="120%" height="120%" color-interpolation-filters="sRGB">' +
          '<feTurbulence class="et-boil" type="fractalNoise" baseFrequency="0.042" numOctaves="1" seed="2" result="n"/>' +
          '<feDisplacementMap in="SourceGraphic" in2="n" scale="1.9" xChannelSelector="R" yChannelSelector="G"/>' +
        "</filter>" +
        '<filter id="etGlow-' + id + '" x="-60%" y="-60%" width="220%" height="220%">' +
          '<feGaussianBlur stdDeviation="12"/>' +
        "</filter>" +
        '<filter id="etWandGlow-' + id + '" x="-60%" y="-60%" width="220%" height="220%">' +
          '<feGaussianBlur stdDeviation="6"/>' +
        "</filter>" +
        // Warm glowing paper lantern halo
        '<radialGradient id="etLanternAura-' + id + '" cx="0.5" cy="0.5" r="0.5">' +
          '<stop offset="0" stop-color="#FFFCE0" stop-opacity="0.95"/>' +
          '<stop offset="0.38" stop-color="#FFE66D" stop-opacity="0.62"/>' +
          '<stop offset="0.74" stop-color="#FFD24C" stop-opacity="0.18"/>' +
          '<stop offset="1" stop-color="#FFD24C" stop-opacity="0"/>' +
        "</radialGradient>" +
        '<radialGradient id="etLanternFill-' + id + '" cx="0.46" cy="0.42" r="0.58">' +
          '<stop offset="0" stop-color="#FFFDE8"/>' +
          '<stop offset="0.62" stop-color="#FFE675"/>' +
          '<stop offset="1" stop-color="#F2B836"/>' +
        "</radialGradient>" +
        // Floral polka-dot pattern for Princess gown
        '<pattern id="etFloral-' + id + '" width="10" height="10" patternUnits="userSpaceOnUse">' +
          '<rect width="10" height="10" fill="#B25972"/>' +
          '<circle cx="3" cy="3" r="1.2" fill="#F9DCE4" opacity="0.8"/>' +
          '<circle cx="8" cy="7.5" r="1.1" fill="#F4C7D4" opacity="0.72"/>' +
        "</pattern>" +
        // Plaid pattern for Prince bloomers & Cowgirl shirt
        '<pattern id="etPlaidTeal-' + id + '" width="8" height="8" patternUnits="userSpaceOnUse">' +
          '<rect width="8" height="8" fill="#89C4BE"/>' +
          '<path d="M0 4 H8 M4 0 V8" stroke="#4D8F8A" stroke-width="1.5" opacity="0.6"/>' +
        "</pattern>" +
        '<pattern id="etPlaidPink-' + id + '" width="7" height="7" patternUnits="userSpaceOnUse">' +
          '<rect width="7" height="7" fill="#F794B6"/>' +
          '<path d="M0 3.5 H7 M3.5 0 V7" stroke="#D14E7E" stroke-width="1.3" opacity="0.55"/>' +
        "</pattern>" +
      "</defs>"
    );
  }

  /* ---------- Dynamic Waving Ribbon Path Generator (60fps) ---------- */
  function waveRibbon(anchorX, anchorY, len, dirX, dirY, t, phase, amp, freq) {
    var segs = 12;
    var perpX = -dirY;
    var perpY = dirX;
    var d = "";
    for (var i = 0; i <= segs; i++) {
      var u = i / segs;
      var w = (Math.sin(u * freq - t * 4.8 + phase) + 0.35 * Math.sin(u * (freq * 1.9) - t * 7.6 + phase)) * amp * Math.pow(u, 1.15);
      var arch = Math.sin(u * Math.PI) * (amp * 0.55);
      var px = anchorX + dirX * (u * len) + perpX * (w - arch);
      var py = anchorY + dirY * (u * len) + perpY * (w - arch);
      d += (i === 0 ? "M " : " L ") + f(px) + " " + f(py);
    }
    return d;
  }

  /* ---------- Soft Pencil Cross-Hatch Ground Shadow ---------- */
  function buildGroundShadow(rnd) {
    var strokes = "";
    for (var i = 0; i < 48; i++) {
      var x = 18 + rnd() * 504;
      var y = 742 + rnd() * 68;
      var len = 24 + rnd() * 58;
      strokes +=
        '<line x1="' + f(x) + '" y1="' + f(y) + '" x2="' + f(x + len) + '" y2="' + f(y + (rnd() - 0.5) * 6) +
        '" stroke="#504A4C" stroke-width="' + f(1.2 + rnd() * 1.6) + '" stroke-linecap="round" opacity="' + f(0.14 + rnd() * 0.2) + '"/>';
    }
    return (
      '<g>' +
        '<ellipse cx="270" cy="774" rx="252" ry="38" fill="#5D5658" opacity="0.34"/>' +
        strokes +
      "</g>"
    );
  }

  /* ---------- 1. BALLERINA WITH GLOWING STAR WAND (Far Left) ---------- */
  function buildBallerina(id) {
    return (
      '<g class="et-char et-ballerina" transform="translate(86 672)">' +
        // Back extended arabesque leg (gracefully raised!)
        '<g class="et-bal-leg-back" transform="translate(-8 12)">' +
          '<path d="M 0 0 L -46 18 L -54 22" fill="none" stroke="#FFF7F8" stroke-width="8" stroke-linecap="round"/>' +
          '<path d="M 0 0 L -46 18 L -54 22" fill="none" stroke="' + P.ink + '" stroke-width="1.5" stroke-linecap="round"/>' +
          '<ellipse cx="-55" cy="23" rx="8" ry="4" transform="rotate(-18 -55 23)" fill="#F29EB8" stroke="' + P.ink + '" stroke-width="1.3"/>' +
        "</g>" +
        // Standing pointe leg
        '<g class="et-bal-leg-front" transform="translate(2 14)">' +
          '<path d="M 0 0 L 2 52 L 1 66" fill="none" stroke="#FFF7F8" stroke-width="8.5" stroke-linecap="round"/>' +
          '<path d="M 0 0 L 2 52 L 1 66" fill="none" stroke="' + P.ink + '" stroke-width="1.5" stroke-linecap="round"/>' +
          '<ellipse cx="1" cy="69" rx="4.5" ry="9" fill="#F29EB8" stroke="' + P.ink + '" stroke-width="1.3"/>' +
        "</g>" +
        // Back arm reaching up with GLOWING STAR WAND!
        '<g class="et-bal-wand" transform="translate(10 -24)">' +
          '<path d="M 0 0 L 28 -16" stroke="' + P.skinWarm + '" stroke-width="6.5" stroke-linecap="round"/>' +
          '<path d="M 0 0 L 28 -16" stroke="' + P.ink + '" stroke-width="1.4" stroke-linecap="round"/>' +
          // Wand stick + glowing golden star!
          '<line x1="28" y1="-16" x2="18" y2="-66" stroke="#F7EFE8" stroke-width="2.6" stroke-linecap="round"/>' +
          '<circle class="et-wand-halo" filter="url(#etWandGlow-' + id + ')" cx="18" cy="-68" r="20" fill="#FFF49E" opacity="0.88"/>' +
          '<path d="' + starPath(18, -68, 13, 5.8, -12, 5) + '" fill="#FFFBE2" stroke="#E8C252" stroke-width="1.3" stroke-linejoin="round"/>' +
        "</g>" +
        // Fluffy pink ballet tutu skirt
        '<path d="M -26 4 C -36 16, -24 24, 0 24 C 24 24, 34 14, 24 2 Q 0 10 -26 4 Z" fill="' + P.tutuPink + '" stroke="' + P.ink + '" stroke-width="1.5"/>' +
        '<path d="M -20 12 Q 0 22 20 12" fill="none" stroke="#FFFFFF" stroke-width="2" opacity="0.72"/>' +
        // Pink leotard bodice
        '<path d="M -11 -28 Q 2 -32 14 -26 L 16 4 Q 2 8 -14 4 Z" fill="#F4A8C0" stroke="' + P.ink + '" stroke-width="1.5"/>' +
        // Front graceful arm
        '<path d="M 10 -18 Q 26 -14 38 -16" fill="none" stroke="' + P.skinWarm + '" stroke-width="6.5" stroke-linecap="round"/>' +
        // Head, hair bun & pink ribbon bow
        '<circle cx="-12" cy="-54" r="8" fill="#3B241C" stroke="' + P.ink + '" stroke-width="1.3"/>' +
        '<path d="M -5 -52 L 3 -58 L 5 -48 Z" fill="#F4A8C0" stroke="' + P.ink + '" stroke-width="1.2"/>' +
        '<circle cx="3" cy="-46" r="14.5" fill="' + P.skinWarm + '" stroke="' + P.ink + '" stroke-width="1.5"/>' +
        '<path d="M -11 -48 C -10 -64, 12 -64, 15 -50 C 6 -54, -4 -52, -11 -48 Z" fill="#3B241C"/>' +
        '<circle cx="7" cy="-45" r="1.5" fill="' + P.ink + '"/>' +
        '<circle cx="13" cy="-46" r="1.5" fill="' + P.ink + '"/>' +
        '<ellipse cx="4" cy="-41" rx="3.2" ry="1.9" fill="#E37B78" opacity="0.55"/>' +
        '<path d="M 7 -39 Q 10 -37 12 -39" fill="none" stroke="' + P.ink + '" stroke-width="1.3" stroke-linecap="round"/>' +
      "</g>"
    );
  }

  /* ---------- 2. PRINCESS WITH TALL PINK HAT & TRUMPET (Center-Left) ---------- */
  function buildPrincess(id) {
    return (
      '<g class="et-char et-princess" transform="translate(212 650)">' +
        // Flowing floral rose-burgundy medieval gown
        '<path d="M -26 -30 C -44 14, -56 64, -52 104 Q -10 112 24 102 C 30 62, 20 8, 10 -30 Z" ' +
          'fill="url(#etFloral-' + id + ')" stroke="' + P.ink + '" stroke-width="1.7"/>' +
        // Raised arm holding silver herald trumpet!
        '<g class="et-trumpet-arm" transform="translate(8 -28)">' +
          '<path d="M 0 0 L 18 -14 L 24 -28" fill="none" stroke="' + P.princessRose + '" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/>' +
          '<path d="M 0 0 L 18 -14 L 24 -28" fill="none" stroke="' + P.ink + '" stroke-width="1.5" stroke-linecap="round"/>' +
          '<circle cx="24" cy="-30" r="5" fill="' + P.skin + '" stroke="' + P.ink + '" stroke-width="1.3"/>' +
          // Herald trumpet pointing forward-right
          '<path d="M 14 -34 L 54 -46 L 56 -28 L 14 -30 Z" fill="#E6DFDA" stroke="' + P.ink + '" stroke-width="1.5" stroke-linejoin="round"/>' +
          '<ellipse cx="55" cy="-37" rx="3.5" ry="9.5" fill="#C4B9B2" stroke="' + P.ink + '" stroke-width="1.4"/>' +
        "</g>" +
        // Head in profile facing right
        '<circle cx="2" cy="-58" r="15.5" fill="' + P.skin + '" stroke="' + P.ink + '" stroke-width="1.5"/>' +
        '<path d="M -14 -60 C -14 -74, 4 -76, 10 -66 C 0 -64, -4 -52, -10 -46 Z" fill="#6B3D28"/>' +
        '<circle cx="-13" cy="-52" r="5.5" fill="#6B3D28" stroke="' + P.ink + '" stroke-width="1.3"/>' +
        '<circle cx="10" cy="-60" r="1.6" fill="' + P.ink + '"/>' +
        '<ellipse cx="7" cy="-54" rx="3.5" ry="2.2" fill="' + P.cheek + '" opacity="0.6"/>' +
        // Iconic tall pointed pastel-pink princess cone hat (ribbons attach at tip (-58, -118)!)
        '<path d="M -16 -64 L -56 -122 L 10 -78 Z" fill="' + P.princessPink + '" stroke="' + P.ink + '" stroke-width="1.6" stroke-linejoin="round"/>' +
        '<path d="M -46 -112 L -14 -72" stroke="#FFFFFF" stroke-width="3" stroke-linecap="round" opacity="0.45"/>' +
      "</g>"
    );
  }

  /* ---------- 3. LITTLE AVIATOR BOY WITH RED AIRPLANE (Front-Left) ---------- */
  function buildAviator() {
    return (
      '<g class="et-char et-aviator" transform="translate(174 694)">' +
        // Running back leg + brown boot
        '<g class="et-av-leg-back" transform="translate(-8 20)">' +
          '<path d="M 0 0 L -22 14 L -34 6" fill="none" stroke="' + P.skin + '" stroke-width="8" stroke-linecap="round"/>' +
          '<path d="M -28 2 L -44 -2 L -48 16 L -30 18 Z" fill="#7D5836" stroke="' + P.ink + '" stroke-width="1.5" stroke-linejoin="round"/>' +
        "</g>" +
        // Running front leg + brown boot
        '<g class="et-av-leg-front" transform="translate(8 20)">' +
          '<path d="M 0 0 L 12 24 L 8 42" fill="none" stroke="' + P.skin + '" stroke-width="8.5" stroke-linecap="round"/>' +
          '<path d="M -2 34 L 18 32 L 26 50 L 2 52 Z" fill="#7D5836" stroke="' + P.ink + '" stroke-width="1.5" stroke-linejoin="round"/>' +
        "</g>" +
        // Flowing cream pilot scarf fluttering behind!
        '<path class="et-av-scarf" d="M -8 -24 C -36 -26, -54 -14, -76 -20 C -58 -6, -34 -10, -8 -14 Z" fill="#FAF4E6" stroke="' + P.ink + '" stroke-width="1.4"/>' +
        // Ochre shorts
        '<path d="M -16 8 L 16 10 L 18 28 L -14 28 Z" fill="' + P.pilotGold + '" stroke="' + P.ink + '" stroke-width="1.5"/>' +
        // Red sweater torso
        '<path d="M -14 -24 Q 2 -28 16 -22 L 16 12 L -16 10 Z" fill="' + P.pilotRed + '" stroke="' + P.ink + '" stroke-width="1.5"/>' +
        // Raised arm zooming RED TOY AIRPLANE!
        '<g class="et-plane-arm" transform="translate(-10 -18)">' +
          '<path d="M 0 0 L -14 -34" stroke="' + P.pilotRed + '" stroke-width="10" stroke-linecap="round"/>' +
          '<path d="M 0 0 L -14 -34" stroke="' + P.ink + '" stroke-width="1.4" stroke-linecap="round"/>' +
          '<circle cx="-15" cy="-36" r="5" fill="' + P.skin + '" stroke="' + P.ink + '" stroke-width="1.3"/>' +
          // Red vintage propeller airplane!
          '<g transform="translate(-14 -48) rotate(12)">' +
            '<path d="M -24 -2 L 20 -6 L 26 0 L 20 6 L -24 4 Z" fill="#B81D2B" stroke="' + P.ink + '" stroke-width="1.4"/>' +
            '<path d="M -6 -16 L 10 -16 L 12 16 L -4 16 Z" fill="#D92B3A" stroke="' + P.ink + '" stroke-width="1.3"/>' +
            '<line x1="27" y1="-10" x2="27" y2="10" stroke="#F4D36A" stroke-width="2.5" stroke-linecap="round"/>' +
          "</g>" +
        "</g>" +
        // Front swinging arm
        '<path d="M 12 -14 L 28 -4" stroke="' + P.pilotRed + '" stroke-width="9" stroke-linecap="round"/>' +
        '<circle cx="30" cy="-3" r="4.5" fill="' + P.skin + '" stroke="' + P.ink + '" stroke-width="1.3"/>' +
        // Head + Leather Aviator Helmet & Goggles!
        '<circle cx="4" cy="-40" r="14.5" fill="' + P.skin + '" stroke="' + P.ink + '" stroke-width="1.5"/>' +
        '<path d="M -12 -40 C -14 -60, 14 -64, 22 -48 C 12 -52, 0 -46, -6 -32 Z" fill="#9E8B6E" stroke="' + P.ink + '" stroke-width="1.5"/>' +
        '<ellipse cx="7" cy="-52" rx="6.5" ry="4.8" fill="#E6E2D8" stroke="' + P.ink + '" stroke-width="1.5"/>' +
        '<ellipse cx="17" cy="-50" rx="5.5" ry="4.5" fill="#E6E2D8" stroke="' + P.ink + '" stroke-width="1.5"/>' +
        '<circle cx="8" cy="-39" r="1.5" fill="' + P.ink + '"/>' +
        '<circle cx="14" cy="-40" r="1.5" fill="' + P.ink + '"/>' +
        '<ellipse cx="6" cy="-35" rx="3" ry="1.8" fill="' + P.cheek + '" opacity="0.65"/>' +
        '<path d="M 8 -33 Q 11 -31 14 -33" fill="none" stroke="' + P.ink + '" stroke-width="1.3" stroke-linecap="round"/>' +
      "</g>"
    );
  }

  /* ---------- 4. FRIENDLY BROWN BEAR + PIRATE GIRL + SAILOR BOY WITH SPYGLASS ---------- */
  function buildBearAndRiders() {
    return (
      '<g class="et-char et-bear-group" transform="translate(324 654)">' +
        // --- FRIENDLY BROWN BEAR ---
        // Bear back legs
        '<g class="et-bear-leg-a" transform="translate(-44 48)">' +
          '<path d="M -10 -12 L -16 32 Q -6 38 6 32 L 10 -12 Z" fill="' + P.bearDark + '" stroke="' + P.ink + '" stroke-width="1.6"/>' +
        "</g>" +
        '<g class="et-bear-leg-b" transform="translate(32 48)">' +
          '<path d="M -10 -12 L -8 32 Q 4 38 14 32 L 12 -12 Z" fill="' + P.bearDark + '" stroke="' + P.ink + '" stroke-width="1.6"/>' +
        "</g>" +
        // Plump furry brown bear body & sweet head
        '<path d="M -64 26 C -68 -8, -32 -24, 18 -20 C 44 -20, 62 -36, 78 -36 C 98 -36, 108 -20, 114 -12 C 118 -4, 110 8, 96 14 C 84 26, 62 46, 36 52 L -46 52 C -62 48, -66 38, -64 26 Z" ' +
          'fill="' + P.bear + '" stroke="' + P.ink + '" stroke-width="1.8"/>' +
        // Bear ear, snout, button nose & sweet eye
        '<circle cx="72" cy="-34" r="8" fill="' + P.bearDark + '" stroke="' + P.ink + '" stroke-width="1.5"/>' +
        '<ellipse cx="105" cy="-12" rx="10" ry="7.5" fill="' + P.bearSnout + '"/>' +
        '<circle cx="113" cy="-14" r="3.6" fill="#2A1A14"/>' +
        '<circle cx="92" cy="-20" r="2.6" fill="#2A1A14"/>' +
        '<circle cx="93" cy="-21" r="0.9" fill="#FFFFFF"/>' +
        '<ellipse cx="89" cy="-13" rx="4.5" ry="2.8" fill="#D87D74" opacity="0.5"/>' +

        // --- PIRATE GIRL (Sitting Back on Bear) ---
        '<g class="et-pirate" transform="translate(-14 -36)">' +
          // Riding leg & boot
          '<path d="M -4 26 L 6 58" stroke="#5A3C2C" stroke-width="11" stroke-linecap="round"/>' +
          '<path d="M 0 50 L 14 52 L 18 68 L 0 68 Z" fill="#9E7B4F" stroke="' + P.ink + '" stroke-width="1.4"/>' +
          // Mint striped shirt
          '<path d="M -12 -10 L 12 -10 L 10 24 L -10 24 Z" fill="#6AC4AC" stroke="' + P.ink + '" stroke-width="1.5"/>' +
          '<path d="M -11 -2 H11 M -11 6 H11 M -10 14 H10" stroke="#FFFFFF" stroke-width="2" opacity="0.7"/>' +
          // Red polka-dot pirate bandana neckerchief
          '<path d="M -10 -12 L 10 -12 L 2 2 Z" fill="#D92E32" stroke="' + P.ink + '" stroke-width="1.3"/>' +
          // Head with pirate eyepatch
          '<circle cx="2" cy="-26" r="13.5" fill="' + P.skin + '" stroke="' + P.ink + '" stroke-width="1.5"/>' +
          '<path d="M -12 -24 L -16 -8 M -10 -24 L -10 -6" stroke="#7A492C" stroke-width="4" stroke-linecap="round"/>' +
          '<line x1="-10" y1="-30" x2="14" y2="-24" stroke="' + P.ink + '" stroke-width="1.5"/>' +
          '<ellipse cx="5" cy="-27" rx="3.8" ry="3.2" fill="#231F20"/>' +
          // Black Pirate Tricorne Hat with white skull dot
          '<path d="M -22 -32 C -14 -52, 16 -54, 24 -34 Q 2 -28 -22 -32 Z" fill="#231F20" stroke="' + P.ink + '" stroke-width="1.5"/>' +
          '<circle cx="1" cy="-42" r="3.2" fill="#FFFFFF"/>' +
          '<path d="M -4 -38 L 6 -36 M -4 -36 L 6 -38" stroke="#FFFFFF" stroke-width="1.2"/>' +
        "</g>" +

        // --- SAILOR BOY WITH GOLDEN SPYGLASS (Sitting Front on Bear) ---
        '<g class="et-sailor" transform="translate(26 -42)">' +
          // Blue & white striped sailor jersey
          '<path d="M -14 -8 L 14 -8 L 12 24 L -12 24 Z" fill="#FFFFFF" stroke="' + P.ink + '" stroke-width="1.5"/>' +
          '<path d="M -13 -2 H13 M -13 6 H13 M -12 14 H12" stroke="#3674B5" stroke-width="3"/>' +
          // Raised arm holding GOLDEN SPYGLASS / TELESCOPE!
          '<g class="et-spyglass" transform="translate(10 -6)">' +
            '<path d="M 0 0 L 22 -8 L 24 -22" fill="none" stroke="#3674B5" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>' +
            '<path d="M 0 0 L 22 -8 L 24 -22" fill="none" stroke="#FFFFFF" stroke-width="3" stroke-dasharray="3 4" stroke-linecap="round"/>' +
            '<circle cx="24" cy="-23" r="4.5" fill="' + P.skin + '" stroke="' + P.ink + '" stroke-width="1.3"/>' +
            // Golden brass telescope scanning the sky ahead!
            '<path d="M 4 -24 L 42 -28 L 43 -18 L 4 -20 Z" fill="#E6B83C" stroke="' + P.ink + '" stroke-width="1.5" stroke-linejoin="round"/>' +
            '<line x1="20" y1="-26" x2="20" y2="-19" stroke="' + P.ink + '" stroke-width="1.4"/>' +
          "</g>" +
          // Head & white floppy hood hat
          '<circle cx="4" cy="-26" r="13.5" fill="' + P.skin + '" stroke="' + P.ink + '" stroke-width="1.5"/>' +
          '<path d="M -18 -26 C -16 -46, 10 -48, 16 -36 C 6 -36, -6 -28, -14 -14 Z" fill="#FAF7F2" stroke="' + P.ink + '" stroke-width="1.5"/>' +
          '<circle cx="11" cy="-27" r="1.6" fill="' + P.ink + '"/>' +
          '<ellipse cx="8" cy="-22" rx="3" ry="1.8" fill="' + P.cheek + '" opacity="0.6"/>' +
        "</g>" +
      "</g>"
    );
  }

  /* ---------- 5. COWGIRL WITH WOODEN HOBBY HORSE (Front-Center) ---------- */
  function buildCowgirl(id) {
    return (
      '<g class="et-char et-cowgirl" transform="translate(268 708)">' +
        // Hobby horse stick & rolling turquoise wheel!
        '<g class="et-hobby-horse">' +
          '<line x1="-46" y1="62" x2="36" y2="-14" stroke="#B89B74" stroke-width="4.5" stroke-linecap="round"/>' +
          '<circle cx="-48" cy="64" r="6" fill="#5CB8A8" stroke="' + P.ink + '" stroke-width="1.5"/>' +
          '<circle cx="-48" cy="64" r="2" fill="#FFFFFF"/>' +
          // Cute dappled grey hobby horse head with bridle
          '<g transform="translate(40 -18) rotate(12)">' +
            '<path d="M -12 14 L -6 -14 C 2 -22, 16 -16, 22 -4 L 18 12 L 4 8 L -2 18 Z" fill="#E8E4DF" stroke="' + P.ink + '" stroke-width="1.5" stroke-linejoin="round"/>' +
            '<path d="M -10 -10 L -16 6" stroke="#7A736E" stroke-width="5" stroke-linecap="round"/>' +
            '<circle cx="8" cy="-6" r="2" fill="' + P.ink + '"/>' +
            '<path d="M -4 -8 L 18 -2 M 6 -12 L 10 4" stroke="#5A4B42" stroke-width="1.4"/>' +
          "</g>" +
        "</g>" +
        // Stepping bright pink pants legs & white shoes
        '<g class="et-cg-leg-a" transform="translate(-4 18)">' +
          '<path d="M 0 0 L -8 42" stroke="' + P.cowgirlPink + '" stroke-width="11" stroke-linecap="round"/>' +
          '<ellipse cx="-4" cy="46" rx="9" ry="4.5" fill="#FFFDF8" stroke="' + P.ink + '" stroke-width="1.4"/>' +
        "</g>" +
        '<g class="et-cg-leg-b" transform="translate(8 18)">' +
          '<path d="M 0 0 L 18 40" stroke="' + P.cowgirlPink + '" stroke-width="11" stroke-linecap="round"/>' +
          '<ellipse cx="24" cy="44" rx="9.5" ry="4.5" fill="#FFFDF8" stroke="' + P.ink + '" stroke-width="1.4"/>' +
        "</g>" +
        // Pink plaid shirt
        '<path d="M -12 -22 L 12 -20 L 14 20 L -14 20 Z" fill="url(#etPlaidPink-' + id + ')" stroke="' + P.ink + '" stroke-width="1.5"/>' +
        // Arms gripping hobby horse reins
        '<path d="M 6 -14 L 26 -6" stroke="url(#etPlaidPink-' + id + ')" stroke-width="8.5" stroke-linecap="round"/>' +
        '<circle cx="28" cy="-6" r="4.2" fill="' + P.skin + '" stroke="' + P.ink + '" stroke-width="1.3"/>' +
        // Head, brown hair & woven Cowboy Hat!
        '<path d="M -12 -38 L -20 -12 L -8 -14 Z" fill="#70462B"/>' +
        '<circle cx="2" cy="-38" r="13.5" fill="' + P.skin + '" stroke="' + P.ink + '" stroke-width="1.5"/>' +
        '<circle cx="9" cy="-39" r="1.5" fill="' + P.ink + '"/>' +
        '<ellipse cx="6" cy="-34" rx="3" ry="1.8" fill="' + P.cheek + '" opacity="0.6"/>' +
        // Iconic wide-brimmed cowboy hat
        '<path d="M -28 -42 Q 0 -38 28 -48 Q 16 -52 12 -52 L 6 -66 Q -6 -68 -14 -54 Q -22 -48 -28 -42 Z" ' +
          'fill="' + P.cowgirlHat + '" stroke="' + P.ink + '" stroke-width="1.5" stroke-linejoin="round"/>' +
      "</g>"
    );
  }

  /* ---------- 6. GREEN ELF CARRYING PRINCE'S CAPE (Center-Right) ---------- */
  function buildGreenElf() {
    return (
      '<g class="et-char et-elf" transform="translate(362 700)">' +
        // Marching green pants legs & brown shoes
        '<g class="et-elf-leg-a" transform="translate(-6 18)">' +
          '<path d="M 0 0 L -14 42" stroke="' + P.elfGreen + '" stroke-width="11" stroke-linecap="round"/>' +
          '<ellipse cx="-14" cy="46" rx="9" ry="4.5" fill="#8C5428" stroke="' + P.ink + '" stroke-width="1.4"/>' +
        "</g>" +
        '<g class="et-elf-leg-b" transform="translate(8 18)">' +
          '<path d="M 0 0 L 14 42" stroke="' + P.elfGreen + '" stroke-width="11" stroke-linecap="round"/>' +
          '<ellipse cx="20" cy="46" rx="9.5" ry="4.5" fill="#8C5428" stroke="' + P.ink + '" stroke-width="1.4"/>' +
        "</g>" +
        // Green elf jacket + tiny yellow duck badge!
        '<path d="M -14 -24 L 14 -22 L 16 20 L -16 20 Z" fill="' + P.elfGreen + '" stroke="' + P.ink + '" stroke-width="1.5"/>' +
        '<circle cx="7" cy="2" r="4" fill="#F7DC6F"/>' +
        // Extended hand holding Prince's crimson cape edge
        '<path d="M 10 -12 L 26 -4" stroke="' + P.elfGreen + '" stroke-width="8.5" stroke-linecap="round"/>' +
        '<circle cx="28" cy="-3" r="4.5" fill="' + P.skin + '" stroke="' + P.ink + '" stroke-width="1.3"/>' +
        // Head & pointed striped mint-green elf hat with pom-pom!
        '<circle cx="4" cy="-40" r="13.5" fill="' + P.skin + '" stroke="' + P.ink + '" stroke-width="1.5"/>' +
        '<path d="M -10 -44 C -4 -52, 8 -50, 14 -42 L -2 -34 Z" fill="#6E4427"/>' +
        '<circle cx="11" cy="-40" r="1.5" fill="' + P.ink + '"/>' +
        '<ellipse cx="8" cy="-35" rx="3" ry="1.8" fill="' + P.cheek + '" opacity="0.6"/>' +
        // Pointy mint elf hat tilting back-left
        '<path d="M -12 -44 L -26 -88 L 16 -52 Z" fill="' + P.elfLight + '" stroke="' + P.ink + '" stroke-width="1.5" stroke-linejoin="round"/>' +
        '<path d="M -16 -58 L 8 -58 M -20 -70 L 0 -68" stroke="#4D9E64" stroke-width="2.4" opacity="0.7"/>' +
        '<circle cx="-27" cy="-90" r="5" fill="#FFF7B8" stroke="' + P.ink + '" stroke-width="1.3"/>' +
      "</g>"
    );
  }

  /* ---------- 7. LITTLE PRINCE LEADER WITH CROWN, RED CAPE & GLOWING LANTERN ---------- */
  function buildPrinceLeader(id) {
    return (
      '<g class="et-char et-prince" transform="translate(462 676)">' +
        // Flowing Crimson Royal Cape trailing back to the green elf's hand!
        '<path class="et-royal-cape" d="M -6 -28 C -26 24, -46 72, -74 72 C -88 72, -92 52, -76 26 C -64 4, -30 -18, -6 -28 Z" ' +
          'fill="' + P.capeRed + '" stroke="' + P.ink + '" stroke-width="1.7" stroke-linejoin="round"/>' +
        '<path d="M -14 -14 C -32 24, -48 58, -72 62" fill="none" stroke="' + P.capeDark + '" stroke-width="3" opacity="0.45"/>' +

        // Tall Rustic Wooden Lantern Pole & SWINGING GLOWING YELLOW PAPER LANTERN!
        '<g class="et-lantern-staff" transform="translate(22 14)">' +
          '<path d="M 14 58 C 8 -20, -4 -140, -18 -278" fill="none" stroke="#8C6849" stroke-width="4.5" stroke-linecap="round"/>' +
          // Swinging Glowing Paper Lantern suspended near top of pole!
          '<g class="et-lantern-swing" transform="translate(-34 -244)">' +
            // Huge warm golden lantern aura illuminating the night/parchment sky!
            '<circle class="et-lantern-aura" filter="url(#etGlow-' + id + ')" cx="0" cy="24" r="76" fill="url(#etLanternAura-' + id + ')"/>' +
            // Hanging wire bail
            '<path d="M -10 -14 Q 0 -30 14 -14" fill="none" stroke="' + P.ink + '" stroke-width="1.8"/>' +
            // Plump ribbed yellow paper lantern body
            '<ellipse cx="0" cy="24" rx="34" ry="38" fill="url(#etLanternFill-' + id + ')" stroke="' + P.lanternRim + '" stroke-width="2"/>' +
            // Paper lantern horizontal bamboo ribs
            '<path d="M -29 8 Q 0 15 29 8 M -33 22 Q 0 29 33 22 M -30 37 Q 0 43 30 37 M -20 50 Q 0 54 20 50" ' +
              'fill="none" stroke="' + P.lanternRim + '" stroke-width="1.3" opacity="0.62"/>' +
            // Top & bottom lantern caps + warm orange tassel!
            '<rect x="-12" y="-14" width="24" height="5" rx="2" fill="#B87420" stroke="' + P.ink + '" stroke-width="1.3"/>' +
            '<rect x="-11" y="60" width="22" height="5" rx="2" fill="#B87420" stroke="' + P.ink + '" stroke-width="1.3"/>' +
            '<path d="M 0 65 L -5 82 L 0 78 L 5 82 Z" fill="#E85A2A" stroke="' + P.ink + '" stroke-width="1.2"/>' +
          "</g>" +
        "</g>" +

        // Marching Prince Legs (white socks + buckled black shoes!)
        '<g class="et-pr-leg-a" transform="translate(-6 32)">' +
          '<path d="M 0 0 L -18 48" stroke="#FFFDF8" stroke-width="10" stroke-linecap="round"/>' +
          '<path d="M 0 0 L -18 48" stroke="' + P.ink + '" stroke-width="1.4" stroke-linecap="round"/>' +
          '<path d="M -26 48 L -8 48 L -4 58 L -28 58 Z" fill="#231F20" stroke="' + P.ink + '" stroke-width="1.3"/>' +
          '<rect x="-16" y="49" width="5" height="4" fill="#E6D2A2"/>' +
        "</g>" +
        '<g class="et-pr-leg-b" transform="translate(8 32)">' +
          '<path d="M 0 0 L 20 48" stroke="#FFFDF8" stroke-width="10" stroke-linecap="round"/>' +
          '<path d="M 0 0 L 20 48" stroke="' + P.ink + '" stroke-width="1.4" stroke-linecap="round"/>' +
          '<path d="M 12 48 L 32 48 L 38 58 L 12 58 Z" fill="#231F20" stroke="' + P.ink + '" stroke-width="1.3"/>' +
          '<rect x="22" y="49" width="5" height="4" fill="#E6D2A2"/>' +
        "</g>" +

        // Blue-plaid bloomers
        '<path d="M -14 10 L 18 10 C 24 22, 22 36, 10 38 L -12 36 C -20 32, -20 20, -14 10 Z" ' +
          'fill="url(#etPlaidTeal-' + id + ')" stroke="' + P.ink + '" stroke-width="1.5"/>' +
        // Sage-teal tunic
        '<path d="M -14 -26 L 14 -26 L 16 14 L -14 14 Z" fill="#7FA69B" stroke="' + P.ink + '" stroke-width="1.5"/>' +
        // Red neck bow of royal cape
        '<path d="M -10 -28 L 14 -26 L 22 -18 L 10 -22 Z" fill="' + P.capeRed + '" stroke="' + P.ink + '" stroke-width="1.3"/>' +
        // Hand gripping the lantern staff!
        '<path d="M 6 -16 L 20 4" stroke="#7FA69B" stroke-width="9" stroke-linecap="round"/>' +
        '<circle cx="22" cy="6" r="5" fill="' + P.skin + '" stroke="' + P.ink + '" stroke-width="1.4"/>' +

        // Prince Head (profile looking proudly ahead) + Blonde Curls + GOLDEN-ORANGE CROWN!
        '<circle cx="2" cy="-46" r="15.5" fill="' + P.skin + '" stroke="' + P.ink + '" stroke-width="1.5"/>' +
        '<path d="M -14 -46 C -16 -64, 6 -68, 16 -56 C 4 -56, -4 -48, -8 -36 Z" fill="#E6C270" stroke="' + P.ink + '" stroke-width="1.3"/>' +
        '<circle cx="11" cy="-47" r="1.7" fill="' + P.ink + '"/>' +
        '<ellipse cx="8" cy="-41" rx="3.4" ry="2.1" fill="' + P.cheek + '" opacity="0.6"/>' +
        // Regal Orange-Gold Crown perched proudly on head!
        '<path d="M -20 -56 L -28 -78 L -10 -70 L 0 -86 L 10 -70 L 24 -78 L 14 -56 Z" ' +
          'fill="' + P.crown + '" stroke="' + P.ink + '" stroke-width="1.6" stroke-linejoin="round"/>' +
        '<circle cx="-12" cy="-64" r="2.2" fill="' + P.crownGold + '"/>' +
        '<circle cx="0" cy="-65" r="2.5" fill="#FFF3A8"/>' +
        '<circle cx="11" cy="-64" r="2.2" fill="' + P.crownGold + '"/>' +
      "</g>"
    );
  }

  /* ---------- Build Full 9:16 Vertical Storybook Parade SVG ---------- */
  function buildMarkup(id, rnd) {
    return (
      '<svg class="et-svg" viewBox="0 0 540 960" preserveAspectRatio="xMidYMid meet" role="img" ' +
        'aria-label="Etkinlik: parlayan fenerli küçük kral, yeşil elf, ayı sırtında korsan ve denizci, tahta atlı kovboy, trompetli prenses, pilot çocuk ve balerin birlikte yürüyor">' +
        buildDefs(id) +

        // Twinkling hand-drawn white star-snowflakes floating across the dreamy parchment sky!
        '<g class="et-sky-stars"></g>' +

        // Soft pencil cross-hatched ground shadow beneath the marching parade
        buildGroundShadow(rnd) +

        // Real-time waving silk ribbons streaming from Lantern Pole AND Princess Hat!
        '<g filter="url(#etDraw-' + id + ')" fill="none" stroke-linecap="round">' +
          // Lantern pole ribbons (teal & soft pink)
          '<path class="et-rib-lan-teal" stroke="' + P.ribbonTeal + '" stroke-width="7.5" opacity="0.9"/>' +
          '<path class="et-rib-lan-pink" stroke="' + P.ribbonPink + '" stroke-width="6" opacity="0.9"/>' +
          // Princess hat ribbons (magenta-pink, coral-red & soft teal)
          '<path class="et-rib-hat-pink" stroke="' + P.ribbonPink + '" stroke-width="5.2" opacity="0.9"/>' +
          '<path class="et-rib-hat-coral" stroke="' + P.ribbonCoral + '" stroke-width="4.2" opacity="0.88"/>' +
          '<path class="et-rib-hat-teal" stroke="' + P.ribbonTeal + '" stroke-width="4.5" opacity="0.82"/>' +
        "</g>" +

        // Musical sparkles floating out of the Princess's trumpet & Ballerina's wand!
        '<g class="et-sparkle-notes"></g>' +

        // THE ENTIRE STORYBOOK PARADE (layered back-to-front for rich depth!)
        '<g class="et-parade" filter="url(#etDraw-' + id + ')">' +
          buildBearAndRiders() +
          buildPrincess(id) +
          buildBallerina(id) +
          buildAviator() +
          buildCowgirl(id) +
          buildGreenElf() +
          buildPrinceLeader(id) +
        "</g>" +
      "</svg>"
    );
  }

  /* ---------- Mount & Unified 60fps Parade Animation Engine ---------- */
  function mount(container, options) {
    if (!container) return null;
    var opts = options || {};
    var id = ++instanceCount;
    var rnd = seeded(202644 + id * 29);
    var reduced = Boolean(global.matchMedia && global.matchMedia("(prefers-reduced-motion: reduce)").matches);

    var stage = document.createElement("div");
    stage.className = "et-stage";
    stage.innerHTML = buildMarkup(id, rnd) + '<div class="et-linen" aria-hidden="true"></div>';
    container.appendChild(stage);

    // Grab character rigs for lively independent 60fps animation!
    var elBal = stage.querySelector(".et-ballerina");
    var elBalWand = stage.querySelector(".et-bal-wand");
    var elBalLegB = stage.querySelector(".et-bal-leg-back");
    var elPrincess = stage.querySelector(".et-princess");
    var elTrumpet = stage.querySelector(".et-trumpet-arm");
    var elAviator = stage.querySelector(".et-aviator");
    var elPlane = stage.querySelector(".et-plane-arm");
    var elAvLegA = stage.querySelector(".et-av-leg-back");
    var elAvLegB = stage.querySelector(".et-av-leg-front");
    var elBearGrp = stage.querySelector(".et-bear-group");
    var elBearLegA = stage.querySelector(".et-bear-leg-a");
    var elBearLegB = stage.querySelector(".et-bear-leg-b");
    var elPirate = stage.querySelector(".et-pirate");
    var elSailor = stage.querySelector(".et-sailor");
    var elSpyglass = stage.querySelector(".et-spyglass");
    var elCowgirl = stage.querySelector(".et-cowgirl");
    var elCgLegA = stage.querySelector(".et-cg-leg-a");
    var elCgLegB = stage.querySelector(".et-cg-leg-b");
    var elHobby = stage.querySelector(".et-hobby-horse");
    var elElf = stage.querySelector(".et-elf");
    var elElfLegA = stage.querySelector(".et-elf-leg-a");
    var elElfLegB = stage.querySelector(".et-elf-leg-b");
    var elPrince = stage.querySelector(".et-prince");
    var elPrLegA = stage.querySelector(".et-pr-leg-a");
    var elPrLegB = stage.querySelector(".et-pr-leg-b");
    var elLanternSwing = stage.querySelector(".et-lantern-swing");
    var elLanternAura = stage.querySelector(".et-lantern-aura");

    // Silk ribbons
    var ribLanTeal = stage.querySelector(".et-rib-lan-teal");
    var ribLanPink = stage.querySelector(".et-rib-lan-pink");
    var ribHatPink = stage.querySelector(".et-rib-hat-pink");
    var ribHatCoral = stage.querySelector(".et-rib-hat-coral");
    var ribHatTeal = stage.querySelector(".et-rib-hat-teal");

    var skyStarsGroup = stage.querySelector(".et-sky-stars");
    var notesGroup = stage.querySelector(".et-sparkle-notes");
    var boilEls = Array.prototype.slice.call(stage.querySelectorAll(".et-boil"));

    // --- 46 Hand-Drawn Twinkling White Star-Snowflakes in the Sky ---
    var skyStars = [];
    for (var i = 0; i < 46; i++) {
      var sx = 14 + rnd() * 512;
      var sy = 40 + rnd() * 560;
      var sr = 3.5 + rnd() * 8.5;
      var isSnow = rnd() > 0.38;
      var node = isSnow
        ? el("path", {
            d: snowflakeStar(0, 0, sr),
            stroke: "#FFFDF7",
            "stroke-width": f(1.1 + rnd() * 0.9),
            "stroke-linecap": "round"
          }, skyStarsGroup)
        : el("circle", { r: f(1.2 + rnd() * 2.2), fill: "#FFFDF7" }, skyStarsGroup);

      skyStars.push({
        node: node,
        bx: sx,
        by: sy,
        phase: rnd() * Math.PI * 2,
        twSpeed: 1.4 + rnd() * 2.6,
        driftSpeed: 4 + rnd() * 9
      });
    }

    // --- 14 Delicate Sparkles Floating from Trumpet & Ballerina's Wand ---
    var magicNotes = [];
    for (var m = 0; m < 14; m++) {
      var isWand = m < 7;
      var nNode = el("path", {
        d: starPath(0, 0, isWand ? 6 : 5, 1.8, 0, 4),
        fill: isWand ? "#FFF7B2" : "#FFFDF4"
      }, notesGroup);
      magicNotes.push({
        node: nNode,
        isWand: isWand,
        life: rnd(),
        speed: 0.35 + rnd() * 0.35,
        phase: rnd() * Math.PI * 2
      });
    }

    var simTime = 1.3;
    var speed = Math.max(0.35, Math.min(2.2, Number(opts.speed) || 1));
    var paused = false;
    var rafId = null;
    var lastTs = performance.now();
    var boilTimer = null;
    var boilSeeds = [2, 6, 11, 15];
    var boilIdx = 0;

    function startBoil() {
      if (boilTimer || reduced) return;
      boilTimer = setInterval(function () {
        boilIdx = (boilIdx + 1) % boilSeeds.length;
        for (var bi = 0; bi < boilEls.length; bi++) {
          boilEls[bi].setAttribute("seed", String(boilSeeds[boilIdx]));
        }
      }, 150);
    }

    function stopBoil() {
      if (boilTimer) {
        clearInterval(boilTimer);
        boilTimer = null;
      }
    }

    function renderFrame(t) {
      var march = t * 5.2;

      // 1. LITTLE PRINCE LEADER (marching proudly + swinging glowing yellow lantern!)
      var prBob = Math.abs(Math.sin(march)) * -7;
      var prTilt = Math.sin(march) * 2.2;
      elPrince.setAttribute("transform", "translate(462 " + f(676 + prBob) + ") rotate(" + f(prTilt) + ")");
      elPrLegA.setAttribute("transform", "translate(-6 32) rotate(" + f(Math.sin(march) * 19) + ")");
      elPrLegB.setAttribute("transform", "translate(8 32) rotate(" + f(-Math.sin(march) * 19) + ")");
      var lanSwing = Math.sin(march * 0.5 - 0.7) * 9.5;
      elLanternSwing.setAttribute("transform", "translate(-34 -244) rotate(" + f(lanSwing) + ")");
      elLanternAura.setAttribute("opacity", f(0.84 + 0.16 * Math.sin(t * 4.4)));

      // 2. GREEN ELF (cheerful bouncy stride carrying the royal cape!)
      var elfBob = Math.abs(Math.sin(march + 0.8)) * -6.5;
      elElf.setAttribute("transform", "translate(362 " + f(700 + elfBob) + ") rotate(" + f(Math.sin(march + 0.8) * 2.8) + ")");
      elElfLegA.setAttribute("transform", "translate(-6 18) rotate(" + f(Math.sin(march + 0.8) * 18) + ")");
      elElfLegB.setAttribute("transform", "translate(8 18) rotate(" + f(-Math.sin(march + 0.8) * 18) + ")");

      // 3. COWGIRL ON HOBBY HORSE (joyful galloping bounce!)
      var cgGallop = Math.abs(Math.sin(march + 1.5)) * -9.5;
      var cgPitch = Math.sin(march + 1.5) * 3.8;
      elCowgirl.setAttribute("transform", "translate(268 " + f(708 + cgGallop) + ") rotate(" + f(cgPitch) + ")");
      elCgLegA.setAttribute("transform", "translate(-4 18) rotate(" + f(Math.sin(march + 1.5) * 16) + ")");
      elCgLegB.setAttribute("transform", "translate(8 18) rotate(" + f(-Math.sin(march + 1.5) * 16) + ")");
      elHobby.setAttribute("transform", "rotate(" + f(Math.sin(march + 1.5) * 4.5) + ")");

      // 4. FRIENDLY BROWN BEAR + PIRATE GIRL + SAILOR BOY WITH SPYGLASS!
      var bearStep = t * 3.4;
      var bearBob = Math.abs(Math.sin(bearStep)) * -5;
      var bearRoll = Math.sin(bearStep) * 1.8;
      elBearGrp.setAttribute("transform", "translate(324 " + f(654 + bearBob) + ") rotate(" + f(bearRoll) + ")");
      elBearLegA.setAttribute("transform", "translate(-44 48) rotate(" + f(Math.sin(bearStep) * 14) + ")");
      elBearLegB.setAttribute("transform", "translate(32 48) rotate(" + f(-Math.sin(bearStep) * 14) + ")");
      elPirate.setAttribute("transform", "translate(-14 " + f(-36 + Math.sin(bearStep - 0.5) * 2.5) + ") rotate(" + f(Math.sin(bearStep - 0.4) * 3.5) + ")");
      elSailor.setAttribute("transform", "translate(26 " + f(-42 + Math.sin(bearStep - 0.3) * 2.5) + ") rotate(" + f(Math.sin(bearStep - 0.2) * 3) + ")");
      elSpyglass.setAttribute("transform", "translate(10 -6) rotate(" + f(Math.sin(t * 2.1) * 5.5) + ")");

      // 5. PRINCESS WITH TRUMPET (gliding march + trumpet fanfare tilt!)
      var pnBob = Math.abs(Math.sin(march + 2.3)) * -5.5;
      elPrincess.setAttribute("transform", "translate(212 " + f(650 + pnBob) + ") rotate(" + f(Math.sin(march + 2.3) * 1.8) + ")");
      elTrumpet.setAttribute("transform", "translate(8 -28) rotate(" + f(Math.sin(t * 3.6) * 4.2) + ")");

      // 6. LITTLE AVIATOR BOY (energetic running stride + swooping red plane!)
      var avBounce = Math.abs(Math.sin(march * 1.15)) * -10;
      elAviator.setAttribute("transform", "translate(174 " + f(694 + avBounce) + ") rotate(" + f(3 + Math.sin(march * 1.15) * 3.6) + ")");
      elAvLegA.setAttribute("transform", "translate(-8 20) rotate(" + f(Math.sin(march * 1.15) * 22) + ")");
      elAvLegB.setAttribute("transform", "translate(8 20) rotate(" + f(-Math.sin(march * 1.15) * 22) + ")");
      elPlane.setAttribute("transform", "translate(-10 -18) rotate(" + f(Math.sin(t * 4.2) * 9) + ")");

      // 7. LITTLE BALLERINA (graceful pointe leap + waving glowing star wand!)
      var balLeap = Math.sin(t * 3.2) * -8.5;
      elBal.setAttribute("transform", "translate(86 " + f(672 + balLeap) + ") rotate(" + f(Math.sin(t * 3.2) * 3.2) + ")");
      elBalLegB.setAttribute("transform", "translate(-8 12) rotate(" + f(Math.sin(t * 3.2) * 9) + ")");
      elBalWand.setAttribute("transform", "translate(10 -24) rotate(" + f(Math.sin(t * 4.5) * 11) + ")");

      // 8. REAL-TIME WAVING SILK RIBBONS (Locked cleanly to Lantern Pole tip & Princess Hat tip!)
      var prRad = (prTilt * Math.PI) / 180;
      var tipLocalX = 4;
      var tipLocalY = -264;
      var lanTipX = 462 + tipLocalX * Math.cos(prRad) - tipLocalY * Math.sin(prRad);
      var lanTipY = 676 + prBob + tipLocalX * Math.sin(prRad) + tipLocalY * Math.cos(prRad);
      ribLanTeal.setAttribute("d", waveRibbon(lanTipX, lanTipY, 275, -0.96, 0.24, t, 0.2, 16, 5.2));
      ribLanPink.setAttribute("d", waveRibbon(lanTipX - 3, lanTipY + 5, 235, -0.94, 0.34, t, 1.8, 19, 4.6));

      var hatTipX = 212 - 56;
      var hatTipY = 650 + pnBob - 122;
      ribHatPink.setAttribute("d", waveRibbon(hatTipX, hatTipY, 185, -0.97, -0.22, t, 0.7, 15, 5.6));
      ribHatCoral.setAttribute("d", waveRibbon(hatTipX, hatTipY + 3, 155, -0.98, 0.04, t, 2.3, 13, 6.2));
      ribHatTeal.setAttribute("d", waveRibbon(hatTipX, hatTipY + 6, 140, -0.95, 0.22, t, 3.6, 12, 5.0));

      // 9. TWINKLING STAR-SNOWFLAKES DRIFTING GENTLY IN THE SKY
      for (var si = 0; si < skyStars.length; si++) {
        var st = skyStars[si];
        var sx = ((st.bx - t * st.driftSpeed) % 560 + 560) % 560 - 10;
        var sy = st.by + Math.sin(t * 1.1 + st.phase) * 5;
        var sa = 0.28 + 0.72 * (0.5 + 0.5 * Math.sin(t * st.twSpeed + st.phase));
        st.node.setAttribute("transform", "translate(" + f(sx) + " " + f(sy) + ")");
        st.node.setAttribute("opacity", f(sa));
      }

      // 10. SPARKLES FLOATING FROM BALLERINA'S WAND & PRINCESS'S TRUMPET
      for (var mi = 0; mi < magicNotes.length; mi++) {
        var mn = magicNotes[mi];
        var u = mn.life;
        var mx, my;
        if (mn.isWand) {
          mx = 114 - u * 52 + Math.sin(u * 5 + mn.phase) * 10;
          my = 582 + balLeap - u * 64;
        } else {
          mx = 276 + u * 64;
          my = 586 + pnBob - u * 48 + Math.sin(u * 6 + mn.phase) * 8;
        }
        var ma = Math.sin(u * Math.PI);
        mn.node.setAttribute("transform", "translate(" + f(mx) + " " + f(my) + ") scale(" + f(0.5 + ma * 0.7) + ")");
        mn.node.setAttribute("opacity", f(ma * 0.92));
      }
    }

    function tick(now) {
      var dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;

      if (!paused) {
        var step = dt * speed;
        simTime += step;
        for (var i = 0; i < magicNotes.length; i++) {
          magicNotes[i].life += step * magicNotes[i].speed;
          if (magicNotes[i].life >= 1) magicNotes[i].life -= 1;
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
      destroy: function () {
        stopBoil();
        if (rafId) {
          cancelAnimationFrame(rafId);
          rafId = null;
        }
        if (stage.parentNode) stage.parentNode.removeChild(stage);
      }
    };

    renderFrame(simTime);
    if (reduced || opts.autoplay === false) api.pause();
    else api.play();

    return api;
  }

  global.EtkinlikAnimasyon = { mount: mount, palette: P };
})(window);
