/* ==========================================================================
   @module 14-dilek-kasifi.js
   @owns   "Dilek Kaşifi" — Yıldız maskotu izci gömleği + kırmızı fular ile
           kolunda dilek sepetiyle yürür. Tamamen SVG + CSS, el çizimi
           (line-boil) titreşimi, risograf yarım ton noktaları ve sepetten
           saçılan sihirli dilek izi.
   @usage  var kasif = DilekKasifi.mount(el, { scene: true, cycle: 1 });
           kasif.pause(); kasif.play(); kasif.setCycle(0.8);
           kasif.setScene(false); kasif.destroy();
   ========================================================================== */
(function (global) {
  "use strict";

  var C = {
    star: "#FFCF3F",
    starFar: "#F4B42E",
    starHi: "#FFF4B8",
    starShade: "#F29A22",
    ink: "#E0731A",
    shirt: "#33BFA9",
    shirtFar: "#27A893",
    shirtLight: "#63DAC5",
    shirtPocket: "#2BB29C",
    shirtInk: "#1B7A6E",
    scarf: "#E8362B",
    scarfDark: "#B9221C",
    woggle: "#FF9A1F",
    woggleInk: "#C25E0E",
    boot: "#F2782A",
    bootFar: "#DE6620",
    bootCuff: "#FFA54A",
    bootStar: "#E42A2A",
    basket: "#D98A3B",
    basketRim: "#EDA754",
    basketInk: "#9F5320",
    eye: "#33201A",
    mouth: "#D2302B",
    tongue: "#FF8C8C",
    cheek: "#FF6B93",
    magic: ["#FF8FB8", "#8E7CF2", "#3FE0C4", "#FF8A2A", "#9BEA6A", "#6EC8FF", "#FFFFFF", "#C9A8FF"]
  };

  var TILE = 332; // ground tile = 2 walk cycles of foot travel (166px / cycle)
  var instanceCount = 0;

  /* ---------- helpers ---------- */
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

  /* ---------- defs ---------- */
  function detectIOS() {
    var nav = global.navigator || {};
    return /iP(ad|hone|od)/.test(nav.userAgent || "") ||
      (nav.platform === "MacIntel" && (nav.maxTouchPoints || 0) > 1);
  }

  function buildDefs(id, lite) {
    var filters = lite
      ? ""
      : (
        // Hand-drawn ink: wobbly edges (line boil) + unified crayon outline
        '<filter id="dkInk-' + id + '" x="-15%" y="-15%" width="130%" height="130%" color-interpolation-filters="sRGB">' +
          '<feTurbulence class="dk-boil" type="fractalNoise" baseFrequency="0.035" numOctaves="1" seed="2" result="warp"/>' +
          '<feDisplacementMap in="SourceGraphic" in2="warp" scale="5" xChannelSelector="R" yChannelSelector="G" result="wob"/>' +
          '<feMorphology in="wob" operator="dilate" radius="2.4" result="fat"/>' +
          '<feFlood flood-color="' + C.ink + '" result="inkColor"/>' +
          '<feComposite in="inkColor" in2="fat" operator="in" result="outline"/>' +
          '<feMerge><feMergeNode in="outline"/><feMergeNode in="wob"/></feMerge>' +
        "</filter>" +
        // Painterly magic burst edges
        '<filter id="dkGlow-' + id + '" x="-25%" y="-40%" width="150%" height="180%" color-interpolation-filters="sRGB">' +
          '<feTurbulence type="fractalNoise" baseFrequency="0.018" numOctaves="2" seed="7" result="n"/>' +
          '<feDisplacementMap in="SourceGraphic" in2="n" scale="46" xChannelSelector="R" yChannelSelector="G" result="d"/>' +
          '<feGaussianBlur in="d" stdDeviation="5"/>' +
        "</filter>" +
        '<filter id="dkWobble-' + id + '" x="-10%" y="-10%" width="120%" height="120%">' +
          '<feTurbulence class="dk-boil" type="fractalNoise" baseFrequency="0.05" numOctaves="1" seed="2" result="w"/>' +
          '<feDisplacementMap in="SourceGraphic" in2="w" scale="4" xChannelSelector="R" yChannelSelector="G"/>' +
        "</filter>" +
        '<filter id="dkSoft-' + id + '" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="4"/></filter>'
      );
    return (
      "<defs>" +
        filters +
        '<linearGradient id="dkTail-' + id + '" gradientUnits="userSpaceOnUse" x1="560" y1="345" x2="40" y2="110">' +
          '<stop offset="0" stop-color="#3FE8CA" stop-opacity="0.95"/>' +
          '<stop offset="0.45" stop-color="#6FEFB8" stop-opacity="0.72"/>' +
          '<stop offset="1" stop-color="#A8EE6E" stop-opacity="0"/>' +
        "</linearGradient>" +
        '<radialGradient id="dkAura-' + id + '" cx="455" cy="285" r="270" gradientUnits="userSpaceOnUse">' +
          '<stop offset="0" stop-color="#5BEBD0" stop-opacity="0.5"/>' +
          '<stop offset="0.55" stop-color="#7DEFC4" stop-opacity="0.16"/>' +
          '<stop offset="1" stop-color="#7DEFC4" stop-opacity="0"/>' +
        "</radialGradient>" +
        '<radialGradient id="dkBasketGlow-' + id + '" cx="0.5" cy="0.5" r="0.5">' +
          '<stop offset="0" stop-color="#FFFFFF" stop-opacity="0.95"/>' +
          '<stop offset="0.5" stop-color="#FFF6B0" stop-opacity="0.6"/>' +
          '<stop offset="1" stop-color="#FFF6B0" stop-opacity="0"/>' +
        "</radialGradient>" +
        '<clipPath id="dkBodyClip-' + id + '"><path d="' + BODY_PATH + '"/></clipPath>' +
      "</defs>"
    );
  }

  /* ---------- character (local coords, ground at y=350) ---------- */
  var BODY_PATH =
    "M160 165 Q186 92 196 76 Q200 68 204 76 Q214 92 240 165 Q258 205 252 240 " +
    "Q236 278 200 282 Q164 278 148 240 Q142 205 160 165Z";
  var ARM_PATH = "M-22 -10 C-24 20 -14 54 -9 68 Q0 86 9 68 C14 54 24 20 22 -10Z";
  var LEG_PATH = "M-24 -14 C-25 20 -15 52 -11 66 Q0 82 11 66 C15 52 25 20 24 -14Z";
  var SLEEVE_PATH = "M-25 -12 C-27 4 -25 16 -23 26 Q0 33 23 26 C25 16 27 4 25 -12 Q0 -18 -25 -12Z";

  function buildLeg(cls, x, y, far, lite) {
    var inkAttr = lite ? ' stroke="' + C.ink + '" stroke-width="3.2" stroke-linejoin="round" paint-order="stroke"' : "";
    return (
      '<g transform="translate(' + x + " " + y + ')"><g class="dk-leg ' + cls + '">' +
        '<path d="' + LEG_PATH + '" fill="' + (far ? C.starFar : C.star) + '"' + inkAttr + "/>" +
        '<path d="M13 -8 Q15 18 9 44" fill="none" stroke="' + C.starShade + '" stroke-width="6" stroke-linecap="round" opacity="0.45"/>' +
        '<path d="M-19 42 Q0 49 19 42 L18 54 Q0 60 -18 54Z" fill="' + C.bootCuff + '"/>' +
        '<path d="M-17 53 Q0 59 17 53 C16 64 16 72 19 80 Q36 84 40 93 Q28 99 6 97 Q-15 97 -15 85 C-16 73 -16 63 -17 53Z" fill="' + (far ? C.bootFar : C.boot) + '"' + inkAttr + "/>" +
        '<path d="M-14 92 Q10 99 38 93" fill="none" stroke="#B9481A" stroke-width="2.4" stroke-linecap="round" opacity="0.6"/>' +
        roundStar(2, 75, 7.5, 3.3, 8, C.bootStar) +
        roundStar(27, 89, 3.2, 1.4, -10, "#FFD24A") +
      "</g></g>"
    );
  }

  function buildBasket(id) {
    var weave = "";
    [-30, -15, 0, 15, 30].forEach(function (x) {
      weave += '<path d="M' + x + " 33 L" + f(x * 0.8) + ' 84" stroke="' + C.basketInk + '" stroke-width="1.8" opacity="0.5"/>';
    });
    return (
      '<g class="dk-basket">' +
        '<path d="M-34 36 C-36 -4 -14 -8 0 -6 C14 -8 36 -4 34 36" fill="none" stroke="' + C.basketInk + '" stroke-width="7" stroke-linecap="round"/>' +
        '<path d="M-33 34 C-34 -1 -14 -4 0 -2.5" fill="none" stroke="#E9A04F" stroke-width="2.4" stroke-linecap="round"/>' +
        '<ellipse class="dk-basket-glow" cx="0" cy="22" rx="52" ry="30" fill="url(#dkBasketGlow-' + id + ')"/>' +
        '<g transform="translate(15 16) rotate(-24)">' +
          '<rect x="-6" y="-17" width="12" height="27" rx="4" fill="#FFF8E6" stroke="#E2B98E" stroke-width="1.4"/>' +
          '<rect x="-6.6" y="-5" width="13.2" height="4.4" fill="' + C.scarf + '"/>' +
        "</g>" +
        '<g class="dk-bstar" style="animation-delay:-0.2s">' + roundStar(-21, 21, 11, 5, -12, "#FF8FB8") + "</g>" +
        '<g class="dk-bstar" style="animation-delay:-0.9s">' + roundStar(1, 12, 12.5, 5.6, 6, "#3FE0C4") + "</g>" +
        '<g class="dk-bstar" style="animation-delay:-1.5s">' + roundStar(27, 23, 9, 4, 14, "#8E7CF2") + "</g>" +
        '<g class="dk-bstar" style="animation-delay:-0.5s">' + roundStar(-5, 25, 6.5, 2.9, 0, "#FF8A2A") + "</g>" +
        '<path d="M-44 30 L44 30 L35 80 Q0 90 -35 80Z" fill="' + C.basket + '"/>' +
        '<path d="M-42 44 Q0 50 42 44 M-40 58 Q0 64 40 58 M-38 71 Q0 77 38 71" fill="none" stroke="' + C.basketInk + '" stroke-width="2" opacity="0.65"/>' +
        weave +
        '<path d="M20 36 L14 80" stroke="#F4B66A" stroke-width="5" stroke-linecap="round" opacity="0.45"/>' +
        '<path d="M-48 27 Q0 20 48 27 Q50 33 47 38 Q0 32 -47 38 Q-50 33 -48 27Z" fill="' + C.basketRim + '" stroke="' + C.basketInk + '" stroke-width="1.8"/>' +
        '<path d="M-44 31.5 Q0 25.5 44 31.5" fill="none" stroke="' + C.basketInk + '" stroke-width="1.6" stroke-dasharray="5 4" opacity="0.7"/>' +
      "</g>"
    );
  }

  function buildCharacter(id, lite) {
    var hatch = "";
    for (var i = 0; i < 6; i++) {
      hatch += '<path d="M' + (222 + i * 5) + " " + (232 - i * 3) + ' l9 -12" stroke="' + C.starShade + '" stroke-width="2.4" stroke-linecap="round" opacity="0.4"/>';
    }
    var inkAttr = lite ? ' stroke="' + C.ink + '" stroke-width="3.6" stroke-linejoin="round" paint-order="stroke"' : "";
    var inkGroupOpen = lite ? "<g>" : '<g filter="url(#dkInk-' + id + ')">';

    return (
      // Soft ground shadow (outside the ink filter)
      '<g transform="translate(205 352)"><ellipse class="dk-shadow" cx="0" cy="0" rx="64" ry="9" fill="#C98A00" opacity="0.22"/></g>' +
      inkGroupOpen +
        '<g transform="rotate(3 200 350)">' +
          '<g class="dk-bob">' +
            '<g transform="translate(200 300)"><g class="dk-sway"><g transform="translate(-200 -300)">' +

              // 1. Far arm (free swinging)
              '<g transform="translate(152 198)"><g class="dk-arm-free">' +
                '<path d="' + ARM_PATH + '" fill="' + C.starFar + '"' + inkAttr + "/>" +
                '<path d="' + SLEEVE_PATH + '" fill="' + C.shirtFar + '"' + inkAttr + "/>" +
                '<path d="M-23 22 Q0 29 23 22" fill="none" stroke="' + C.shirtInk + '" stroke-width="2"/>' +
              "</g></g>" +

              // 2. Legs + star boots
              buildLeg("dk-leg--a", 180, 256, true, lite) +
              buildLeg("dk-leg--b", 220, 256, false, lite) +

              // 3. Star body + crayon texture
              '<path d="' + BODY_PATH + '" fill="' + C.star + '"' + inkAttr + "/>" +
              '<g clip-path="url(#dkBodyClip-' + id + ')">' +
                '<path d="M214 92 Q238 140 254 196" fill="none" stroke="' + C.starShade + '" stroke-width="14" stroke-linecap="round" opacity="0.5"/>' +
                '<path d="M242 150 Q260 200 250 252" fill="none" stroke="' + C.starShade + '" stroke-width="16" stroke-linecap="round" opacity="0.45"/>' +
                '<path d="M190 96 Q176 128 167 162" fill="none" stroke="' + C.starHi + '" stroke-width="6" stroke-linecap="round" opacity="0.95"/>' +
                '<path d="M198 84 Q193 98 189 110" fill="none" stroke="' + C.starHi + '" stroke-width="4" stroke-linecap="round"/>' +
                '<path d="M158 178 Q152 200 156 214" fill="none" stroke="' + C.starHi + '" stroke-width="4" stroke-linecap="round" opacity="0.8"/>' +
                hatch +
              "</g>" +

              // 4. Scout shirt
              '<path d="M149 212 Q200 226 251 212 Q258 232 255 246 Q240 284 200 287 Q160 284 145 246 Q142 232 149 212Z" fill="' + C.shirt + '"' + inkAttr + "/>" +
              '<path d="M236 222 Q252 240 246 262" fill="none" stroke="' + C.shirtInk + '" stroke-width="7" stroke-linecap="round" opacity="0.28"/>' +
              '<path d="M160 226 Q154 240 158 254" fill="none" stroke="' + C.shirtLight + '" stroke-width="4" stroke-linecap="round" opacity="0.8"/>' +
              '<path d="M152 268 Q200 293 248 268" fill="none" stroke="' + C.shirtInk + '" stroke-width="2.5" opacity="0.7"/>' +
              '<path d="M200 238 L200 285" stroke="' + C.shirtInk + '" stroke-width="2" opacity="0.8"/>' +
              '<circle cx="204" cy="278" r="2" fill="#FFF4D6"/>' +
              // pockets
              '<rect x="159" y="241" width="22" height="18" rx="3" fill="' + C.shirtPocket + '" stroke="' + C.shirtInk + '" stroke-width="1.6"/>' +
              '<path d="M158 240 L182 240 L180 248 Q170 252 160 248Z" fill="' + C.shirtLight + '" stroke="' + C.shirtInk + '" stroke-width="1.6" stroke-linejoin="round"/>' +
              '<circle cx="170" cy="247" r="1.8" fill="#FFF4D6"/>' +
              '<rect x="219" y="241" width="22" height="18" rx="3" fill="' + C.shirtPocket + '" stroke="' + C.shirtInk + '" stroke-width="1.6"/>' +
              '<path d="M218 240 L242 240 L240 248 Q230 252 220 248Z" fill="' + C.shirtLight + '" stroke="' + C.shirtInk + '" stroke-width="1.6" stroke-linejoin="round"/>' +
              '<circle cx="230" cy="247" r="1.8" fill="#FFF4D6"/>' +
              // collar
              '<path d="M170 213 L189 237 L198 221Z" fill="' + C.shirtLight + '" stroke="' + C.shirtInk + '" stroke-width="1.8" stroke-linejoin="round"/>' +
              '<path d="M230 213 L211 237 L202 221Z" fill="' + C.shirtLight + '" stroke="' + C.shirtInk + '" stroke-width="1.8" stroke-linejoin="round"/>' +

              // 5. Red scout neckerchief (fular) + woggle + fluttering tails
              '<path d="M156 207 Q200 226 244 207 Q247 215 242 222 Q200 239 158 222 Q153 215 156 207Z" fill="' + C.scarf + '"/>' +
              '<path d="M162 219 Q200 234 238 219" fill="none" stroke="' + C.scarfDark + '" stroke-width="2.4" opacity="0.7"/>' +
              '<path d="M170 211 Q200 224 232 211" fill="none" stroke="#FF7466" stroke-width="2.2" stroke-linecap="round" opacity="0.75"/>' +
              '<g transform="translate(200 232)"><g class="dk-tails"><g transform="translate(-200 -232)">' +
                '<path d="M197 233 L181 267 L190 262 L193 271 L202 236Z" fill="' + C.scarf + '"/>' +
                '<path d="M203 233 L220 265 L211 262 L208 271 L198 236Z" fill="' + C.scarfDark + '"/>' +
              "</g></g></g>" +
              '<rect x="191.5" y="224.5" width="17" height="11" rx="4.5" fill="' + C.woggle + '" stroke="' + C.woggleInk + '" stroke-width="1.6"/>' +
              '<path d="M195 228 L205 228" stroke="#FFD58A" stroke-width="1.8" stroke-linecap="round"/>' +

              // 6. Face (3/4 view, looking where it walks)
              '<g transform="translate(5 0)">' +
                '<path d="M174 150 Q181 145 188 150 M212 150 Q219 145 226 150" fill="none" stroke="' + C.eye + '" stroke-width="2.2" stroke-linecap="round"/>' +
                '<g class="dk-eyes">' +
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

              // 7. Front arm with the dilek sepeti hanging on the forearm
              '<g transform="translate(248 198)"><g class="dk-arm-basket">' +
                '<g transform="translate(0 56)"><g transform="rotate(62)"><g class="dk-basket-swing">' +
                  buildBasket(id) +
                "</g></g></g>" +
                '<path d="' + ARM_PATH + '" fill="' + C.star + '"' + inkAttr + "/>" +
                '<path d="M12 4 Q14 30 8 58" fill="none" stroke="' + C.starShade + '" stroke-width="5" stroke-linecap="round" opacity="0.45"/>' +
                '<path d="' + SLEEVE_PATH + '" fill="' + C.shirt + '"' + inkAttr + "/>" +
                '<path d="M-23 22 Q0 29 23 22" fill="none" stroke="' + C.shirtInk + '" stroke-width="2"/>' +
                '<circle cx="2" cy="8" r="7" fill="#FF8A2A" stroke="#FFF4D6" stroke-width="1.6"/>' +
                '<path d="' + starPath(2, 8.5, 4.4, 1.9, 0) + '" fill="#FFF4D6"/>' +
              "</g></g>" +

            "</g></g></g>" +
          "</g>" +
        "</g>" +
      "</g>"
    );
  }

  /* ---------- scene ---------- */
  function bezier(p0, p1, p2, p3, t) {
    var m = 1 - t;
    return {
      x: m * m * m * p0.x + 3 * m * m * t * p1.x + 3 * m * t * t * p2.x + t * t * t * p3.x,
      y: m * m * m * p0.y + 3 * m * m * t * p1.y + 3 * m * t * t * p2.y + t * t * t * p3.y
    };
  }

  function buildTail(id, rnd, lite) {
    var P0 = { x: 560, y: 338 }, P1 = { x: 470, y: 248 }, P2 = { x: 300, y: 165 }, P3 = { x: 50, y: 110 };
    var streaks = "";
    var cols = ["#FFFFFF", "#22C9AE", "#93F2C6", "#7FB8FF", "#C9A8FF", "#FFB0D0", "#B9F27A"];
    var streakCount = lite ? 18 : 34;
    for (var i = 0; i < streakCount; i++) {
      var t = 0.06 + rnd() * 0.86;
      var p = bezier(P0, P1, P2, P3, t);
      var q = bezier(P0, P1, P2, P3, Math.min(1, t + 0.02));
      var ang = Math.atan2(q.y - p.y, q.x - p.x);
      var off = (rnd() - 0.5) * (30 + 150 * t);
      var px = p.x - Math.sin(ang) * off;
      var py = p.y + Math.cos(ang) * off;
      var len = 18 + rnd() * 42;
      var a2 = ang + (rnd() - 0.5) * 0.35;
      streaks +=
        '<line x1="' + f(px) + '" y1="' + f(py) + '" x2="' + f(px + Math.cos(a2) * len) + '" y2="' + f(py + Math.sin(a2) * len) +
        '" stroke="' + cols[Math.floor(rnd() * cols.length)] + '" stroke-width="' + f(2.5 + rnd() * 4) +
        '" stroke-linecap="round" opacity="' + f(0.45 + rnd() * 0.5) + '"/>';
    }
    var sparks = "";
    var sparkCount = lite ? 5 : 9;
    for (var k = 0; k < sparkCount; k++) {
      var pt = bezier(P0, P1, P2, P3, 0.1 + rnd() * 0.8);
      sparks += '<g class="dk-twinkle" style="animation-delay:-' + f(rnd() * 2.4) + 's">' +
        sparkle(f(pt.x + (rnd() - 0.5) * 120), f(pt.y + (rnd() - 0.5) * 90), f(4 + rnd() * 5), "#FFFFFF") + "</g>";
    }
    return (
      '<g class="dk-tail">' +
        '<path' + (lite ? ' opacity="0.82"' : ' filter="url(#dkGlow-' + id + ')"') + ' fill="url(#dkTail-' + id + ')" d="M572 318 C480 238 300 128 40 70 L22 250 C250 272 430 340 548 392Z"/>' +
        '<g' + (lite ? "" : ' filter="url(#dkWobble-' + id + ')"') + ">" + streaks + "</g>" +
        sparks +
      "</g>"
    );
  }

  function buildParticles(rnd, lite) {
    var out = '<g transform="translate(553 338)">';
    var pCount = lite ? 16 : 38;
    for (var i = 0; i < pCount; i++) {
      var dx = -(220 + rnd() * 320);
      var dy = dx * (0.22 + rnd() * 0.5) - rnd() * 40;
      var dur = 2.2 + rnd() * 1.8;
      var col = C.magic[Math.floor(rnd() * C.magic.length)];
      var type = rnd();
      var shape;
      if (type < 0.5) {
        var len = 16 + rnd() * 26;
        var deg = (Math.atan2(dy, dx) * 180) / Math.PI;
        shape = '<line x1="' + f(-len / 2) + '" y1="0" x2="' + f(len / 2) + '" y2="0" transform="rotate(' + f(deg) +
          ')" stroke="' + col + '" stroke-width="' + f(3 + rnd() * 3) + '" stroke-linecap="round"/>';
      } else if (type < 0.82) {
        var R = 5 + rnd() * 7;
        shape = roundStar(0, 0, R, R * 0.46, rnd() * 60, col === "#FFFFFF" ? "#FFE36B" : col);
      } else {
        shape = '<circle r="' + f(1.8 + rnd() * 1.6) + '" fill="#FFFFFF"/>';
      }
      out += '<g class="dk-p" style="--dx:' + f(dx) + "px;--dy:" + f(dy) + "px;--dur:" + f(dur) + "s;animation-delay:-" + f(rnd() * dur) + 's">' + shape + "</g>";
    }
    return out + "</g>";
  }

  function buildDriftStars(rnd, lite) {
    var cols = ["#FF9EC4", "#FF9A3C", "#A68CFF", "#FFB347", "#6FE3CF", "#FF7FA8"];
    var out = '<g class="dk-scene">';
    var starCount = lite ? 5 : 9;
    for (var i = 0; i < starCount; i++) {
      var y = 30 + rnd() * 230;
      var R = 14 + rnd() * 26;
      var col = cols[i % cols.length];
      var dur = 30 + rnd() * 26;
      out +=
        '<g class="dk-drift" style="--dur:' + f(dur) + "s;animation-delay:-" + f(rnd() * dur) + 's">' +
          '<g transform="translate(1320 ' + f(y) + ')">' +
            '<g class="dk-spin" style="--spin:' + f(14 + rnd() * 20) + "s;animation-direction:" + (rnd() > 0.5 ? "normal" : "reverse") + '">' +
              roundStar(3, 2.5, R, R * 0.46, 0, col, ' opacity="0.45"') +
              roundStar(0, 0, R, R * 0.46, 0, col, ' opacity="0.78"') +
              '<path d="M' + f(-R * 0.25) + " " + f(-R * 0.35) + " l" + f(R * 0.18) + " " + f(R * 0.3) + '" stroke="#FFFFFF" stroke-width="' + f(R * 0.09) + '" stroke-linecap="round" opacity="0.7"/>' +
            "</g>" +
          "</g>" +
        "</g>";
    }
    var twinkleCount = lite ? 7 : 14;
    for (var k = 0; k < twinkleCount; k++) {
      out += '<g class="dk-twinkle" style="animation-delay:-' + f(rnd() * 2.6) + 's">' +
        sparkle(f(-120 + rnd() * 1140), f(20 + rnd() * 300), f(3 + rnd() * 5), "#FFFFFF") + "</g>";
    }
    return out + "</g>";
  }

  function buildGroundTile(x0) {
    var g = '<g transform="translate(' + x0 + ' 0)">';
    g += '<path d="M0 440 Q83 435.5 166 440 Q249 444.5 332 440" fill="none" stroke="#EE8A1A" stroke-width="3.6" stroke-linecap="round" opacity="0.85"/>';
    [[22, 462], [96, 476], [180, 458], [262, 470], [300, 488], [140, 495]].forEach(function (d) {
      g += '<path d="M' + d[0] + " " + d[1] + ' l14 -2" stroke="#F0A21C" stroke-width="2.6" stroke-linecap="round" opacity="0.5"/>';
    });
    [40, 152, 254].forEach(function (x) {
      g += '<path d="M' + x + " 440 q-2 -10 -7 -15 M" + x + " 440 q1 -13 3 -18 M" + x + ' 440 q3 -9 9 -12" fill="none" stroke="#5DBE45" stroke-width="2.6" stroke-linecap="round"/>';
    });
    [[104, "#FF8FB8"], [212, "#8E7CF2"], [306, "#36D6BC"]].forEach(function (fl) {
      var x = fl[0];
      g += '<path d="M' + x + ' 440 q-1 -10 1 -17" fill="none" stroke="#5DBE45" stroke-width="2.4" stroke-linecap="round"/>';
      for (var p = 0; p < 5; p++) {
        var a = (p / 5) * Math.PI * 2;
        g += '<circle cx="' + f(x + 1 + Math.cos(a) * 4.6) + '" cy="' + f(421 + Math.sin(a) * 4.6) + '" r="3.4" fill="' + fl[1] + '"/>';
      }
      g += '<circle cx="' + (x + 1) + '" cy="421" r="2.6" fill="#FF9A1F"/>';
    });
    g += '<ellipse cx="72" cy="444" rx="6" ry="3" fill="#F2B52E"/><ellipse cx="232" cy="445" rx="4.5" ry="2.4" fill="#F2B52E"/>';
    return g + "</g>";
  }

  function buildGround() {
    var tiles = "";
    for (var k = -3; k <= 6; k++) tiles += buildGroundTile(k * TILE);
    return (
      '<g class="dk-scene">' +
        '<rect x="-2400" y="440" width="5800" height="1400" fill="#FFD60F" opacity="0.55"/>' +
        '<g class="dk-ground-scroll">' + tiles + "</g>" +
      "</g>"
    );
  }

  function buildSvg(id, lite) {
    var rnd = seeded(20260 + id);
    return (
      '<svg class="dk-svg" viewBox="0 0 900 520" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Dilek Kaşifi: izci gömlekli, kırmızı fularlı Yıldız sepetiyle yürüyor">' +
        buildDefs(id, lite) +
        '<rect class="dk-aura" x="-2400" y="-1400" width="5800" height="3400" fill="url(#dkAura-' + id + ')"/>' +
        buildDriftStars(rnd, lite) +
        buildGround() +
        buildTail(id, rnd, lite) +
        buildParticles(rnd, lite) +
        '<g transform="translate(250 90)">' + buildCharacter(id, lite) + "</g>" +
      "</svg>"
    );
  }

  /* ---------- public API ---------- */
  function mount(container, options) {
    if (!container) return null;
    var opts = options || {};
    var id = ++instanceCount;
    var reduced = Boolean(global.matchMedia && global.matchMedia("(prefers-reduced-motion: reduce)").matches);
    var lite = detectIOS();

    var stage = document.createElement("div");
    stage.className = "dk-stage" + (lite ? " dk-stage--ios" : "");
    stage.innerHTML = buildSvg(id, lite) + '<div class="dk-halftone" aria-hidden="true"></div>' + (lite ? "" : '<div class="dk-grain" aria-hidden="true"></div>');
    container.appendChild(stage);

    var boilEls = lite ? [] : Array.prototype.slice.call(stage.querySelectorAll(".dk-boil"));
    var seeds = [2, 5, 9, 13];
    var seedIdx = 0;
    var boilTimer = null;
    var paused = false;

    function startBoil() {
      if (boilTimer || reduced || lite || !boilEls.length) return;
      boilTimer = setInterval(function () {
        seedIdx = (seedIdx + 1) % seeds.length;
        boilEls.forEach(function (el) { el.setAttribute("seed", seeds[seedIdx]); });
      }, 130);
    }
    function stopBoil() {
      clearInterval(boilTimer);
      boilTimer = null;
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
        var s = Math.max(0.45, Math.min(2.4, Number(sec) || 1));
        stage.style.setProperty("--dk-cycle", s + "s");
      },
      setScene: function (on) {
        stage.classList.toggle("dk-stage--solo", !on);
      },
      destroy: function () {
        stopBoil();
        if (stage.parentNode) stage.parentNode.removeChild(stage);
      }
    };

    api.setCycle(opts.cycle || 1);
    api.setScene(opts.scene !== false);
    if (reduced || opts.autoplay === false) api.pause();
    else api.play();
    return api;
  }

  global.DilekKasifi = { mount: mount, palette: C };
})(window);
