/* ==========================================================================
   @module 28-sesli-karakter.js
   @owns   Make-A-Wish Wrapped 2026 — Sesli Mesaj & Konuşan Karakter Sahnesi
           - Sıcak masal / risograf tasarım dilinde konuşan kız (veya erkek)
             çocuk karakteri + yanında süzülen Make-A-Wish yıldızı
           - Sese senkronize dudak hareketi (Desktop Web Audio AnalyserNode +
             iOS Safari %100 ses-garantili doğal konuşma ritmi)
           - Konuşma anında yayılan büyülü ses dalgaları, kalpler, yıldızlar
             ve müzik notaları (saf 2D canvas, sıfır SVG filtresi -> iOS 60fps!)
   ========================================================================== */
(function (global) {
  "use strict";

  var instanceCount = 0;

  function detectIOS() {
    var nav = global.navigator || {};
    return /iP(ad|hone|od)/.test(nav.userAgent || "") ||
      (nav.platform === "MacIntel" && (nav.maxTouchPoints || 0) > 1);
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

  function buildGirlSvg(id) {
    var ink = "#26183A";
    var skin = "#FFDCC8";
    var skinShade = "#F4BFA2";
    var hair = "#5A3324";
    var hairHi = "#834F3A";
    var hairDark = "#3E2016";
    var sweater = "#33BFA9";
    var sweaterDark = "#229684";
    var sweaterHi = "#73EBD6";
    var bow = "#FF6B8E";
    var bowDark = "#D6436A";
    var cheek = "#FF7896";
    var star = "#FFCF3F";
    var starHi = "#FFF4B8";
    var starInk = "#D97518";

    return (
      '<svg class="sk-svg" viewBox="0 0 540 960" preserveAspectRatio="xMidYMid meet" role="img" ' +
        'aria-label="Sesli mesajı okuyan sevimli kız karakter ve Make-A-Wish yıldızı">' +
        "<defs>" +
          '<radialGradient id="skAura-' + id + '" cx="0.5" cy="0.46" r="0.5">' +
            '<stop offset="0" stop-color="#FFE680" stop-opacity="0.42"/>' +
            '<stop offset="0.48" stop-color="#58D6F8" stop-opacity="0.18"/>' +
            '<stop offset="1" stop-color="#58D6F8" stop-opacity="0"/>' +
          "</radialGradient>" +
          '<radialGradient id="skStarFill-' + id + '" cx="0.42" cy="0.36" r="0.62">' +
            '<stop offset="0" stop-color="#FFF078"/>' +
            '<stop offset="0.65" stop-color="#FFCF3F"/>' +
            '<stop offset="1" stop-color="#F29E22"/>' +
          "</radialGradient>" +
          '<linearGradient id="skSweater-' + id + '" x1="0" y1="0" x2="1" y2="1">' +
            '<stop offset="0" stop-color="#48D4BD"/>' +
            '<stop offset="0.55" stop-color="' + sweater + '"/>' +
            '<stop offset="1" stop-color="' + sweaterDark + '"/>' +
          "</linearGradient>" +
          '<linearGradient id="skScarf-' + id + '" x1="0" y1="0" x2="1" y2="0">' +
            '<stop offset="0" stop-color="#FF7EA2"/>' +
            '<stop offset="1" stop-color="#FF5C7C"/>' +
          "</linearGradient>" +
        "</defs>" +

        // 1. Warm storybook halo behind the character
        '<circle class="sk-aura" cx="270" cy="462" r="245" fill="url(#skAura-' + id + ')"/>' +

        // 2. Pulsing voice-wave rings expanding outward while speaking!
        '<g class="sk-waves" transform="translate(270 436)" fill="none" stroke-linecap="round">' +
          '<circle class="sk-wave sk-wave-1" cx="0" cy="0" r="142" stroke="#FFE066" stroke-width="3.2" stroke-dasharray="14 14" opacity="0.24"/>' +
          '<circle class="sk-wave sk-wave-2" cx="0" cy="0" r="176" stroke="#66EED8" stroke-width="2.6" stroke-dasharray="10 18" opacity="0.18"/>' +
          '<circle class="sk-wave sk-wave-3" cx="0" cy="0" r="210" stroke="#FF8EB4" stroke-width="2.2" stroke-dasharray="8 20" opacity="0.12"/>' +
        "</g>" +

        // 3. Little Floating Make-A-Wish Companion Star listening happily on upper right!
        '<g class="sk-companion" transform="translate(428 292)">' +
          '<path d="' + starPath(0, 0, 44, 21, -8, 5) + '" fill="url(#skStarFill-' + id + ')" stroke="' + starInk + '" stroke-width="3.4" stroke-linejoin="round" paint-order="stroke"/>' +
          '<path d="M -10 -18 Q -4 -26 4 -18" fill="none" stroke="' + starHi + '" stroke-width="4" stroke-linecap="round" opacity="0.8"/>' +
          '<g class="sk-star-eyes">' +
            '<ellipse cx="-10" cy="-2" rx="3.4" ry="4.8" fill="#2A1B14"/>' +
            '<ellipse cx="10" cy="-2" rx="3.4" ry="4.8" fill="#2A1B14"/>' +
            '<circle cx="-8.8" cy="-3.8" r="1.3" fill="#FFFFFF"/>' +
            '<circle cx="11.2" cy="-3.8" r="1.3" fill="#FFFFFF"/>' +
          "</g>" +
          '<ellipse cx="-17" cy="6" rx="4.6" ry="2.8" fill="' + cheek + '" opacity="0.62"/>' +
          '<ellipse cx="17" cy="6" rx="4.6" ry="2.8" fill="' + cheek + '" opacity="0.62"/>' +
          '<path d="M -6 6 Q 0 13 6 6" fill="none" stroke="#C93B2B" stroke-width="2.5" stroke-linecap="round"/>' +
        "</g>" +

        // 4. Main Storybook Talking Girl Character (centered nicely above bottom HUD!)
        '<g class="sk-hero" transform="translate(270 506)">' +

          // Soft floating cloud/shadow cushion beneath torso
          '<ellipse cx="0" cy="242" rx="136" ry="22" fill="#040B24" opacity="0.42"/>' +

          // Flowing chestnut back hair waves framing shoulders
          '<g class="sk-hair-back">' +
            '<path d="M -118 -74 C -152 -20, -158 76, -124 134 C -96 154, -52 146, -34 114 ' +
              'L 34 114 C 52 146, 96 154, 124 134 C 158 76, 152 -20, 118 -74 ' +
              'C 96 -172, -96 -172, -118 -74 Z" fill="' + hairDark + '" stroke="' + ink + '" stroke-width="4.2" stroke-linejoin="round"/>' +
            '<path d="M -104 -68 C -132 -12, -134 66, -104 118 C -72 132, -40 120, -24 94 ' +
              'L 24 94 C 40 120, 72 132, 104 118 C 134 66, 132 -12, 104 -68 ' +
              'C 82 -156, -82 -156, -104 -68 Z" fill="' + hair + '"/>' +
            // Soft hair highlight curls
            '<path d="M -114 26 Q -124 68 -102 100 M 114 26 Q 124 68 102 100" fill="none" stroke="' + hairHi + '" stroke-width="5.5" stroke-linecap="round" opacity="0.58"/>' +
          "</g>" +

          // Cozy Make-A-Wish Teal Storybook Sweater & Shoulders
          '<g class="sk-body">' +
            '<path d="M -98 118 C -114 152, -120 206, -114 236 Q 0 258 114 236 C 120 206, 114 152, 98 118 ' +
              'C 72 82, 34 74, 0 74 C -34 74, -72 82, -98 118 Z" fill="url(#skSweater-' + id + ')" stroke="' + ink + '" stroke-width="4.2" stroke-linejoin="round"/>' +
            // Sweater risograph highlight & soft collar folds
            '<path d="M -78 134 Q -88 182 -82 222" fill="none" stroke="' + sweaterHi + '" stroke-width="6.5" stroke-linecap="round" opacity="0.52"/>' +
            '<path d="M 78 134 Q 88 182 82 222" fill="none" stroke="' + sweaterDark + '" stroke-width="7" stroke-linecap="round" opacity="0.38"/>' +
            // Cute Golden Make-A-Wish Star Patch on Sweater Chest!
            '<path d="' + starPath(0, 166, 26, 12, 0, 5) + '" fill="' + star + '" stroke="' + starInk + '" stroke-width="2.6" stroke-linejoin="round"/>' +
            '<path d="' + starPath(0, 166, 11, 5, 0, 5) + '" fill="' + starHi + '" opacity="0.72"/>' +

            // Cozy Pink-Coral Ribbed Scarf Collar
            '<path d="M -52 78 Q 0 112 52 78 C 58 92, 54 108, 42 114 Q 0 132 -42 114 C -54 108, -58 92, -52 78 Z" ' +
              'fill="url(#skScarf-' + id + ')" stroke="' + ink + '" stroke-width="3.6" stroke-linejoin="round"/>' +
            '<path d="M -32 98 Q 0 114 32 98" fill="none" stroke="#FFC0D2" stroke-width="3.2" stroke-linecap="round" opacity="0.75"/>' +

            // Left warm resting arm
            '<path d="M -94 128 C -126 160, -130 202, -104 226 C -86 238, -68 222, -74 198 C -78 176, -74 152, -68 136 Z" ' +
              'fill="' + sweater + '" stroke="' + ink + '" stroke-width="3.8" stroke-linejoin="round"/>' +

            // Right expressive speaking hand (waves & gestures joyfully while talking!)
            '<g class="sk-hand-r" transform="translate(86 146)">' +
              '<path d="M -12 -14 C 22 4, 48 16, 60 -16 C 68 -36, 46 -44, 34 -26 C 24 -12, 10 -6, -8 -20 Z" ' +
                'fill="' + sweater + '" stroke="' + ink + '" stroke-width="3.8" stroke-linejoin="round"/>' +
              // Cute warm expressive open hand holding a tiny sparkling golden wand/star!
              '<g transform="translate(52 -32) rotate(12)">' +
                '<ellipse cx="0" cy="0" rx="16" ry="15" fill="' + skin + '" stroke="' + ink + '" stroke-width="3.2"/>' +
                '<ellipse cx="-14" cy="-2" rx="6" ry="8" transform="rotate(-24 -14 -2)" fill="' + skin + '" stroke="' + ink + '" stroke-width="2.6"/>' +
                '<path d="' + starPath(12, -22, 12, 5.2, 10, 5) + '" fill="' + star + '" stroke="' + starInk + '" stroke-width="1.8" stroke-linejoin="round"/>' +
              "</g>" +
            "</g>" +
          "</g>" +

          // Neck
          '<path d="M -20 46 L 20 46 L 22 88 Q 0 98 -22 88 Z" fill="' + skinShade + '" stroke="' + ink + '" stroke-width="3.4"/>' +

          // --- EXPRESSIVE ANIMATED HEAD (nods & tilts gently with voice!) ---
          '<g class="sk-head" transform="translate(0 -44)">' +

            // Cute ears + tiny golden star stud earrings!
            '<circle cx="-88" cy="10" r="18" fill="' + skin + '" stroke="' + ink + '" stroke-width="3.6"/>' +
            '<path d="M -92 6 Q -84 10 -89 16" fill="none" stroke="' + skinShade + '" stroke-width="3" stroke-linecap="round"/>' +
            '<circle cx="-88" cy="22" r="4.5" fill="' + star + '" stroke="' + starInk + '" stroke-width="1.6"/>' +

            '<circle cx="88" cy="10" r="18" fill="' + skin + '" stroke="' + ink + '" stroke-width="3.6"/>' +
            '<path d="M 92 6 Q 84 10 89 16" fill="none" stroke="' + skinShade + '" stroke-width="3" stroke-linecap="round"/>' +
            '<circle cx="88" cy="22" r="4.5" fill="' + star + '" stroke="' + starInk + '" stroke-width="1.6"/>' +

            // Warm round storybook face
            '<ellipse cx="0" cy="4" rx="88" ry="94" fill="' + skin + '" stroke="' + ink + '" stroke-width="4.2"/>' +
            // Soft forehead highlight
            '<path d="M -38 -56 Q 0 -68 38 -56" fill="none" stroke="#FFF4EB" stroke-width="7" stroke-linecap="round" opacity="0.65"/>' +

            // Rosy storybook cheeks
            '<ellipse cx="-52" cy="26" rx="18" ry="11" fill="' + cheek + '" opacity="0.52"/>' +
            '<ellipse cx="52" cy="26" rx="18" ry="11" fill="' + cheek + '" opacity="0.52"/>' +
            // Cute warm button nose
            '<path d="M -4 14 Q 0 21 5 14" fill="none" stroke="#D98B6C" stroke-width="3.2" stroke-linecap="round"/>' +

            // Expressive eyebrows (lift slightly when voice rises!)
            '<g class="sk-brows">' +
              '<path d="M -52 -24 Q -36 -34 -20 -24" fill="none" stroke="' + hairDark + '" stroke-width="4.2" stroke-linecap="round"/>' +
              '<path d="M 20 -24 Q 36 -34 52 -24" fill="none" stroke="' + hairDark + '" stroke-width="4.2" stroke-linecap="round"/>' +
            "</g>" +

            // Big warm sparkling storybook eyes (blinking!)
            '<g class="sk-eyes">' +
              '<ellipse cx="-36" cy="-2" rx="11.5" ry="14.5" fill="#2A1B14"/>' +
              '<ellipse cx="36" cy="-2" rx="11.5" ry="14.5" fill="#2A1B14"/>' +
              // Cute curved eyelashes
              '<path d="M -48 -10 Q -52 -16 -56 -14 M 48 -10 Q 52 -16 56 -14" fill="none" stroke="#2A1B14" stroke-width="3" stroke-linecap="round"/>' +
              // Glossy twin catchlights
              '<circle cx="-31.5" cy="-7.5" r="4.4" fill="#FFFFFF"/>' +
              '<circle cx="40.5" cy="-7.5" r="4.4" fill="#FFFFFF"/>' +
              '<circle cx="-39.5" cy="4.5" r="2.1" fill="#FFFFFF" opacity="0.84"/>' +
              '<circle cx="32.5" cy="4.5" r="2.1" fill="#FFFFFF" opacity="0.84"/>' +
            "</g>" +

            // --- REAL-TIME LIP-SYNC MOUTH RIG ---
            '<g transform="translate(0 44)">' +
              // Idle sweet closed smile (visible when mouthOpen is near 0!)
              '<path class="sk-mouth-idle" d="M -22 -2 Q 0 16 22 -2" fill="none" stroke="#B82B36" stroke-width="4.2" stroke-linecap="round"/>' +
              // Active speaking mouth (scales smoothly with voice amplitude!)
              '<g class="sk-mouth-open" transform="scale(1 0.05)" opacity="0">' +
                '<path d="M -24 -6 Q 0 -10 24 -6 C 24 18, 13 28, 0 28 C -13 28, -24 18, -24 -6 Z" fill="#C42838" stroke="' + ink + '" stroke-width="3" stroke-linejoin="round"/>' +
                // Upper white teeth shine
                '<path d="M -16 -5 Q 0 -2 16 -5 L 14 2 Q 0 4 -14 2 Z" fill="#FFFFFF"/>' +
                // Soft coral tongue inside open mouth
                '<ellipse cx="0" cy="18" rx="12" ry="7.5" fill="#FF8C9A"/>' +
              "</g>" +
            "</g>" +

            // Soft parted chestnut bangs framing forehead
            '<path d="M -92 -12 C -94 -84, -42 -118, 8 -114 C 56 -112, 96 -78, 92 -10 ' +
              'C 76 -46, 48 -64, 16 -72 C 8 -46, -18 -34, -46 -40 C -66 -44, -80 -28, -92 -12 Z" ' +
              'fill="' + hair + '" stroke="' + ink + '" stroke-width="4" stroke-linejoin="round"/>' +
            '<path d="M -62 -76 Q -18 -96 28 -86" fill="none" stroke="' + hairHi + '" stroke-width="6.5" stroke-linecap="round" opacity="0.65"/>' +

            // Adorable Coral-Pink Ribbon Bow + Golden Star Hairpin on Top-Left!
            '<g transform="translate(-52 -96) rotate(-22)">' +
              '<path d="M -4 0 C -26 -24, -44 -4, -34 14 C -24 26, -8 14, -2 4 Z" fill="' + bow + '" stroke="' + ink + '" stroke-width="3.2" stroke-linejoin="round"/>' +
              '<path d="M 4 0 C 26 -24, 44 -4, 34 14 C 24 26, 8 14, 2 4 Z" fill="' + bow + '" stroke="' + ink + '" stroke-width="3.2" stroke-linejoin="round"/>' +
              '<path d="M -24 4 Q -14 6 -6 2 M 24 4 Q 14 6 6 2" fill="none" stroke="' + bowDark + '" stroke-width="2.4" stroke-linecap="round"/>' +
              '<circle cx="0" cy="2" r="9.5" fill="' + star + '" stroke="' + starInk + '" stroke-width="2.4"/>' +
              '<path d="' + starPath(0, 2, 6, 2.7, 0, 5) + '" fill="' + starHi + '"/>' +
            "</g>" +
          "</g>" +
        "</g>" +
      "</svg>"
    );
  }

  function buildBoySvg(id) {
    var ink = "#22183A";
    var skin = "#FFDCC8";
    var skinShade = "#F4BFA2";
    var hair = "#4A2C1D";
    var hairHi = "#734832";
    var hairDark = "#301B11";
    var hoodie = "#2E86E8";
    var hoodieDark = "#1C5EB5";
    var hoodieHi = "#75BCFF";
    var collar = "#FF9E2C";
    var collarDark = "#D97518";
    var cheek = "#FF7896";
    var star = "#FFCF3F";
    var starHi = "#FFF4B8";
    var starInk = "#D97518";

    return (
      '<svg class="sk-svg" viewBox="0 0 540 960" preserveAspectRatio="xMidYMid meet" role="img" ' +
        'aria-label="Sesli mesajı okuyan sevimli erkek karakter ve Make-A-Wish yıldızı">' +
        "<defs>" +
          '<radialGradient id="skAura-' + id + '" cx="0.5" cy="0.46" r="0.5">' +
            '<stop offset="0" stop-color="#FFE680" stop-opacity="0.42"/>' +
            '<stop offset="0.48" stop-color="#58D6F8" stop-opacity="0.18"/>' +
            '<stop offset="1" stop-color="#58D6F8" stop-opacity="0"/>' +
          "</radialGradient>" +
          '<radialGradient id="skStarFill-' + id + '" cx="0.42" cy="0.36" r="0.62">' +
            '<stop offset="0" stop-color="#FFF078"/>' +
            '<stop offset="0.65" stop-color="#FFCF3F"/>' +
            '<stop offset="1" stop-color="#F29E22"/>' +
          "</radialGradient>" +
          '<linearGradient id="skHoodie-' + id + '" x1="0" y1="0" x2="1" y2="1">' +
            '<stop offset="0" stop-color="#4AA0FF"/>' +
            '<stop offset="0.55" stop-color="' + hoodie + '"/>' +
            '<stop offset="1" stop-color="' + hoodieDark + '"/>' +
          "</linearGradient>" +
          '<linearGradient id="skCollar-' + id + '" x1="0" y1="0" x2="1" y2="0">' +
            '<stop offset="0" stop-color="#FFB84D"/>' +
            '<stop offset="1" stop-color="' + collar + '"/>' +
          "</linearGradient>" +
        "</defs>" +

        // 1. Warm storybook halo behind the character
        '<circle class="sk-aura" cx="270" cy="462" r="245" fill="url(#skAura-' + id + ')"/>' +

        // 2. Pulsing voice-wave rings expanding outward while speaking!
        '<g class="sk-waves" transform="translate(270 436)" fill="none" stroke-linecap="round">' +
          '<circle class="sk-wave sk-wave-1" cx="0" cy="0" r="142" stroke="#FFE066" stroke-width="3.2" stroke-dasharray="14 14" opacity="0.24"/>' +
          '<circle class="sk-wave sk-wave-2" cx="0" cy="0" r="176" stroke="#66EED8" stroke-width="2.6" stroke-dasharray="10 18" opacity="0.18"/>' +
          '<circle class="sk-wave sk-wave-3" cx="0" cy="0" r="210" stroke="#78C2FF" stroke-width="2.2" stroke-dasharray="8 20" opacity="0.14"/>' +
        "</g>" +

        // 3. Little Floating Make-A-Wish Companion Star listening happily on upper right!
        '<g class="sk-companion" transform="translate(428 292)">' +
          '<path d="' + starPath(0, 0, 44, 21, -8, 5) + '" fill="url(#skStarFill-' + id + ')" stroke="' + starInk + '" stroke-width="3.4" stroke-linejoin="round" paint-order="stroke"/>' +
          '<path d="M -10 -18 Q -4 -26 4 -18" fill="none" stroke="' + starHi + '" stroke-width="4" stroke-linecap="round" opacity="0.8"/>' +
          '<g class="sk-star-eyes">' +
            '<ellipse cx="-10" cy="-2" rx="3.4" ry="4.8" fill="#2A1B14"/>' +
            '<ellipse cx="10" cy="-2" rx="3.4" ry="4.8" fill="#2A1B14"/>' +
            '<circle cx="-8.8" cy="-3.8" r="1.3" fill="#FFFFFF"/>' +
            '<circle cx="11.2" cy="-3.8" r="1.3" fill="#FFFFFF"/>' +
          "</g>" +
          '<ellipse cx="-17" cy="6" rx="4.6" ry="2.8" fill="' + cheek + '" opacity="0.62"/>' +
          '<ellipse cx="17" cy="6" rx="4.6" ry="2.8" fill="' + cheek + '" opacity="0.62"/>' +
          '<path d="M -6 6 Q 0 13 6 6" fill="none" stroke="#C93B2B" stroke-width="2.5" stroke-linecap="round"/>' +
        "</g>" +

        // 4. Main Storybook Talking Boy Character (centered nicely above bottom HUD!)
        '<g class="sk-hero" transform="translate(270 506)">' +

          // Soft shadow cushion beneath torso
          '<ellipse cx="0" cy="242" rx="136" ry="22" fill="#040B24" opacity="0.42"/>' +

          // Cozy Make-A-Wish Royal-Blue Hoodie & Shoulders
          '<g class="sk-body">' +
            '<path d="M -102 118 C -118 152, -124 206, -118 236 Q 0 258 118 236 C 124 206, 118 152, 102 118 ' +
              'C 74 82, 34 74, 0 74 C -34 74, -74 82, -102 118 Z" fill="url(#skHoodie-' + id + ')" stroke="' + ink + '" stroke-width="4.2" stroke-linejoin="round"/>' +
            // Hoodie risograph highlight & soft shading
            '<path d="M -82 134 Q -92 182 -86 222" fill="none" stroke="' + hoodieHi + '" stroke-width="6.5" stroke-linecap="round" opacity="0.52"/>' +
            '<path d="M 82 134 Q 92 182 86 222" fill="none" stroke="' + hoodieDark + '" stroke-width="7" stroke-linecap="round" opacity="0.38"/>' +
            // Golden Make-A-Wish Star Patch on Hoodie Chest!
            '<path d="' + starPath(0, 170, 26, 12, 0, 5) + '" fill="' + star + '" stroke="' + starInk + '" stroke-width="2.6" stroke-linejoin="round"/>' +
            '<path d="' + starPath(0, 170, 11, 5, 0, 5) + '" fill="' + starHi + '" opacity="0.72"/>' +

            // Warm Amber-Gold Hoodie Neck Collar & Playful Drawstrings
            '<path d="M -56 78 Q 0 114 56 78 C 64 94, 58 112, 44 118 Q 0 136 -44 118 C -58 112, -64 94, -56 78 Z" ' +
              'fill="url(#skCollar-' + id + ')" stroke="' + ink + '" stroke-width="3.6" stroke-linejoin="round"/>' +
            '<path d="M -22 118 L -26 148 M 22 118 L 26 148" stroke="#FFF4D0" stroke-width="4" stroke-linecap="round"/>' +
            '<circle cx="-26" cy="150" r="4" fill="' + collarDark + '" stroke="' + ink + '" stroke-width="1.8"/>' +
            '<circle cx="26" cy="150" r="4" fill="' + collarDark + '" stroke="' + ink + '" stroke-width="1.8"/>' +

            // Left warm resting arm
            '<path d="M -98 128 C -130 160, -134 202, -108 226 C -90 238, -72 222, -78 198 C -82 176, -78 152, -72 136 Z" ' +
              'fill="' + hoodie + '" stroke="' + ink + '" stroke-width="3.8" stroke-linejoin="round"/>' +

            // Right expressive speaking hand (waves joyfully while talking!)
            '<g class="sk-hand-r" transform="translate(86 146)">' +
              '<path d="M -12 -14 C 22 4, 48 16, 60 -16 C 68 -36, 46 -44, 34 -26 C 24 -12, 10 -6, -8 -20 Z" ' +
                'fill="' + hoodie + '" stroke="' + ink + '" stroke-width="3.8" stroke-linejoin="round"/>' +
              '<g transform="translate(52 -32) rotate(12)">' +
                '<ellipse cx="0" cy="0" rx="16" ry="15" fill="' + skin + '" stroke="' + ink + '" stroke-width="3.2"/>' +
                '<ellipse cx="-14" cy="-2" rx="6" ry="8" transform="rotate(-24 -14 -2)" fill="' + skin + '" stroke="' + ink + '" stroke-width="2.6"/>' +
                '<path d="' + starPath(12, -22, 12, 5.2, 10, 5) + '" fill="' + star + '" stroke="' + starInk + '" stroke-width="1.8" stroke-linejoin="round"/>' +
              "</g>" +
            "</g>" +
          "</g>" +

          // Neck
          '<path d="M -21 46 L 21 46 L 23 88 Q 0 98 -23 88 Z" fill="' + skinShade + '" stroke="' + ink + '" stroke-width="3.4"/>' +

          // --- EXPRESSIVE ANIMATED HEAD (nods & tilts gently with voice!) ---
          '<g class="sk-head" transform="translate(0 -44)">' +

            // Cute ears
            '<circle cx="-88" cy="10" r="18" fill="' + skin + '" stroke="' + ink + '" stroke-width="3.6"/>' +
            '<path d="M -92 6 Q -84 10 -89 16" fill="none" stroke="' + skinShade + '" stroke-width="3" stroke-linecap="round"/>' +
            '<circle cx="88" cy="10" r="18" fill="' + skin + '" stroke="' + ink + '" stroke-width="3.6"/>' +
            '<path d="M 92 6 Q 84 10 89 16" fill="none" stroke="' + skinShade + '" stroke-width="3" stroke-linecap="round"/>' +

            // Warm round storybook face
            '<ellipse cx="0" cy="4" rx="88" ry="94" fill="' + skin + '" stroke="' + ink + '" stroke-width="4.2"/>' +
            '<path d="M -38 -56 Q 0 -68 38 -56" fill="none" stroke="#FFF4EB" stroke-width="7" stroke-linecap="round" opacity="0.65"/>' +

            // Rosy cheeks + cute nose
            '<ellipse cx="-52" cy="26" rx="17" ry="10.5" fill="' + cheek + '" opacity="0.48"/>' +
            '<ellipse cx="52" cy="26" rx="17" ry="10.5" fill="' + cheek + '" opacity="0.48"/>' +
            '<path d="M -4 14 Q 0 21 5 14" fill="none" stroke="#D98B6C" stroke-width="3.2" stroke-linecap="round"/>' +

            // Expressive slightly fuller boy eyebrows
            '<g class="sk-brows">' +
              '<path d="M -54 -25 Q -36 -34 -18 -25" fill="none" stroke="' + hairDark + '" stroke-width="5.2" stroke-linecap="round"/>' +
              '<path d="M 18 -25 Q 36 -34 54 -25" fill="none" stroke="' + hairDark + '" stroke-width="5.2" stroke-linecap="round"/>' +
            "</g>" +

            // Big warm sparkling storybook eyes (blinking!)
            '<g class="sk-eyes">' +
              '<ellipse cx="-36" cy="-2" rx="11.5" ry="14" fill="#2A1B14"/>' +
              '<ellipse cx="36" cy="-2" rx="11.5" ry="14" fill="#2A1B14"/>' +
              '<circle cx="-31.5" cy="-7.2" r="4.3" fill="#FFFFFF"/>' +
              '<circle cx="40.5" cy="-7.2" r="4.3" fill="#FFFFFF"/>' +
              '<circle cx="-39.5" cy="4.2" r="2.0" fill="#FFFFFF" opacity="0.84"/>' +
              '<circle cx="32.5" cy="4.2" r="2.0" fill="#FFFFFF" opacity="0.84"/>' +
            "</g>" +

            // --- REAL-TIME LIP-SYNC MOUTH RIG ---
            '<g transform="translate(0 44)">' +
              '<path class="sk-mouth-idle" d="M -22 -2 Q 0 16 22 -2" fill="none" stroke="#B82B36" stroke-width="4.2" stroke-linecap="round"/>' +
              '<g class="sk-mouth-open" transform="scale(1 0.05)" opacity="0">' +
                '<path d="M -24 -6 Q 0 -10 24 -6 C 24 18, 13 28, 0 28 C -13 28, -24 18, -24 -6 Z" fill="#C42838" stroke="' + ink + '" stroke-width="3" stroke-linejoin="round"/>' +
                '<path d="M -16 -5 Q 0 -2 16 -5 L 14 2 Q 0 4 -14 2 Z" fill="#FFFFFF"/>' +
                '<ellipse cx="0" cy="18" rx="12" ry="7.5" fill="#FF8C9A"/>' +
              "</g>" +
            "</g>" +

            // Playful Tousled Short Boy Hair with Fluffy Top Quiff Tufts!
            '<path d="M -92 -4 C -98 -56, -72 -102, -28 -116 C -14 -132, 16 -130, 32 -114 ' +
              'C 62 -116, 98 -82, 92 -4 C 82 -26, 76 -42, 62 -52 ' +
              'C 42 -62, 16 -64, -4 -48 C -24 -60, -52 -58, -72 -44 C -82 -34, -86 -20, -92 -4 Z" ' +
              'fill="' + hair + '" stroke="' + ink + '" stroke-width="4.2" stroke-linejoin="round"/>' +
            // Energetic hair quiff highlight waves
            '<path d="M -56 -82 Q -12 -104 36 -86 M -26 -104 Q 4 -116 26 -102" fill="none" stroke="' + hairHi + '" stroke-width="6" stroke-linecap="round" opacity="0.65"/>' +
          "</g>" +
        "</g>" +
      "</svg>"
    );
  }

  function mount(container, options) {
    if (!container) return null;
    var opts = options || {};
    var id = ++instanceCount;
    var isIOS = detectIOS();
    var reduced = Boolean(global.matchMedia && global.matchMedia("(prefers-reduced-motion: reduce)").matches);
    var soundBtn = opts.soundBtn || null;
    var onEndedCb = typeof opts.onEnded === "function" ? opts.onEnded : null;

    var audioFile = String(opts.src || "").trim();
    var src = /^(https?:|\/|\.\.)/.test(audioFile) ? audioFile : ("../assets/videos/" + encodeURIComponent(audioFile));

    var charType = String(opts.character || "girl").toLowerCase();
    var charSvg = charType === "boy" ? buildBoySvg(id) : buildGirlSvg(id);

    var stage = document.createElement("div");
    stage.className = "sk-stage";
    stage.innerHTML =
      '<canvas class="sk-canvas" aria-hidden="true"></canvas>' +
      '<div class="sk-halftone" aria-hidden="true"></div>' +
      charSvg +
      '<div class="sk-hud">' +
        '<div class="sk-eq" aria-hidden="true">' +
          '<span class="sk-eq-bar"></span>' +
          '<span class="sk-eq-bar"></span>' +
          '<span class="sk-eq-bar"></span>' +
          '<span class="sk-eq-bar"></span>' +
          '<span class="sk-eq-bar"></span>' +
          '<span class="sk-eq-bar"></span>' +
          '<span class="sk-eq-bar"></span>' +
        "</div>" +
      "</div>" +
      '<audio class="sk-audio" preload="auto" playsinline></audio>';

    container.appendChild(stage);

    var canvas = stage.querySelector(".sk-canvas");
    var ctx = canvas.getContext("2d");
    var audio = stage.querySelector(".sk-audio");
    var heroEl = stage.querySelector(".sk-hero");
    var headEl = stage.querySelector(".sk-head");
    var browsEl = stage.querySelector(".sk-brows");
    var handREl = stage.querySelector(".sk-hand-r");
    var companionEl = stage.querySelector(".sk-companion");
    var mouthIdleEl = stage.querySelector(".sk-mouth-idle");
    var mouthOpenEl = stage.querySelector(".sk-mouth-open");
    var wave1 = stage.querySelector(".sk-wave-1");
    var wave2 = stage.querySelector(".sk-wave-2");
    var wave3 = stage.querySelector(".sk-wave-3");
    var eqBars = Array.prototype.slice.call(stage.querySelectorAll(".sk-eq-bar"));

    var dpr = Math.min(global.devicePixelRatio || 1, isIOS ? 1.5 : 2);
    var w = 420, h = 746;

    function resize() {
      var r = stage.getBoundingClientRect ? stage.getBoundingClientRect() : null;
      w = Math.max(240, (r && r.width) || 420);
      h = Math.max(400, (r && r.height) || 746);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resize();

    // Background twinkling stars + floating hearts/stars/notes emitted while speaking!
    var bgStars = [];
    var bgCount = isIOS ? 28 : 48;
    for (var i = 0; i < bgCount; i++) {
      bgStars.push({
        x: Math.random(),
        y: Math.random(),
        r: 0.9 + Math.random() * 2.0,
        gold: Math.random() > 0.35,
        ph: Math.random() * Math.PI * 2,
        sp: 1.1 + Math.random() * 2.1
      });
    }

    var floaters = [];
    var FLOAT_COLORS = ["#FFE055", "#FF7EA8", "#66EED8", "#FFB24C", "#A898FF", "#FFF6C8"];
    var FLOAT_KINDS = ["heart", "star5", "note", "heart", "star5"];

    function spawnFloater(energy) {
      if (floaters.length >= (isIOS ? 22 : 38)) return;
      var side = Math.random() > 0.5 ? 1 : -1;
      var kind = FLOAT_KINDS[Math.floor(Math.random() * FLOAT_KINDS.length)];
      floaters.push({
        kind: kind,
        col: FLOAT_COLORS[Math.floor(Math.random() * FLOAT_COLORS.length)],
        x: w * (0.5 + side * (0.14 + Math.random() * 0.24)),
        y: h * (0.48 + (Math.random() - 0.5) * 0.14),
        vx: side * (16 + Math.random() * 26),
        vy: -(52 + Math.random() * 64 + energy * 45),
        size: 6.5 + Math.random() * 6.5,
        rot: (Math.random() - 0.5) * 0.5,
        vrot: (Math.random() - 0.5) * 1.8,
        age: 0,
        life: 1.55 + Math.random() * 0.85
      });
    }

    function drawFloater(p, alpha) {
      if (alpha <= 0.01) return;
      var s = p.size;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.col;
      ctx.strokeStyle = p.col;
      if (p.kind === "heart") {
        ctx.beginPath();
        ctx.moveTo(0, -s * 0.25);
        ctx.bezierCurveTo(-s * 0.55, -s * 0.88, -s * 1.15, -s * 0.05, 0, s * 0.82);
        ctx.bezierCurveTo(s * 1.15, -s * 0.05, s * 0.55, -s * 0.88, 0, -s * 0.25);
        ctx.closePath();
        ctx.fill();
      } else if (p.kind === "star5") {
        ctx.beginPath();
        for (var k = 0; k < 10; k++) {
          var a = -Math.PI / 2 + (k * Math.PI) / 5;
          var rad = k % 2 === 0 ? s : s * 0.46;
          if (k === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
          else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
        }
        ctx.closePath();
        ctx.fill();
      } else {
        // Cute musical eighth-note
        ctx.lineWidth = 2.2;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.ellipse(-s * 0.22, s * 0.35, s * 0.34, s * 0.25, -0.35, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(s * 0.08, s * 0.28);
        ctx.lineTo(s * 0.08, -s * 0.72);
        ctx.quadraticCurveTo(s * 0.65, -s * 0.58, s * 0.56, -s * 0.14);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Optional Desktop Web Audio AnalyserNode for true live amplitude lip-sync
    // (NEVER attached on iOS Safari to avoid WebKit silent-element bug!)
    var audioCtx = null;
    var analyser = null;
    var timeData = null;

    function tryAttachAnalyser() {
      if (isIOS || analyser) return;
      try {
        var AudioCtx = global.AudioContext || global.webkitAudioContext;
        if (!AudioCtx) return;
        audioCtx = new AudioCtx();
        if (audioCtx.state === "suspended") {
          audioCtx.resume().catch(function () {});
        }
        if (audioCtx.state !== "running") return;
        var source = audioCtx.createMediaElementSource(audio);
        analyser = audioCtx.createAnalyser();
        analyser.fftSize = 256;
        analyser.smoothingTimeConstant = 0.65;
        source.connect(analyser);
        analyser.connect(audioCtx.destination);
        timeData = new Uint8Array(analyser.fftSize);
      } catch (_) {
        analyser = null;
      }
    }

    function readLiveAmplitude(t) {
      if (audio.paused || audio.ended || audio.muted) return 0;
      if (analyser && timeData) {
        try {
          analyser.getByteTimeDomainData(timeData);
          var sum = 0;
          for (var i = 0; i < timeData.length; i++) {
            var v = (timeData[i] - 128) / 128;
            sum += v * v;
          }
          var rms = Math.sqrt(sum / timeData.length);
          // Boost voice RMS into natural [0..1] mouth opening
          return Math.max(0, Math.min(1, (rms - 0.015) * 6.5));
        } catch (_) {}
      }
      // Natural multi-harmonic speech cadence fallback (syllables + brief breath pauses!)
      var ct = audio.currentTime || t;
      var phrase = 0.5 + 0.5 * Math.sin(ct * 1.45 + 0.4);
      if (phrase < 0.13) return 0.04; // brief natural breath pause between phrases
      var syl = Math.abs(Math.sin(ct * 9.8)) * 0.58 +
        Math.abs(Math.sin(ct * 15.6 + 1.1)) * 0.28 +
        Math.abs(Math.sin(ct * 5.2 + 2.3)) * 0.14;
      return Math.max(0.08, Math.min(1, syl * (0.55 + phrase * 0.55)));
    }

    var destroyed = false;
    var userPaused = false;
    var needsGesture = false;

    function updateSoundUI() {
      var showPrompt = needsGesture || audio.muted;
      if (soundBtn) {
        soundBtn.classList.remove("is-hidden");
        if (showPrompt) {
          soundBtn.classList.add("is-muted");
          soundBtn.textContent = "🔇 Sesi Aç";
        } else {
          soundBtn.classList.remove("is-muted");
          soundBtn.textContent = "🔊";
        }
      }
    }

    function startAudioUnmuted() {
      needsGesture = false;
      audio.muted = false;
      updateSoundUI();
      var p = audio.play();
      if (p && typeof p.then === "function") {
        p.then(function () {
          if (!destroyed) {
            tryAttachAnalyser();
            updateSoundUI();
          }
        }).catch(function () {
          if (destroyed) return;
          needsGesture = true;
          updateSoundUI();
        });
      }
    }

    function onSoundBtnClick(e) {
      e.stopPropagation();
      if (needsGesture || audio.paused) {
        startAudioUnmuted();
      } else {
        audio.muted = !audio.muted;
        updateSoundUI();
      }
    }

    function onEnded() {
      if (!destroyed && onEndedCb) {
        onEndedCb();
      }
    }

    if (soundBtn) soundBtn.addEventListener("click", onSoundBtnClick);
    audio.addEventListener("ended", onEnded);

    audio.src = src;
    audio.muted = false;
    startAudioUnmuted();

    var rafId = null;
    var simTime = 0;
    var lastTs = performance.now();
    var smoothMouth = 0;
    var emitAcc = 0;

    function render(now) {
      if (destroyed) return;
      var dt = Math.min(0.05, Math.max(0, (now - lastTs) / 1000));
      lastTs = now;

      if (!userPaused) {
        simTime += dt;
      }

      var targetAmp = userPaused ? 0 : readLiveAmplitude(simTime);
      var lerpRate = targetAmp > smoothMouth ? 18 : 12;
      smoothMouth += (targetAmp - smoothMouth) * Math.min(1, dt * lerpRate);

      // 1. Update Lip-Sync Mouth (idle sweet smile <-> expressive open mouth)
      if (!reduced) {
        var isSpeaking = smoothMouth > 0.08;
        if (mouthIdleEl) {
          mouthIdleEl.setAttribute("opacity", isSpeaking ? "0" : "1");
        }
        if (mouthOpenEl) {
          var sy = 0.14 + smoothMouth * 0.94;
          var sx = 0.92 + smoothMouth * 0.16;
          mouthOpenEl.setAttribute("opacity", isSpeaking ? "1" : "0");
          mouthOpenEl.setAttribute("transform", "scale(" + f(sx) + " " + f(sy) + ")");
        }

        // 2. Expressive Head Nod, Brow Lift, Hand Gesture & Companion Star Bob!
        var headTilt = Math.sin(simTime * 2.4) * (1.8 + smoothMouth * 3.8);
        var headBob = Math.sin(simTime * 4.8) * (1.5 + smoothMouth * 3.2);
        if (headEl) {
          headEl.setAttribute("transform", "translate(0 " + f(-44 + headBob) + ") rotate(" + f(headTilt) + ")");
        }
        if (browsEl) {
          browsEl.setAttribute("transform", "translate(0 " + f(-smoothMouth * 4.2) + ")");
        }
        if (handREl) {
          var handRot = Math.sin(simTime * 3.6) * (3 + smoothMouth * 9.5);
          handREl.setAttribute("transform", "translate(86 " + f(146 - smoothMouth * 5) + ") rotate(" + f(handRot) + ")");
        }
        if (heroEl) {
          heroEl.setAttribute("transform", "translate(270 " + f(506 + Math.sin(simTime * 1.7) * 5) + ")");
        }
        if (companionEl) {
          var cy = 292 + Math.sin(simTime * 2.5 + 0.6) * 10;
          var cr = Math.sin(simTime * 2.1) * 7 + smoothMouth * 5;
          companionEl.setAttribute("transform", "translate(428 " + f(cy) + ") rotate(" + f(cr) + ")");
        }

        // 3. Expanding Sound Wave Rings reactive to voice energy
        var wScale1 = 0.96 + smoothMouth * 0.14 + Math.sin(simTime * 3.2) * 0.025;
        var wScale2 = 0.96 + smoothMouth * 0.2 + Math.cos(simTime * 2.6) * 0.03;
        var wScale3 = 0.96 + smoothMouth * 0.26 + Math.sin(simTime * 2.0) * 0.035;
        if (wave1) {
          wave1.setAttribute("transform", "scale(" + f(wScale1) + ")");
          wave1.setAttribute("opacity", f(0.16 + smoothMouth * 0.48));
        }
        if (wave2) {
          wave2.setAttribute("transform", "scale(" + f(wScale2) + ")");
          wave2.setAttribute("opacity", f(0.1 + smoothMouth * 0.36));
        }
        if (wave3) {
          wave3.setAttribute("transform", "scale(" + f(wScale3) + ")");
          wave3.setAttribute("opacity", f(0.06 + smoothMouth * 0.28));
        }

        // 4. Bottom Equalizer Bars (compositor scaleY only!)
        for (var b = 0; b < eqBars.length; b++) {
          var distCenter = 1 - Math.abs(b - 3) * 0.16;
          var wave = 0.5 + 0.5 * Math.sin(simTime * (8.5 + b * 1.4) + b * 0.9);
          var barScale = 0.2 + smoothMouth * distCenter * (0.42 + wave * 0.58);
          eqBars[b].style.transform = "scaleY(" + Math.min(1, barScale).toFixed(2) + ")";
        }

        // 5. Emit floating hearts, stars & notes while speaking!
        if (!userPaused && smoothMouth > 0.14) {
          emitAcc += dt * (0.7 + smoothMouth * 1.6);
          var emitInterval = isIOS ? 0.42 : 0.26;
          while (emitAcc >= emitInterval) {
            emitAcc -= emitInterval;
            spawnFloater(smoothMouth);
          }
        }
      }

      // 6. Canvas render: twinkling night stars + rising hearts/stars/notes
      ctx.clearRect(0, 0, w, h);
      for (var si = 0; si < bgStars.length; si++) {
        var s = bgStars[si];
        ctx.globalAlpha = 0.22 + 0.66 * (0.5 + 0.5 * Math.sin(simTime * s.sp + s.ph));
        ctx.fillStyle = s.gold ? "#FFE066" : "#D6ECFF";
        ctx.beginPath();
        ctx.arc(s.x * w, s.y * h, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      for (var fi = floaters.length - 1; fi >= 0; fi--) {
        var fl = floaters[fi];
        if (!userPaused && !reduced) {
          fl.age += dt;
          fl.x += fl.vx * dt;
          fl.y += fl.vy * dt;
          fl.rot += fl.vrot * dt;
        }
        if (fl.age >= fl.life || fl.y < -40) {
          floaters.splice(fi, 1);
          continue;
        }
        var prog = fl.age / fl.life;
        var alpha = prog < 0.15 ? (prog / 0.15) : Math.max(0, 1 - (prog - 0.15) / 0.85);
        drawFloater(fl, alpha * 0.92);
      }

      rafId = global.requestAnimationFrame(render);
    }

    global.addEventListener("resize", resize);
    rafId = global.requestAnimationFrame(render);

    return {
      pause: function () {
        userPaused = true;
        stage.classList.add("is-paused");
        audio.pause();
      },
      play: function () {
        userPaused = false;
        stage.classList.remove("is-paused");
        lastTs = performance.now();
        if (!destroyed && !needsGesture) {
          audio.play().catch(function () {
            needsGesture = true;
            updateSoundUI();
          });
        }
      },
      getProgress: function () {
        return (audio.duration && isFinite(audio.duration) && audio.duration > 0)
          ? (audio.currentTime / audio.duration)
          : 0;
      },
      restart: function () {
        audio.currentTime = 0;
      },
      destroy: function () {
        destroyed = true;
        if (rafId !== null) {
          global.cancelAnimationFrame(rafId);
          rafId = null;
        }
        global.removeEventListener("resize", resize);
        audio.removeEventListener("ended", onEnded);
        audio.pause();
        audio.removeAttribute("src");
        audio.load();
        if (soundBtn) {
          soundBtn.removeEventListener("click", onSoundBtnClick);
          soundBtn.classList.add("is-hidden");
          soundBtn.classList.remove("is-muted");
        }
        if (audioCtx && typeof audioCtx.close === "function") {
          try { audioCtx.close(); } catch (_) {}
        }
        if (stage.parentNode) stage.parentNode.removeChild(stage);
      }
    };
  }

  global.SesliKarakterAnimasyon = { mount: mount };
})(window);
