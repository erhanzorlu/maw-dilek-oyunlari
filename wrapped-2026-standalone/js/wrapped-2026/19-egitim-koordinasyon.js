/* ==========================================================================
   @module 19-egitim-koordinasyon.js
   @owns   "Eğitim Koordinasyon" — 9:16 dikey mobil Story animasyonu.
           Referans illüstrasyonun canlı animasyon uyarlaması:
           - Havada süzülen yıldızlı sivri şapkalı & turuncu çizmeli genç
           - Açık turkuaz "MAGIC" kitabından fışkıran ışıltılı turkuaz-nane
             sihir yelpazesi, fırça darbeleri ve yükselen pastel yıldızlar
           - Kitabın parlayan sayfalarından doğrudan yüzü, çeneyi, yanakları
             ve elleri aydınlatan nefes alan sıcak ışık hüzmesi!
   @usage  var ek = EgitimKoordinasyon.mount(el, { speed: 1 });
           ek.play(); ek.pause(); ek.toggle(); ek.setSpeed(1.3); ek.destroy();
   ========================================================================== */
(function (global) {
  "use strict";

  var SVG_NS = "http://www.w3.org/2000/svg";
  var instanceCount = 0;

  var P = {
    // Reference artwork exact risograph palette
    bgYellow: "#FFF01F",
    aquaBright: "#2AF5D5",
    aquaMid: "#4DF2C2",
    mintSoft: "#94F59B",
    hatRed: "#E83F30",
    hatOrange: "#F5862A",
    hatGold: "#F7C948",
    hairIndigo: "#35417A",
    hairTeal: "#3E8B8A",
    hairDark: "#242B59",
    skinBase: "#FFE6D8",
    skinLit: "#FFF8EB",
    skinShade: "#F5BCA8",
    cheek: "#FF7882",
    eye: "#2C3570",
    mouth: "#DF332A",
    capePink: "#FF6A8A",
    capeCoral: "#F04A42",
    capeDotBg: "#C9262A",
    shorts: "#F7A666",
    shortsShade: "#E68246",
    bootOrange: "#EB7C1E",
    bootGold: "#F4AE32",
    bootStar: "#E52E28",
    bookTeal: "#41A696",
    bookDark: "#2B7D72",
    bookLight: "#65C7B6",
    bookText: "#1E5C54",
    magicStars: ["#FFA86B", "#C5A8FF", "#FFADD2", "#FFF06B", "#7BEAD4", "#FFFFFF"],
    brushCols: ["#6EA4FF", "#3EECC8", "#FF9F84", "#C9A6FF", "#97F27B", "#FFFFFF", "#FFD86B"]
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

  function detectIOS() {
    var nav = global.navigator || {};
    return /iP(ad|hone|od)/.test(nav.userAgent || "") ||
      (nav.platform === "MacIntel" && (nav.maxTouchPoints || 0) > 1);
  }

  function buildDefs(id, lite) {
    var filters = lite
      ? ""
      : (
        // Painterly gouache/crayon hand-drawn wobble (animated 130ms line-boil)
        '<filter id="ekPaint-' + id + '" x="-12%" y="-12%" width="124%" height="124%" color-interpolation-filters="sRGB">' +
          '<feTurbulence class="ek-boil" type="fractalNoise" baseFrequency="0.036" numOctaves="2" seed="3" result="n"/>' +
          '<feDisplacementMap in="SourceGraphic" in2="n" scale="3.4" xChannelSelector="R" yChannelSelector="G"/>' +
        "</filter>" +
        // Soft painterly edge warp for the massive turquoise magic fan eruption
        '<filter id="ekFanBlur-' + id + '" x="-25%" y="-25%" width="150%" height="150%" color-interpolation-filters="sRGB">' +
          '<feTurbulence type="fractalNoise" baseFrequency="0.016" numOctaves="2" seed="8" result="fn"/>' +
          '<feDisplacementMap in="SourceGraphic" in2="fn" scale="38" xChannelSelector="R" yChannelSelector="G" result="fd"/>' +
          '<feGaussianBlur in="fd" stdDeviation="10"/>' +
        "</filter>" +
        '<filter id="ekLightBlur-' + id + '" x="-40%" y="-40%" width="180%" height="180%">' +
          '<feGaussianBlur stdDeviation="14"/>' +
        "</filter>" +
        '<filter id="ekSoftGlow-' + id + '" x="-40%" y="-40%" width="180%" height="180%">' +
          '<feGaussianBlur stdDeviation="5.5"/>' +
        "</filter>"
      );
    return (
      "<defs>" +
        filters +
        // Exploding turquoise-mint fan gradient erupting from open book upward!
        '<linearGradient id="ekFanGrad-' + id + '" x1="0.45" y1="0.95" x2="0.6" y2="0.04">' +
          '<stop offset="0" stop-color="#2AF5D8" stop-opacity="0.96"/>' +
          '<stop offset="0.42" stop-color="#45F0CB" stop-opacity="0.88"/>' +
          '<stop offset="0.74" stop-color="#8EF5A2" stop-opacity="0.56"/>' +
          '<stop offset="1" stop-color="#E5F854" stop-opacity="0"/>' +
        "</linearGradient>" +

        // Radiant up-light cone shining from open MAGIC pages directly onto the face & hands!
        '<radialGradient id="ekBookBeam-' + id + '" cx="0.5" cy="0.82" r="0.68">' +
          '<stop offset="0" stop-color="#FFFFFF" stop-opacity="1"/>' +
          '<stop offset="0.32" stop-color="#FFFBE0" stop-opacity="0.84"/>' +
          '<stop offset="0.64" stop-color="#C8FFF2" stop-opacity="0.38"/>' +
          '<stop offset="1" stop-color="#C8FFF2" stop-opacity="0"/>' +
        "</radialGradient>" +

        // Warm illuminated glow directly on chin, cheeks & face from below!
        '<radialGradient id="ekFaceLight-' + id + '" cx="0.5" cy="0.88" r="0.72">' +
          '<stop offset="0" stop-color="#FFFFFF" stop-opacity="0.92"/>' +
          '<stop offset="0.48" stop-color="#FFF7D4" stop-opacity="0.58"/>' +
          '<stop offset="1" stop-color="#FFE6B8" stop-opacity="0"/>' +
        "</radialGradient>" +

        // Wizard hat vibrant red-orange-gold gradient
        '<linearGradient id="ekHatGrad-' + id + '" x1="0.1" y1="0.9" x2="0.85" y2="0.1">' +
          '<stop offset="0" stop-color="#F7A734"/>' +
          '<stop offset="0.45" stop-color="#EE4C32"/>' +
          '<stop offset="1" stop-color="#C9242B"/>' +
        "</linearGradient>" +

        // Colorful painterly wizard cape gradient
        '<linearGradient id="ekCapeGrad-' + id + '" x1="0" y1="0" x2="1" y2="1">' +
          '<stop offset="0" stop-color="#FF94B4"/>' +
          '<stop offset="0.45" stop-color="#FF5F78"/>' +
          '<stop offset="1" stop-color="#E53A36"/>' +
        "</linearGradient>" +

        // Curly indigo-teal hair gradient (matching reference artwork's painterly hair!)
        '<linearGradient id="ekHairGrad-' + id + '" x1="0.5" y1="0" x2="0.5" y2="1">' +
          '<stop offset="0" stop-color="#2D356B"/>' +
          '<stop offset="0.62" stop-color="#3E5C8A"/>' +
          '<stop offset="1" stop-color="#48A09E"/>' +
        "</linearGradient>" +

        // Pointy orange-gold wizard boots gradient
        '<linearGradient id="ekBootGrad-' + id + '" x1="0.2" y1="0" x2="0.8" y2="1">' +
          '<stop offset="0" stop-color="#F7B334"/>' +
          '<stop offset="0.55" stop-color="#EE7A22"/>' +
          '<stop offset="1" stop-color="#C94B18"/>' +
        "</linearGradient>" +

        // Teal textured MAGIC book cover gradient
        '<linearGradient id="ekBookGrad-' + id + '" x1="0" y1="0" x2="1" y2="1">' +
          '<stop offset="0" stop-color="#5AC4B2"/>' +
          '<stop offset="0.5" stop-color="#3DA393"/>' +
          '<stop offset="1" stop-color="#297B70"/>' +
        "</linearGradient>" +

        // Polka-dot pattern for inner crimson cape lining
        '<pattern id="ekDots-' + id + '" width="12" height="12" patternUnits="userSpaceOnUse">' +
          '<rect width="12" height="12" fill="#C9262A"/>' +
          '<circle cx="6" cy="6" r="2.2" fill="#FF989C" opacity="0.72"/>' +
        "</pattern>" +

        '<clipPath id="ekFaceClip-' + id + '">' +
          '<ellipse cx="0" cy="0" rx="28" ry="30"/>' +
        "</clipPath>" +
      "</defs>"
    );
  }

  /* ---------- Static Painterly Background Brushstrokes in the Turquoise Fan ---------- */
  function buildFanBrushstrokes(rnd, lite) {
    var out = "";
    var originX = 266;
    var originY = 515;
    // Fan sweeps from upper-left (-116 deg) to upper-right (-30 deg), just like the reference art!
    var strokeCount = lite ? 24 : 42;
    for (var i = 0; i < strokeCount; i++) {
      var angleDeg = -114 + rnd() * 82;
      var rad = (angleDeg * Math.PI) / 180;
      var startD = 75 + rnd() * 190;
      var len = 45 + rnd() * 135;
      var x1 = originX + Math.cos(rad) * startD;
      var y1 = originY + Math.sin(rad) * startD;
      var x2 = originX + Math.cos(rad) * (startD + len);
      var y2 = originY + Math.sin(rad) * (startD + len);
      var cx = (x1 + x2) * 0.5 + (rnd() - 0.5) * 28;
      var cy = (y1 + y2) * 0.5 + (rnd() - 0.5) * 28;
      var col = P.brushCols[Math.floor(rnd() * P.brushCols.length)];
      out +=
        '<path d="M ' + f(x1) + " " + f(y1) + " Q " + f(cx) + " " + f(cy) + " " + f(x2) + " " + f(y2) + '" ' +
          'fill="none" stroke="' + col + '" stroke-width="' + f(3.2 + rnd() * 6.5) +
          '" stroke-linecap="round" opacity="' + f(0.36 + rnd() * 0.44) + '"/>';
    }
    return out;
  }

  /* ---------- Pointy Starred Wizard Boot ---------- */
  function buildBoot(id, isLeft) {
    if (isLeft) {
      return (
        '<g>' +
          // Leg shin + soft peach knee blush (generous dangling length matching reference!)
          '<path d="M 6 -74 L -66 4 L -40 20 L 24 -58 Z" fill="' + P.skinBase + '"/>' +
          '<path d="M 2 -68 L -56 -4" stroke="#FFFFFF" stroke-width="5" stroke-linecap="round" opacity="0.68"/>' +
          '<ellipse cx="-14" cy="-42" rx="12" ry="7.5" fill="' + P.skinShade + '" opacity="0.46"/>' +
          // Pointy orange-gold wizard boot pointing left-up!
          '<path d="M -68 -2 L -38 20 L -66 48 L -132 6 L -86 0 Z" fill="url(#ekBootGrad-' + id + ')"/>' +
          '<path d="M -68 -2 L -86 0 L -70 20 L -38 20 Z" fill="#FFD166" opacity="0.72"/>' +
          // Red stars painted on boot
          '<path d="' + starPath(-76, 22, 13.5, 5.4, -18, 5) + '" fill="' + P.bootStar + '" opacity="0.88"/>' +
          '<path d="' + starPath(-106, 14, 8.2, 3.4, 14, 5) + '" fill="' + P.bootStar + '" opacity="0.82"/>' +
          '<path d="' + starPath(-58, 30, 6.2, 2.5, 5, 5) + '" fill="#FFF3B0" opacity="0.78"/>' +
        "</g>"
      );
    }
    return (
      '<g>' +
        // Right dangling leg + peach knee blush
        '<path d="M -12 -74 L -32 34 L -4 38 L 16 -68 Z" fill="' + P.skinBase + '"/>' +
        '<path d="M -4 -66 L -22 24" stroke="#FFFFFF" stroke-width="5.5" stroke-linecap="round" opacity="0.68"/>' +
        '<ellipse cx="-4" cy="-38" rx="13" ry="8.5" fill="' + P.skinShade + '" opacity="0.46"/>' +
        // Tall pointy orange-gold wizard boot pointing down-left!
        '<path d="M -34 26 L -2 32 L -28 88 L -62 128 L -52 68 Z" fill="url(#ekBootGrad-' + id + ')"/>' +
        '<path d="M -34 26 L -2 32 L -10 48 L -40 40 Z" fill="#FFD166" opacity="0.76"/>' +
        // Red & yellow stars on right boot
        '<path d="' + starPath(-32, 76, 15, 6, 12, 5) + '" fill="' + P.bootStar + '" opacity="0.88"/>' +
        '<path d="' + starPath(-16, 52, 9.8, 3.9, -14, 5) + '" fill="' + P.bootStar + '" opacity="0.84"/>' +
        '<path d="' + starPath(-46, 102, 7.8, 3.1, 22, 5) + '" fill="#FFF3B0" opacity="0.75"/>' +
      "</g>"
    );
  }

  /* ---------- Full 9:16 Vertical SVG Scene ---------- */
  function buildMarkup(id, rnd, lite) {
    var paintAttr = lite ? "" : ' filter="url(#ekPaint-' + id + ')"';
    var fanBlurAttr = lite ? "" : ' filter="url(#ekFanBlur-' + id + ')"';
    var lightBlurAttr = lite ? "" : ' filter="url(#ekLightBlur-' + id + ')"';
    var softGlowAttr = lite ? "" : ' filter="url(#ekSoftGlow-' + id + ')"';
    return (
      '<svg class="ek-svg" viewBox="0 0 540 960" preserveAspectRatio="xMidYMid slice" role="img" ' +
        'aria-label="Eğitim Koordinasyon: açık sihirli kitaptan yayılan ışığın yüzünü aydınlattığı havada süzülen şapkalı genç">' +
        buildDefs(id, lite) +

        // 1. Massive Painterly Turquoise-Mint Magic Fan Bursting Upward Behind & Above the Book!
        '<g class="ek-fan-rig">' +
          '<path' + fanBlurAttr + ' fill="url(#ekFanGrad-' + id + ')"' + (lite ? ' opacity="0.86"' : "") + " " +
            'd="M 218 548 C 145 430, 68 250, 28 32 L 548 16 C 534 260, 468 455, 355 568 Z"/>' +
          // Secondary inner luminous aqua core
          '<path' + fanBlurAttr + ' fill="#4AF8D8" opacity="' + (lite ? "0.42" : "0.55") + '" ' +
            'd="M 244 522 C 192 410, 148 270, 122 110 L 458 118 C 436 286, 386 432, 326 544 Z"/>' +
          // Painterly diagonal brushstroke streaks matching reference artwork
          "<g" + paintAttr + ">" + buildFanBrushstrokes(rnd, lite) + "</g>" +
        "</g>" +

        // 2. Dynamic Rising Pastel Stars, Brush Comets & White Sparkles Erupting Out of the Book!
        '<g class="ek-magic-particles"></g>' +

        // 3. Floating Young Apprentice Rig (levitating gently in mid-air!)
        '<g class="ek-hero-rig" transform="translate(274 525)">' +

          // Back crimson polka-dot cape skirt billowing behind shorts
          "<g" + paintAttr + ">" +
            '<path class="ek-cape-back" d="M -22 -46 C 24 -52, 74 -34, 96 18 C 106 42, 114 68, 108 86 C 72 104, 18 106, -24 88 Z" ' +
              'fill="url(#ekDots-' + id + ')"/>' +
          "</g>" +

          // Dangling Playful Legs & Pointy Starred Boots (animated gently out-of-phase!)
          "<g" + paintAttr + ">" +
            // Left leg + boot
            '<g transform="translate(-44 106)"><g class="ek-leg-l">' +
              buildBoot(id, true) +
            "</g></g>" +
            // Right leg + boot
            '<g transform="translate(18 116)"><g class="ek-leg-r">' +
              buildBoot(id, false) +
            "</g></g>" +

            // Cozy peach-orange shorts
            '<path d="M -56 32 L 66 28 L 58 108 L 8 124 L -12 88 L -52 102 L -74 74 Z" fill="' + P.shorts + '"/>' +
            '<path d="M 8 124 L 58 108 L 46 66 L 2 76 Z" fill="' + P.shortsShade + '" opacity="0.48"/>' +
            '<path d="M -52 102 L -74 74 L -38 56 Z" fill="' + P.shortsShade + '" opacity="0.42"/>' +
          "</g>" +

          // Upper Torso, Colorful Painterly Cape, Head, Wizard Hat & Raised Wonder Hands
          "<g" + paintAttr + ">" +
            // Colorful coral-pink painterly wizard cloak/tunic
            '<path d="M -54 -48 C -24 -68, 36 -66, 68 -44 C 94 -24, 104 28, 112 72 C 74 84, 12 84, -46 70 C -62 34, -64 -16, -54 -48 Z" ' +
              'fill="url(#ekCapeGrad-' + id + ')"/>' +
            // Painterly colorful light streaks across cape (gold, aqua, white highlights from the book!)
            '<path d="M -34 -34 Q -10 -12 18 14 M 28 -44 Q 58 -22 86 24 M -18 -50 Q 16 -24 52 18" ' +
              'fill="none" stroke="#FFE68C" stroke-width="7" stroke-linecap="round" opacity="0.46"/>' +
            '<path d="M -40 -6 Q -8 8 34 -4 M 18 -14 Q 52 2 84 -12" ' +
              'fill="none" stroke="#74F5DC" stroke-width="5" stroke-linecap="round" opacity="0.4"/>' +
            '<path d="M 28 -46 Q 68 -36 92 22" fill="none" stroke="#FFFFFF" stroke-width="5" stroke-linecap="round" opacity="0.48"/>' +

            // Neck
            '<path d="M -6 -76 L 14 -74 L 18 -46 L -12 -46 Z" fill="' + P.skinBase + '"/>' +

            // --- HEAD & POINTY WIZARD HAT ---
            '<g class="ek-head-rig" transform="translate(8 -110) rotate(4)">' +
              // Pointy Red-Orange Starred Wizard Hat perched tilted on head!
              '<g transform="translate(8 -28) rotate(12)">' +
                '<path d="M -38 14 L 12 -96 L 44 18 Q 2 24 -38 14 Z" fill="url(#ekHatGrad-' + id + ')"/>' +
                // Stars painted onto the wizard hat (just like the reference art!)
                '<path d="' + starPath(4, -22, 13, 5.2, -10, 5) + '" fill="' + P.hatGold + '" opacity="0.88"/>' +
                '<path d="' + starPath(-14, 0, 9.5, 3.8, 16, 5) + '" fill="#FFE684" opacity="0.82"/>' +
                '<path d="' + starPath(22, -4, 8.5, 3.5, -18, 5) + '" fill="#FFF2A8" opacity="0.78"/>' +
                '<path d="' + starPath(10, -56, 7.5, 3.1, 8, 5) + '" fill="#FFE27A" opacity="0.82"/>' +
                // Subtle glowing rim light along hat brim illuminated from book below!
                '<path class="ek-rim-light" d="M -36 14 Q 2 24 42 18" fill="none" stroke="#FFF9D6" stroke-width="4.5" stroke-linecap="round" opacity="0.85"/>' +
              "</g>" +

              // Tousled Fluffy Indigo-Teal Curly Hair Tufts!
              '<path d="M -34 -6 C -42 -24, -30 -38, -18 -34 C -16 -48, 2 -50, 8 -36 C 18 -48, 34 -42, 34 -26 C 46 -26, 46 -8, 34 0 C 26 -14, 14 -20, 0 -18 C -16 -18, -26 -12, -34 -6 Z" ' +
                'fill="url(#ekHairGrad-' + id + ')"/>' +
              // Cute soft ears
              '<circle cx="-28" cy="4" r="7.5" fill="' + P.skinBase + '"/>' +
              '<circle cx="29" cy="4" r="7.5" fill="' + P.skinBase + '"/>' +
              '<circle cx="-27" cy="5" r="3.2" fill="' + P.cheek + '" opacity="0.45"/>' +
              '<circle cx="28" cy="5" r="3.2" fill="' + P.cheek + '" opacity="0.45"/>' +

              // Adorable Soft Rounded Face
              '<ellipse cx="0" cy="4" rx="28" ry="30" fill="' + P.skinBase + '"/>' +

              // *** DYNAMIC BOOK-LIGHT FACE ILLUMINATION OVERLAY (Kitabın ışığı yüzü aydınlatır!) ***
              '<g clip-path="url(#ekFaceClip-' + id + ')">' +
                // Soft warm shadow on upper forehead so the upward book light contrast feels magical & real!
                '<ellipse cx="0" cy="-22" rx="30" ry="14" fill="#9E7EB8" opacity="0.18"/>' +
                // Radiant warm-golden-white up-light washing upward across chin, cheeks & nose from the glowing book!
                '<ellipse class="ek-face-illumination" cx="0" cy="18" rx="34" ry="32" fill="url(#ekFaceLight-' + id + ')"/>' +
              "</g>" +

              // Rosy Blush Cheeks & Cute Warm Nose
              '<ellipse cx="-16" cy="12" rx="7.5" ry="5" fill="' + P.cheek + '" opacity="0.52"/>' +
              '<ellipse cx="17" cy="12" rx="7.5" ry="5" fill="' + P.cheek + '" opacity="0.52"/>' +
              '<ellipse cx="1" cy="6" rx="4.6" ry="3.8" fill="' + P.cheek + '" opacity="0.62"/>' +

              // Amazed Sparkling Eyes (with bright golden-white catchlights reflected from the glowing book!)
              '<g class="ek-eyes">' +
                '<ellipse cx="-11.5" cy="4" rx="4.8" ry="5.6" fill="' + P.eye + '"/>' +
                '<ellipse cx="12.5" cy="4" rx="4.8" ry="5.6" fill="' + P.eye + '"/>' +
                // Luminous reflected catchlights from the book pages below!
                '<circle cx="-10" cy="5.8" r="2" fill="#FFFCE6"/>' +
                '<circle cx="14" cy="5.8" r="2" fill="#FFFCE6"/>' +
                '<circle cx="-12.5" cy="2" r="1.2" fill="#94FFF0" opacity="0.9"/>' +
                '<circle cx="11.5" cy="2" r="1.2" fill="#94FFF0" opacity="0.9"/>' +
              "</g>" +
              // Expressive amazed eyebrows
              '<path d="M -18 -7 Q -12 -11 -6 -8 M 7 -8 Q 13 -11 19 -7" fill="none" stroke="' + P.hairIndigo + '" stroke-width="2" stroke-linecap="round"/>' +

              // Delighted Open Red Mouth of Wonder!
              '<path d="M -6.5 16 Q 1 13 8.5 16 C 9 24, 5.5 28, 1 28 C -3.5 28, -7 24, -6.5 16 Z" fill="' + P.mouth + '"/>' +
              '<ellipse cx="1" cy="24.5" rx="4" ry="2.2" fill="#FF8C94"/>' +
            "</g>" +

            // --- RAISED AMAZED HANDS ON BOTH SIDES OF THE GLOWING BOOK ---
            // Left raised hand (hovering with fingers spread in wonder!)
            '<g transform="translate(-56 -48)"><g class="ek-hand-l">' +
              '<path d="M -4 34 L -12 4 C -20 -6, -24 -18, -17 -20 C -12 -22, -8 -10, -5 -6 ' +
                'C -6 -18, -2 -28, 4 -26 C 9 -24, 6 -12, 6 -6 ' +
                'C 10 -16, 16 -22, 20 -18 C 24 -14, 16 -4, 14 2 ' +
                'C 20 -4, 26 -6, 28 0 C 29 5, 20 12, 14 16 L 14 36 Z" fill="' + P.skinLit + '"/>' +
              '<path d="M -4 26 L -4 6" stroke="' + P.cheek + '" stroke-width="3" stroke-linecap="round" opacity="0.3"/>' +
              // Warm light glow on palm facing the book
              '<circle class="ek-palm-glow" cx="8" cy="4" r="14" fill="#FFFBE0" opacity="0.42"/>' +
            "</g></g>" +

            // Right raised hand (hovering joyfully beside book pages!)
            '<g transform="translate(52 -24)"><g class="ek-hand-r">' +
              '<path d="M -10 34 L -12 6 C -20 -2, -24 -12, -18 -16 C -13 -19, -7 -8, -4 -4 ' +
                'C -6 -16, -2 -25, 4 -24 C 9 -23, 7 -10, 7 -4 ' +
                'C 12 -14, 18 -19, 22 -15 C 26 -11, 18 -2, 16 4 ' +
                'C 22 0, 27 0, 28 6 C 28 11, 18 16, 12 20 L 8 36 Z" fill="' + P.skinLit + '"/>' +
              '<circle class="ek-palm-glow" cx="2" cy="4" r="14" fill="#FFFBE0" opacity="0.42"/>' +
            "</g></g>" +
          "</g>" +

          // 4. RADIANT VOLUMETRIC BOOK-LIGHT BEAM SHINING UPWARD ONTO FACE & HANDS!
          '<g class="ek-beam-group">' +
            '<path class="ek-beam-cone"' + lightBlurAttr + ' fill="url(#ekBookBeam-' + id + ')" ' +
              'd="M -68 2 C -110 -86, -98 -182, 8 -204 C 112 -184, 122 -84, 72 6 Q 0 28 -68 2 Z"/>' +
            // Bright focused heart of the book glow illuminating chin, face & raised fingers!
            '<ellipse class="ek-beam-core"' + softGlowAttr + ' cx="2" cy="-58" rx="68" ry="86" fill="url(#ekFaceLight-' + id + ')" opacity="0.88"/>' +
          "</g>" +

          // 5. OPEN TEAL "MAGIC" BOOK WITH CRESCENT MOON & RADIANT GLOWING PAGES!
          '<g transform="translate(-8 32) rotate(-14)"><g class="ek-book-rig">' +
            "<g" + paintAttr + ">" +
              // Glowing white fanning pages inside the open book!
              '<path d="M -104 -46 C -68 -66, -26 -54, 0 -22 C 26 -54, 72 -66, 108 -46 L 98 -14 L 0 18 L -94 -14 Z" fill="#FFFFFF"/>' +
              // Secondary gently fluttering glowing page sheets
              '<path class="ek-page-l" d="M -98 -42 C -62 -56, -22 -44, 0 -18 L -88 -12 Z" fill="#FFFDF0" stroke="#D2F2EA" stroke-width="1.6"/>' +
              '<path class="ek-page-r" d="M 102 -42 C 64 -56, 24 -44, 0 -18 L 90 -12 Z" fill="#FFFDF0" stroke="#D2F2EA" stroke-width="1.6"/>' +
              // Bright glowing book spine core
              '<ellipse class="ek-page-core"' + softGlowAttr + ' cx="0" cy="-24" rx="58" ry="20" fill="' + (lite ? "url(#ekBookBeam-" + id + ")" : "#FFFFFF") + '" opacity="0.96"/>' +

              // Left teal hardcover face (angled back)
              '<path d="M -112 -46 L 0 4 L 0 84 L -102 36 Z" fill="' + P.bookDark + '"/>' +
              '<path d="M -106 -42 L -4 5 L -4 76 L -96 32 Z" fill="' + P.bookTeal + '" opacity="0.72"/>' +
              // Subtle hourglass/ribbon geometric emblem on back cover (like reference art!)
              '<polygon points="-64,-2 -44,6 -56,22 -42,36 -66,26 -54,12" fill="#23645C" opacity="0.75"/>' +

              // Right teal hardcover front ("MAGIC" + Golden Crescent Moon!)
              '<path d="M 0 4 L 116 -46 L 106 36 L 0 84 Z" fill="url(#ekBookGrad-' + id + ')"/>' +
              // Subtle textured light-mint highlight border on front cover
              '<path d="M 8 10 L 106 -34 L 98 32 L 8 74 Z" fill="none" stroke="' + P.bookLight + '" stroke-width="2.4" opacity="0.6"/>' +
              // Spine fold line
              '<path d="M 0 4 L 0 84" stroke="#1E5C54" stroke-width="3.5" stroke-linecap="round"/>' +

              // Embossed "MAGIC" title & glowing crescent moon on the tilted cover!
              '<g transform="translate(58 14) rotate(-23)">' +
                '<text x="0" y="0" text-anchor="middle" fill="' + P.bookText + '" font-family="Bricolage Grotesque, Plus Jakarta Sans, sans-serif" font-size="22" font-weight="800" letter-spacing="3.5">MAGIC</text>' +
                // Tiny glowing golden crescent moon under MAGIC (exact reference detail!)
                '<path d="M 6 10 A 9 9 0 1 0 14 25 A 6.8 6.8 0 1 1 6 10 Z" fill="#FFF08A" opacity="0.95"/>' +
              "</g>" +
            "</g>" +
          "</g></g>" +
        "</g>" +
      "</svg>"
    );
  }

  /* ---------- Mount & 60fps Magic Illumination Engine ---------- */
  function mount(container, options) {
    if (!container) return null;
    var opts = options || {};
    var id = ++instanceCount;
    var rnd = seeded(202677 + id * 31);
    var reduced = Boolean(global.matchMedia && global.matchMedia("(prefers-reduced-motion: reduce)").matches);
    var lite = detectIOS();

    var stage = document.createElement("div");
    stage.className = "ek-stage" + (lite ? " ek-stage--ios" : "");
    stage.innerHTML =
      buildMarkup(id, rnd, lite) +
      '<div class="ek-halftone" aria-hidden="true"></div>' +
      (lite ? "" : '<div class="ek-grain" aria-hidden="true"></div>');
    container.appendChild(stage);

    var heroRig = stage.querySelector(".ek-hero-rig");
    var headRig = stage.querySelector(".ek-head-rig");
    var legL = stage.querySelector(".ek-leg-l");
    var legR = stage.querySelector(".ek-leg-r");
    var handL = stage.querySelector(".ek-hand-l");
    var handR = stage.querySelector(".ek-hand-r");
    var bookRig = stage.querySelector(".ek-book-rig");
    var pageL = stage.querySelector(".ek-page-l");
    var pageR = stage.querySelector(".ek-page-r");
    var pageCore = stage.querySelector(".ek-page-core");
    var beamCone = stage.querySelector(".ek-beam-cone");
    var beamCore = stage.querySelector(".ek-beam-core");
    var faceIllum = stage.querySelector(".ek-face-illumination");
    var rimLight = stage.querySelector(".ek-rim-light");
    var palmGlows = Array.prototype.slice.call(stage.querySelectorAll(".ek-palm-glow"));
    var fanRig = stage.querySelector(".ek-fan-rig");
    var magicGroup = stage.querySelector(".ek-magic-particles");
    var boilEls = lite ? [] : Array.prototype.slice.call(stage.querySelectorAll(".ek-boil"));

    // --- Rising Magic Particles: Pastel 5-Point Stars, Painterly Comets & Crisp Sparkles! ---
    var particles = [];
    var totalParticles = lite ? 22 : 56;
    for (var i = 0; i < totalParticles; i++) {
      var roll = rnd();
      var kind = "spark";
      if (roll < 0.34) kind = "star5";
      else if (roll < 0.68) kind = "streak";

      var col;
      var node;
      if (kind === "star5") {
        col = P.magicStars[Math.floor(rnd() * P.magicStars.length)];
        var R = 10 + rnd() * 20;
        node = el("path", {
          d: starPath(0, 0, R, R * 0.44, 0, 5),
          fill: col
        }, magicGroup);
      } else if (kind === "streak") {
        col = P.brushCols[Math.floor(rnd() * P.brushCols.length)];
        var len = 22 + rnd() * 44;
        node = el("line", {
          x1: f(-len * 0.5),
          y1: "0",
          x2: f(len * 0.5),
          y2: "0",
          stroke: col,
          "stroke-width": f(3.5 + rnd() * 4.5),
          "stroke-linecap": "round"
        }, magicGroup);
      } else {
        var sR = 4.5 + rnd() * 6.5;
        node = el("path", {
          d: starPath(0, 0, sR, sR * 0.25, 0, 4),
          fill: "#FFFFFF"
        }, magicGroup);
      }

      // Erupt outward in the exact reference fan angles (-118° upper-left to -28° upper-right)
      var fanDeg = -116 + rnd() * 86;
      var fanRad = (fanDeg * Math.PI) / 180;

      particles.push({
        node: node,
        kind: kind,
        life: rnd(), // pre-warmed across full magic fan!
        lifeSpeed: 0.22 + rnd() * 0.32,
        fanRad: fanRad,
        fanDeg: fanDeg,
        dist: 240 + rnd() * 340,
        swayAmp: 8 + rnd() * 18,
        swayFreq: 2.4 + rnd() * 4.2,
        phase: rnd() * Math.PI * 2,
        rotSpeed: (rnd() - 0.5) * 85,
        scale: kind === "star5" ? (0.62 + rnd() * 0.65) : (0.7 + rnd() * 0.6)
      });
    }

    var simTime = 1.1;
    var speed = Math.max(0.35, Math.min(2.2, Number(opts.speed) || 1));
    var paused = false;
    var rafId = null;
    var lastTs = performance.now();
    var frameAcc = 0;
    var boilTimer = null;
    var boilSeeds = [3, 7, 11, 16];
    var boilIdx = 0;

    function startBoil() {
      if (boilTimer || reduced || lite || !boilEls.length) return;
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
      // 1. Dreamy mid-air levitation bob & gentle float tilt
      var heroX = 274 + Math.cos(t * 1.05) * 6;
      var heroY = 532 + Math.sin(t * 1.85) * 12;
      var heroTilt = Math.sin(t * 1.4) * 2.2;
      heroRig.setAttribute("transform", "translate(" + f(heroX) + " " + f(heroY) + ") rotate(" + f(heroTilt) + ")");

      // Subtle amazed head nod looking into the glowing MAGIC book
      var headRot = 4 + Math.sin(t * 1.85 - 0.5) * 3.2;
      headRig.setAttribute("transform", "translate(8 -110) rotate(" + f(headRot) + ")");

      // Playful dangling legs kicking softly out of phase in mid-air!
      var kickL = Math.sin(t * 2.3) * 8.5;
      var kickR = Math.sin(t * 2.3 + 2.1) * 9.5;
      legL.setAttribute("transform", "rotate(" + f(kickL) + ")");
      legR.setAttribute("transform", "rotate(" + f(kickR) + ")");

      // Amazed raised hands floating gently near the luminous pages
      handL.setAttribute("transform", "translate(0 " + f(Math.sin(t * 2.6) * 4.5) + ") rotate(" + f(Math.sin(t * 2.1) * 5) + ")");
      handR.setAttribute("transform", "translate(0 " + f(Math.sin(t * 2.6 + 1.2) * 4.5) + ") rotate(" + f(Math.sin(t * 2.1 + 1.4) * -5) + ")");

      // Open MAGIC book hovers with slight dreamy lag + pages flutter lightly in magic updraft!
      var bookBob = Math.sin(t * 1.85 - 0.65) * 5;
      bookRig.setAttribute("transform", "translate(0 " + f(bookBob) + ")");
      var pageFlutter = Math.sin(t * 4.2) * 2.4;
      pageL.setAttribute("transform", "rotate(" + f(-pageFlutter) + " 0 -18)");
      pageR.setAttribute("transform", "rotate(" + f(pageFlutter) + " 0 -18)");

      // 2. *** BREATHING BOOK-TO-FACE ILLUMINATION PULSE (Kitabın ışığı yüzü aydınlatır!) ***
      var lightPulse = 0.5 + 0.5 * Math.sin(t * 2.5);
      var shimmer = 0.5 + 0.5 * Math.sin(t * 6.8 + 0.7);
      var glowPower = 0.62 + lightPulse * 0.34 + shimmer * 0.04;

      // Keep torso/cape vivid while beaming radiant upward golden-white light right across chin & face!
      beamCone.setAttribute("opacity", f(0.38 + lightPulse * 0.26));
      beamCore.setAttribute("opacity", f(0.32 + lightPulse * 0.28));
      beamCore.setAttribute("transform", "scale(" + f(0.95 + lightPulse * 0.1) + ")");
      pageCore.setAttribute("opacity", f(0.84 + lightPulse * 0.16));
      faceIllum.setAttribute("opacity", f(glowPower));
      rimLight.setAttribute("opacity", f(0.58 + lightPulse * 0.42));
      for (var pg = 0; pg < palmGlows.length; pg++) {
        palmGlows[pg].setAttribute("opacity", f(0.28 + lightPulse * 0.36));
      }

      // Turquoise magic fan gently breathes with the book's light surge
      var fanScale = 0.985 + lightPulse * 0.032;
      fanRig.setAttribute("transform", "translate(270 530) scale(" + f(fanScale) + ") translate(-270 -530)");

      // 3. Stream 56 Pastel Stars, Painterly Streaks & Sparkles Upward Out of the Open Book!
      var emitX = heroX - 6;
      var emitY = heroY + 12 + bookBob;

      for (var pi = 0; pi < particles.length; pi++) {
        var p = particles[pi];
        var u = p.life;
        var ease = 1 - Math.pow(1 - u, 1.35);
        var rDist = 42 + ease * p.dist;

        var perpX = -Math.sin(p.fanRad);
        var perpY = Math.cos(p.fanRad);
        var sway = Math.sin(u * p.swayFreq + p.phase) * p.swayAmp * u;

        var px = emitX + Math.cos(p.fanRad) * rDist + perpX * sway;
        var py = emitY + Math.sin(p.fanRad) * rDist + perpY * sway;

        var alpha;
        if (u < 0.12) alpha = u / 0.12;
        else if (u > 0.72) alpha = Math.max(0, (1 - u) / 0.28);
        else alpha = 1;

        var twinkle = p.kind === "spark" ? (0.55 + 0.45 * Math.sin(t * 9.5 + p.phase)) : 0.92;
        var sc = p.scale * (0.42 + Math.sin(u * Math.PI) * 0.72);
        var rot = p.kind === "streak"
          ? p.fanDeg
          : (t * p.rotSpeed + p.phase * 40);

        p.node.setAttribute("transform", "translate(" + f(px) + " " + f(py) + ") rotate(" + f(rot) + ") scale(" + f(sc) + ")");
        p.node.setAttribute("opacity", f(alpha * twinkle));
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
        if (!lite) {
          renderFrame(simTime);
        } else {
          frameAcc += dt;
          if (frameAcc >= 0.032) {
            frameAcc = 0;
            renderFrame(simTime);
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

  global.EgitimKoordinasyon = { mount: mount, palette: P };
})(window);
