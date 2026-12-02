/* ==========================================================================
   @module 16-aracli-gonullu.js
   @owns   "Araçlı Gönüllü" — Havada süzülen mavi uçan Vosvos, arkasında "MAW"
           plakası, egzozundan sürekli akan yıldız tozları, direksiyonda
           emniyet kemeri takılı güler yüzlü Yıldız maskotu.
   @usage  var ag = AracliGonullu.mount(el, { theme: "paper", speed: 1 });
           ag.play(); ag.pause(); ag.toggle();
           ag.setSpeed(1.4); ag.setTheme("paper" | "night" | "solo");
           ag.destroy();
   ========================================================================== */
(function (global) {
  "use strict";

  var SVG_NS = "http://www.w3.org/2000/svg";
  var instanceCount = 0;

  var PALETTE = {
    ink: "#26334A",
    carSky: "#44B5F2",
    carMid: "#2291DC",
    carDeep: "#146CB3",
    carHi: "#A6E3FF",
    carCream: "#FFFDF5",
    chrome: "#E8F1F8",
    chromeDark: "#9EB2C5",
    tire: "#2E3645",
    tireHi: "#515C70",
    wheelCap: "#FFF7E2",
    cabinBg: "#CFEFFF",
    cabinBack: "#84C5E8",
    seat: "#F28B50",
    seatDark: "#C7632E",
    belt: "#2A3242",
    beltHi: "#5B667C",
    starBase: "#FFC62B",
    starLight: "#FFE472",
    starDeep: "#EB9C12",
    cheek: "#FF8CA8",
    tailLight: "#F04438",
    headLight: "#FFF5B8",
    dustGold: ["#FFD43B", "#FFB703", "#FFE885", "#FF9A2E", "#FFF8C9"],
    dustAccent: ["#80D4FF", "#FF9EC4", "#C2A6FF", "#72ECCE"]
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

  /* ---------- Iconic Vintage VW Beetle (Vosvos) Silhouette (local coords) ----------
     Centered around (0, 0), facing RIGHT (+X).
     Generous open-feel cabin dome so Yıldız + Steering Wheel + Seatbelt shine clearly!
     Rear exhaust at (-158, 56), visible "MAW" plate cleanly mounted on rear quarter/bumper!
  ----------------------------------------------------------------------------------- */
  var CAR_BODY_PATH =
    // Start at rear bottom fender (-146, 54), curve up classic sloped VW Beetle rear back
    "M -146 54 " +
    "C -152 24, -142 -12, -118 -38 " +
    // Iconic rounded Beetle roof arch
    "C -92 -76, -42 -96, 12 -94 " +
    "C 58 -92, 92 -66, 108 -28 " +
    // Sloping rounded Beetle hood -> nose
    "C 142 -24, 166 -6, 172 22 " +
    "C 176 38, 170 54, 154 58 " +
    // Underbody skirt connecting fenders
    "L -136 58 " +
    "C -142 58, -146 56, -146 54 Z";

  var CABIN_WINDOW_PATH =
    "M -88 -22 " +
    "C -78 -62, -38 -80, 12 -78 " +
    "C 50 -76, 78 -54, 90 -22 " +
    "Q 2 -17, -88 -22 Z";

  function buildDefs(id) {
    return (
      "<defs>" +
        // Hand-drawn crayon/pencil wobble with 130ms line-boil
        '<filter id="agCrayon-' + id + '" x="-14%" y="-14%" width="128%" height="128%" color-interpolation-filters="sRGB">' +
          '<feTurbulence class="ag-boil" type="fractalNoise" baseFrequency="0.036" numOctaves="2" seed="4" result="noise"/>' +
          '<feDisplacementMap in="SourceGraphic" in2="noise" scale="2.8" xChannelSelector="R" yChannelSelector="G"/>' +
        "</filter>" +
        '<filter id="agBlur-' + id + '" x="-30%" y="-40%" width="160%" height="180%">' +
          '<feGaussianBlur stdDeviation="8"/>' +
        "</filter>" +
        '<filter id="agGlow-' + id + '" x="-50%" y="-50%" width="200%" height="200%">' +
          '<feGaussianBlur stdDeviation="3" result="b"/>' +
          '<feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>' +
        "</filter>" +
        // Cheerful Make-A-Wish cerulean-sky blue Vosvos paint gradient
        '<linearGradient id="agCarGrad-' + id + '" x1="0.2" y1="0" x2="0.8" y2="1">' +
          '<stop offset="0" stop-color="#60C8FF"/>' +
          '<stop offset="0.48" stop-color="#289CE6"/>' +
          '<stop offset="1" stop-color="#156EB8"/>' +
        "</linearGradient>" +
        // Soft sunlit interior cabin backdrop
        '<linearGradient id="agCabinGrad-' + id + '" x1="0" y1="0" x2="0" y2="1">' +
          '<stop offset="0" stop-color="#E6F7FF"/>' +
          '<stop offset="1" stop-color="#A8DCF7"/>' +
        "</linearGradient>" +
        // Golden Star driver gradient
        '<linearGradient id="agStarGrad-' + id + '" x1="0.15" y1="0.05" x2="0.85" y2="0.95">' +
          '<stop offset="0" stop-color="#FFE46A"/>' +
          '<stop offset="0.55" stop-color="#FFC426"/>' +
          '<stop offset="1" stop-color="#EE9B12"/>' +
        "</linearGradient>" +
        // Exhaust stardust ribbon gradient
        '<linearGradient id="agWakeGrad-' + id + '" gradientUnits="userSpaceOnUse" x1="415" y1="315" x2="25" y2="385">' +
          '<stop offset="0" stop-color="#FFE675" stop-opacity="0.9"/>' +
          '<stop offset="0.35" stop-color="#FFCA3A" stop-opacity="0.55"/>' +
          '<stop offset="0.72" stop-color="#85D8FF" stop-opacity="0.25"/>' +
          '<stop offset="1" stop-color="#FFE675" stop-opacity="0"/>' +
        "</linearGradient>" +
        '<linearGradient id="agWakeCore-' + id + '" gradientUnits="userSpaceOnUse" x1="425" y1="315" x2="90" y2="365">' +
          '<stop offset="0" stop-color="#FFFDE8" stop-opacity="0.95"/>' +
          '<stop offset="0.48" stop-color="#FFE26B" stop-opacity="0.5"/>' +
          '<stop offset="1" stop-color="#FFE26B" stop-opacity="0"/>' +
        "</linearGradient>" +
        // Warm forward headlight cone
        '<linearGradient id="agBeamGrad-' + id + '" x1="0" y1="0.5" x2="1" y2="0.5">' +
          '<stop offset="0" stop-color="#FFF5B2" stop-opacity="0.78"/>' +
          '<stop offset="0.55" stop-color="#FFE680" stop-opacity="0.24"/>' +
          '<stop offset="1" stop-color="#FFE680" stop-opacity="0"/>' +
        "</linearGradient>" +
        // Subtle magic hover aura beneath wheels
        '<radialGradient id="agHoverGlow-' + id + '" cx="0.5" cy="0.5" r="0.5">' +
          '<stop offset="0" stop-color="#FFE46B" stop-opacity="0.55"/>' +
          '<stop offset="0.6" stop-color="#7BD6FF" stop-opacity="0.22"/>' +
          '<stop offset="1" stop-color="#7BD6FF" stop-opacity="0"/>' +
        "</radialGradient>" +
        '<clipPath id="agCarClip-' + id + '"><path d="' + CAR_BODY_PATH + '"/></clipPath>' +
        '<clipPath id="agCabinClip-' + id + '"><path d="' + CABIN_WINDOW_PATH + '"/></clipPath>' +
      "</defs>"
    );
  }

  /* ---------- Colored-pencil hatching texture inside the blue Vosvos ---------- */
  function buildCarHatching(rnd) {
    var out = "";
    // Light sky-blue & cream pencil highlights across roof & upper fenders
    for (var i = 0; i < 36; i++) {
      var x = -140 + rnd() * 305;
      var y = -92 + rnd() * 145;
      var len = 14 + rnd() * 28;
      var ang = -0.68 + (rnd() - 0.5) * 0.32;
      out +=
        '<line x1="' + f(x) + '" y1="' + f(y) + '" x2="' + f(x + Math.cos(ang) * len) + '" y2="' + f(y + Math.sin(ang) * len) +
        '" stroke="' + (rnd() > 0.4 ? "#BCEBFF" : "#FFFFFF") + '" stroke-width="' + f(1.3 + rnd() * 1.9) +
        '" stroke-linecap="round" opacity="' + f(0.18 + rnd() * 0.28) + '"/>';
    }
    // Deep cerulean crayon shading strokes along lower panels
    for (var j = 0; j < 26; j++) {
      var sx = -145 + rnd() * 310;
      var sy = 6 + rnd() * 52;
      var slen = 15 + rnd() * 26;
      var sang = -0.52 + (rnd() - 0.5) * 0.3;
      out +=
        '<line x1="' + f(sx) + '" y1="' + f(sy) + '" x2="' + f(sx + Math.cos(sang) * slen) + '" y2="' + f(sy + Math.sin(sang) * slen) +
        '" stroke="' + PALETTE.carDeep + '" stroke-width="' + f(1.7 + rnd() * 2.1) +
        '" stroke-linecap="round" opacity="' + f(0.24 + rnd() * 0.28) + '"/>';
    }
    return out;
  }

  /* ---------- Yıldız Driver + Steering Wheel + Clear Diagonal Seatbelt ---------- */
  function buildDriverAndCabin(id) {
    return (
      '<g clip-path="url(#agCabinClip-' + id + ')">' +
        // Bright sunlit cabin backdrop
        '<path d="' + CABIN_WINDOW_PATH + '" fill="url(#agCabinGrad-' + id + ')"/>' +
        // Interior rear roof shadow
        '<path d="M -88 -22 C -76 -62, -38 -80, 12 -78 L -88 -78 Z" fill="#8CCAEB" opacity="0.32"/>' +

        // Cozy warm-orange vintage car seat backrest behind Yıldız
        '<path d="M -38 -10 L -24 -64 C -22 -72, -10 -72, -9 -62 L -16 -10 Z" ' +
          'fill="' + PALETTE.seat + '" stroke="' + PALETTE.ink + '" stroke-width="2.4" stroke-linejoin="round"/>' +
        '<path d="M -29 -18 L -18 -59" stroke="' + PALETTE.seatDark + '" stroke-width="2" stroke-linecap="round" opacity="0.55"/>' +

        // Rear B-pillar divider line (gives classic VW Beetle dual-window charm while keeping Yıldız unobstructed!)
        '<path d="M -40 -75 L -48 -18" stroke="' + PALETTE.carMid + '" stroke-width="5.5" stroke-linecap="round"/>' +
        '<path d="M -40 -75 L -48 -18" stroke="' + PALETTE.ink + '" stroke-width="1.8" stroke-linecap="round"/>' +

        // --- YILDIZ DRIVER (Chubby golden crayon star sitting happily at the wheel!) ---
        '<g class="ag-driver" transform="translate(8 -44)">' +
          // Back little arm reaching toward steering wheel
          '<path d="M 16 10 Q 34 8 44 12" fill="none" stroke="' + PALETTE.starDeep + '" stroke-width="8" stroke-linecap="round"/>' +
          '<path d="M 16 10 Q 34 8 44 12" fill="none" stroke="' + PALETTE.ink + '" stroke-width="2.2" stroke-linecap="round"/>' +

          // Golden chubby 5-point Star torso & head sitting upright in driver's seat
          '<path d="M -24 28 C -25 12, -20 -4, -12 -14 C -6 -26, -2 -34, 4 -34 C 10 -34, 15 -24, 19 -13 ' +
            'C 29 -9, 36 -3, 33 5 C 30 11, 24 14, 22 28 Z" ' +
            'fill="url(#agStarGrad-' + id + ')" stroke="' + PALETTE.ink + '" stroke-width="2.5" stroke-linejoin="round"/>' +
          // Soft crayon highlight stroke on Yıldız
          '<path d="M -5 -24 Q -10 -12 -14 2" fill="none" stroke="#FFF9D6" stroke-width="3.2" stroke-linecap="round" opacity="0.82"/>' +

          // Cheerful Driver Face (looking happily ahead!)
          '<g class="ag-star-eyes">' +
            '<ellipse cx="4" cy="-10" rx="2.7" ry="3.7" fill="' + PALETTE.ink + '"/>' +
            '<ellipse cx="16" cy="-10" rx="2.7" ry="3.7" fill="' + PALETTE.ink + '"/>' +
            '<circle cx="4.8" cy="-11.4" r="1.1" fill="#FFFFFF"/>' +
            '<circle cx="16.8" cy="-11.4" r="1.1" fill="#FFFFFF"/>' +
          "</g>" +
          '<ellipse cx="-2.5" cy="-3.5" rx="3.8" ry="2.4" fill="' + PALETTE.cheek + '" opacity="0.78"/>' +
          '<ellipse cx="21" cy="-3.5" rx="3.8" ry="2.4" fill="' + PALETTE.cheek + '" opacity="0.78"/>' +
          '<path d="M 6.5 -3.2 Q 10.5 2.4 14.5 -3.2" fill="none" stroke="' + PALETTE.ink + '" stroke-width="2.1" stroke-linecap="round"/>' +

          // --- SEATBELT (Emniyet Kemeri) — UNMISTAKABLE diagonal safety strap + metallic buckle! ---
          // Shoulder anchor strap from seat pillar diagonally across Yıldız's chest to waist latch
          '<path d="M -18 -13 L 16 25" fill="none" stroke="' + PALETTE.belt + '" stroke-width="7.4" stroke-linecap="round"/>' +
          '<path d="M -18 -13 L 16 25" fill="none" stroke="' + PALETTE.beltHi + '" stroke-width="2.2" stroke-dasharray="4 3" stroke-linecap="round" opacity="0.85"/>' +
          // Shiny chrome & red-button seatbelt buckle clasp right on chest/lap edge
          '<g transform="translate(8 16) rotate(-42)">' +
            '<rect x="-5.5" y="-4" width="11" height="8" rx="2" fill="#DCE6F2" stroke="' + PALETTE.ink + '" stroke-width="1.6"/>' +
            '<rect x="-2" y="-2.2" width="4" height="4.4" rx="1" fill="#EF4444"/>' +
          "</g>" +

          // Front steering hand gripping the steering wheel!
          '<path d="M -6 12 Q 16 14 38 11" fill="none" stroke="' + PALETTE.starBase + '" stroke-width="8.5" stroke-linecap="round"/>' +
          '<path d="M -6 12 Q 16 14 38 11" fill="none" stroke="' + PALETTE.ink + '" stroke-width="2.3" stroke-linecap="round"/>' +
          '<circle cx="40" cy="11" r="5" fill="' + PALETTE.starBase + '" stroke="' + PALETTE.ink + '" stroke-width="2.2"/>' +
        "</g>" +

        // --- VINTAGE STEERING WHEEL (Direksiyon) & Dashboard ---
        '<g class="ag-wheel-rig" transform="translate(56 -32)">' +
          // Steering column angled from dashboard toward Yıldız
          '<path d="M 22 14 L -6 -2" stroke="' + PALETTE.ink + '" stroke-width="5.2" stroke-linecap="round"/>' +
          // Angled vintage wheel rim (3/4 ellipse)
          '<ellipse cx="-7" cy="-3" rx="6.5" ry="16" transform="rotate(-24 -7 -3)" ' +
            'fill="none" stroke="' + PALETTE.ink + '" stroke-width="4.4"/>' +
          '<ellipse cx="-7" cy="-3" rx="6.5" ry="16" transform="rotate(-24 -7 -3)" ' +
            'fill="none" stroke="#FFF4D4" stroke-width="1.4" opacity="0.65"/>' +
          // Center horn cap
          '<circle cx="-6" cy="-3" r="3.4" fill="#FFD43B" stroke="' + PALETTE.ink + '" stroke-width="1.5"/>' +
        "</g>" +

        // Dashboard curve at front of cabin
        '<path d="M 64 -26 Q 84 -24 94 -16 L 64 -16 Z" fill="' + PALETTE.ink + '" opacity="0.85"/>' +

        // Subtle glass shine diagonal reflections (over cabin, light enough to keep Yıldız & seatbelt super sharp!)
        '<path d="M -26 -72 L -56 -24 M 44 -68 L 18 -24" stroke="#FFFFFF" stroke-width="5" stroke-linecap="round" opacity="0.22"/>' +
      "</g>"
    );
  }

  /* ---------- Vintage Chrome Hubcap Wheel ---------- */
  function buildWheel(cx, cy, cls) {
    return (
      '<g class="ag-wheel ' + cls + '" transform="translate(' + cx + " " + cy + ')">' +
        // Tire
        '<circle cx="0" cy="0" r="31" fill="' + PALETTE.tire + '" stroke="' + PALETTE.ink + '" stroke-width="3"/>' +
        // Classic whitewall stripe
        '<circle cx="0" cy="0" r="21.5" fill="none" stroke="' + PALETTE.carCream + '" stroke-width="4.5"/>' +
        // Blue painted rim + shiny vintage dome hubcap
        '<circle cx="0" cy="0" r="15.5" fill="' + PALETTE.carMid + '" stroke="' + PALETTE.ink + '" stroke-width="2"/>' +
        '<circle cx="0" cy="0" r="9.5" fill="' + PALETTE.wheelCap + '" stroke="' + PALETTE.ink + '" stroke-width="1.8"/>' +
        // Spinning spoke marks (rotates gently in rAF so wheel feels alive in flight!)
        '<g class="ag-wheel-spin">' +
          '<path d="M -5 0 L 5 0 M 0 -5 L 0 5" stroke="' + PALETTE.ink + '" stroke-width="1.8" stroke-linecap="round"/>' +
          '<circle cx="0" cy="-12.5" r="1.6" fill="#FFFFFF"/>' +
          '<circle cx="0" cy="12.5" r="1.6" fill="#FFFFFF"/>' +
        "</g>" +
      "</g>"
    );
  }

  /* ---------- Crisp Turkish-Style "MAW" License Plate ---------- */
  function buildMawPlate() {
    // Cleanly mounted on the rear quarter / bumper so "MAW" is 100% readable at any viewport size!
    return (
      '<g class="ag-plate" transform="translate(-128 18) rotate(-7)">' +
        // Drop shadow plate mount
        '<rect x="-28" y="-12" width="60" height="25" rx="5" fill="rgba(20, 42, 78, 0.25)" transform="translate(2 3)"/>' +
        // White metal license plate
        '<rect x="-28" y="-12" width="60" height="25" rx="5" fill="#FFFFFF" stroke="' + PALETTE.ink + '" stroke-width="2.4"/>' +
        // Classic Turkish blue TR left strip
        '<rect x="-26.5" y="-10.5" width="9.5" height="22" rx="3" fill="#0047AB"/>' +
        '<text x="-21.8" y="6" text-anchor="middle" fill="#FFFFFF" font-family="Plus Jakarta Sans, sans-serif" font-size="6.2" font-weight="800">TR</text>' +
        // Bold unmistakable "MAW" lettering
        '<text x="7.5" y="6.8" text-anchor="middle" fill="#13223D" font-family="Bricolage Grotesque, Plus Jakarta Sans, sans-serif" font-size="16" font-weight="800" letter-spacing="0.4">MAW</text>' +
      "</g>"
    );
  }

  /* ---------- Dynamic Undulating Exhaust Stardust Wake Ribbon ---------- */
  function computeExhaustWake(t, tipX, tipY) {
    var segs = 14;
    var length = 420;
    var dirX = -0.985;
    var dirY = 0.16;
    var perpX = -dirY;
    var perpY = dirX;
    var top = [];
    var bot = [];

    for (var i = 0; i <= segs; i++) {
      var u = i / segs;
      var wave = Math.sin(u * 5.2 - t * 5.2) * (6 + u * 22);
      var halfW = 8 + Math.pow(u, 0.85) * 58;
      var cx = tipX + dirX * (u * length) + perpX * wave;
      var cy = tipY + dirY * (u * length) + perpY * wave;
      top.push([cx + perpX * halfW, cy + perpY * halfW]);
      bot.push([cx - perpX * halfW, cy - perpY * halfW]);
    }

    var d = "M " + f(top[0][0]) + " " + f(top[0][1]);
    for (var j = 1; j <= segs; j++) d += " L " + f(top[j][0]) + " " + f(top[j][1]);
    for (var k = segs; k >= 0; k--) d += " L " + f(bot[k][0]) + " " + f(bot[k][1]);
    return d + " Z";
  }

  /* ---------- Drifting Fluffy Clouds (Paper) & Twinkling Sky Stars (Night) ---------- */
  function buildBackgroundLayers(rnd) {
    var clouds = "";
    var specs = [
      { x: 150, y: 120, s: 1.05, sp: 22 },
      { x: 760, y: 94, s: 0.84, sp: 16 },
      { x: 320, y: 448, s: 1.24, sp: 32 },
      { x: 850, y: 424, s: 0.96, sp: 26 },
      { x: 540, y: 150, s: 0.7, sp: 12 }
    ];
    for (var c = 0; c < specs.length; c++) {
      var cl = specs[c];
      clouds +=
        '<g class="ag-cloud" data-bx="' + cl.x + '" data-by="' + cl.y + '" data-s="' + cl.s + '" data-sp="' + cl.sp + '" transform="translate(' + cl.x + " " + cl.y + ") scale(" + cl.s + ')">' +
          '<path d="M -52 12 C -64 12, -66 -6, -46 -10 C -40 -30, -12 -34, 0 -18 C 14 -32, 42 -24, 40 -4 C 58 -4, 60 12, 44 12 Z" ' +
            'fill="#FFFFFF" stroke="#CBE5FA" stroke-width="2.2" opacity="0.92"/>' +
        "</g>";
    }

    var nightStars = "";
    for (var n = 0; n < 48; n++) {
      var nx = f(rnd() * 960);
      var ny = f(rnd() * 540);
      var nr = f(0.9 + rnd() * 2.2);
      var warm = rnd() > 0.45;
      nightStars +=
        '<circle class="ag-night-star" data-ph="' + f(rnd() * 6.28) + '" data-sp="' + f(1.2 + rnd() * 2.4) + '" ' +
          'cx="' + nx + '" cy="' + ny + '" r="' + nr + '" fill="' + (warm ? "#FFF2B2" : "#BAE6FD") + '" opacity="0.68"/>';
    }

    return (
      '<g class="ag-bg-layer">' +
        '<g class="ag-bg-paper">' + clouds + "</g>" +
        '<g class="ag-bg-night">' + nightStars + "</g>" +
      "</g>"
    );
  }

  /* ---------- Full SVG Markup ---------- */
  function buildMarkup(id, rnd) {
    return (
      '<svg class="ag-svg" viewBox="0 0 960 540" preserveAspectRatio="xMidYMid meet" role="img" ' +
        'aria-label="Araçlı Gönüllü: havada süzülen MAW plakalı mavi uçan Vosvos, emniyet kemerli direksiyondaki Yıldız ve egzozdan akan yıldız tozu">' +
        buildDefs(id) +
        buildBackgroundLayers(rnd) +

        // Gentle sky wind streaks
        '<g class="ag-wind-group"></g>' +

        // Luminous stardust exhaust plume behind the tailpipe
        '<g class="ag-exhaust-glow" filter="url(#agBlur-' + id + ')">' +
          '<path class="ag-wake-outer" fill="url(#agWakeGrad-' + id + ')" d=""/>' +
          '<path class="ag-wake-core" fill="url(#agWakeCore-' + id + ')" d=""/>' +
        "</g>" +

        // Streaming stardust motes, sparkles, mini stars, & magic puffs from the exhaust!
        '<g class="ag-dust-group"></g>' +

        // Gliding Blue Flying Vosvos Rig
        '<g class="ag-car-rig" transform="translate(555 268)">' +
          // Soft magic hover-glow cushion beneath flying tires
          '<ellipse cx="-78" cy="90" rx="44" ry="12" fill="url(#agHoverGlow-' + id + ')"/>' +
          '<ellipse cx="86" cy="90" rx="44" ry="12" fill="url(#agHoverGlow-' + id + ')"/>' +

          // Warm headlight beam shining forward into the sky
          '<path class="ag-headlight-beam" d="M 164 12 L 385 -36 L 385 62 L 164 32 Z" fill="url(#agBeamGrad-' + id + ')"/>' +

          // Hand-drawn crayon Vosvos layer
          '<g filter="url(#agCrayon-' + id + ')">' +
            // Chrome tailpipe (egzoz) jutting out the back — gently pulses with stardust bursts!
            '<g class="ag-exhaust-pipe" transform="translate(-148 50)">' +
              '<path d="M 16 -4 L -24 2 C -29 3, -29 12, -23 13 L 16 10 Z" ' +
                'fill="' + PALETTE.chrome + '" stroke="' + PALETTE.ink + '" stroke-width="2.4" stroke-linejoin="round"/>' +
              '<ellipse cx="-24" cy="7.5" rx="4" ry="6" fill="#46546B" stroke="' + PALETTE.ink + '" stroke-width="2"/>' +
              '<circle class="ag-pipe-spark" cx="-26" cy="7.5" r="4.5" fill="#FFF3A6" opacity="0.85"/>' +
            "</g>" +

            // Rear chrome bumper
            '<path d="M -154 44 C -162 44, -162 56, -152 57 L -126 57 L -126 45 Z" ' +
              'fill="' + PALETTE.chrome + '" stroke="' + PALETTE.ink + '" stroke-width="2.4" stroke-linejoin="round"/>' +

            // Main Blue Vosvos Body
            '<path d="' + CAR_BODY_PATH + '" fill="url(#agCarGrad-' + id + ')"/>' +

            // Colored-pencil texture + vintage cream side stripe clipped inside body
            '<g clip-path="url(#agCarClip-' + id + ')">' +
              buildCarHatching(rnd) +
              // Classic curved vintage cream-white Vosvos trim line
              '<path d="M -146 6 Q 12 -4 168 14" fill="none" stroke="' + PALETTE.carCream + '" stroke-width="6.5" stroke-linecap="round" opacity="0.92"/>' +
              '<path d="M -146 6 Q 12 -4 168 14" fill="none" stroke="' + PALETTE.ink + '" stroke-width="1.6" stroke-linecap="round" opacity="0.55"/>' +
              // Sunlit top roof highlight
              '<path d="M -84 -54 C -52 -84, 4 -90, 56 -72" fill="none" stroke="#D4F2FF" stroke-width="6" stroke-linecap="round" opacity="0.62"/>' +
              // Subtle lower body shadow
              '<path d="M -142 54 L 156 54" stroke="' + PALETTE.carDeep + '" stroke-width="14" opacity="0.38"/>' +
            "</g>" +

            // Cabin Window + Yıldız Driver + Steering Wheel + Seatbelt!
            buildDriverAndCabin(id) +

            // Window chrome trim & crisp dark outline around cabin window
            '<path d="' + CABIN_WINDOW_PATH + '" fill="none" stroke="' + PALETTE.ink + '" stroke-width="2.8" stroke-linejoin="round"/>' +

            // Door seam & retro chrome door handle
            '<path d="M -46 -18 L -48 48 M 48 -18 C 52 6, 52 28, 48 48" fill="none" stroke="' + PALETTE.ink + '" stroke-width="2" stroke-linecap="round" opacity="0.65"/>' +
            '<path d="M -32 4 L -16 3" stroke="' + PALETTE.chrome + '" stroke-width="4.5" stroke-linecap="round"/>' +
            '<path d="M -32 4 L -16 3" stroke="' + PALETTE.ink + '" stroke-width="1.6" stroke-linecap="round"/>' +

            // Cute side mirror
            '<path d="M 76 -16 L 86 -24" stroke="' + PALETTE.ink + '" stroke-width="2.2" stroke-linecap="round"/>' +
            '<ellipse cx="89" cy="-26" rx="7" ry="4.6" fill="' + PALETTE.chrome + '" stroke="' + PALETTE.ink + '" stroke-width="2.1"/>' +

            // Front & Rear Rounded Beetle Fenders (classic voluptuous VW arches!)
            '<path d="M -134 56 C -132 10, -40 10, -34 56" fill="' + PALETTE.carMid + '" stroke="' + PALETTE.ink + '" stroke-width="2.8" stroke-linecap="round"/>' +
            '<path d="M 40 56 C 46 10, 138 10, 142 56" fill="' + PALETTE.carMid + '" stroke="' + PALETTE.ink + '" stroke-width="2.8" stroke-linecap="round"/>' +
            // Running board step between fenders
            '<path d="M -36 55 L 42 55" stroke="' + PALETTE.ink + '" stroke-width="6" stroke-linecap="round"/>' +
            '<path d="M -34 54 L 40 54" stroke="' + PALETTE.chrome + '" stroke-width="2" stroke-linecap="round"/>' +

            // Outer Beetle silhouette dark ink outline
            '<path d="' + CAR_BODY_PATH + '" fill="none" stroke="' + PALETTE.ink + '" stroke-width="3" stroke-linejoin="round"/>' +

            // Vintage round chrome headlight + glowing bulb
            '<ellipse cx="164" cy="18" rx="9" ry="12" transform="rotate(-10 164 18)" fill="' + PALETTE.chrome + '" stroke="' + PALETTE.ink + '" stroke-width="2.4"/>' +
            '<ellipse cx="166" cy="18" rx="5.5" ry="9" transform="rotate(-10 166 18)" fill="' + PALETTE.headLight + '"/>' +
            // Classic cute red teardrop taillight
            '<ellipse cx="-143" cy="24" rx="5.5" ry="9" transform="rotate(14 -143 24)" fill="' + PALETTE.tailLight + '" stroke="' + PALETTE.ink + '" stroke-width="2.2"/>' +

            // Front chrome bumper
            '<path d="M 152 45 L 178 44 C 186 44, 186 56, 176 57 L 150 57 Z" ' +
              'fill="' + PALETTE.chrome + '" stroke="' + PALETTE.ink + '" stroke-width="2.4" stroke-linejoin="round"/>' +

            // Two plump classic whitewall VW wheels
            buildWheel(-84, 58, "ag-wheel--rear") +
            buildWheel(90, 58, "ag-wheel--front") +

            // Crisp readable "MAW" Turkish license plate mounted cleanly on rear quarter!
            buildMawPlate() +
          "</g>" +
        "</g>" +
      "</svg>"
    );
  }

  /* ---------- Mount & Unified 60fps Engine ---------- */
  function mount(container, options) {
    if (!container) return null;
    var opts = options || {};
    var id = ++instanceCount;
    var rnd = seeded(202633 + id * 19);
    var reduced = Boolean(global.matchMedia && global.matchMedia("(prefers-reduced-motion: reduce)").matches);

    var stage = document.createElement("div");
    stage.className = "ag-stage ag-stage--paper";
    stage.innerHTML =
      buildMarkup(id, rnd) +
      '<div class="ag-paper-grain" aria-hidden="true"></div>' +
      '<div class="ag-halftone" aria-hidden="true"></div>';
    container.appendChild(stage);

    var carRig = stage.querySelector(".ag-car-rig");
    var exhaustPipe = stage.querySelector(".ag-exhaust-pipe");
    var pipeSpark = stage.querySelector(".ag-pipe-spark");
    var wheelSpins = Array.prototype.slice.call(stage.querySelectorAll(".ag-wheel-spin"));
    var driverEl = stage.querySelector(".ag-driver");
    var wakeOuter = stage.querySelector(".ag-wake-outer");
    var wakeCore = stage.querySelector(".ag-wake-core");
    var dustGroup = stage.querySelector(".ag-dust-group");
    var windGroup = stage.querySelector(".ag-wind-group");
    var boilEls = Array.prototype.slice.call(stage.querySelectorAll(".ag-boil"));
    var cloudEls = Array.prototype.slice.call(stage.querySelectorAll(".ag-cloud"));
    var nightStarEls = Array.prototype.slice.call(stage.querySelectorAll(".ag-night-star"));

    // --- 74 Streaming Exhaust Stardust Particles (sparkles, mini stars, golden puffs & motes) ---
    var particles = [];
    var totalParticles = 74;
    for (var i = 0; i < totalParticles; i++) {
      var roll = rnd();
      var kind = "mote";
      if (roll < 0.34) kind = "spark4";
      else if (roll < 0.56) kind = "star5";
      else if (roll < 0.70) kind = "puff";

      var col = rnd() < 0.78
        ? PALETTE.dustGold[Math.floor(rnd() * PALETTE.dustGold.length)]
        : PALETTE.dustAccent[Math.floor(rnd() * PALETTE.dustAccent.length)];

      var node;
      var sz = 3.8 + rnd() * 8.5;
      if (kind === "spark4") {
        node = el("path", {
          d: starPath(0, 0, sz * 1.25, sz * 0.26, 0, 4),
          fill: col,
          stroke: "#DB8908",
          "stroke-width": "0.6"
        }, dustGroup);
      } else if (kind === "star5") {
        node = el("path", {
          d: starPath(0, 0, sz * 1.12, sz * 0.48, 0, 5),
          fill: col,
          stroke: "#C77808",
          "stroke-width": "1.1",
          "stroke-linejoin": "round"
        }, dustGroup);
      } else if (kind === "puff") {
        // Cute hand-drawn golden stardust exhaust puff
        node = el("circle", {
          r: f(5 + rnd() * 7),
          fill: "#FFF6C8",
          stroke: "#F4C430",
          "stroke-width": "1.2",
          opacity: "0.55"
        }, dustGroup);
      } else {
        node = el("circle", {
          r: f(2 + rnd() * 3.4),
          fill: col
        }, dustGroup);
      }

      particles.push({
        node: node,
        kind: kind,
        life: rnd(), // pre-warmed across full exhaust wake!
        lifeSpeed: 0.3 + rnd() * 0.42,
        dist: 260 + rnd() * 300,
        spreadY: (rnd() - 0.45) * 110,
        waveAmp: 6 + rnd() * 16,
        waveFreq: 3.2 + rnd() * 4.8,
        phase: rnd() * Math.PI * 2,
        rotSpeed: (rnd() - 0.5) * 150,
        scale: kind === "puff" ? (0.55 + rnd() * 0.65) : (0.62 + rnd() * 0.68)
      });
    }

    // --- 12 Gentle Sky Glide Wind Streaks ---
    var windLines = [];
    for (var w = 0; w < 12; w++) {
      var wLen = 42 + rnd() * 74;
      var wNode = el("line", {
        class: "ag-wind-line",
        x1: "0",
        y1: "0",
        x2: f(wLen),
        y2: f(-wLen * 0.08),
        stroke: "rgba(130, 194, 240, 0.42)",
        "stroke-width": f(1.6 + rnd() * 1.4),
        "stroke-linecap": "round"
      }, windGroup);
      windLines.push({
        node: wNode,
        progress: rnd(),
        speed: 0.36 + rnd() * 0.44,
        yBase: 72 + rnd() * 400,
        opacity: 0.25 + rnd() * 0.38
      });
    }

    var simTime = 1.4;
    var speed = Math.max(0.35, Math.min(2.4, Number(opts.speed) || 1));
    var paused = false;
    var rafId = null;
    var lastTs = performance.now();
    var boilTimer = null;
    var boilSeeds = [4, 8, 12, 19];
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
      // 1. Dreamy figure-8 airborne glide bob & gentle tilt
      var carX = 562 + Math.cos(t * 1.15) * 11;
      var carY = 266 + Math.sin(t * 2.05) * 14;
      var pitchDeg = -3.8 + Math.sin(t * 2.05 - 0.55) * 2.8;
      carRig.setAttribute("transform", "translate(" + f(carX) + " " + f(carY) + ") rotate(" + f(pitchDeg) + ")");

      // Subtle happy bounce for Yıldız inside cabin
      var drvY = -44 + Math.sin(t * 4.1) * 1.4;
      driverEl.setAttribute("transform", "translate(8 " + f(drvY) + ")");

      // Rhythmic exhaust chug pulse ("pıt-pıt" magic stardust engine!)
      var chug = 1 + 0.09 * Math.sin(t * 11.5);
      exhaustPipe.setAttribute("transform", "translate(-148 50) scale(" + f(chug) + " " + f(2 - chug * 0.96) + ")");
      pipeSpark.setAttribute("opacity", f(0.55 + 0.45 * Math.sin(t * 11.5)));

      // Gentle joyful free-spinning hover wheels
      var wheelRot = (t * 220) % 360;
      for (var wi = 0; wi < wheelSpins.length; wi++) {
        wheelSpins[wi].setAttribute("transform", "rotate(" + f(wheelRot) + ")");
      }

      // Compute exact world position of exhaust tailpipe mouth (-173, 57.5 in local car coords)
      var rad = (pitchDeg * Math.PI) / 180;
      var cosR = Math.cos(rad);
      var sinR = Math.sin(rad);
      var lx = -173;
      var ly = 57.5;
      var tipX = carX + lx * cosR - ly * sinR;
      var tipY = carY + lx * sinR + ly * cosR;

      // 2. Undulating golden exhaust stardust ribbon
      wakeOuter.setAttribute("d", computeExhaustWake(t, tipX + 4, tipY));
      wakeCore.setAttribute("d", computeExhaustWake(t * 1.18 + 0.5, tipX + 6, tipY - 2));

      // 3. Emit & flow 74 stardust particles directly from the exhaust pipe mouth!
      for (var pi = 0; pi < particles.length; pi++) {
        var p = particles[pi];
        var u = p.life;
        var ease = 1 - Math.pow(1 - u, 1.32);
        var px = tipX - ease * p.dist;
        var py = tipY + ease * (p.dist * 0.14 + p.spreadY) + Math.sin(u * p.waveFreq + p.phase) * p.waveAmp * u;

        var alpha;
        if (u < 0.1) alpha = u / 0.1;
        else if (u > 0.68) alpha = Math.max(0, (1 - u) / 0.32);
        else alpha = 1;

        if (p.kind === "puff") alpha *= 0.58;
        var twinkle = (p.kind === "spark4" || p.kind === "mote")
          ? (0.64 + 0.36 * Math.sin(t * 9.2 + p.phase))
          : 1;
        var sc = p.kind === "puff"
          ? p.scale * (0.45 + u * 1.15)
          : p.scale * (0.48 + Math.sin(u * Math.PI) * 0.72);
        var rot = t * p.rotSpeed + p.phase * 40;

        p.node.setAttribute("transform", "translate(" + f(px) + " " + f(py) + ") rotate(" + f(rot) + ") scale(" + f(sc) + ")");
        p.node.setAttribute("opacity", f(alpha * twinkle));
      }

      // 4. Sky glide wind streaks
      for (var si = 0; si < windLines.length; si++) {
        var wl = windLines[si];
        var wx = 1040 - wl.progress * 1160;
        var wy = wl.yBase + wl.progress * 70;
        var wa = Math.sin(wl.progress * Math.PI) * wl.opacity;
        wl.node.setAttribute("transform", "translate(" + f(wx) + " " + f(wy) + ")");
        wl.node.setAttribute("opacity", f(wa));
      }

      // 5. Parallax drifting storybook clouds
      for (var ci = 0; ci < cloudEls.length; ci++) {
        var ce = cloudEls[ci];
        var bx = Number(ce.getAttribute("data-bx"));
        var by = Number(ce.getAttribute("data-by"));
        var cs = Number(ce.getAttribute("data-s"));
        var csp = Number(ce.getAttribute("data-sp"));
        var cx = ((bx - t * csp) % 1160 + 1160) % 1160 - 100;
        ce.setAttribute("transform", "translate(" + f(cx) + " " + f(by) + ") scale(" + cs + ")");
      }

      // 6. Night sky distant twinkling stars
      for (var ni = 0; ni < nightStarEls.length; ni++) {
        var ns = nightStarEls[ni];
        var ph = Number(ns.getAttribute("data-ph"));
        var nsp = Number(ns.getAttribute("data-sp"));
        var na = 0.25 + 0.72 * (0.5 + 0.5 * Math.sin(t * nsp + ph));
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
        for (var j = 0; j < windLines.length; j++) {
          windLines[j].progress += step * windLines[j].speed;
          if (windLines[j].progress >= 1) windLines[j].progress -= 1;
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
        stage.classList.remove("ag-stage--paper", "ag-stage--night", "ag-stage--solo");
        stage.classList.add("ag-stage--" + t);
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

  global.AracliGonullu = { mount: mount, palette: PALETTE };
})(window);
