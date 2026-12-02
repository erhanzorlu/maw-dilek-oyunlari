/* ==========================================================================
   @module 18-ofis-destek.js
   @owns   "Ofis Destek" — 9:16 dikey mobil Story animasyonu.
           Dilek Kaşifi'nin el çizimi Yıldız karakteri, sıcacık oyuncak odası
           arka planında kucağında MAW dilek kolisi taşıyarak yürüyor.
   @usage  var od = OfisDestek.mount(el, { scene: true, cycle: 1.05 });
           od.play(); od.pause(); od.toggle();
           od.setCycle(0.8); od.setScene(false); od.destroy();
   ========================================================================== */
(function (global) {
  "use strict";

  var instanceCount = 0;

  // Shared Dilek Kaşifi Star palette + Warm Cozy Toy Room palette
  var C = {
    // Exact Dilek Kaşifi star palette
    star: "#FFCF3F",
    starFar: "#F4B42E",
    starHi: "#FFF4B8",
    starShade: "#F29A22",
    ink: "#D96A14",
    roomInk: "#7D4E32",
    boot: "#F2782A",
    bootFar: "#DE6620",
    bootCuff: "#FFA54A",
    bootStar: "#E42A2A",
    eye: "#33201A",
    mouth: "#D2302B",
    tongue: "#FF8C8C",
    cheek: "#FF6B93",
    // Cardboard wish parcel ("koli")
    boxFront: "#DF9F5B",
    boxSide: "#C47E3A",
    boxTop: "#F1BC7D",
    boxInner: "#995C25",
    boxTape: "#FFF4D4",
    boxInk: "#8F4D1D",
    // Toy room accents
    teal: "#33BFA9",
    coral: "#F26457",
    sky: "#47B5F2",
    lavender: "#9B87F5",
    pink: "#FF8FB8",
    mint: "#6CE0C8",
    wood: "#C9854B",
    woodDark: "#9E5E2E",
    woodLight: "#E8B47E"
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

  /* ---------- Exact Dilek Kaşifi Star Body & Leg Geometry ---------- */
  var BODY_PATH =
    "M160 165 Q186 92 196 76 Q200 68 204 76 Q214 92 240 165 Q258 205 252 240 " +
    "Q236 278 200 282 Q164 278 148 240 Q142 205 160 165Z";
  var LEG_PATH = "M-24 -14 C-25 20 -15 52 -11 66 Q0 82 11 66 C15 52 25 20 24 -14Z";

  function buildDefs(id) {
    return (
      "<defs>" +
        // Exact Dilek Kaşifi hand-drawn crayon outline + line-boil filter!
        '<filter id="odStarInk-' + id + '" x="-15%" y="-15%" width="130%" height="130%" color-interpolation-filters="sRGB">' +
          '<feTurbulence class="od-boil" type="fractalNoise" baseFrequency="0.035" numOctaves="1" seed="2" result="warp"/>' +
          '<feDisplacementMap in="SourceGraphic" in2="warp" scale="4.6" xChannelSelector="R" yChannelSelector="G" result="wob"/>' +
          '<feMorphology in="wob" operator="dilate" radius="2.4" result="fat"/>' +
          '<feFlood flood-color="' + C.ink + '" result="inkColor"/>' +
          '<feComposite in="inkColor" in2="fat" operator="in" result="outline"/>' +
          '<feMerge><feMergeNode in="outline"/><feMergeNode in="wob"/></feMerge>' +
        "</filter>" +
        // Softer storybook hand-drawn wobble for Toy Room props
        '<filter id="odRoomWobble-' + id + '" x="-8%" y="-8%" width="116%" height="116%" color-interpolation-filters="sRGB">' +
          '<feTurbulence class="od-boil" type="fractalNoise" baseFrequency="0.03" numOctaves="1" seed="2" result="w"/>' +
          '<feDisplacementMap in="SourceGraphic" in2="w" scale="2.4" xChannelSelector="R" yChannelSelector="G"/>' +
        "</filter>" +
        // Warm glow behind box opening & window light
        '<radialGradient id="odBoxGlow-' + id + '" cx="0.5" cy="0.5" r="0.5">' +
          '<stop offset="0" stop-color="#FFFCE0" stop-opacity="0.92"/>' +
          '<stop offset="0.55" stop-color="#FFE680" stop-opacity="0.45"/>' +
          '<stop offset="1" stop-color="#FFE680" stop-opacity="0"/>' +
        "</radialGradient>" +
        '<linearGradient id="odWinSky-' + id + '" x1="0" y1="0" x2="0" y2="1">' +
          '<stop offset="0" stop-color="#8FD8FF"/>' +
          '<stop offset="1" stop-color="#DDF4FF"/>' +
        "</linearGradient>" +
        '<clipPath id="odBodyClip-' + id + '"><path d="' + BODY_PATH + '"/></clipPath>' +
        '<clipPath id="odWinClip-' + id + '"><rect x="332" y="138" width="154" height="176" rx="18"/></clipPath>' +
      "</defs>"
    );
  }

  /* ---------- Cozy Storybook Toy Room Background (9:16 Vertical 540x960) ---------- */
  function buildToyRoom(id, rnd) {
    // 1. Subtle pastel vertical playroom wallpaper stripes
    var stripes = "";
    for (var sx = 0; sx < 540; sx += 54) {
      stripes += '<rect x="' + sx + '" y="0" width="27" height="678" fill="#FFE6AE" opacity="0.28"/>';
    }

    // 2. Colorful festive bunting flags + twinkling fairy lights across upper room
    var flagCols = [C.coral, C.teal, C.sky, C.lavender, C.pink, "#FFB627", C.mint];
    var flags = "";
    var bulbs = "";
    for (var fi = 0; fi < 7; fi++) {
      var fx = 34 + fi * 68;
      var fy = 70 + Math.sin((fi / 6) * Math.PI) * 32;
      var fx2 = fx + 64;
      var fy2 = 70 + Math.sin(((fi + 1) / 6) * Math.PI) * 32;
      var midX = (fx + fx2) * 0.5;
      var midY = (fy + fy2) * 0.5 + 42;
      flags +=
        '<polygon points="' + f(fx) + "," + f(fy) + " " + f(fx2) + "," + f(fy2) + " " + f(midX) + "," + f(midY) +
        '" fill="' + flagCols[fi % flagCols.length] + '" stroke="' + C.roomInk + '" stroke-width="2" stroke-linejoin="round" opacity="0.9"/>';
      bulbs +=
        '<circle class="od-bulb" style="--bdur:' + f(1.8 + rnd() * 1.4) + "s;animation-delay:-" + f(rnd() * 2) + 's" ' +
          'cx="' + f(fx + 32) + '" cy="' + f((fy + fy2) * 0.5 + 3) + '" r="4.5" fill="#FFF7B8" stroke="#E0941A" stroke-width="1.4"/>';
    }

    // 3. Playroom sunlit window (right side, y=138..314) with drifting clouds
    var win =
      '<g>' +
        '<rect x="332" y="138" width="154" height="176" rx="18" fill="url(#odWinSky-' + id + ')"/>' +
        '<g clip-path="url(#odWinClip-' + id + ')">' +
          '<g class="od-win-cloud">' +
            '<path d="M 330 202 C 322 202, 322 190, 334 188 C 338 176, 356 174, 364 184 C 374 176, 392 182, 390 194 C 402 194, 402 204, 390 204 Z" fill="#FFFFFF" opacity="0.9"/>' +
          "</g>" +
          '<circle cx="446" cy="182" r="18" fill="#FFE678" opacity="0.88"/>' +
        "</g>" +
        // Wooden window mullions & sill
        '<rect x="332" y="138" width="154" height="176" rx="18" fill="none" stroke="' + C.wood + '" stroke-width="8"/>' +
        '<path d="M 409 138 L 409 314 M 332 226 L 486 226" stroke="' + C.wood + '" stroke-width="5.5"/>' +
        '<rect x="332" y="138" width="154" height="176" rx="18" fill="none" stroke="' + C.roomInk + '" stroke-width="2.4"/>' +
        '<rect x="322" y="310" width="174" height="14" rx="6" fill="' + C.woodLight + '" stroke="' + C.roomInk + '" stroke-width="2.4"/>' +
      "</g>";

    // 4. Left Wall Wooden Toy Shelves (Upper Shelf y=252 & Lower Shelf y=412) packed with hand-drawn toys!
    var shelves =
      '<g>' +
        // --- TOP SHELF (y=252) ---
        // Cute Plush Teddy Bear sitting on shelf
        '<g transform="translate(88 220)">' +
          '<circle cx="-13" cy="-28" r="7.5" fill="#C47D44" stroke="' + C.roomInk + '" stroke-width="2"/>' +
          '<circle cx="13" cy="-28" r="7.5" fill="#C47D44" stroke="' + C.roomInk + '" stroke-width="2"/>' +
          '<ellipse cx="0" cy="8" rx="18" ry="20" fill="#C47D44" stroke="' + C.roomInk + '" stroke-width="2.2"/>' +
          '<ellipse cx="0" cy="10" rx="10" ry="12" fill="#E8B884"/>' +
          '<circle cx="0" cy="-16" r="16" fill="#C47D44" stroke="' + C.roomInk + '" stroke-width="2.2"/>' +
          '<ellipse cx="0" cy="-11" rx="7.5" ry="5.5" fill="#F2D0A4"/>' +
          '<circle cx="-5.5" cy="-19" r="2.2" fill="' + C.eye + '"/>' +
          '<circle cx="5.5" cy="-19" r="2.2" fill="' + C.eye + '"/>' +
          '<circle cx="0" cy="-13" r="2.2" fill="' + C.eye + '"/>' +
          // Tiny red bow tie
          '<path d="M -7 -1 L 7 4 L 7 -4 L -7 1 Z" fill="' + C.coral + '" stroke="' + C.roomInk + '" stroke-width="1.4"/>' +
          '<circle cx="-13" cy="24" r="7" fill="#B56E37" stroke="' + C.roomInk + '" stroke-width="2"/>' +
          '<circle cx="13" cy="24" r="7" fill="#B56E37" stroke="' + C.roomInk + '" stroke-width="2"/>' +
        "</g>" +

        // Stacked Pastel Wooden ABC Toy Blocks
        '<g transform="translate(154 226)">' +
          '<rect x="-24" y="0" width="24" height="24" rx="4" fill="' + C.sky + '" stroke="' + C.roomInk + '" stroke-width="2.2"/>' +
          '<text x="-12" y="17" text-anchor="middle" fill="#FFFFFF" font-family="Bricolage Grotesque, sans-serif" font-size="14" font-weight="800">M</text>' +
          '<rect x="2" y="0" width="24" height="24" rx="4" fill="' + C.coral + '" stroke="' + C.roomInk + '" stroke-width="2.2"/>' +
          '<text x="14" y="17" text-anchor="middle" fill="#FFFFFF" font-family="Bricolage Grotesque, sans-serif" font-size="14" font-weight="800">A</text>' +
          '<rect x="-11" y="-24" width="24" height="24" rx="4" fill="' + C.star + '" stroke="' + C.roomInk + '" stroke-width="2.2"/>' +
          '<text x="1" y="-7" text-anchor="middle" fill="' + C.roomInk + '" font-family="Bricolage Grotesque, sans-serif" font-size="14" font-weight="800">W</text>' +
        "</g>" +

        // Cute Toy Rocket on Top Shelf
        '<g transform="translate(226 218) rotate(8)">' +
          '<path d="M -11 24 L -18 32 L -8 28 Z M 11 24 L 18 32 L 8 28 Z" fill="' + C.coral + '" stroke="' + C.roomInk + '" stroke-width="1.8"/>' +
          '<path d="M 0 -24 C 12 -10, 14 10, 10 28 L -10 28 C -14 10, -12 -10, 0 -24 Z" fill="#FFFFFF" stroke="' + C.roomInk + '" stroke-width="2.2"/>' +
          '<path d="M -7 -10 Q 0 -14 7 -10 L 0 -24 Z" fill="' + C.coral + '"/>' +
          '<circle cx="0" cy="4" r="6" fill="' + C.sky + '" stroke="' + C.roomInk + '" stroke-width="2"/>' +
        "</g>" +

        // Wooden Top Shelf Plank + Brackets
        '<rect x="44" y="250" width="232" height="14" rx="6" fill="' + C.wood + '" stroke="' + C.roomInk + '" stroke-width="2.4"/>' +
        '<path d="M 72 264 L 72 280 M 248 264 L 248 280" stroke="' + C.woodDark + '" stroke-width="6" stroke-linecap="round"/>' +

        // --- SECOND SHELF (y=412) ---
        // Wrapped Make-A-Wish Gift Box with Ribbon
        '<g transform="translate(88 378)">' +
          '<rect x="-20" y="-8" width="40" height="40" rx="5" fill="' + C.lavender + '" stroke="' + C.roomInk + '" stroke-width="2.2"/>' +
          '<rect x="-4" y="-8" width="8" height="40" fill="' + C.star + '"/>' +
          '<rect x="-20" y="8" width="40" height="7" fill="' + C.star + '"/>' +
          '<path d="M 0 -8 C -12 -22, -20 -8, -4 -8 M 0 -8 C 12 -22, 20 -8, 4 -8" fill="' + C.star + '" stroke="' + C.roomInk + '" stroke-width="1.8"/>' +
        "</g>" +

        // Mini Blue Toy Vosvos Easter Egg sitting on shelf!
        '<g transform="translate(166 394)">' +
          '<path d="M -24 12 C -24 -4, -14 -16, 0 -16 C 14 -16, 22 -4, 26 6 L 26 12 Z" fill="' + C.sky + '" stroke="' + C.roomInk + '" stroke-width="2"/>' +
          '<path d="M -12 -2 C -10 -11, 8 -11, 12 -2 Z" fill="#E6F7FF" stroke="' + C.roomInk + '" stroke-width="1.5"/>' +
          '<circle cx="-13" cy="13" r="6" fill="#3B4252" stroke="' + C.roomInk + '" stroke-width="1.8"/>' +
          '<circle cx="13" cy="13" r="6" fill="#3B4252" stroke="' + C.roomInk + '" stroke-width="1.8"/>' +
          '<circle cx="-13" cy="13" r="2.2" fill="#FFF7E2"/>' +
          '<circle cx="13" cy="13" r="2.2" fill="#FFF7E2"/>' +
        "</g>" +

        // Colorful Storybook Stack on right end of shelf
        '<g transform="translate(232 372)">' +
          '<rect x="-18" y="4" width="11" height="34" rx="2" fill="' + C.teal + '" stroke="' + C.roomInk + '" stroke-width="1.8"/>' +
          '<rect x="-6" y="-2" width="12" height="40" rx="2" fill="' + C.pink + '" stroke="' + C.roomInk + '" stroke-width="1.8"/>' +
          '<rect x="7" y="6" width="11" height="32" rx="2" fill="#FFB627" stroke="' + C.roomInk + '" stroke-width="1.8"/>' +
        "</g>" +

        // Wooden Second Shelf Plank + Brackets
        '<rect x="44" y="410" width="232" height="14" rx="6" fill="' + C.wood + '" stroke="' + C.roomInk + '" stroke-width="2.4"/>' +
        '<path d="M 72 424 L 72 440 M 248 424 L 248 440" stroke="' + C.woodDark + '" stroke-width="6" stroke-linecap="round"/>' +

        // Right Wall Framed Cute Star Poster (below window, y=365..452)
        '<g transform="translate(410 408) rotate(3)">' +
          '<rect x="-38" y="-44" width="76" height="88" rx="8" fill="#FFFDF6" stroke="' + C.wood + '" stroke-width="6"/>' +
          '<rect x="-38" y="-44" width="76" height="88" rx="8" fill="none" stroke="' + C.roomInk + '" stroke-width="2"/>' +
          roundStar(0, -4, 21, 9.5, -8, C.star) +
          '<path d="M -20 26 L 20 26" stroke="' + C.teal + '" stroke-width="3.5" stroke-linecap="round" opacity="0.7"/>' +
        "</g>" +
      "</g>";

    // 5. Warm Wooden Toy-Room Floor + Cozy Woven Pastel Rug + Corner Toys & Extra Wish Box
    var floor =
      '<g>' +
        // Baseboard molding
        '<rect x="0" y="660" width="540" height="20" fill="#FFF6E2" stroke="' + C.roomInk + '" stroke-width="2.2"/>' +
        // Warm honey-wood floor planks
        '<rect x="0" y="680" width="540" height="280" fill="#F3C582"/>' +
        '<path d="M 0 726 L 540 726 M 0 778 L 540 778 M 0 834 L 540 834 M 0 894 L 540 894" stroke="#DA9E56" stroke-width="2" opacity="0.55"/>' +
        // Soft round woven playroom rug right under Yıldız!
        '<ellipse cx="270" cy="764" rx="205" ry="52" fill="#FFF6DC" stroke="' + C.teal + '" stroke-width="6" stroke-dasharray="14 8"/>' +
        '<ellipse cx="270" cy="764" rx="164" ry="38" fill="#BCEFE5" opacity="0.55"/>' +
        '<ellipse cx="270" cy="764" rx="112" ry="24" fill="#FFE28F" opacity="0.45"/>' +

        // Corner Extra Packed Wish Box (left background on floor)
        '<g transform="translate(68 656) rotate(-3)">' +
          '<rect x="-42" y="-34" width="84" height="62" rx="6" fill="' + C.boxFront + '" stroke="' + C.boxInk + '" stroke-width="2.4"/>' +
          '<rect x="-10" y="-34" width="20" height="62" fill="' + C.boxTape + '" opacity="0.82"/>' +
          roundStar(20, 6, 9, 4, 8, C.coral) +
        "</g>" +

        // Striped Pastel Bouncy Ball (right background on floor)
        '<g transform="translate(466 678)">' +
          '<circle cx="0" cy="0" r="28" fill="' + C.pink + '" stroke="' + C.roomInk + '" stroke-width="2.4"/>' +
          '<path d="M -24 -12 Q 0 6 24 -12 M -26 8 Q 0 22 26 8" fill="none" stroke="#FFF4B8" stroke-width="6" stroke-linecap="round"/>' +
          '<circle cx="0" cy="0" r="28" fill="none" stroke="' + C.roomInk + '" stroke-width="2.4"/>' +
        "</g>" +
      "</g>";

    return (
      '<g class="od-scene">' +
        stripes +
        '<g filter="url(#odRoomWobble-' + id + ')">' +
          win +
          shelves +
          floor +
          '<g class="od-bunting">' +
            '<path d="M 10 66 Q 270 124 530 66" fill="none" stroke="' + C.roomInk + '" stroke-width="2.6" stroke-linecap="round"/>' +
            flags +
            bulbs +
          "</g>" +
        "</g>" +
      "</g>"
    );
  }

  /* ---------- Dilek Kaşifi's Iconic Star Boots & Legs ---------- */
  function buildLeg(cls, x, y, far) {
    return (
      '<g transform="translate(' + x + " " + y + ')"><g class="od-leg ' + cls + '">' +
        '<path d="' + LEG_PATH + '" fill="' + (far ? C.starFar : C.star) + '"/>' +
        '<path d="M13 -8 Q15 18 9 44" fill="none" stroke="' + C.starShade + '" stroke-width="6" stroke-linecap="round" opacity="0.45"/>' +
        '<path d="M-19 42 Q0 49 19 42 L18 54 Q0 60 -18 54Z" fill="' + C.bootCuff + '"/>' +
        '<path d="M-17 53 Q0 59 17 53 C16 64 16 72 19 80 Q36 84 40 93 Q28 99 6 97 Q-15 97 -15 85 C-16 73 -16 63 -17 53Z" fill="' + (far ? C.bootFar : C.boot) + '"/>' +
        '<path d="M-14 92 Q10 99 38 93" fill="none" stroke="#B9481A" stroke-width="2.4" stroke-linecap="round" opacity="0.6"/>' +
        roundStar(2, 75, 7.5, 3.3, 8, C.bootStar) +
        roundStar(27, 89, 3.2, 1.4, -10, "#FFD24A") +
      "</g></g>"
    );
  }

  /* ---------- Kraft Wish Parcel Box ("Koli") Held Hugged in Both Arms ---------- */
  function buildWishBox(id) {
    return (
      '<g transform="translate(202 246)"><g class="od-box-rig">' +
        // Warm magic glow spilling out of the slightly open parcel top
        '<ellipse cx="0" cy="-42" rx="68" ry="26" fill="url(#odBoxGlow-' + id + ')"/>' +

        // Cute plush & gift peeking joyfully out of the open top flaps!
        '<g transform="translate(-26 -42) rotate(-14)">' +
          '<circle cx="-7" cy="-14" r="5.5" fill="#C47D44"/>' +
          '<circle cx="7" cy="-14" r="5.5" fill="#C47D44"/>' +
          '<circle cx="0" cy="-4" r="12" fill="#C47D44"/>' +
          '<circle cx="-3.5" cy="-6" r="1.6" fill="' + C.eye + '"/>' +
          '<circle cx="3.5" cy="-6" r="1.6" fill="' + C.eye + '"/>' +
          '<ellipse cx="0" cy="-1.5" rx="4.5" ry="3.2" fill="#F2D0A4"/>' +
        "</g>" +
        // Colorful wrapped mini present peeking on right side of box
        '<g transform="translate(26 -42) rotate(12)">' +
          '<rect x="-13" y="-14" width="26" height="26" rx="3" fill="' + C.teal + '"/>' +
          '<rect x="-3" y="-14" width="6" height="26" fill="' + C.star + '"/>' +
          '<rect x="-13" y="-3" width="26" height="6" fill="' + C.star + '"/>' +
        "</g>" +
        // Little pink star toy peeking in middle
        roundStar(2, -46, 11, 5, -8, C.pink) +

        // Box open interior shadow
        '<polygon points="-58,-34 58,-34 48,-22 -48,-22" fill="' + C.boxInner + '"/>' +

        // Slightly popped-up cardboard top flaps
        '<polygon points="-58,-34 -74,-50 0,-42 -2,-30" fill="' + C.boxTop + '" stroke="' + C.boxInk + '" stroke-width="2" stroke-linejoin="round"/>' +
        '<polygon points="58,-34 74,-50 0,-42 2,-30" fill="' + C.boxTop + '" stroke="' + C.boxInk + '" stroke-width="2" stroke-linejoin="round"/>' +

        // Main Kraft Cardboard Parcel Front Face
        '<rect x="-60" y="-32" width="120" height="94" rx="7" fill="' + C.boxFront + '" stroke="' + C.boxInk + '" stroke-width="2.4"/>' +
        // Subtle 3D cardboard side shade on left edge
        '<path d="M -60 -26 L -48 -26 L -48 62 L -56 62 Q -60 62 -60 56 Z" fill="' + C.boxSide + '" opacity="0.55"/>' +
        // Center kraft packing tape strip
        '<rect x="-12" y="-32" width="24" height="94" fill="' + C.boxTape + '" opacity="0.82"/>' +
        '<path d="M -12 -32 L -12 62 M 12 -32 L 12 62" stroke="' + C.boxInk + '" stroke-width="1.4" opacity="0.45"/>' +

        // Cute White Make-A-Wish Shipping Label Sticker cleanly below right hand!
        '<g transform="translate(30 40) rotate(-3) scale(0.9)">' +
          '<rect x="-22" y="-17" width="44" height="34" rx="4" fill="#FFFDF7" stroke="' + C.boxInk + '" stroke-width="1.6"/>' +
          '<text x="0" y="-3" text-anchor="middle" fill="#0057B8" font-family="Bricolage Grotesque, sans-serif" font-size="11.5" font-weight="800">MAW</text>' +
          '<path d="M -14 4 L 14 4 M -14 9 L 8 9 M -14 13 L 12 13" stroke="#8C6B50" stroke-width="2" stroke-linecap="round" opacity="0.7"/>' +
        "</g>" +

        // Cute golden star stamp cleanly below left hand
        roundStar(-35, 40, 10, 4.5, -10, "#FFE57A") +
      "</g></g>"
    );
  }

  /* ---------- Floating Wish Sparkles Rising from the Parcel Box ---------- */
  function buildRisingSparkles(rnd) {
    var cols = ["#FFF8C8", "#FFE26A", "#FF8FB8", "#6FE5D0", "#9E8BFF", "#FFFFFF"];
    var out = '<g transform="translate(270 572)">';
    for (var i = 0; i < 16; i++) {
      var x = (rnd() - 0.5) * 120;
      var y = (rnd() - 0.5) * 28;
      var dx = (rnd() - 0.5) * 70;
      var dy = -(75 + rnd() * 115);
      var dur = 2.0 + rnd() * 1.8;
      var col = cols[i % cols.length];
      var isStar = i % 3 === 0;
      var shape = isStar
        ? roundStar(x, y, 5.5 + rnd() * 4.5, 2.5 + rnd() * 2, rnd() * 40, col)
        : '<path d="' + starPath(x, y, 5 + rnd() * 5, 1.4, 0, 4) + '" fill="' + col + '"/>';
      out +=
        '<g class="od-spark" style="--dx:' + f(dx) + "px;--dy:" + f(dy) + "px;--dur:" + f(dur) + "s;animation-delay:-" + f(rnd() * dur) + 's">' +
          shape +
        "</g>";
    }
    return out + "</g>";
  }

  /* ---------- Dilek Kaşifi Star Carrying the Wish Box ---------- */
  function buildStarCarrier(id) {
    var hatch = "";
    for (var i = 0; i < 6; i++) {
      hatch += '<path d="M' + (222 + i * 5) + " " + (232 - i * 3) + ' l9 -12" stroke="' + C.starShade + '" stroke-width="2.4" stroke-linecap="round" opacity="0.4"/>';
    }

    return (
      // Soft ground shadow on the playroom rug (outside ink filter)
      '<g transform="translate(272 764)"><ellipse class="od-shadow" cx="0" cy="0" rx="82" ry="14" fill="#8C5B2B" opacity="0.22"/></g>' +

      // Scaled generously for 9:16 mobile centerpiece!
      '<g transform="translate(270 760) scale(1.18) translate(-202 -350)">' +
        '<g filter="url(#odStarInk-' + id + ')">' +
          '<g class="od-bob">' +
            '<g transform="translate(200 300)"><g class="od-waddle"><g transform="translate(-200 -300)">' +

              // 1. Dilek Kaşifi's signature walking legs + star boots!
              buildLeg("od-leg--a", 180, 256, true) +
              buildLeg("od-leg--b", 220, 256, false) +

              // 2. Exact Dilek Kaşifi golden star body + crayon highlights
              '<path d="' + BODY_PATH + '" fill="' + C.star + '"/>' +
              '<g clip-path="url(#odBodyClip-' + id + ')">' +
                '<path d="M214 92 Q238 140 254 196" fill="none" stroke="' + C.starShade + '" stroke-width="14" stroke-linecap="round" opacity="0.5"/>' +
                '<path d="M242 150 Q260 200 250 252" fill="none" stroke="' + C.starShade + '" stroke-width="16" stroke-linecap="round" opacity="0.45"/>' +
                '<path d="M190 96 Q176 128 167 162" fill="none" stroke="' + C.starHi + '" stroke-width="6" stroke-linecap="round" opacity="0.95"/>' +
                '<path d="M198 84 Q193 98 189 110" fill="none" stroke="' + C.starHi + '" stroke-width="4" stroke-linecap="round"/>' +
                hatch +
              "</g>" +

              // 3. Exact Dilek Kaşifi joyful face peeking happily RIGHT ABOVE the box!
              '<g transform="translate(4 -16)">' +
                '<path d="M174 150 Q181 145 188 150 M212 150 Q219 145 226 150" fill="none" stroke="' + C.eye + '" stroke-width="2.2" stroke-linecap="round"/>' +
                '<g class="od-eyes">' +
                  '<ellipse cx="183" cy="166" rx="7" ry="10" fill="' + C.eye + '"/>' +
                  '<ellipse cx="217" cy="166" rx="7" ry="10" fill="' + C.eye + '"/>' +
                  '<circle cx="185.6" cy="161.6" r="2.7" fill="#fff"/>' +
                  '<circle cx="219.6" cy="161.6" r="2.7" fill="#fff"/>' +
                  '<circle cx="181" cy="170" r="1.2" fill="#fff" opacity="0.8"/>' +
                  '<circle cx="215" cy="170" r="1.2" fill="#fff" opacity="0.8"/>' +
                "</g>" +
                '<ellipse cx="170" cy="185" rx="9.5" ry="5.8" fill="' + C.cheek + '" opacity="0.55"/>' +
                '<ellipse cx="231" cy="185" rx="9.5" ry="5.8" fill="' + C.cheek + '" opacity="0.55"/>' +
                '<path d="M189 181 Q200 202 211 181 Q200 185 189 181Z" fill="' + C.mouth + '"/>' +
                '<path d="M194 191 Q200 198.5 206 191 Q200 188 194 191Z" fill="' + C.tongue + '"/>' +
              "</g>" +

              // 4. Big Kraft Wish Box ("Koli") cradled right in Yıldız's arms!
              buildWishBox(id) +

              // 5. Both chubby golden star arms hugging firmly around the sides of the box!
              // Left hugging arm curving forward onto left edge of box
              '<path d="M 148 212 C 122 220, 120 256, 144 268 C 156 274, 168 264, 164 250 C 160 238, 152 232, 150 224 Z" fill="' + C.star + '"/>' +
              '<path d="M 136 232 Q 134 248 148 258" fill="none" stroke="' + C.starHi + '" stroke-width="3.6" stroke-linecap="round" opacity="0.85"/>' +

              // Right hugging arm curving forward onto right edge of box
              '<path d="M 254 212 C 280 220, 282 256, 258 268 C 246 274, 234 264, 238 250 C 242 238, 250 232, 252 224 Z" fill="' + C.star + '"/>' +
              '<path d="M 268 232 Q 270 248 256 258" fill="none" stroke="' + C.starShade + '" stroke-width="4" stroke-linecap="round" opacity="0.45"/>' +

            "</g></g></g>" +
          "</g>" +
        "</g>" +
      "</g>"
    );
  }

  function buildSvg(id) {
    var rnd = seeded(202655 + id * 13);
    return (
      '<svg class="od-svg" viewBox="0 0 540 960" preserveAspectRatio="xMidYMid slice" role="img" ' +
        'aria-label="Ofis Destek: Oyuncak odasında kucağında dilek kolisi taşıyarak yürüyen Yıldız">' +
        buildDefs(id) +
        buildToyRoom(id, rnd) +
        buildRisingSparkles(rnd) +
        buildStarCarrier(id) +
      "</svg>"
    );
  }

  /* ---------- Public API ---------- */
  function mount(container, options) {
    if (!container) return null;
    var opts = options || {};
    var id = ++instanceCount;
    var reduced = Boolean(global.matchMedia && global.matchMedia("(prefers-reduced-motion: reduce)").matches);

    var stage = document.createElement("div");
    stage.className = "od-stage";
    stage.innerHTML =
      buildSvg(id) +
      '<div class="od-halftone" aria-hidden="true"></div>' +
      '<div class="od-grain" aria-hidden="true"></div>';
    container.appendChild(stage);

    var boilEls = Array.prototype.slice.call(stage.querySelectorAll(".od-boil"));
    var seeds = [2, 5, 9, 13];
    var seedIdx = 0;
    var boilTimer = null;
    var paused = false;

    function startBoil() {
      if (boilTimer || reduced) return;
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

    var api = {
      el: stage,
      play: function () {
        paused = false;
        stage.classList.remove("is-paused");
        startBoil();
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
      setCycle: function (sec) {
        var s = Math.max(0.45, Math.min(2.4, Number(sec) || 1.05));
        stage.style.setProperty("--od-cycle", s + "s");
      },
      setScene: function (on) {
        stage.classList.toggle("od-stage--solo", !on);
      },
      destroy: function () {
        stopBoil();
        if (stage.parentNode) stage.parentNode.removeChild(stage);
      }
    };

    api.setCycle(opts.cycle || 1.05);
    api.setScene(opts.scene !== false);
    if (reduced || opts.autoplay === false) api.pause();
    else api.play();
    return api;
  }

  global.OfisDestek = { mount: mount, palette: C };
})(window);
