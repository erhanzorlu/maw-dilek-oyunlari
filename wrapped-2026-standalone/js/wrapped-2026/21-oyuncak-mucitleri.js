/* ==========================================================================
   @module 21-oyuncak-mucitleri.js
   @owns   "Oyuncak Mucitleri" — 9:16 dikey mobil Story animasyonu.
           El yapımı peluş oyuncak Yıldız, elinde gümüş iğne ve kırmızı iple
           kendi yanındaki açık dikiş yerini özenle dikerken, dikiş aralığından
           yumuşacık beyaz pamuklar kabarıp yere dökülüyor.
   @usage  var om = OyuncakMucitleri.mount(el, { speed: 1 });
           om.play(); om.pause(); om.toggle(); om.setSpeed(1.3); om.destroy();
   ========================================================================== */
(function (global) {
  "use strict";

  var SVG_NS = "http://www.w3.org/2000/svg";
  var instanceCount = 0;

  var P = {
    ink: "#5C3724",
    starBase: "#FFD048",
    starLight: "#FFF0A8",
    starDeep: "#EC9F22",
    stitchWarm: "#B8661D",
    threadRed: "#E03B36",
    threadDark: "#A62020",
    needleSilver: "#E8EFF5",
    needleDark: "#7D8C9C",
    cotton: "#FFFFFF",
    cottonSoft: "#F5F2EC",
    cottonEdge: "#D4CDC3",
    cheek: "#FF859E",
    buttonDark: "#3F261B",
    patchMint: "#67D4BE",
    patchCoral: "#FF8A7A",
    wood: "#C98D54",
    woodDark: "#9A6132",
    woodLight: "#E8BC8A",
    teal: "#39B8A6",
    sky: "#62C4F2",
    lavender: "#A694F5"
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

  /* ---------- Plump Huggable Plushie 5-Point Star Body (local coords) ----------
     Centered around (0, 0), sitting cozily on craft table:
     - Soft chubby rounded top point (head)
     - Left plush arm resting gently on tummy
     - Right plush arm is a separate animated limb holding the silver sewing needle!
     - Two plump seated plushie legs splayed slightly forward-outward
     - Open seam notch along right side hip (+52..+72, +14..+66) where cotton puffs out!
  ------------------------------------------------------------------------------ */
  var PLUSH_BODY_PATH =
    "M -18 -94 " +
    "C -8 -126, 8 -126, 18 -94 " +
    "C 32 -54, 48 -38, 66 -26 " +
    // Right shoulder curving down toward the open seam on the right hip!
    "C 76 -16, 78 6, 74 28 " +
    "C 78 58, 96 96, 102 118 " +
    "C 106 136, 88 148, 66 138 " +
    "C 42 128, 20 106, 0 102 " +
    "C -20 106, -42 128, -66 138 " +
    "C -88 148, -106 136, -102 118 " +
    "C -96 96, -78 54, -74 22 " +
    // Chubby left star arm extending left-upward
    "C -104 16, -132 4, -136 -14 " +
    "C -140 -32, -118 -44, -84 -38 " +
    "C -52 -32, -32 -54, -18 -94 Z";

  function buildDefs(id) {
    return (
      "<defs>" +
        // Warm handmade crayon/felt wobble (130ms line-boil)
        '<filter id="omCraft-' + id + '" x="-12%" y="-12%" width="124%" height="124%" color-interpolation-filters="sRGB">' +
          '<feTurbulence class="om-boil" type="fractalNoise" baseFrequency="0.036" numOctaves="2" seed="3" result="n"/>' +
          '<feDisplacementMap in="SourceGraphic" in2="n" scale="2.6" xChannelSelector="R" yChannelSelector="G"/>' +
        "</filter>" +
        '<filter id="omCottonSoft-' + id + '" x="-20%" y="-20%" width="140%" height="140%">' +
          '<feTurbulence type="fractalNoise" baseFrequency="0.06" numOctaves="2" seed="7" result="cn"/>' +
          '<feDisplacementMap in="SourceGraphic" in2="cn" scale="3.2" xChannelSelector="R" yChannelSelector="G"/>' +
        "</filter>" +
        // Soft plush yellow felt gradient
        '<linearGradient id="omStarGrad-' + id + '" x1="0.2" y1="0" x2="0.85" y2="1">' +
          '<stop offset="0" stop-color="#FFE675"/>' +
          '<stop offset="0.52" stop-color="#FFCA3A"/>' +
          '<stop offset="1" stop-color="#EB9D1E"/>' +
        "</linearGradient>" +
        // Warm sunlit craft room ray
        '<linearGradient id="omSunRay-' + id + '" x1="0.2" y1="0" x2="0.8" y2="1">' +
          '<stop offset="0" stop-color="#FFFFFF" stop-opacity="0.45"/>' +
          '<stop offset="1" stop-color="#FFFFFF" stop-opacity="0"/>' +
        "</linearGradient>" +
        '<clipPath id="omStarClip-' + id + '"><path d="' + PLUSH_BODY_PATH + '"/></clipPath>' +
      "</defs>"
    );
  }

  /* ---------- Fluffy Cloud-Like Cotton Tuft Helper ---------- */
  function cottonTuft(cx, cy, sc, rot) {
    return (
      '<g transform="translate(' + f(cx) + " " + f(cy) + ") rotate(" + f(rot || 0) + ") scale(" + f(sc || 1) + ')">' +
        '<path d="M -14 4 C -20 4, -20 -6, -12 -8 C -10 -16, 2 -18, 6 -10 C 16 -12, 22 -2, 16 6 C 14 12, -10 12, -14 4 Z" ' +
          'fill="' + P.cotton + '" stroke="' + P.cottonEdge + '" stroke-width="1.5"/>' +
        '<path d="M -8 2 C -4 -4, 4 -4, 8 2" fill="none" stroke="#EAE4DA" stroke-width="1.4" stroke-linecap="round"/>' +
      "</g>"
    );
  }

  /* ---------- Cozy Toy-Maker Craft Workshop Backdrop (9:16 Vertical) ---------- */
  function buildWorkshopBg(id, rnd) {
    // Subtle vertical wallpaper pattern
    var stripes = "";
    for (var x = 0; x < 540; x += 45) {
      stripes += '<rect x="' + x + '" y="0" width="22" height="670" fill="#F3E5C8" opacity="0.34"/>';
    }

    // Upper Craft Pegboard / Wooden Shelf (y=120..305)
    var shelf =
      '<g filter="url(#omCraft-' + id + ')">' +
        // --- TOP CRAFT SHELF (y=232) ---
        // Colorful Thread Spools standing on left of shelf!
        '<g transform="translate(86 202)">' +
          '<rect x="-12" y="-14" width="24" height="32" rx="3" fill="' + P.teal + '" stroke="' + P.ink + '" stroke-width="2"/>' +
          '<path d="M -12 -6 H12 M -12 2 H12 M -12 10 H12" stroke="#228678" stroke-width="1.5" opacity="0.6"/>' +
          '<rect x="-16" y="-20" width="32" height="7" rx="3" fill="' + P.woodLight + '" stroke="' + P.ink + '" stroke-width="2"/>' +
          '<rect x="-16" y="17" width="32" height="7" rx="3" fill="' + P.woodLight + '" stroke="' + P.ink + '" stroke-width="2"/>' +
        "</g>" +
        '<g transform="translate(132 208)">' +
          '<rect x="-10" y="-10" width="20" height="26" rx="3" fill="' + P.lavender + '" stroke="' + P.ink + '" stroke-width="2"/>' +
          '<path d="M -10 -2 H10 M -10 6 H10" stroke="#7662C9" stroke-width="1.5" opacity="0.6"/>' +
          '<rect x="-14" y="-15" width="28" height="6" rx="2.5" fill="' + P.woodLight + '" stroke="' + P.ink + '" stroke-width="2"/>' +
          '<rect x="-14" y="15" width="28" height="6" rx="2.5" fill="' + P.woodLight + '" stroke="' + P.ink + '" stroke-width="2"/>' +
        "</g>" +

        // Adorable Red Tomato Pincushion with Colorful Pins!
        '<g transform="translate(216 212)">' +
          '<line x1="-14" y1="-10" x2="-24" y2="-32" stroke="#8C99A6" stroke-width="2"/>' +
          '<circle cx="-25" cy="-34" r="4" fill="#FFD048" stroke="' + P.ink + '" stroke-width="1.4"/>' +
          '<line x1="2" y1="-14" x2="4" y2="-38" stroke="#8C99A6" stroke-width="2"/>' +
          '<circle cx="4" cy="-40" r="4" fill="' + P.sky + '" stroke="' + P.ink + '" stroke-width="1.4"/>' +
          '<line x1="16" y1="-10" x2="28" y2="-28" stroke="#8C99A6" stroke-width="2"/>' +
          '<circle cx="29" cy="-30" r="4" fill="#FFFFFF" stroke="' + P.ink + '" stroke-width="1.4"/>' +
          '<ellipse cx="0" cy="4" rx="26" ry="18" fill="' + P.threadRed + '" stroke="' + P.ink + '" stroke-width="2.2"/>' +
          '<path d="M -10 -12 Q 0 4 -6 21 M 10 -12 Q 0 4 6 21" fill="none" stroke="' + P.threadDark + '" stroke-width="1.5" opacity="0.45"/>' +
          '<path d="M -10 -13 L 0 -8 L 10 -13 L 5 -18 L 0 -14 L -5 -18 Z" fill="#4CA652" stroke="' + P.ink + '" stroke-width="1.5"/>' +
        "</g>" +

        // Rolled Felt Fabric Bundles (yellow, mint, pink) on right of shelf!
        '<g transform="translate(328 214)">' +
          '<ellipse cx="-26" cy="4" rx="11" ry="12" fill="' + P.patchMint + '" stroke="' + P.ink + '" stroke-width="2"/>' +
          '<circle cx="-26" cy="4" r="4" fill="none" stroke="' + P.ink + '" stroke-width="1.4"/>' +
          '<ellipse cx="0" cy="4" rx="11" ry="12" fill="' + P.patchCoral + '" stroke="' + P.ink + '" stroke-width="2"/>' +
          '<circle cx="0" cy="4" r="4" fill="none" stroke="' + P.ink + '" stroke-width="1.4"/>' +
          '<ellipse cx="-13" cy="-14" rx="11" ry="12" fill="' + P.starBase + '" stroke="' + P.ink + '" stroke-width="2"/>' +
          '<circle cx="-13" cy="-14" r="4" fill="none" stroke="' + P.ink + '" stroke-width="1.4"/>' +
        "</g>" +

        // Cute Hanging Vintage Brass Craft Scissors on wall!
        '<g transform="translate(442 204) rotate(14)">' +
          '<circle cx="-12" cy="-28" r="10" fill="none" stroke="#D49B2A" stroke-width="4"/>' +
          '<circle cx="12" cy="-28" r="10" fill="none" stroke="#D49B2A" stroke-width="4"/>' +
          '<path d="M -8 -18 L 8 34 L 2 36 L -10 -16 Z" fill="#CFD8E2" stroke="' + P.ink + '" stroke-width="1.8"/>' +
          '<path d="M 8 -18 L -8 34 L -2 36 L 10 -16 Z" fill="#E6EEF5" stroke="' + P.ink + '" stroke-width="1.8"/>' +
          '<circle cx="0" cy="0" r="3.2" fill="#D49B2A" stroke="' + P.ink + '" stroke-width="1.5"/>' +
        "</g>" +

        // Wooden Craft Shelf Plank
        '<rect x="46" y="230" width="332" height="14" rx="6" fill="' + P.wood + '" stroke="' + P.ink + '" stroke-width="2.4"/>' +
        '<path d="M 78 244 L 78 260 M 346 244 L 346 260" stroke="' + P.woodDark + '" stroke-width="6" stroke-linecap="round"/>' +

        // Decorative pastel bunting / ribbon garland across top
        '<path d="M 0 88 Q 270 132 540 88" fill="none" stroke="' + P.ink + '" stroke-width="2.2" stroke-dasharray="6 5" opacity="0.55"/>' +
        '<path d="' + starPath(92, 108, 12, 5.2, -10, 5) + '" fill="' + P.starBase + '" stroke="' + P.ink + '" stroke-width="1.6"/>' +
        '<path d="' + starPath(270, 120, 14, 6, 8, 5) + '" fill="' + P.patchCoral + '" stroke="' + P.ink + '" stroke-width="1.6"/>' +
        '<path d="' + starPath(448, 108, 12, 5.2, 12, 5) + '" fill="' + P.patchMint + '" stroke="' + P.ink + '" stroke-width="1.6"/>' +
      "</g>";

    // Warm Wooden Workshop Floor / Workbench (y=670..960)
    var floor =
      '<g>' +
        '<rect x="0" y="656" width="540" height="18" fill="#FFF7E6" stroke="' + P.ink + '" stroke-width="2.2"/>' +
        '<rect x="0" y="674" width="540" height="286" fill="#E6B87E"/>' +
        '<path d="M 0 718 H540 M 0 772 H540 M 0 830 H540 M 0 892 H540" stroke="#CA9355" stroke-width="2" opacity="0.52"/>' +
        // Soft craft mat under the plush star
        '<ellipse cx="268" cy="744" rx="220" ry="54" fill="#FFF8E6" stroke="' + P.patchMint + '" stroke-width="4.5" stroke-dasharray="10 7" opacity="0.88"/>' +

        // Loose Colorful Buttons scattered on the floor (toy-maker charm!)
        '<g filter="url(#omCraft-' + id + ')">' +
          '<g transform="translate(88 738)">' +
            '<circle cx="0" cy="0" r="13" fill="' + P.sky + '" stroke="' + P.ink + '" stroke-width="2"/>' +
            '<circle cx="-3.5" cy="-3" r="1.8" fill="' + P.ink + '"/><circle cx="3.5" cy="-3" r="1.8" fill="' + P.ink + '"/>' +
            '<circle cx="-3.5" cy="3" r="1.8" fill="' + P.ink + '"/><circle cx="3.5" cy="3" r="1.8" fill="' + P.ink + '"/>' +
          "</g>" +
          '<g transform="translate(126 768)">' +
            '<circle cx="0" cy="0" r="10" fill="' + P.patchCoral + '" stroke="' + P.ink + '" stroke-width="2"/>' +
            '<circle cx="-3" cy="0" r="1.7" fill="' + P.ink + '"/><circle cx="3" cy="0" r="1.7" fill="' + P.ink + '"/>' +
          "</g>" +

          // Standing Wooden Spool of RED Thread on right floor (thread feeds right up to the needle!)
          '<g transform="translate(454 726) rotate(8)">' +
            '<ellipse cx="0" cy="24" rx="22" ry="7" fill="#9E6E3B" opacity="0.28"/>' +
            '<rect x="-15" y="-18" width="30" height="38" rx="4" fill="' + P.threadRed + '" stroke="' + P.ink + '" stroke-width="2.2"/>' +
            '<path d="M -15 -9 H15 M -15 0 H15 M -15 9 H15" stroke="' + P.threadDark + '" stroke-width="1.8" opacity="0.55"/>' +
            '<rect x="-20" y="-24" width="40" height="8" rx="3.5" fill="' + P.woodLight + '" stroke="' + P.ink + '" stroke-width="2.2"/>' +
            '<rect x="-20" y="18" width="40" height="8" rx="3.5" fill="' + P.woodLight + '" stroke="' + P.ink + '" stroke-width="2.2"/>' +
          "</g>" +
        "</g>" +
      "</g>";

    return (
      '<g>' +
        stripes +
        // Warm diagonal sunlit studio glow
        '<polygon points="0,0 320,0 540,560 120,660" fill="url(#omSunRay-' + id + ')"/>' +
        shelf +
        floor +
      "</g>"
    );
  }

  /* ---------- Soft Pile of Fallen White Cotton on the Floor Below Open Seam! ---------- */
  function buildFloorCottonPile(id) {
    return (
      '<g filter="url(#omCottonSoft-' + id + ')">' +
        // Subtle shadow beneath fallen cotton pile
        '<ellipse cx="366" cy="756" rx="68" ry="16" fill="#A67848" opacity="0.22"/>' +
        cottonTuft(332, 744, 1.15, -8) +
        cottonTuft(366, 748, 1.38, 6) +
        cottonTuft(402, 744, 1.05, 14) +
        cottonTuft(352, 732, 1.12, -12) +
        cottonTuft(384, 734, 0.96, 10) +
        cottonTuft(314, 756, 0.72, -16) +
        cottonTuft(422, 758, 0.68, 18) +
      "</g>"
    );
  }

  /* ---------- Felt Texture Strokes Clipped Inside Plush Star ---------- */
  function buildFeltTexture(rnd) {
    var out = "";
    for (var i = 0; i < 36; i++) {
      var x = -126 + rnd() * 230;
      var y = -112 + rnd() * 250;
      var len = 10 + rnd() * 22;
      var ang = -0.95 + (rnd() - 0.5) * 0.6;
      out +=
        '<line x1="' + f(x) + '" y1="' + f(y) + '" x2="' + f(x + Math.cos(ang) * len) + '" y2="' + f(y + Math.sin(ang) * len) +
        '" stroke="' + (rnd() > 0.45 ? "#FFF7C4" : "#E5981A") + '" stroke-width="' + f(1.3 + rnd() * 1.8) +
        '" stroke-linecap="round" opacity="' + f(0.24 + rnd() * 0.28) + '"/>';
    }
    return out;
  }

  /* ---------- Full 9:16 SVG Scene ---------- */
  function buildMarkup(id, rnd) {
    return (
      '<svg class="om-svg" viewBox="0 0 540 960" preserveAspectRatio="xMidYMid meet" role="img" ' +
        'aria-label="Oyuncak Mucitleri: Elinde iğneyle kendi dikişini diken ve dikiş yerinden yere pamuk dökülen peluş oyuncak yıldız">' +
        buildDefs(id) +

        buildWorkshopBg(id, rnd) +

        // Floor shadow under seated plush star
        '<ellipse cx="250" cy="744" rx="116" ry="22" fill="#9E6E3B" opacity="0.24"/>' +

        // Cozy pile of fallen fluffy white cotton resting on floor right under the open seam!
        buildFloorCottonPile(id) +

        // Red thread trailing from the standing spool on the floor up to the star's moving needle eye!
        '<path class="om-thread-spool" fill="none" stroke="' + P.threadRed + '" stroke-width="3.2" stroke-linecap="round" d=""/>' +

        // Animated falling fluffy cotton tufts detaching from the open seam & floating to the floor!
        '<g class="om-falling-cotton" filter="url(#omCottonSoft-' + id + ')"></g>' +

        // --- THE PLUSH TOY STAR SEWING ITSELF (Centered around x=246, y=586) ---
        '<g class="om-star-rig" transform="translate(246 588)">' +
          '<g filter="url(#omCraft-' + id + ')">' +

            // 1. Main Plush Star Body
            '<path d="' + PLUSH_BODY_PATH + '" fill="url(#omStarGrad-' + id + ')"/>' +

            // Felt crayon texture + cute sewn mint patchwork heart on left chest!
            '<g clip-path="url(#omStarClip-' + id + ')">' +
              buildFeltTexture(rnd) +
              // Soft top-left highlight
              '<path d="M -14 -88 C -4 -116, 6 -116, 14 -88" fill="none" stroke="#FFF9D6" stroke-width="8" stroke-linecap="round" opacity="0.7"/>' +
              // Cute hand-sewn mint-green fabric patch on left cheek/shoulder
              '<g transform="translate(-44 26) rotate(-14)">' +
                '<rect x="-15" y="-14" width="30" height="28" rx="6" fill="' + P.patchMint + '" stroke="' + P.ink + '" stroke-width="1.8" stroke-dasharray="4 3"/>' +
              "</g>" +
            "</g>" +

            // Iconic Plush Toy Hand-Stitched Dashed Blanket Seam Running Around Entire Star Edge!
            '<path d="' + PLUSH_BODY_PATH + '" fill="none" stroke="' + P.stitchWarm + '" stroke-width="2.4" stroke-dasharray="7 6" stroke-linecap="round" transform="scale(0.94)"/>' +

            // Crisp Hand-Drawn Plushie Outline
            '<path d="' + PLUSH_BODY_PATH + '" fill="none" stroke="' + P.ink + '" stroke-width="3.2" stroke-linejoin="round"/>' +

            // 2. *** OPEN SEAM ON RIGHT HIP ("Dikiş Yeri") + FLUFFY WHITE COTTON BULGING OUT! ***
            '<g class="om-seam-area" transform="translate(72 26)">' +
              // Dark open gap inside the plushie seam
              '<path d="M -2 -26 C 14 -14, 16 14, 0 30 C -10 16, -10 -12, -2 -26 Z" fill="#6B3B1E" stroke="' + P.ink + '" stroke-width="2.2"/>' +
              // Fluffy white cotton stuffing bulging generously out of the open seam!
              '<g class="om-seam-cotton" filter="url(#omCottonSoft-' + id + ')">' +
                cottonTuft(14, -4, 1.18, 12) +
                cottonTuft(22, 10, 1.02, -8) +
                cottonTuft(10, 16, 0.92, 18) +
                cottonTuft(28, 2, 0.78, 22) +
              "</g>" +
              // Partially sewn red zig-zag cross-stitches pulling the top & bottom of the seam together!
              '<path d="M -6 -22 L 10 -16 M -7 -12 L 11 -8 M -6 22 L 9 18" fill="none" stroke="' + P.threadRed + '" stroke-width="3.2" stroke-linecap="round"/>' +
            "</g>" +

            // 3. Adorable Handmade Button-Eye Face (Looking down-right with sweet concentration at its own needle!)
            '<g class="om-face" transform="translate(6 -34) rotate(5)">' +
              // Left stitched wooden button eye (X-thread stitch!)
              '<g transform="translate(-24 -4)">' +
                '<circle cx="0" cy="0" r="10.5" fill="' + P.buttonDark + '" stroke="' + P.ink + '" stroke-width="2"/>' +
                '<circle cx="0" cy="0" r="7.6" fill="none" stroke="#6B4736" stroke-width="1.2"/>' +
                '<path d="M -3.5 -3.5 L 3.5 3.5 M 3.5 -3.5 L -3.5 3.5" stroke="#FFF4D2" stroke-width="2" stroke-linecap="round"/>' +
              "</g>" +
              // Right stitched wooden button eye (slightly smaller quirky plush charm!)
              '<g transform="translate(24 -2)">' +
                '<circle cx="0" cy="0" r="9.4" fill="' + P.buttonDark + '" stroke="' + P.ink + '" stroke-width="2"/>' +
                '<circle cx="0" cy="0" r="6.8" fill="none" stroke="#6B4736" stroke-width="1.2"/>' +
                '<path d="M -3.2 -3.2 L 3.2 3.2 M 3.2 -3.2 L -3.2 3.2" stroke="#FFF4D2" stroke-width="2" stroke-linecap="round"/>' +
              "</g>" +
              // Concentrated sweet eyebrows
              '<path d="M -34 -18 Q -24 -22 -14 -16 M 14 -15 Q 24 -20 34 -15" fill="none" stroke="' + P.ink + '" stroke-width="2.4" stroke-linecap="round"/>' +
              // Rosy felt blush cheeks
              '<ellipse cx="-34" cy="14" rx="9" ry="5.5" fill="' + P.cheek + '" opacity="0.65"/>' +
              '<ellipse cx="34" cy="15" rx="9" ry="5.5" fill="' + P.cheek + '" opacity="0.65"/>' +
              // Cute focused stitched smile + tiny peeking pink tongue of concentration!
              '<path d="M -10 14 Q 0 23 11 14" fill="none" stroke="' + P.ink + '" stroke-width="2.6" stroke-linecap="round"/>' +
              '<path d="M 3 17.5 C 5 26, 13 25, 11 16.5 Z" fill="#FF7E92" stroke="' + P.ink + '" stroke-width="1.8" stroke-linejoin="round"/>' +
            "</g>" +

            // 4. *** ANIMATED RIGHT PLUSH ARM ANCHORED SEAMLESSLY AT SHOULDER, HOLDING SHINY NEEDLE! ***
            '<g class="om-needle-arm" transform="translate(54 -14)">' +
              // Plump golden plush arm rooted deeply inside right shoulder & reaching smoothly to hold the needle
              '<path d="M -18 -14 C 14 -24, 68 -16, 86 6 C 96 20, 82 36, 62 32 C 34 26, 6 18, -18 14 Z" ' +
                'fill="' + P.starBase + '" stroke="' + P.ink + '" stroke-width="3" stroke-linejoin="round"/>' +
              // Soft seamless felt blend patch over shoulder joint so outline never cuts off the arm!
              '<ellipse cx="-14" cy="0" rx="16" ry="18" fill="' + P.starBase + '"/>' +
              '<path d="M 0 -8 C 30 -16, 60 -8, 74 10" fill="none" stroke="' + P.stitchWarm + '" stroke-width="2" stroke-dasharray="6 5" stroke-linecap="round"/>' +

              // Oversized Shiny Silver Sewing Needle gripped firmly in the plush hand!
              '<g class="om-needle" transform="translate(74 20) rotate(130)">' +
                // Needle metallic body tapering to a crisp silver tip
                '<path d="M -46 -4.5 L 54 -1.6 L 64 0 L 54 1.6 L -46 4.5 C -52 4.5, -52 -4.5, -46 -4.5 Z" ' +
                  'fill="' + P.needleSilver + '" stroke="' + P.ink + '" stroke-width="2.2" stroke-linejoin="round"/>' +
                // Metallic shine line along needle shaft
                '<line x1="-32" y1="-1.2" x2="46" y2="-0.5" stroke="#FFFFFF" stroke-width="1.8" stroke-linecap="round"/>' +
                // Needle eye hole (red thread passes directly through here!)
                '<ellipse cx="-38" cy="0" rx="5.5" ry="2.2" fill="#5C3724"/>' +
                // Tiny red thread knot right at the eye
                '<circle cx="-38" cy="0" r="2.6" fill="' + P.threadRed + '"/>' +
              "</g>" +

              // Cute golden thumb overlap holding the needle
              '<ellipse cx="70" cy="20" rx="10.5" ry="7.8" transform="rotate(-18 70 20)" fill="' + P.starBase + '" stroke="' + P.ink + '" stroke-width="2.4"/>' +
            "</g>" +

            // Live red sewing thread looping gracefully from the open seam straight into the moving needle eye!
            '<path class="om-thread-live" fill="none" stroke="' + P.threadRed + '" stroke-width="3.4" stroke-linecap="round" d=""/>' +

            // Tiny golden magic sparkle popping right at the stitch point!
            '<path class="om-stitch-spark" d="' + starPath(0, 0, 13, 3.2, 0, 4) + '" fill="#FFF8B8" stroke="#E0941A" stroke-width="1"/>' +
          "</g>" +
        "</g>" +
      "</svg>"
    );
  }

  /* ---------- Mount & Unified 60fps Sewing + Falling Cotton Engine ---------- */
  function mount(container, options) {
    if (!container) return null;
    var opts = options || {};
    var id = ++instanceCount;
    var rnd = seeded(202666 + id * 37);
    var reduced = Boolean(global.matchMedia && global.matchMedia("(prefers-reduced-motion: reduce)").matches);

    var stage = document.createElement("div");
    stage.className = "om-stage";
    stage.innerHTML =
      buildMarkup(id, rnd) +
      '<div class="om-halftone" aria-hidden="true"></div>' +
      '<div class="om-grain" aria-hidden="true"></div>';
    container.appendChild(stage);

    var starRig = stage.querySelector(".om-star-rig");
    var faceEl = stage.querySelector(".om-face");
    var needleArm = stage.querySelector(".om-needle-arm");
    var seamCotton = stage.querySelector(".om-seam-cotton");
    var threadLive = stage.querySelector(".om-thread-live");
    var threadSpool = stage.querySelector(".om-thread-spool");
    var stitchSpark = stage.querySelector(".om-stitch-spark");
    var cottonGroup = stage.querySelector(".om-falling-cotton");
    var boilEls = Array.prototype.slice.call(stage.querySelectorAll(".om-boil"));

    // --- 18 Falling Fluffy White Cotton Tufts drifting from the open seam down to the floor! ---
    var tufts = [];
    for (var i = 0; i < 18; i++) {
      var isBig = i % 3 === 0;
      var g = el("g", {}, cottonGroup);
      if (isBig) {
        el("path", {
          d: "M -11 3 C -16 3, -16 -5, -9 -7 C -8 -13, 2 -14, 5 -8 C 13 -10, 17 -2, 13 5 C 11 9, -8 9, -11 3 Z",
          fill: P.cotton,
          stroke: P.cottonEdge,
          "stroke-width": "1.4"
        }, g);
      } else {
        el("path", {
          d: "M -7 2 C -10 2, -10 -4, -5 -5 C -4 -9, 2 -9, 4 -5 C 9 -6, 11 0, 8 4 C 6 6, -5 6, -7 2 Z",
          fill: P.cotton,
          stroke: P.cottonEdge,
          "stroke-width": "1.2"
        }, g);
      }
      tufts.push({
        node: g,
        life: rnd(), // pre-warmed across the entire fall path!
        lifeSpeed: 0.24 + rnd() * 0.26,
        driftX: 16 + rnd() * 68,
        fallY: 118 + rnd() * 38,
        swayAmp: 8 + rnd() * 14,
        swayFreq: 2.8 + rnd() * 3.5,
        phase: rnd() * Math.PI * 2,
        rotSpeed: (rnd() - 0.5) * 90,
        scale: 0.58 + rnd() * 0.52
      });
    }

    // Start mid-pull so frame 0 & screenshots immediately showcase the raised needle + taut red thread!
    var simTime = 1.05;
    var speed = Math.max(0.35, Math.min(2.2, Number(opts.speed) || 1));
    var paused = false;
    var rafId = null;
    var lastTs = performance.now();
    var boilTimer = null;
    var boilSeeds = [3, 7, 11, 16];
    var boilIdx = 0;

    function startBoil() {
      if (boilTimer || reduced) return;
      boilTimer = setInterval(function () {
        boilIdx = (boilIdx + 1) % boilSeeds.length;
        for (var bi = 0; bi < boilEls.length; bi++) {
          boilEls[bi].setAttribute("seed", String(boilSeeds[boilIdx]));
        }
      }, 140);
    }

    function stopBoil() {
      if (boilTimer) {
        clearInterval(boilTimer);
        boilTimer = null;
      }
    }

    function renderFrame(t) {
      // Rhythmic 2.4s hand-sewing cycle:
      // 0..0.38: arm dips needle smoothly into open seam
      // 0.38..0.82: arm pulls needle outward & upward, tightening the red stitch!
      // 0.82..1.00: gentle settle ready for next stitch
      var cyc = (t % 2.4) / 2.4;
      var pull = 0.5 - 0.5 * Math.cos(cyc * Math.PI * 2); // 0 = at seam, 1 = pulled out/up!

      // 1. Cozy gentle breathing & focused lean as plush star sews itself
      var bodyTilt = -1.2 + pull * 3.8;
      var bodyY = 588 + Math.sin(t * 2.6) * 2.5;
      starRig.setAttribute("transform", "translate(246 " + f(bodyY) + ") rotate(" + f(bodyTilt) + ")");

      // Sweet focused face tracks the needle motion!
      faceEl.setAttribute("transform", "translate(6 " + f(-34 + pull * 2) + ") rotate(" + f(5 + pull * 4.5) + ")");

      // 2. Right plush arm anchored cleanly at shoulder joint, pivoting smoothly to stitch!
      var armRot = 24 - pull * 46; // dips down toward seam (+24°), pulls out & up (-22°)
      var armOriginX = 54;
      var armOriginY = -14;
      needleArm.setAttribute("transform", "translate(" + f(armOriginX) + " " + f(armOriginY) + ") rotate(" + f(armRot) + ")");

      // Bulging seam cotton compresses slightly as stitch pulls taut, puffs back out as needle dips!
      var cotScale = 1.06 - pull * 0.14;
      seamCotton.setAttribute("transform", "scale(" + f(cotScale) + ")");

      // 3. Compute exact local coordinates of the moving needle eye so red thread stays 100% locked!
      // In needleArm local coords: needle center is (74, 20), rotated 130°, eye is at (-38, 0)
      var nRad = (130 * Math.PI) / 180;
      var eyeInArmX = 74 + (-38) * Math.cos(nRad);
      var eyeInArmY = 20 + (-38) * Math.sin(nRad);

      // Transform eye from needleArm -> starRig local coords
      var aRad = (armRot * Math.PI) / 180;
      var eyeLocalX = armOriginX + eyeInArmX * Math.cos(aRad) - eyeInArmY * Math.sin(aRad);
      var eyeLocalY = armOriginY + eyeInArmX * Math.sin(aRad) + eyeInArmY * Math.cos(aRad);

      // Seam entry stitch point in starRig local coords
      var seamX = 76;
      var seamY = 18;
      var slack = (1 - pull) * 38 + 8;
      var midX = (seamX + eyeLocalX) * 0.5 + slack * 0.6;
      var midY = (seamY + eyeLocalY) * 0.5 + slack;

      // Live red thread curving from open seam directly into the eye of the moving needle!
      threadLive.setAttribute("d", "M " + f(seamX) + " " + f(seamY) + " Q " + f(midX) + " " + f(midY) + " " + f(eyeLocalX) + " " + f(eyeLocalY));

      // Trailing red thread connecting the needle eye down to the standing wooden spool on the floor (450, 712)!
      var bRad = (bodyTilt * Math.PI) / 180;
      var eyeWorldX = 246 + eyeLocalX * Math.cos(bRad) - eyeLocalY * Math.sin(bRad);
      var eyeWorldY = bodyY + eyeLocalX * Math.sin(bRad) + eyeLocalY * Math.cos(bRad);
      var spoolX = 446;
      var spoolY = 716;
      var sagX = (eyeWorldX + spoolX) * 0.5 + 24;
      var sagY = Math.max(eyeWorldY, spoolY) - 24 + (1 - pull) * 26;
      threadSpool.setAttribute("d", "M " + f(eyeWorldX) + " " + f(eyeWorldY) + " Q " + f(sagX) + " " + f(sagY) + " " + f(spoolX) + " " + f(spoolY));

      // 4. Tiny golden craft sparkle pops at the seam when stitch pulls tight!
      var sparkAmt = Math.max(0, (pull - 0.62) / 0.38);
      stitchSpark.setAttribute("transform", "translate(" + f(seamX + 6) + " " + f(seamY - 6) + ") rotate(" + f(t * 90) + ") scale(" + f(sparkAmt * 0.95) + ")");
      stitchSpark.setAttribute("opacity", f(sparkAmt));

      // 5. Falling Fluffy White Cotton Tufts drifting from the open seam down to the floor pile!
      var seamWorldX = 246 + 84 * Math.cos(bRad) - 28 * Math.sin(bRad);
      var seamWorldY = bodyY + 84 * Math.sin(bRad) + 28 * Math.cos(bRad);

      for (var ti = 0; ti < tufts.length; ti++) {
        var tf = tufts[ti];
        var u = tf.life; // 0 (popping out of seam) -> 1 (resting softly on floor pile)
        var fallEase = Math.pow(u, 1.25);
        var cx = seamWorldX + u * tf.driftX + Math.sin(u * tf.swayFreq + tf.phase) * tf.swayAmp * Math.sin(u * Math.PI);
        var cy = seamWorldY + fallEase * tf.fallY;

        var alpha;
        if (u < 0.1) alpha = u / 0.1;
        else if (u > 0.78) alpha = Math.max(0, (1 - u) / 0.22);
        else alpha = 1;

        var sc = tf.scale * (0.45 + Math.sin(Math.min(1, u * 1.4) * Math.PI * 0.5) * 0.65);
        var rot = t * tf.rotSpeed + tf.phase * 40;
        tf.node.setAttribute("transform", "translate(" + f(cx) + " " + f(cy) + ") rotate(" + f(rot) + ") scale(" + f(sc) + ")");
        tf.node.setAttribute("opacity", f(alpha * 0.96));
      }
    }

    function tick(now) {
      var dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;

      if (!paused) {
        var step = dt * speed;
        simTime += step;
        for (var i = 0; i < tufts.length; i++) {
          tufts[i].life += step * tufts[i].lifeSpeed;
          if (tufts[i].life >= 1) tufts[i].life -= 1;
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

  global.OyuncakMucitleri = { mount: mount, palette: P };
})(window);
