/* ==========================================================================
   @module 22-hastane.js
   @owns   "Hastane" — 9:16 dikey mobil Story animasyonu (Dilek Kaşifi stili).
           Sıcak pastel hastane odasında, yatağında mutlu bir çocuk ile
           yanındaki sandalyede oturan Dilek Kaşifi Yıldızı yatağın üstündeki
           resim defterine birlikte boya kalemleriyle resim çiziyor; çizdikçe
           kağıttan renkli hayal parıltıları yükseliyor.
   @usage  var hs = HastaneAnimasyon.mount(el, { speed: 1 });
           hs.play(); hs.pause(); hs.toggle(); hs.setSpeed(1.3); hs.destroy();
   ========================================================================== */
(function (global) {
  "use strict";

  var SVG_NS = "http://www.w3.org/2000/svg";
  var instanceCount = 0;

  // Dilek Kaşifi vibrant risograph & crayon palette + warm pediatric hospital tones
  var C = {
    star: "#FFCF3F",
    starFar: "#F4B42E",
    starHi: "#FFF4B8",
    starShade: "#F29A22",
    starInk: "#E0731A",
    roomInk: "#365B63",
    bedFrame: "#6ABAE6",
    bedDark: "#3B8EC2",
    blanket: "#5AC4F0",
    blanketHi: "#9AE0FF",
    pillow: "#FFFFFF",
    skin: "#FFDCC8",
    cheek: "#FF7896",
    hair: "#5C3A28",
    eye: "#33201A",
    mouth: "#D2302B",
    tongue: "#FF8C8C",
    pajama: "#FF8A7A",
    pajamaStripe: "#FFD6CC",
    boot: "#F2782A",
    bootFar: "#DE6620",
    bootCuff: "#FFA54A",
    bootStar: "#E42A2A",
    chair: "#D69054",
    chairDark: "#A66532",
    teal: "#33BFA9",
    coral: "#F25A48",
    lavender: "#9B87F5",
    pink: "#FF8FB8",
    magic: ["#FF8FB8", "#8E7CF2", "#3FE0C4", "#FF9A2E", "#FFE04B", "#6EC8FF", "#FFFFFF"]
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

  function roundStar(cx, cy, R, r, rot, fill, extra) {
    return (
      '<path d="' + starPath(cx, cy, R, r, rot) + '" fill="' + fill + '" stroke="' + fill +
      '" stroke-width="' + f(R * 0.3) + '" stroke-linejoin="round"' + (extra || "") + "/>"
    );
  }

  /* ---------- Exact Dilek Kaşifi Star Body Path ---------- */
  var STAR_BODY_PATH =
    "M160 165 Q186 92 196 76 Q200 68 204 76 Q214 92 240 165 Q258 205 252 240 " +
    "Q236 278 200 282 Q164 278 148 240 Q142 205 160 165Z";

  function detectIOS() {
    var nav = global.navigator || {};
    return /iP(ad|hone|od)/.test(nav.userAgent || "") ||
      (nav.platform === "MacIntel" && (nav.maxTouchPoints || 0) > 1);
  }

  function buildDefs(id, lite) {
    var filters = lite
      ? ""
      : (
        // Signature Dilek Kaşifi crayon outline + line-boil filter for Yıldız!
        '<filter id="hsStarInk-' + id + '" x="-15%" y="-15%" width="130%" height="130%" color-interpolation-filters="sRGB">' +
          '<feTurbulence class="hs-boil" type="fractalNoise" baseFrequency="0.035" numOctaves="1" seed="2" result="warp"/>' +
          '<feDisplacementMap in="SourceGraphic" in2="warp" scale="4.4" xChannelSelector="R" yChannelSelector="G" result="wob"/>' +
          '<feMorphology in="wob" operator="dilate" radius="2.3" result="fat"/>' +
          '<feFlood flood-color="' + C.starInk + '" result="inkColor"/>' +
          '<feComposite in="inkColor" in2="fat" operator="in" result="outline"/>' +
          '<feMerge><feMergeNode in="outline"/><feMergeNode in="wob"/></feMerge>' +
        "</filter>" +
        // Warm hand-drawn storybook wobble for hospital room & child
        '<filter id="hsRoomWobble-' + id + '" x="-8%" y="-8%" width="116%" height="116%" color-interpolation-filters="sRGB">' +
          '<feTurbulence class="hs-boil" type="fractalNoise" baseFrequency="0.032" numOctaves="1" seed="2" result="w"/>' +
          '<feDisplacementMap in="SourceGraphic" in2="w" scale="2.5" xChannelSelector="R" yChannelSelector="G"/>' +
        "</filter>"
      );
    return (
      "<defs>" +
        filters +
        '<radialGradient id="hsPaperGlow-' + id + '" cx="0.5" cy="0.5" r="0.5">' +
          '<stop offset="0" stop-color="#FFF9C4" stop-opacity="0.88"/>' +
          '<stop offset="0.55" stop-color="#7AF0DA" stop-opacity="0.32"/>' +
          '<stop offset="1" stop-color="#7AF0DA" stop-opacity="0"/>' +
        "</radialGradient>" +
        '<linearGradient id="hsWinSky-' + id + '" x1="0" y1="0" x2="0" y2="1">' +
          '<stop offset="0" stop-color="#7FD3FF"/>' +
          '<stop offset="1" stop-color="#DFF5FF"/>' +
        "</linearGradient>" +
        '<clipPath id="hsStarClip-' + id + '"><path d="' + STAR_BODY_PATH + '"/></clipPath>' +
        '<clipPath id="hsWinClip-' + id + '"><rect x="44" y="128" width="166" height="178" rx="18"/></clipPath>' +
      "</defs>"
    );
  }

  /* ---------- Warm Pediatric Hospital Room Backdrop (9:16 Vertical) ---------- */
  function buildHospitalRoom(id, lite) {
    return (
      "<g" + (lite ? "" : ' filter="url(#hsRoomWobble-' + id + ')"') + ">" +
        // Soft pastel mint wainscot wall lower band
        '<rect x="0" y="458" width="540" height="222" fill="#C6EDE3" opacity="0.72"/>' +
        '<line x1="0" y1="458" x2="540" y2="458" stroke="#8CCEC0" stroke-width="4"/>' +

        // Sunlit Hospital Window (upper left) with gentle sky, sun & drifting cloud!
        '<g>' +
          '<rect x="44" y="128" width="166" height="178" rx="18" fill="url(#hsWinSky-' + id + ')"/>' +
          '<g clip-path="url(#hsWinClip-' + id + ')">' +
            '<circle cx="170" cy="172" r="20" fill="#FFE875"/>' +
            '<g class="hs-win-cloud">' +
              '<path d="M 54 204 C 46 204, 46 190, 60 188 C 64 176, 84 174, 92 184 C 104 176, 122 182, 120 194 C 132 194, 132 206, 118 206 Z" fill="#FFFFFF" opacity="0.92"/>' +
            "</g>" +
          "</g>" +
          // Cozy pastel mint curtain tied back on left side of window
          '<path d="M 44 128 L 84 128 C 72 186, 62 240, 44 294 Z" fill="#FFF4C2" stroke="' + C.roomInk + '" stroke-width="2" opacity="0.88"/>' +
          '<rect x="44" y="128" width="166" height="178" rx="18" fill="none" stroke="#FFFFFF" stroke-width="8"/>' +
          '<path d="M 127 128 V306 M 44 217 H210" stroke="#FFFFFF" stroke-width="5.5"/>' +
          '<rect x="44" y="128" width="166" height="178" rx="18" fill="none" stroke="' + C.roomInk + '" stroke-width="2.4"/>' +
          '<rect x="36" y="302" width="182" height="13" rx="6" fill="#FFFFFF" stroke="' + C.roomInk + '" stroke-width="2.2"/>' +
        "</g>" +

        // Pediatric Hospital Wall Details (Upper Right): Gentle Heartbeat Monitor Card + Wall Cross Emblem!
        '<g transform="translate(268 148)">' +
          // Cute pastel hospital sign badge (mint circle + soft coral medical cross/heart)
          '<circle cx="16" cy="24" r="22" fill="#FFFFFF" stroke="' + C.roomInk + '" stroke-width="2.2"/>' +
          '<path d="M 16 12 V36 M 4 24 H28" stroke="' + C.teal + '" stroke-width="7" stroke-linecap="round"/>' +
          '<circle cx="16" cy="24" r="3" fill="#FFFFFF"/>' +
        "</g>" +

        // Cheerful Hospital Wall Monitor Screen with live pulsing happy heartbeat!
        '<g transform="translate(342 146)">' +
          '<rect x="0" y="0" width="144" height="96" rx="14" fill="#FFFFFF" stroke="' + C.roomInk + '" stroke-width="2.6"/>' +
          '<rect x="10" y="10" width="124" height="62" rx="8" fill="#1F4E5F"/>' +
          // Heartbeat ECG wave line
          '<path d="M 16 44 L 46 44 L 56 26 L 66 58 L 78 34 L 88 44 L 126 44" fill="none" stroke="#5BF0CE" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>' +
          // Pulsing little pink heart on monitor!
          '<g class="hs-monitor-heart" transform="translate(114 26)">' +
            '<path d="M 0 6 C -8 0, -10 -7, -4 -9 C -1 -10, 0 -7, 0 -6 C 0 -7, 1 -10, 4 -9 C 10 -7, 8 0, 0 6 Z" fill="#FF7B9C"/>' +
          "</g>" +
          '<circle cx="24" cy="83" r="4" fill="' + C.teal + '"/>' +
          '<circle cx="40" cy="83" r="4" fill="' + C.star + '"/>' +
          '<rect x="92" y="79" width="38" height="8" rx="4" fill="#D5ECE6"/>' +
        "</g>" +

        // Framed Children's Star Drawing pinned on hospital wall (below monitor)
        '<g transform="translate(414 328) rotate(3)">' +
          '<rect x="-44" y="-48" width="88" height="96" rx="8" fill="#FFFDF6" stroke="' + C.chair + '" stroke-width="5"/>' +
          '<rect x="-44" y="-48" width="88" height="96" rx="8" fill="none" stroke="' + C.roomInk + '" stroke-width="2"/>' +
          '<path d="M -26 8 Q 0 -18 26 8" fill="none" stroke="' + C.coral + '" stroke-width="4.5" stroke-linecap="round"/>' +
          '<path d="M -20 12 Q 0 -8 20 12" fill="none" stroke="' + C.star + '" stroke-width="4.5" stroke-linecap="round"/>' +
          '<path d="M -14 16 Q 0 2 14 16" fill="none" stroke="' + C.teal + '" stroke-width="4.5" stroke-linecap="round"/>' +
          roundStar(14, -22, 11, 4.8, 12, C.star) +
        "</g>" +

        // Gentle Pediatric IV Stand ("serum askısı") behind bed head (left side, x=54)
        '<g transform="translate(56 356)">' +
          '<line x1="0" y1="0" x2="0" y2="335" stroke="#8FAEB8" stroke-width="5" stroke-linecap="round"/>' +
          '<path d="M -18 8 Q 0 -8 18 8" fill="none" stroke="#8FAEB8" stroke-width="4.5" stroke-linecap="round"/>' +
          // Clear IV drip bag with cute golden star sticker!
          '<rect x="6" y="10" width="24" height="40" rx="7" fill="#E3F7FF" stroke="' + C.roomInk + '" stroke-width="2"/>' +
          '<rect x="8" y="24" width="20" height="24" rx="5" fill="#9EE2FF" opacity="0.72"/>' +
          roundStar(18, 32, 6, 2.6, 0, C.star) +
          // Delicate curly IV tube
          '<path d="M 18 50 C 18 88, 38 112, 54 146" fill="none" stroke="#B6DCE8" stroke-width="2.2" stroke-linecap="round"/>' +
          // Wheeled stand base
          '<path d="M -22 335 H22" stroke="#8FAEB8" stroke-width="5" stroke-linecap="round"/>' +
        "</g>" +

        // Two Cheerful Pastel Balloons tied to the bed headboard, bobbing gently!
        '<g class="hs-balloons" transform="translate(106 392)">' +
          '<path d="M -10 -34 Q -4 34 4 104 M 22 -48 Q 16 28 4 104" fill="none" stroke="' + C.roomInk + '" stroke-width="1.6" opacity="0.65"/>' +
          '<ellipse cx="-12" cy="-56" rx="22" ry="26" fill="' + C.pink + '" stroke="' + C.roomInk + '" stroke-width="2.2"/>' +
          '<path d="M -20 -68 Q -18 -74 -12 -74" fill="none" stroke="#FFFFFF" stroke-width="3" stroke-linecap="round" opacity="0.8"/>' +
          '<ellipse cx="22" cy="-70" rx="24" ry="28" fill="' + C.star + '" stroke="' + C.roomInk + '" stroke-width="2.2"/>' +
          '<path d="M 12 -82 Q 16 -88 22 -88" fill="none" stroke="#FFFFFF" stroke-width="3" stroke-linecap="round" opacity="0.8"/>' +
        "</g>" +

        // Warm Honey-Wood Floor & Soft Hospital Rug
        '<rect x="0" y="674" width="540" height="286" fill="#F0CD92"/>' +
        '<path d="M 0 718 H540 M 0 772 H540 M 0 830 H540 M 0 894 H540" stroke="#D8AD6A" stroke-width="2" opacity="0.5"/>' +
        '<ellipse cx="272" cy="762" rx="236" ry="44" fill="#FFF8E2" stroke="' + C.teal + '" stroke-width="4" stroke-dasharray="12 8" opacity="0.86"/>' +
      "</g>"
    );
  }

  /* ---------- Hospital Bed + Happy Child Drawing on Bed Tray ---------- */
  function buildBedAndChild(id, lite) {
    return (
      "<g" + (lite ? "" : ' filter="url(#hsRoomWobble-' + id + ')"') + ">" +
        // Bed floor shadow
        '<ellipse cx="194" cy="756" rx="146" ry="20" fill="#B5894A" opacity="0.26"/>' +

        // --- HOSPITAL BED BACK FRAME & HEADBOARD (Left side, x=58..330) ---
        '<rect x="64" y="486" width="18" height="260" rx="8" fill="' + C.bedFrame + '" stroke="' + C.roomInk + '" stroke-width="2.6"/>' +
        '<rect x="310" y="576" width="16" height="170" rx="7" fill="' + C.bedFrame + '" stroke="' + C.roomInk + '" stroke-width="2.6"/>' +
        // Hospital bed rolling caster wheels
        '<circle cx="73" cy="752" r="10" fill="#465A66" stroke="' + C.roomInk + '" stroke-width="2"/>' +
        '<circle cx="318" cy="752" r="10" fill="#465A66" stroke="' + C.roomInk + '" stroke-width="2"/>' +

        // Fluffy Stacked White Hospital Pillows behind the happy child!
        '<path d="M 80 518 C 80 492, 134 486, 154 516 L 154 612 L 80 612 Z" fill="#FFFFFF" stroke="' + C.roomInk + '" stroke-width="2.4" stroke-linejoin="round"/>' +
        '<path d="M 94 532 C 102 512, 132 514, 146 534" fill="none" stroke="#DCEFF5" stroke-width="4" stroke-linecap="round"/>' +

        // --- HAPPY CHILD SITTING UP IN BED! ---
        '<g class="hs-child" transform="translate(154 558)">' +
          // Cozy coral-striped pajama torso leaning cheerfully forward toward the drawing pad
          '<path d="M -26 4 C -24 -22, 18 -24, 28 2 L 36 52 L -28 52 Z" fill="' + C.pajama + '" stroke="' + C.roomInk + '" stroke-width="2.4" stroke-linejoin="round"/>' +
          '<path d="M -24 12 H30 M -25 26 H32 M -26 40 H34" stroke="' + C.pajamaStripe + '" stroke-width="4" opacity="0.82"/>' +

          // Happy Child Head (tousled warm brown hair, beaming eyes, rosy cheeks, huge smile!)
          '<g class="hs-child-head" transform="translate(2 -40) rotate(5)">' +
            // Fluffy tousled hair back
            '<circle cx="-18" cy="-4" r="14" fill="' + C.hair + '"/>' +
            '<circle cx="0" cy="0" r="28" fill="' + C.skin + '" stroke="' + C.roomInk + '" stroke-width="2.5"/>' +
            // Playful tousled hair fringe on top
            '<path d="M -28 -6 C -26 -30, 8 -36, 26 -16 C 18 -18, 12 -22, 4 -16 C -4 -22, -16 -16, -24 -6 Z" ' +
              'fill="' + C.hair + '" stroke="' + C.roomInk + '" stroke-width="2.2" stroke-linejoin="round"/>' +
            // Big joyful sparkling eyes looking warmly toward the drawing paper!
            '<g class="hs-blink">' +
              '<ellipse cx="2" cy="-2" rx="4.2" ry="5.4" fill="' + C.eye + '"/>' +
              '<ellipse cx="18" cy="-2" rx="4.2" ry="5.4" fill="' + C.eye + '"/>' +
              '<circle cx="3.4" cy="-4.2" r="1.6" fill="#FFFFFF"/>' +
              '<circle cx="19.4" cy="-4.2" r="1.6" fill="#FFFFFF"/>' +
            "</g>" +
            '<path d="M -4 -12 Q 2 -16 8 -12 M 13 -12 Q 19 -16 24 -12" fill="none" stroke="' + C.hair + '" stroke-width="2" stroke-linecap="round"/>' +
            // Warm rosy cheeks
            '<ellipse cx="-7" cy="8" rx="6.2" ry="4" fill="' + C.cheek + '" opacity="0.62"/>' +
            '<ellipse cx="23" cy="8" rx="5.6" ry="3.8" fill="' + C.cheek + '" opacity="0.62"/>' +
            // Big happy open smile!
            '<path d="M 3 8 Q 11 22 19 8 Q 11 11 3 8 Z" fill="' + C.mouth + '"/>' +
            '<path d="M 7 14 Q 11 19 15 14 Q 11 12 7 14 Z" fill="' + C.tongue + '"/>' +
          "</g>" +
        "</g>" +

        // Soft Mattress & Cozy Sky-Blue Star-Patterned Hospital Blanket!
        '<rect x="76" y="618" width="242" height="66" rx="14" fill="#FFFFFF" stroke="' + C.roomInk + '" stroke-width="2.4"/>' +
        '<path d="M 118 602 C 186 588, 266 594, 322 612 L 322 686 Q 214 694 114 684 Z" fill="' + C.blanket + '" stroke="' + C.roomInk + '" stroke-width="2.5" stroke-linejoin="round"/>' +
        // Soft blanket fold & cute little yellow stars printed on blanket
        '<path d="M 122 612 C 184 598, 256 604, 314 620" fill="none" stroke="' + C.blanketHi + '" stroke-width="6" stroke-linecap="round" opacity="0.8"/>' +
        roundStar(166, 650, 8, 3.5, -10, "#FFF2A6") +
        roundStar(232, 662, 7.5, 3.3, 14, "#FFF2A6") +
        roundStar(286, 646, 8, 3.5, -6, "#FFF2A6") +

        // Hospital Bed Base Frame & Friendly Side Safety Rail
        '<rect x="66" y="678" width="258" height="24" rx="10" fill="' + C.bedFrame + '" stroke="' + C.roomInk + '" stroke-width="2.6"/>' +
        '<path d="M 104 678 V646 Q 104 636 116 636 H228 Q 240 636 240 646 V678" fill="none" stroke="#FFFFFF" stroke-width="7" stroke-linecap="round"/>' +
        '<path d="M 104 678 V646 Q 104 636 116 636 H228 Q 240 636 240 646 V678" fill="none" stroke="' + C.roomInk + '" stroke-width="2.2" stroke-linecap="round"/>' +

        // --- DRAWING SKETCHBOOK PAD RESTING ON THE BED BETWEEN THE CHILD & YILDIZ! ---
        '<g class="hs-drawing-pad" transform="translate(268 594)">' +
          // Soft warm imagination glow radiating off their shared drawing!
          '<ellipse class="hs-pad-glow" cx="0" cy="-12" rx="76" ry="38" fill="url(#hsPaperGlow-' + id + ')"/>' +
          // Wooden bed lap-desk tray
          '<path d="M -78 14 L 78 14 L 86 24 L -86 24 Z" fill="' + C.chair + '" stroke="' + C.roomInk + '" stroke-width="2.4" stroke-linejoin="round"/>' +
          // White drawing paper sheet tilted gently on the bed tray
          '<polygon points="-66,14 -50,-28 56,-28 70,14" fill="#FFFDF8" stroke="' + C.roomInk + '" stroke-width="2.3" stroke-linejoin="round"/>' +
          // Cute colorful crayon drawing emerging on their paper (rainbow + golden star + sun)!
          '<path class="hs-art-rainbow" d="M -38 4 Q -14 -20 10 4" fill="none" stroke="' + C.coral + '" stroke-width="4.2" stroke-linecap="round"/>' +
          '<path class="hs-art-rainbow2" d="M -31 5 Q -14 -12 3 5" fill="none" stroke="' + C.star + '" stroke-width="3.8" stroke-linecap="round"/>' +
          '<path class="hs-art-star" d="' + starPath(28, -8, 12, 5.2, 8, 5) + '" fill="' + C.star + '" stroke="' + C.starInk + '" stroke-width="1.5" stroke-linejoin="round"/>' +
          // Loose colorful crayons resting beside the paper
          '<rect x="-64" y="6" width="16" height="4.5" rx="2" transform="rotate(-14 -64 6)" fill="' + C.lavender + '" stroke="' + C.roomInk + '" stroke-width="1.2"/>' +
          '<rect x="46" y="4" width="16" height="4.5" rx="2" transform="rotate(18 46 4)" fill="' + C.teal + '" stroke="' + C.roomInk + '" stroke-width="1.2"/>' +
        "</g>" +

        // --- CHILD'S ANIMATED DRAWING ARM + CORAL CRAYON (Drawing on left side of paper!) ---
        '<g class="hs-child-arm" transform="translate(174 574)">' +
          '<path d="M 0 0 Q 28 18 58 14" fill="none" stroke="' + C.pajama + '" stroke-width="15" stroke-linecap="round"/>' +
          '<path d="M 0 0 Q 28 18 58 14" fill="none" stroke="' + C.roomInk + '" stroke-width="2.3" stroke-linecap="round"/>' +
          // Little hand gripping coral-red crayon
          '<circle cx="62" cy="14" r="8.5" fill="' + C.skin + '" stroke="' + C.roomInk + '" stroke-width="2.2"/>' +
          '<g transform="translate(68 16) rotate(36)">' +
            '<rect x="-4" y="-16" width="8" height="22" rx="2" fill="' + C.coral + '" stroke="' + C.roomInk + '" stroke-width="1.8"/>' +
            '<polygon points="-4,6 4,6 0,14" fill="' + C.coral + '" stroke="' + C.roomInk + '" stroke-width="1.6"/>' +
            '<rect x="-4" y="-8" width="8" height="4" fill="#FFF3B8"/>' +
          "</g>" +
        "</g>" +
      "</g>"
    );
  }

  /* ---------- Wooden Visitor Chair + Seated Dilek Kaşifi Star Drawing With Child! ---------- */
  function buildChairAndStar(id, lite) {
    var hatch = "";
    for (var i = 0; i < 5; i++) {
      hatch += '<path d="M' + (222 + i * 5) + " " + (230 - i * 3) + ' l9 -12" stroke="' + C.starShade + '" stroke-width="2.4" stroke-linecap="round" opacity="0.4"/>';
    }
    var starStroke = lite ? ' stroke="' + C.starInk + '" stroke-width="3.2" stroke-linejoin="round" paint-order="stroke"' : "";

    return (
      '<g>' +
        // Chair shadow on floor
        '<ellipse cx="424" cy="756" rx="68" ry="15" fill="#B5894A" opacity="0.26"/>' +

        // --- WOODEN VISITOR CHAIR BESIDE THE HOSPITAL BED (Backrest + Legs + Seat) ---
        "<g" + (lite ? "" : ' filter="url(#hsRoomWobble-' + id + ')"') + ">" +
          // Chair backrest on right side
          '<rect x="454" y="514" width="18" height="148" rx="8" fill="' + C.chair + '" stroke="' + C.roomInk + '" stroke-width="2.5"/>' +
          '<rect x="444" y="534" width="28" height="16" rx="6" fill="' + C.chairDark + '" stroke="' + C.roomInk + '" stroke-width="2.2"/>' +
          '<rect x="444" y="576" width="28" height="16" rx="6" fill="' + C.chairDark + '" stroke="' + C.roomInk + '" stroke-width="2.2"/>' +
          // Chair back legs
          '<rect x="374" y="652" width="14" height="102" rx="6" fill="' + C.chairDark + '" stroke="' + C.roomInk + '" stroke-width="2.4"/>' +
          '<rect x="456" y="652" width="14" height="102" rx="6" fill="' + C.chairDark + '" stroke="' + C.roomInk + '" stroke-width="2.4"/>' +
          // Chair wooden seat cushion
          '<rect x="358" y="642" width="120" height="18" rx="8" fill="' + C.chair + '" stroke="' + C.roomInk + '" stroke-width="2.5"/>' +
          // Crossbar between legs
          '<rect x="384" y="704" width="76" height="10" rx="4" fill="' + C.chair + '" stroke="' + C.roomInk + '" stroke-width="2.2"/>' +
        "</g>" +

        // --- EXACT DİLEK KAŞİFİ GOLDEN STAR SEATED ON THE CHAIR, DRAWING ON THE BED! ---
        '<g class="hs-star-rig" transform="translate(414 634) scale(0.95) translate(-200 -266)">' +
          "<g" + (lite ? "" : ' filter="url(#hsStarInk-' + id + ')"') + ">" +

            // 1. Swinging Seated Star Boots dangling happily off the front of the chair!
            '<g class="hs-boot-a" transform="translate(174 268)">' +
              '<path d="M -16 -8 L -32 34 L -10 42 L 10 -4 Z" fill="' + C.starFar + '"' + starStroke + "/>" +
              '<path d="M -38 28 L -10 38 L -20 56 C -34 62, -52 54, -46 42 Z" fill="' + C.bootFar + '"' + starStroke + "/>" +
              roundStar(-30, 46, 5.8, 2.5, -10, C.bootStar) +
            "</g>" +
            '<g class="hs-boot-b" transform="translate(198 270)">' +
              '<path d="M -14 -8 L -26 36 L -4 44 L 12 -4 Z" fill="' + C.star + '"' + starStroke + "/>" +
              '<path d="M -34 30 L -4 40 L -14 58 C -28 64, -48 56, -42 44 Z" fill="' + C.boot + '"' + starStroke + "/>" +
              roundStar(-24, 48, 6.2, 2.7, 10, C.bootStar) +
            "</g>" +

            // 2. Exact Dilek Kaşifi Star Body (tilted gently left toward the child & drawing pad!)
            '<g class="hs-star-body" transform="translate(200 240) rotate(-9) translate(-200 -240)">' +
              // Back little golden arm resting gently on chair side
              '<path d="M 244 206 C 266 218, 268 244, 250 250 C 238 254, 232 238, 238 220 Z" fill="' + C.starFar + '"' + starStroke + "/>" +

              // Main golden star body
              '<path d="' + STAR_BODY_PATH + '" fill="' + C.star + '"' + starStroke + "/>" +
              '<g clip-path="url(#hsStarClip-' + id + ')">' +
                '<path d="M214 92 Q238 140 254 196" fill="none" stroke="' + C.starShade + '" stroke-width="14" stroke-linecap="round" opacity="0.5"/>' +
                '<path d="M190 96 Q176 128 167 162" fill="none" stroke="' + C.starHi + '" stroke-width="6" stroke-linecap="round" opacity="0.95"/>' +
                '<path d="M198 84 Q193 98 189 110" fill="none" stroke="' + C.starHi + '" stroke-width="4" stroke-linecap="round"/>' +
                hatch +
              "</g>" +

              // Exact Dilek Kaşifi Face (facing LEFT warmly toward the child & sketchbook!)
              '<g transform="translate(-8 0)">' +
                '<path d="M174 150 Q181 145 188 150 M212 150 Q219 145 226 150" fill="none" stroke="' + C.eye + '" stroke-width="2.2" stroke-linecap="round"/>' +
                '<g class="hs-blink hs-blink--star">' +
                  '<ellipse cx="183" cy="166" rx="7" ry="10" fill="' + C.eye + '"/>' +
                  '<ellipse cx="217" cy="166" rx="7" ry="10" fill="' + C.eye + '"/>' +
                  '<circle cx="180.6" cy="161.6" r="2.7" fill="#fff"/>' +
                  '<circle cx="214.6" cy="161.6" r="2.7" fill="#fff"/>' +
                  '<circle cx="185" cy="170" r="1.2" fill="#fff" opacity="0.8"/>' +
                  '<circle cx="219" cy="170" r="1.2" fill="#fff" opacity="0.8"/>' +
                "</g>" +
                '<ellipse cx="170" cy="185" rx="9.5" ry="5.8" fill="' + C.cheek + '" opacity="0.55"/>' +
                '<ellipse cx="231" cy="185" rx="9.5" ry="5.8" fill="' + C.cheek + '" opacity="0.55"/>' +
                '<path d="M189 181 Q200 202 211 181 Q200 185 189 181Z" fill="' + C.mouth + '"/>' +
                '<path d="M194 191 Q200 198.5 206 191 Q200 188 194 191Z" fill="' + C.tongue + '"/>' +
              "</g>" +

              // 3. YILDIZ'S ANIMATED DRAWING ARM REACHING RIGHT ONTO THE WHITE SKETCHBOOK PAPER!
              '<g class="hs-star-arm" transform="translate(158 202)">' +
                '<path d="M 14 -12 C -20 -18, -66 -12, -96 0 C -110 6, -104 22, -86 20 C -54 14, -18 12, 16 14 Z" fill="' + C.star + '"' + starStroke + "/>" +
                '<path d="M -18 -4 Q -54 -4 -84 8" fill="none" stroke="' + C.starHi + '" stroke-width="4" stroke-linecap="round" opacity="0.85"/>' +
                // Turquoise crayon held right in Yıldız's golden star tip, drawing on the bed sketchbook paper!
                '<g transform="translate(-98 10) rotate(-30)">' +
                  '<rect x="-4.5" y="-18" width="9" height="24" rx="2.5" fill="' + C.teal + '"/>' +
                  '<polygon points="-4.5,6 4.5,6 0,16" fill="' + C.teal + '"/>' +
                  '<rect x="-4.5" y="-9" width="9" height="4.5" fill="#FFF3B8"/>' +
                "</g>" +
              "</g>" +
            "</g>" +
          "</g>" +
        "</g>" +
      "</g>"
    );
  }

  /* ---------- Full 9:16 Vertical Hospital SVG ---------- */
  function buildMarkup(id, lite) {
    return (
      '<svg class="hs-svg" viewBox="0 0 540 960" preserveAspectRatio="xMidYMid meet" role="img" ' +
        'aria-label="Hastane: yatağında mutlu bir çocuk ve yanındaki sandalyede oturan Yıldız yatak üzerinde birlikte resim çiziyor">' +
        buildDefs(id, lite) +
        buildHospitalRoom(id, lite) +
        buildBedAndChild(id, lite) +
        buildChairAndStar(id, lite) +
        // Rising rainbow/star imagination sparkles floating UP from their shared drawing!
        '<g class="hs-magic-sparks"></g>' +
      "</svg>"
    );
  }

  /* ---------- Mount & Unified 60fps Drawing + Magic Engine ---------- */
  function mount(container, options) {
    if (!container) return null;
    var opts = options || {};
    var id = ++instanceCount;
    var rnd = seeded(202691 + id * 41);
    var reduced = Boolean(global.matchMedia && global.matchMedia("(prefers-reduced-motion: reduce)").matches);
    var lite = detectIOS();

    var stage = document.createElement("div");
    stage.className = "hs-stage" + (lite ? " hs-stage--ios" : "");
    stage.innerHTML =
      buildMarkup(id, lite) +
      '<div class="hs-halftone" aria-hidden="true"></div>' +
      (lite ? "" : '<div class="hs-grain" aria-hidden="true"></div>');
    container.appendChild(stage);

    var winCloud = stage.querySelector(".hs-win-cloud");
    var balloons = stage.querySelector(".hs-balloons");
    var monHeart = stage.querySelector(".hs-monitor-heart");
    var childHead = stage.querySelector(".hs-child-head");
    var childArm = stage.querySelector(".hs-child-arm");
    var starBody = stage.querySelector(".hs-star-body");
    var starArm = stage.querySelector(".hs-star-arm");
    var bootA = stage.querySelector(".hs-boot-a");
    var bootB = stage.querySelector(".hs-boot-b");
    var padGlow = stage.querySelector(".hs-pad-glow");
    var artStar = stage.querySelector(".hs-art-star");
    var sparksGroup = stage.querySelector(".hs-magic-sparks");
    var boilEls = lite ? [] : Array.prototype.slice.call(stage.querySelectorAll(".hs-boil"));

    // --- Rising Imagination Sparkles (Dilek Kaşifi pastel stars, hearts & crayon dashes!) ---
    var sparks = [];
    var sparkTotal = lite ? 14 : 26;
    for (var i = 0; i < sparkTotal; i++) {
      var roll = rnd();
      var kind = "spark4";
      if (roll < 0.38) kind = "star5";
      else if (roll < 0.56) kind = "heart";
      else if (roll < 0.74) kind = "dash";

      var col = C.magic[Math.floor(rnd() * C.magic.length)];
      var node;
      if (kind === "star5") {
        var R = 5 + rnd() * 7;
        node = el("path", {
          d: starPath(0, 0, R, R * 0.46, 0, 5),
          fill: col === "#FFFFFF" ? "#FFE04B" : col,
          stroke: C.starInk,
          "stroke-width": "0.8",
          "stroke-linejoin": "round"
        }, sparksGroup);
      } else if (kind === "heart") {
        node = el("path", {
          d: "M 0 6 C -8 0, -9 -7, -4 -9 C -1 -10, 0 -7, 0 -6 C 0 -7, 1 -10, 4 -9 C 9 -7, 8 0, 0 6 Z",
          fill: rnd() > 0.5 ? "#FF8FB8" : "#FF6B7A"
        }, sparksGroup);
      } else if (kind === "dash") {
        var len = 10 + rnd() * 14;
        node = el("line", {
          x1: f(-len * 0.5),
          y1: "0",
          x2: f(len * 0.5),
          y2: "0",
          stroke: col,
          "stroke-width": f(2.6 + rnd() * 2),
          "stroke-linecap": "round"
        }, sparksGroup);
      } else {
        var sR = 4.5 + rnd() * 5.5;
        node = el("path", {
          d: starPath(0, 0, sR, sR * 0.25, 0, 4),
          fill: col
        }, sparksGroup);
      }

      sparks.push({
        node: node,
        kind: kind,
        life: rnd(),
        lifeSpeed: 0.24 + rnd() * 0.28,
        spawnOffX: (rnd() - 0.5) * 96,
        driftX: (rnd() - 0.5) * 110,
        riseY: 140 + rnd() * 170,
        swayAmp: 8 + rnd() * 16,
        swayFreq: 2.5 + rnd() * 4,
        phase: rnd() * Math.PI * 2,
        rotSpeed: (rnd() - 0.5) * 110,
        scale: 0.55 + rnd() * 0.65
      });
    }

    var simTime = 1.1;
    var speed = Math.max(0.35, Math.min(2.2, Number(opts.speed) || 1));
    var paused = false;
    var rafId = null;
    var lastTs = performance.now();
    var frameAcc = 0;
    var boilTimer = null;
    var boilSeeds = [2, 5, 9, 13];
    var boilIdx = 0;

    function startBoil() {
      if (boilTimer || reduced || lite || !boilEls.length) return;
      boilTimer = setInterval(function () {
        boilIdx = (boilIdx + 1) % boilSeeds.length;
        for (var bi = 0; bi < boilEls.length; bi++) {
          boilEls[bi].setAttribute("seed", String(boilSeeds[boilIdx]));
        }
      }, 135);
    }

    function stopBoil() {
      if (boilTimer) {
        clearInterval(boilTimer);
        boilTimer = null;
      }
    }

    function renderFrame(t) {
      // 1. Happy child actively drawing with coral crayon on left half of the bed sketchbook!
      var cDrawX = Math.sin(t * 4.4) * 8.5;
      var cDrawY = Math.cos(t * 8.8) * 3.8;
      var cArmRot = Math.sin(t * 4.4) * 5.5;
      childArm.setAttribute("transform", "translate(" + f(174 + cDrawX) + " " + f(574 + cDrawY) + ") rotate(" + f(cArmRot) + ")");
      childHead.setAttribute("transform", "translate(2 " + f(-40 + Math.sin(t * 2.4) * 2) + ") rotate(" + f(5 + Math.sin(t * 2.2) * 3.2) + ")");

      // 2. Dilek Kaşifi Star sitting on the chair, happily drawing together with turquoise crayon!
      var sBodyRot = -9 + Math.sin(t * 2.1) * 2.6;
      starBody.setAttribute("transform", "translate(200 240) rotate(" + f(sBodyRot) + ") translate(-200 -240)");

      var sDrawX = Math.cos(t * 4.8) * 9.5;
      var sDrawY = Math.sin(t * 9.6) * 4.2;
      var sArmRot = Math.sin(t * 4.8) * 5.2;
      starArm.setAttribute("transform", "translate(" + f(158 + sDrawX) + " " + f(202 + sDrawY) + ") rotate(" + f(sArmRot) + ")");

      // Happy swinging orange boots dangling off the chair!
      bootA.setAttribute("transform", "translate(174 268) rotate(" + f(Math.sin(t * 3.4) * 10) + ")");
      bootB.setAttribute("transform", "translate(198 270) rotate(" + f(-Math.sin(t * 3.4) * 10) + ")");

      // 3. Drawing paper magic glow & star doodle gentle pulse
      var pGlow = 0.65 + 0.35 * Math.sin(t * 3.2);
      padGlow.setAttribute("opacity", f(pGlow));
      artStar.setAttribute("opacity", f(0.8 + 0.2 * Math.sin(t * 4.5)));

      // 4. Hospital room living details: swaying balloons, drifting window cloud & pulsing heart!
      balloons.setAttribute("transform", "translate(" + f(106 + Math.sin(t * 1.4) * 4) + " " + f(392 + Math.cos(t * 1.8) * 5) + ") rotate(" + f(Math.sin(t * 1.4) * 3.2) + ")");
      var cloudX = ((t * 9) % 190) - 50;
      winCloud.setAttribute("transform", "translate(" + f(cloudX) + " 0)");
      var hScale = 0.88 + 0.22 * Math.pow(0.5 + 0.5 * Math.sin(t * 5.2), 3);
      monHeart.setAttribute("transform", "translate(114 26) scale(" + f(hScale) + ")");

      // 5. Rising colorful imagination sparkles floating up from their shared drawing!
      for (var si = 0; si < sparks.length; si++) {
        var sp = sparks[si];
        var u = sp.life;
        var sx = 268 + sp.spawnOffX + u * sp.driftX + Math.sin(u * sp.swayFreq + sp.phase) * sp.swayAmp * u;
        var sy = 576 - Math.pow(u, 0.92) * sp.riseY;

        var alpha;
        if (u < 0.14) alpha = u / 0.14;
        else if (u > 0.7) alpha = Math.max(0, (1 - u) / 0.3);
        else alpha = 1;

        var sc = sp.scale * (0.45 + Math.sin(u * Math.PI) * 0.72);
        var rot = t * sp.rotSpeed + sp.phase * 40;
        sp.node.setAttribute("transform", "translate(" + f(sx) + " " + f(sy) + ") rotate(" + f(rot) + ") scale(" + f(sc) + ")");
        sp.node.setAttribute("opacity", f(alpha * 0.92));
      }
    }

    function tick(now) {
      var dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;

      if (!paused) {
        var step = dt * speed;
        simTime += step;
        for (var i = 0; i < sparks.length; i++) {
          sparks[i].life += step * sparks[i].lifeSpeed;
          if (sparks[i].life >= 1) sparks[i].life -= 1;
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

  global.HastaneAnimasyon = { mount: mount, palette: C };
})(window);
