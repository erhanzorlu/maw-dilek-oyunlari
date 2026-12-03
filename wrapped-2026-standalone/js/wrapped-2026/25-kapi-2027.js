/* ==========================================================================
   @module 25-kapi-2027.js
   @owns   "2027 Sürpriz Kapısı" — Az sahneli gönüllüler için 3 aşamalı
           oyunlaştırılmış 9:16 Story sahnesi:
           1) Yıldız tozu kazı-kazan (HTML5 Canvas scratch-off + kıvılcım izi)
           2) %42 kazınınca kalan tozun dağılması, yıldız kilidin açılması,
              çift kanat 2027 masal kapısının 3D açılışı ve sıcak ışığa giriş
           3) Kapının arkası: gönüllünün 2026'da henüz denemediği 3 yeni alan
              + dokununca basılan "2027 Niyetim ★" damgası ve konfeti patlaması
   @usage  var kapi = Kapi2027Animasyon.mount(el, {
             name: "Nilsu",
             doneCategories: ["dilek_alimi"],
             showReplay: true
           });
   ========================================================================== */
(function (global) {
  "use strict";

  var SPARK_COLS = ["#FFE066", "#FFF7C2", "#5BE8CC", "#FF85B3", "#A996FF", "#FF9A44", "#FFFFFF"];

  // 2027 discovery catalog (excluding dilek_alimi, dilek_gerceklestirme & arac_destegi)
  var CATALOG = [
    {
      id: "etkinlik",
      title: "Etkinlikler",
      desc: "Şenliklerde el ele",
      tint: "#D7F3FF",
      icon: function () {
        return (
          '<svg width="30" height="30" viewBox="0 0 36 36" aria-hidden="true">' +
            '<line x1="18" y1="4" x2="18" y2="9" stroke="#C45420" stroke-width="2.4" stroke-linecap="round"/>' +
            '<rect x="10" y="9" width="16" height="19" rx="6" fill="#FFE055" stroke="#C45420" stroke-width="2.2"/>' +
            '<path d="M9 9 L27 9 M11 28 L25 28" stroke="#C45420" stroke-width="2.6" stroke-linecap="round"/>' +
            '<circle cx="18" cy="18.5" r="4" fill="#FFFFFF" opacity="0.88"/>' +
            '<path d="M18 28 L16 33 M18 28 L20 33" stroke="#FF7597" stroke-width="2" stroke-linecap="round"/>' +
          "</svg>"
        );
      }
    },
    {
      id: "hastane",
      title: "Hastane Ziyareti",
      desc: "Odalara neşe & gülümseme",
      tint: "#D8F7EC",
      icon: function () {
        return (
          '<svg width="30" height="30" viewBox="0 0 36 36" aria-hidden="true">' +
            '<path d="M18 30 C9 23 6 16 10 11 C13 7.5 17 9.5 18 12.5 C19 9.5 23 7.5 26 11 C30 16 27 23 18 30 Z" fill="#FF6B8B" stroke="#B62544" stroke-width="2.1" stroke-linejoin="round"/>' +
            '<path d="M18 15 L18 23 M14 19 L22 19" stroke="#FFFDF5" stroke-width="2.8" stroke-linecap="round"/>' +
          "</svg>"
        );
      }
    },
    {
      id: "oyuncak_mucitleri",
      title: "Oyuncak Mucitleri",
      desc: "El yapımı peluş dostlar",
      tint: "#FFE3EC",
      icon: function () {
        return (
          '<svg width="30" height="30" viewBox="0 0 36 36" aria-hidden="true">' +
            '<path d="M18 5 L21.8 13.4 L30.8 14.4 L24 20.6 L26 29.6 L18 25 L10 29.6 L12 20.6 L5.2 14.4 L14.2 13.4 Z" fill="#FFD35C" stroke="#B86228" stroke-width="2" stroke-dasharray="3 2" stroke-linejoin="round"/>' +
            '<circle cx="15" cy="17" r="1.7" fill="#33201A"/><circle cx="21" cy="17" r="1.7" fill="#33201A"/>' +
            '<path d="M15.5 20.5 Q18 23 20.5 20.5" fill="none" stroke="#C8342A" stroke-width="1.8" stroke-linecap="round"/>' +
          "</svg>"
        );
      }
    },
    {
      id: "egitim_koordinasyon",
      title: "Eğitim Koordinasyon",
      desc: "Yeni gönüllülere rehberlik",
      tint: "#E6E0FF",
      icon: function () {
        return (
          '<svg width="30" height="30" viewBox="0 0 36 36" aria-hidden="true">' +
            '<path d="M5 11 Q12 8 18 12 Q24 8 31 11 L31 27 Q24 24 18 28 Q12 24 5 27 Z" fill="#FFF8E2" stroke="#3B3E8C" stroke-width="2.2" stroke-linejoin="round"/>' +
            '<line x1="18" y1="12" x2="18" y2="28" stroke="#3B3E8C" stroke-width="2"/>' +
            '<path d="M18 4 L19.4 7.5 L23 8 L20.2 10.2 L21 13.6 L18 11.8 L15 13.6 L15.8 10.2 L13 8 L16.6 7.5 Z" fill="#47D8C2"/>' +
          "</svg>"
        );
      }
    },
    {
      id: "ofis_destek",
      title: "Ofis Destek",
      desc: "Sürpriz kolileri & hazırlık",
      tint: "#FFE7CC",
      icon: function () {
        return (
          '<svg width="30" height="30" viewBox="0 0 36 36" aria-hidden="true">' +
            '<rect x="7" y="13" width="22" height="17" rx="3.5" fill="#DF9248" stroke="#9F5320" stroke-width="2.2"/>' +
            '<path d="M6 13 L30 13 M18 13 L18 30" stroke="#9F5320" stroke-width="2.2"/>' +
            '<path d="M18 13 C14 7 10 9 12 13 M18 13 C22 7 26 9 24 13" fill="none" stroke="#E8362B" stroke-width="2.4" stroke-linecap="round"/>' +
          "</svg>"
        );
      }
    },
    {
      id: "site_oyun_ekibi",
      title: "Site Oyun Ekibi",
      desc: "Dijital oyun dünyaları",
      tint: "#D6F7F2",
      icon: function () {
        return (
          '<svg width="30" height="30" viewBox="0 0 36 36" aria-hidden="true">' +
            '<rect x="5" y="11" width="26" height="15" rx="7.5" fill="#4AD8C0" stroke="#1B7A6E" stroke-width="2.2"/>' +
            '<path d="M10.5 18.5 L15.5 18.5 M13 16 L13 21" stroke="#FFFDF5" stroke-width="2.2" stroke-linecap="round"/>' +
            '<circle cx="22.5" cy="17.2" r="2" fill="#FFE04D"/><circle cx="25.8" cy="20" r="2" fill="#FF6B85"/>' +
          "</svg>"
        );
      }
    }
  ];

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

  function pickDiscoveries(doneList) {
    var doneSet = {};
    (doneList || []).forEach(function (id) {
      doneSet[String(id).toLowerCase()] = true;
    });
    var picked = [];
    for (var i = 0; i < CATALOG.length; i++) {
      if (!doneSet[CATALOG[i].id]) picked.push(CATALOG[i]);
    }
    return picked.length ? picked : CATALOG.slice();
  }

  /* ---------- Build Enchanted Storybook Archway SVG (with cut-out aperture!) ---------- */
  function buildArchwaySVG() {
    // Archway opening matches CSS .k27-door-aperture: x 107..433 (w=326), y 286..760 (h=474), arc r=163
    var cutoutWall =
      "M0 0 L540 0 L540 960 L0 960 Z " +
      "M107 760 L107 449 A163 163 0 0 1 433 449 L433 760 Z";

    // Hand-drawn stone blocks arching around the doorway
    var archStones = "";
    var stoneCols = ["#E5D6B8", "#D8C39E", "#EFE2C8", "#D3BC96"];
    for (var s = 0; s < 11; s++) {
      var a1 = Math.PI + (s / 11) * Math.PI;
      var a2 = Math.PI + ((s + 1) / 11) * Math.PI;
      var rIn = 163, rOut = 196;
      var x1 = 270 + Math.cos(a1) * rIn, y1 = 449 + Math.sin(a1) * rIn;
      var x2 = 270 + Math.cos(a1) * rOut, y2 = 449 + Math.sin(a1) * rOut;
      var x3 = 270 + Math.cos(a2) * rOut, y3 = 449 + Math.sin(a2) * rOut;
      var x4 = 270 + Math.cos(a2) * rIn, y4 = 449 + Math.sin(a2) * rIn;
      archStones +=
        '<path d="M' + f(x1) + " " + f(y1) + " L" + f(x2) + " " + f(y2) + " L" + f(x3) + " " + f(y3) + " L" + f(x4) + " " + f(y4) +
        ' Z" fill="' + stoneCols[s % stoneCols.length] + '" stroke="#5D473A" stroke-width="2.6" stroke-linejoin="round"/>';
    }

    // Left & right pillar blocks
    var pillars = "";
    for (var row = 0; row < 6; row++) {
      var py = 449 + row * 52;
      pillars +=
        '<rect x="74" y="' + py + '" width="33" height="52" rx="4" fill="' + stoneCols[row % 4] + '" stroke="#5D473A" stroke-width="2.6"/>' +
        '<rect x="433" y="' + py + '" width="33" height="52" rx="4" fill="' + stoneCols[(row + 2) % 4] + '" stroke="#5D473A" stroke-width="2.6"/>';
    }

    // Climbing fairy-tale vines + pastel flowers on both pillars
    var vines =
      '<path d="M84 748 Q64 670 86 600 Q102 530 78 460 Q66 390 116 320" fill="none" stroke="#45B869" stroke-width="4.2" stroke-linecap="round"/>' +
      '<path d="M456 748 Q476 670 454 600 Q438 530 462 460 Q474 390 424 320" fill="none" stroke="#45B869" stroke-width="4.2" stroke-linecap="round"/>' +
      '<ellipse cx="72" cy="656" rx="9" ry="5" transform="rotate(-24 72 656)" fill="#62D47E"/>' +
      '<ellipse cx="94" cy="574" rx="9" ry="5" transform="rotate(22 94 574)" fill="#62D47E"/>' +
      '<ellipse cx="76" cy="492" rx="9" ry="5" transform="rotate(-18 76 492)" fill="#62D47E"/>' +
      '<ellipse cx="468" cy="656" rx="9" ry="5" transform="rotate(24 468 656)" fill="#62D47E"/>' +
      '<ellipse cx="446" cy="574" rx="9" ry="5" transform="rotate(-22 446 574)" fill="#62D47E"/>' +
      '<ellipse cx="464" cy="492" rx="9" ry="5" transform="rotate(18 464 492)" fill="#62D47E"/>' +
      '<circle cx="88" cy="614" r="5" fill="#FF85B3"/><circle cx="88" cy="614" r="2" fill="#FFE066"/>' +
      '<circle cx="452" cy="614" r="5" fill="#FF85B3"/><circle cx="452" cy="614" r="2" fill="#FFE066"/>' +
      '<circle cx="104" cy="340" r="5.5" fill="#FFE066"/><circle cx="436" cy="340" r="5.5" fill="#FFE066"/>';

    // Two cozy glowing lantern sconces flanking the archway
    function lantern(cx, cy) {
      return (
        '<g transform="translate(' + cx + " " + cy + ')">' +
          '<circle cx="0" cy="18" r="34" fill="#FFE066" opacity="0.22"/>' +
          '<path d="M0 0 L0 8" stroke="#5D473A" stroke-width="3" stroke-linecap="round"/>' +
          '<rect x="-12" y="8" width="24" height="28" rx="8" fill="#FFE464" stroke="#A6551B" stroke-width="2.6"/>' +
          '<path d="M-14 8 L14 8 M-11 36 L11 36" stroke="#8C4218" stroke-width="3.2" stroke-linecap="round"/>' +
          '<circle cx="0" cy="22" r="6" fill="#FFFFFF" opacity="0.88"/>' +
        "</g>"
      );
    }

    // Twinkling night sky stars above the archway
    var skyStars = "";
    var pts = [[74, 134, 6], [136, 94, 4.8], [412, 102, 5.4], [472, 148, 6.2], [96, 224, 4.4], [448, 226, 4.6]];
    pts.forEach(function (p, i) {
      skyStars +=
        '<g class="k27-twinkle" style="animation-delay:-' + f(i * 0.42) + 's">' +
          '<path d="' + starPath(p[0], p[1], p[2], p[2] * 0.25, 0, 4) + '" fill="#FFE680"/>' +
        "</g>";
    });

    return (
      '<svg class="k27-arch-svg" viewBox="0 0 540 960" preserveAspectRatio="none" aria-hidden="true">' +
        "<defs>" +
          '<linearGradient id="k27Wall" x1="0" y1="0" x2="0" y2="960" gradientUnits="userSpaceOnUse">' +
            '<stop offset="0" stop-color="#0B1A44"/>' +
            '<stop offset="0.55" stop-color="#172F6E"/>' +
            '<stop offset="1" stop-color="#0E1D46"/>' +
          "</linearGradient>" +
        "</defs>" +
        // Cut-out twilight wall revealing the 3D doors behind!
        '<path d="' + cutoutWall + '" fill="url(#k27Wall)" fill-rule="evenodd"/>' +
        skyStars +
        // Stone archway & pillars
        archStones +
        pillars +
        vines +
        // Threshold warm stone steps below the door
        '<rect x="70" y="760" width="400" height="24" rx="6" fill="#E8D8B9" stroke="#5D473A" stroke-width="2.6"/>' +
        '<rect x="48" y="784" width="444" height="26" rx="7" fill="#D7C29D" stroke="#5D473A" stroke-width="2.6"/>' +
        // Flanking lanterns
        lantern(50, 396) +
        lantern(490, 396) +
        // Carved "2027" Golden Storybook Crest Plaque above the archway!
        '<g transform="translate(270 218)">' +
          '<rect x="-88" y="-34" width="176" height="68" rx="22" fill="#2A1F5C" stroke="#FFD654" stroke-width="4"/>' +
          '<rect x="-80" y="-26" width="160" height="52" rx="16" fill="none" stroke="#FFE99A" stroke-width="1.5" stroke-dasharray="5 4" opacity="0.7"/>' +
          '<text x="0" y="13" text-anchor="middle" font-family="Bricolage Grotesque, Plus Jakarta Sans, sans-serif" font-weight="800" font-size="38" letter-spacing="0.06em" fill="#FFE066">2027</text>' +
        "</g>" +
      "</svg>"
    );
  }

  /* ---------- Build Left & Right Hand-Drawn Wooden Door Leaves ---------- */
  function buildDoorLeafSVG(side) {
    var isLeft = side === "left";
    var handleX = isLeft ? 136 : 27;
    var seamX = isLeft ? 162 : 1;
    var starX = isLeft ? 82 : 81;

    return (
      '<svg viewBox="0 0 163 474" preserveAspectRatio="none" aria-hidden="true">' +
        // Warm storybook royal-blue & honey-gold carved door leaf
        '<rect x="0" y="0" width="163" height="474" fill="#1D4494"/>' +
        // Subtle wood plank seams
        '<line x1="54" y1="0" x2="54" y2="474" stroke="#122C66" stroke-width="2.4" opacity="0.55"/>' +
        '<line x1="108" y1="0" x2="108" y2="474" stroke="#122C66" stroke-width="2.4" opacity="0.55"/>' +
        // Decorative carved golden inner panels
        '<rect x="18" y="88" width="126" height="148" rx="18" fill="#2452AD" stroke="#F4C144" stroke-width="3.2"/>' +
        '<rect x="18" y="256" width="126" height="184" rx="16" fill="#2452AD" stroke="#F4C144" stroke-width="3.2"/>' +
        // Small carved golden stars inside top panel
        '<path d="' + starPath(starX, 162, 18, 8, 0) + '" fill="#FFCF3F" stroke="#C86D18" stroke-width="2" stroke-linejoin="round"/>' +
        // Brass door ring handle
        '<circle cx="' + handleX + '" cy="272" r="9" fill="#FFD654" stroke="#9E5614" stroke-width="2.4"/>' +
        '<circle cx="' + handleX + '" cy="285" r="11" fill="none" stroke="#FFD654" stroke-width="4"/>' +
        // Center seam dark line
        '<line x1="' + seamX + '" y1="0" x2="' + seamX + '" y2="474" stroke="#0C1C45" stroke-width="3.4"/>' +
      "</svg>"
    );
  }

  /* ---------- Build Golden Star Padlock SVG ---------- */
  function buildPadlockSVG() {
    return (
      '<svg viewBox="0 0 100 116" aria-hidden="true">' +
        '<g class="k27-padlock-shackle">' +
          '<path d="M28 52 L28 32 A22 22 0 0 1 72 32 L72 52" fill="none" stroke="#B66B14" stroke-width="13" stroke-linecap="round"/>' +
          '<path d="M28 52 L28 32 A22 22 0 0 1 72 32 L72 52" fill="none" stroke="#FFE066" stroke-width="7" stroke-linecap="round"/>' +
        "</g>" +
        '<rect x="16" y="46" width="68" height="58" rx="18" fill="#FFCF3F" stroke="#A65514" stroke-width="4"/>' +
        '<path d="M26 56 L74 56" stroke="#FFF6BF" stroke-width="4.5" stroke-linecap="round" opacity="0.85"/>' +
        '<path d="' + starPath(50, 75, 14, 6.2, 0) + '" fill="#2A1F5C"/>' +
      "</svg>"
    );
  }

  /* ---------- Build Cheering Little Yıldız Mascot SVG for Phase 3 ---------- */
  function buildMascotSVG() {
    return (
      '<svg width="68" height="68" viewBox="0 0 100 100" aria-hidden="true">' +
        '<path d="M50 8 L61.5 34.5 L90 37.5 L68 56.5 L74.5 85.5 L50 70.5 L25.5 85.5 L32 56.5 L10 37.5 L38.5 34.5 Z" fill="#FFCF3F" stroke="#D9661A" stroke-width="4.5" stroke-linejoin="round"/>' +
        '<path d="M35 66 Q50 74 65 66" fill="none" stroke="#E8362B" stroke-width="6.5" stroke-linecap="round"/>' +
        '<ellipse cx="42" cy="48" rx="3.8" ry="5.2" fill="#33201A"/>' +
        '<ellipse cx="58" cy="48" rx="3.8" ry="5.2" fill="#33201A"/>' +
        '<circle cx="43.3" cy="46.2" r="1.4" fill="#FFFFFF"/>' +
        '<circle cx="59.3" cy="46.2" r="1.4" fill="#FFFFFF"/>' +
        '<ellipse cx="35.5" cy="54.5" rx="4.4" ry="2.6" fill="#FF6B93" opacity="0.62"/>' +
        '<ellipse cx="64.5" cy="54.5" rx="4.4" ry="2.6" fill="#FF6B93" opacity="0.62"/>' +
        '<path d="M44 55.5 Q50 63 56 55.5 Z" fill="#D2302B"/>' +
      "</svg>"
    );
  }

  /* ---------- Build Subtle Risograph Inside Decor ---------- */
  function buildInsideDecorSVG() {
    return (
      '<svg class="k27-inside-decor" viewBox="0 0 540 960" preserveAspectRatio="xMidYMid slice" aria-hidden="true">' +
        '<g opacity="0.72">' +
          '<path d="M42 156 Q62 126 98 134 Q118 112 146 130 Q174 134 170 158 Z" fill="#FFFDF4"/>' +
          '<path d="M382 122 Q404 94 438 102 Q462 84 488 104 Q514 108 510 130 Z" fill="#FFFDF4"/>' +
        "</g>" +
        '<g class="k27-twinkle" style="animation-delay:-0.2s"><path d="' + starPath(68, 224, 9, 2.6, 0, 4) + '" fill="#FFFFFF"/></g>' +
        '<g class="k27-twinkle" style="animation-delay:-1.1s"><path d="' + starPath(476, 204, 10, 2.8, 0, 4) + '" fill="#FFE066"/></g>' +
        '<g class="k27-twinkle" style="animation-delay:-0.6s"><path d="' + starPath(454, 796, 8, 2.4, 0, 4) + '" fill="#FFFFFF"/></g>' +
        '<g class="k27-twinkle" style="animation-delay:-1.5s"><path d="' + starPath(82, 818, 9, 2.6, 0, 4) + '" fill="#FF85B3"/></g>' +
      "</svg>"
    );
  }

  /* ---------- Mount Interactive 3-Stage 2027 Door Scene ---------- */
  function mount(container, options) {
    var opts = options || {};
    var discoveries = Array.isArray(opts.suggestions) && opts.suggestions.length
      ? opts.suggestions
      : pickDiscoveries(opts.doneCategories);
    var showReplay = opts.showReplay !== false;

    var stage = document.createElement("div");
    stage.className = "k27-stage";
    stage.setAttribute("data-phase", "scratch");

    var headline = "2027 Seni Bekliyor!";

    var cardsHtml = discoveries.map(function (item) {
      return (
        '<button type="button" class="k27-card" data-cat="' + item.id + '" style="--card-tint:' + item.tint + '">' +
          '<span class="k27-card-icon">' + item.icon() + "</span>" +
          '<span class="k27-card-body">' +
            '<span class="k27-card-title">' + item.title + "</span>" +
            '<span class="k27-card-desc">' + item.desc + "</span>" +
          "</span>" +
          '<span class="k27-stamp">2027 NİYETİM ★</span>' +
        "</button>"
      );
    }).join("");

    stage.innerHTML =
      // Phase 1 & 2: Enchanted Archway + 3D Swinging Doors + Padlock + Scratch Veil
      '<div class="k27-portal-scene">' +
        '<div class="k27-door-backglow" aria-hidden="true"></div>' +
        '<div class="k27-door-aperture">' +
          '<div class="k27-interior-rays" aria-hidden="true"></div>' +
          '<div class="k27-door-leaves">' +
            '<div class="k27-leaf k27-leaf--left">' + buildDoorLeafSVG("left") + "</div>" +
            '<div class="k27-leaf k27-leaf--right">' + buildDoorLeafSVG("right") + "</div>" +
          "</div>" +
        "</div>" +
        buildArchwaySVG() +
        '<div class="k27-padlock">' + buildPadlockSVG() + "</div>" +
        '<div class="k27-scratch-layer">' +
          '<canvas class="k27-scratch-canvas" aria-label="Yıldız tozunu kazı"></canvas>' +
        "</div>" +
        '<div class="k27-scratch-hint">' +
          '<div class="k27-hand-glide">' +
            '<svg width="26" height="26" viewBox="0 0 28 28" aria-hidden="true">' +
              '<path d="' + starPath(14, 14, 11, 4.8, 0) + '" fill="#FFE066" stroke="#2A1F5C" stroke-width="1.6" stroke-linejoin="round"/>' +
            "</svg>" +
          "</div>" +
          '<div class="k27-hint-pill">✦ Parmağınla yıldız tozunu kazı ✦</div>' +
        "</div>" +
        '<div class="k27-scratch-meter">' +
          '<span class="k27-meter-label">2027 SÜRPRİZ KAPISI</span>' +
          '<div class="k27-meter-track"><div class="k27-meter-fill"></div></div>' +
        "</div>" +
      "</div>" +

      // Phase 3: Inside 2027 Personalized Discovery Card
      '<div class="k27-world-inside" aria-hidden="true">' +
        buildInsideDecorSVG() +
        '<div class="k27-inside-head">' +
          '<div class="k27-mascot-wrap">' + buildMascotSVG() + "</div>" +
          '<span class="k27-inside-chip">✦ 2027 SÜRPRİZ KAPISI ✦</span>' +
          '<h1 class="k27-inside-title">' + headline + "</h1>" +
          '<p class="k27-inside-msg">2026\'da bir çocuğun gülümsemesine kattığın her an çok değerliydi. 2027 Wrapped\'inde birlikte açacağımız yeni kapılar ve keşfedilmeyi bekleyen hikâyeler var!</p>' +
        "</div>" +
        '<div class="k27-cards">' + cardsHtml + "</div>" +
        '<div class="k27-inside-foot">' +
          '<p class="k27-foot-note">Seneye denemek istediklerine dokun, niyetini tut ★</p>' +
          (showReplay ? '<button type="button" class="k27-replay-btn">↻ Kapıyı Tekrar Kazı</button>' : "") +
        "</div>" +
      "</div>" +

      // Live sparkle & confetti FX canvas
      '<canvas class="k27-fx-canvas" aria-hidden="true"></canvas>' +
      '<div class="k27-halftone" aria-hidden="true"></div>' +
      '<div class="k27-grain" aria-hidden="true"></div>';

    container.innerHTML = "";
    container.appendChild(stage);

    // Refs
    var scratchCanvas = stage.querySelector(".k27-scratch-canvas");
    var scratchCtx    = scratchCanvas.getContext("2d");
    var fxCanvas      = stage.querySelector(".k27-fx-canvas");
    var fxCtx         = fxCanvas.getContext("2d");
    var hintEl        = stage.querySelector(".k27-scratch-hint");
    var meterFill     = stage.querySelector(".k27-meter-fill");
    var worldInside   = stage.querySelector(".k27-world-inside");
    var footNote      = stage.querySelector(".k27-foot-note");
    var cardEls       = stage.querySelectorAll(".k27-card");
    var replayBtn     = stage.querySelector(".k27-replay-btn");

    // State
    var phase = "scratch"; // scratch | unlocking | opening | entering | revealed
    var cw = 420, ch = 746;
    var dpr = Math.min(global.devicePixelRatio || 1, 2);
    var isDrawing = false;
    var lastPt = null;
    var hasStartedScratch = false;
    var timers = [];
    var isPaused = false;
    var selectedMap = {};

    // Fast 36 x 64 coverage grid (evaluates central active portal zone so user never has to scrub edges)
    var GRID_W = 36;
    var GRID_H = 64;
    var grid = new Uint8Array(GRID_W * GRID_H);
    var targetCellCount = 0;
    var scratchedTargetCells = 0;
    var REVEAL_THRESHOLD = 0.42;

    function isInTargetZone(gx, gy) {
      var nx = (gx + 0.5) / GRID_W;
      var ny = (gy + 0.5) / GRID_H;
      return nx >= 0.14 && nx <= 0.86 && ny >= 0.18 && ny <= 0.82;
    }

    function resetGrid() {
      grid.fill(0);
      targetCellCount = 0;
      scratchedTargetCells = 0;
      for (var y = 0; y < GRID_H; y++) {
        for (var x = 0; x < GRID_W; x++) {
          if (isInTargetZone(x, y)) targetCellCount++;
        }
      }
      meterFill.style.width = "0%";
    }

    function paintScratchFoil() {
      scratchCtx.save();
      scratchCtx.globalCompositeOperation = "source-over";
      scratchCtx.clearRect(0, 0, cw, ch);

      // Midnight sapphire & golden stardust velvet backdrop
      var grad = scratchCtx.createLinearGradient(0, 0, cw * 0.4, ch);
      grad.addColorStop(0, "#0A1B47");
      grad.addColorStop(0.42, "#173780");
      grad.addColorStop(0.75, "#1E4291");
      grad.addColorStop(1, "#0B1B46");
      scratchCtx.fillStyle = grad;
      scratchCtx.fillRect(0, 0, cw, ch);

      // Soft glowing champagne-gold stardust clouds painted onto the foil
      var clouds = [
        [cw * 0.5, ch * 0.46, cw * 0.52, "rgba(255, 218, 96, 0.28)"],
        [cw * 0.28, ch * 0.28, cw * 0.36, "rgba(102, 232, 212, 0.16)"],
        [cw * 0.74, ch * 0.66, cw * 0.40, "rgba(255, 164, 198, 0.16)"],
        [cw * 0.5, ch * 0.54, cw * 0.34, "rgba(255, 246, 184, 0.24)"]
      ];
      clouds.forEach(function (cl) {
        var rg = scratchCtx.createRadialGradient(cl[0], cl[1], 0, cl[0], cl[1], cl[2]);
        rg.addColorStop(0, cl[3]);
        rg.addColorStop(1, "rgba(255, 224, 110, 0)");
        scratchCtx.fillStyle = rg;
        scratchCtx.fillRect(0, 0, cw, ch);
      });

      // Subtle golden dashed archway silhouette hinting at the secret door underneath
      scratchCtx.save();
      scratchCtx.strokeStyle = "rgba(255, 226, 128, 0.38)";
      scratchCtx.lineWidth = Math.max(2, cw * 0.006);
      scratchCtx.setLineDash([7, 7]);
      var ax = cw * 0.20, aw = cw * 0.60, ayTop = ch * 0.30, ayBot = ch * 0.79;
      var ar = aw / 2;
      scratchCtx.beginPath();
      scratchCtx.moveTo(ax, ayBot);
      scratchCtx.lineTo(ax, ayTop + ar);
      scratchCtx.arc(ax + ar, ayTop + ar, ar, Math.PI, 0, false);
      scratchCtx.lineTo(ax + aw, ayBot);
      scratchCtx.stroke();
      scratchCtx.restore();

      // 135 sparkling golden stardust speckles & tiny hand-painted stars
      var seed = 2027;
      function rnd() {
        seed = (seed * 1664525 + 1013904223) >>> 0;
        return seed / 4294967296;
      }
      for (var i = 0; i < 135; i++) {
        var sx = rnd() * cw;
        var sy = rnd() * ch;
        var sr = 1.0 + rnd() * 3.4;
        scratchCtx.fillStyle = SPARK_COLS[i % SPARK_COLS.length];
        scratchCtx.globalAlpha = 0.28 + rnd() * 0.65;
        if (i % 4 === 0) {
          // 4-point sparkle
          scratchCtx.beginPath();
          scratchCtx.moveTo(sx, sy - sr * 1.9);
          scratchCtx.quadraticCurveTo(sx, sy, sx + sr * 1.9, sy);
          scratchCtx.quadraticCurveTo(sx, sy, sx, sy + sr * 1.9);
          scratchCtx.quadraticCurveTo(sx, sy, sx - sr * 1.9, sy);
          scratchCtx.quadraticCurveTo(sx, sy, sx, sy - sr * 1.9);
          scratchCtx.fill();
        } else {
          scratchCtx.beginPath();
          scratchCtx.arc(sx, sy, sr * 0.7, 0, Math.PI * 2);
          scratchCtx.fill();
        }
      }
      scratchCtx.restore();
    }

    function resizeCanvases() {
      var rect = stage.getBoundingClientRect();
      cw = Math.max(240, rect.width || 420);
      ch = Math.max(400, rect.height || 746);

      scratchCanvas.width = Math.round(cw * dpr);
      scratchCanvas.height = Math.round(ch * dpr);
      scratchCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

      fxCanvas.width = Math.round(cw * dpr);
      fxCanvas.height = Math.round(ch * dpr);
      fxCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

      if (phase === "scratch" && !hasStartedScratch) {
        paintScratchFoil();
      }
    }

    /* ---------- Live Particle Burst Engine on FX Canvas ---------- */
    var particles = [];
    var CONFETTI_COLS = ["#FF5E7E", "#FFCF3F", "#3FE0C4", "#8E7CF2", "#FF8A2A", "#68C7FF", "#FF85B3", "#FFFFFF"];

    function pushParticle(pt) {
      if (particles.length >= 340) particles.shift();
      particles.push(pt);
    }

    function spawnSparks(x, y, count, power) {
      var pwr = power || 1;
      for (var i = 0; i < count; i++) {
        var ang = Math.random() * Math.PI * 2;
        var spd = (40 + Math.random() * 145) * pwr;
        pushParticle({
          kind: i % 2 === 0 ? "star" : "dot",
          x: x,
          y: y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 35 * pwr,
          gravity: 240,
          drag: 0.99,
          size: 3.5 + Math.random() * 5.2,
          color: SPARK_COLS[Math.floor(Math.random() * SPARK_COLS.length)],
          rot: Math.random() * Math.PI * 2,
          vrot: (Math.random() - 0.5) * 9,
          wobble: 0,
          age: 0,
          life: 0.45 + Math.random() * 0.45
        });
      }
    }

    function spawnFireworkBurst(x, y, count) {
      // Expanding golden shockwave ring
      pushParticle({
        kind: "ring",
        x: x,
        y: y,
        vx: 0,
        vy: 0,
        gravity: 0,
        drag: 1,
        size: 12,
        maxSize: 92 + Math.random() * 34,
        color: CONFETTI_COLS[Math.floor(Math.random() * 4)],
        rot: 0,
        vrot: 0,
        wobble: 0,
        age: 0,
        life: 0.55
      });

      for (var i = 0; i < count; i++) {
        var ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.32;
        var spd = 95 + Math.random() * 210;
        var roll = i % 5;
        var kind = roll === 0 ? "heart" : (roll === 1 || roll === 2 ? "confetti" : "star");
        pushParticle({
          kind: kind,
          x: x,
          y: y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 55,
          gravity: kind === "confetti" ? 165 : (kind === "heart" ? 90 : 210),
          drag: kind === "confetti" ? 0.975 : 0.985,
          size: kind === "heart" ? (7.5 + Math.random() * 6) : (5.5 + Math.random() * 6),
          color: CONFETTI_COLS[Math.floor(Math.random() * CONFETTI_COLS.length)],
          rot: Math.random() * Math.PI * 2,
          vrot: (Math.random() - 0.5) * 11,
          wobble: Math.random() * Math.PI * 2,
          age: 0,
          life: 1.25 + Math.random() * 0.95
        });
      }
    }

    function spawnCornerCannon(fromLeft) {
      var sx = fromLeft ? cw * 0.08 : cw * 0.92;
      var sy = ch * 0.88;
      var baseAng = fromLeft ? -Math.PI * 0.34 : -Math.PI * 0.66;
      for (var i = 0; i < 34; i++) {
        var ang = baseAng + (Math.random() - 0.5) * 0.52;
        var spd = 290 + Math.random() * 260;
        var r = i % 4;
        var kind = r === 0 ? "heart" : (r === 1 ? "star" : "confetti");
        pushParticle({
          kind: kind,
          x: sx,
          y: sy,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          gravity: kind === "confetti" ? 210 : 240,
          drag: kind === "confetti" ? 0.972 : 0.985,
          size: kind === "heart" ? (8 + Math.random() * 5.5) : (6 + Math.random() * 5.5),
          color: CONFETTI_COLS[Math.floor(Math.random() * CONFETTI_COLS.length)],
          rot: Math.random() * Math.PI * 2,
          vrot: (Math.random() - 0.5) * 12,
          wobble: Math.random() * Math.PI * 2,
          age: 0,
          life: 1.6 + Math.random() * 1.1
        });
      }
    }

    function spawnRisingHearts(count) {
      for (var i = 0; i < count; i++) {
        pushParticle({
          kind: "heart",
          x: cw * (0.1 + Math.random() * 0.8),
          y: ch * (0.76 + Math.random() * 0.24),
          vx: (Math.random() - 0.5) * 34,
          vy: -(95 + Math.random() * 125),
          gravity: -18,
          drag: 0.995,
          size: 8.5 + Math.random() * 7.5,
          color: i % 3 === 0 ? "#FF5E7E" : (i % 3 === 1 ? "#FF85B3" : "#FFCF3F"),
          rot: (Math.random() - 0.5) * 0.4,
          vrot: (Math.random() - 0.5) * 1.6,
          wobble: Math.random() * Math.PI * 2,
          age: 0,
          life: 1.9 + Math.random() * 1.1
        });
      }
    }

    function triggerGrandCelebration() {
      // Wave 1: twin bottom confetti cannons + center heart/star explosion
      spawnCornerCannon(true);
      spawnCornerCannon(false);
      spawnFireworkBurst(cw * 0.5, ch * 0.34, 34);
      spawnRisingHearts(18);

      // Wave 2: upper-left & upper-right fireworks
      schedule(340, function () {
        if (phase !== "revealed") return;
        spawnFireworkBurst(cw * 0.24, ch * 0.24, 28);
        spawnFireworkBurst(cw * 0.78, ch * 0.28, 28);
      });

      // Wave 3: second cannon volley + rising hearts
      schedule(760, function () {
        if (phase !== "revealed") return;
        spawnCornerCannon(true);
        spawnCornerCannon(false);
        spawnRisingHearts(16);
      });

      // Wave 4: grand top-center finale burst
      schedule(1180, function () {
        if (phase !== "revealed") return;
        spawnFireworkBurst(cw * 0.5, ch * 0.20, 38);
      });
    }

    function drawStar2D(ctx, r) {
      ctx.beginPath();
      for (var i = 0; i < 10; i++) {
        var a = -Math.PI / 2 + (i * Math.PI) / 5;
        var rad = i % 2 === 0 ? r : r * 0.45;
        var px = Math.cos(a) * rad;
        var py = Math.sin(a) * rad;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
    }

    function drawHeart2D(ctx, s) {
      ctx.beginPath();
      ctx.moveTo(0, s * 0.65);
      ctx.bezierCurveTo(-s * 1.15, s * 0.05, -s * 1.05, -s * 0.85, 0, -s * 0.25);
      ctx.bezierCurveTo(s * 1.05, -s * 0.85, s * 1.15, s * 0.05, 0, s * 0.65);
      ctx.closePath();
      ctx.fill();
    }

    var rafId = null;
    var lastTime = null;
    function tickFX(now) {
      if (lastTime === null) lastTime = now;
      var dt = Math.min(0.05, Math.max(0, (now - lastTime) / 1000));
      lastTime = now;

      if (!isPaused && particles.length > 0) {
        fxCtx.clearRect(0, 0, cw, ch);
        for (var i = particles.length - 1; i >= 0; i--) {
          var p = particles[i];
          p.age += dt;
          if (p.age >= p.life) {
            particles.splice(i, 1);
            continue;
          }
          var prog = p.age / p.life;
          p.vx *= p.drag;
          p.vy = p.vy * p.drag + p.gravity * dt;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.rot += p.vrot * dt;

          fxCtx.save();
          if (p.kind === "ring") {
            var rad = p.size + (p.maxSize - p.size) * (1 - Math.pow(1 - prog, 3));
            fxCtx.globalAlpha = Math.max(0, (1 - prog) * 0.78);
            fxCtx.strokeStyle = p.color;
            fxCtx.lineWidth = Math.max(1.5, 5.5 * (1 - prog));
            fxCtx.beginPath();
            fxCtx.arc(p.x, p.y, rad, 0, Math.PI * 2);
            fxCtx.stroke();
          } else {
            fxCtx.globalAlpha = Math.max(0, prog > 0.72 ? (1 - prog) / 0.28 : 1);
            fxCtx.translate(p.x, p.y);
            fxCtx.rotate(p.rot);
            fxCtx.fillStyle = p.color;
            if (p.kind === "heart") {
              var hs = p.size * (0.85 + Math.sin(prog * Math.PI) * 0.25);
              drawHeart2D(fxCtx, hs);
            } else if (p.kind === "confetti") {
              var flip = Math.cos(p.age * 11 + p.wobble);
              fxCtx.scale(1, Math.max(0.22, Math.abs(flip)));
              fxCtx.fillRect(-p.size * 0.68, -p.size * 0.36, p.size * 1.36, p.size * 0.72);
            } else if (p.kind === "star") {
              drawStar2D(fxCtx, p.size * (1 - prog * 0.3));
            } else {
              fxCtx.beginPath();
              fxCtx.arc(0, 0, p.size * 0.55 * (1 - prog * 0.4), 0, Math.PI * 2);
              fxCtx.fill();
            }
          }
          fxCtx.restore();
        }
      } else if (particles.length === 0) {
        fxCtx.clearRect(0, 0, cw, ch);
      }
      rafId = global.requestAnimationFrame(tickFX);
    }

    /* ---------- Scratch Stroke Logic ---------- */
    function markGridCircle(px, py, radius) {
      var minGx = Math.max(0, Math.floor(((px - radius) / cw) * GRID_W));
      var maxGx = Math.min(GRID_W - 1, Math.ceil(((px + radius) / cw) * GRID_W));
      var minGy = Math.max(0, Math.floor(((py - radius) / ch) * GRID_H));
      var maxGy = Math.min(GRID_H - 1, Math.ceil(((py + radius) / ch) * GRID_H));
      var r2 = radius * radius;

      for (var gy = minGy; gy <= maxGy; gy++) {
        var cy = ((gy + 0.5) / GRID_H) * ch;
        for (var gx = minGx; gx <= maxGx; gx++) {
          var idx = gy * GRID_W + gx;
          if (grid[idx]) continue;
          var cx = ((gx + 0.5) / GRID_W) * cw;
          var dx = cx - px;
          var dy = cy - py;
          if (dx * dx + dy * dy <= r2) {
            grid[idx] = 1;
            if (isInTargetZone(gx, gy)) scratchedTargetCells++;
          }
        }
      }
    }

    function eraseAt(x, y) {
      var brushR = Math.max(34, cw * 0.105);
      scratchCtx.save();
      scratchCtx.globalCompositeOperation = "destination-out";
      var g = scratchCtx.createRadialGradient(x, y, brushR * 0.35, x, y, brushR);
      g.addColorStop(0, "rgba(0,0,0,1)");
      g.addColorStop(0.75, "rgba(0,0,0,0.88)");
      g.addColorStop(1, "rgba(0,0,0,0)");
      scratchCtx.fillStyle = g;
      scratchCtx.beginPath();
      scratchCtx.arc(x, y, brushR, 0, Math.PI * 2);
      scratchCtx.fill();
      scratchCtx.restore();

      markGridCircle(x, y, brushR * 0.78);
    }

    function setPhase(next) {
      phase = next;
      stage.setAttribute("data-phase", next);
      worldInside.setAttribute("aria-hidden", next === "revealed" ? "false" : "true");
    }

    function schedule(ms, fn) {
      var t = global.setTimeout(fn, ms);
      timers.push(t);
    }

    function clearTimers() {
      while (timers.length) global.clearTimeout(timers.pop());
    }

    function triggerDoorSequence() {
      if (phase !== "scratch") return;
      isDrawing = false;
      meterFill.style.width = "100%";

      // 1. Burst remaining stardust away & unlock the golden star padlock!
      spawnSparks(cw * 0.5, ch * 0.54, 46, 1.35);
      setPhase("unlocking");

      if (typeof opts.onUnlock === "function") opts.onUnlock();

      // 2. Padlock pops -> double doors swing wide open unhurriedly with warm sunlight!
      schedule(950, function () {
        spawnSparks(cw * 0.5, ch * 0.55, 34, 1.25);
        setPhase("opening");
      });

      // 3. Camera smoothly glides through the open doorway into the light!
      schedule(2450, function () {
        setPhase("entering");
      });

      // 4. Arrive inside 2027 Discovery World!
      schedule(3350, function () {
        setPhase("revealed");
        spawnSparks(cw * 0.5, ch * 0.24, 30, 1.15);
      });
    }

    function handleScratchMove(clientX, clientY) {
      if (phase !== "scratch") return;
      var rect = scratchCanvas.getBoundingClientRect();
      var x = clientX - rect.left;
      var y = clientY - rect.top;

      if (!hasStartedScratch) {
        hasStartedScratch = true;
        hintEl.classList.add("is-faded");
      }

      if (lastPt) {
        var dist = Math.hypot(x - lastPt.x, y - lastPt.y);
        var steps = Math.max(1, Math.ceil(dist / 12));
        for (var i = 1; i <= steps; i++) {
          var t = i / steps;
          eraseAt(lastPt.x + (x - lastPt.x) * t, lastPt.y + (y - lastPt.y) * t);
        }
      } else {
        eraseAt(x, y);
      }

      lastPt = { x: x, y: y };
      spawnSparks(x, y, 2, 0.72);

      var ratio = targetCellCount > 0 ? scratchedTargetCells / targetCellCount : 0;
      var pct = Math.min(100, Math.round((ratio / REVEAL_THRESHOLD) * 100));
      meterFill.style.width = pct + "%";

      if (ratio >= REVEAL_THRESHOLD) {
        triggerDoorSequence();
      }
    }

    function onPointerDown(e) {
      if (phase !== "scratch") return;
      e.stopPropagation();
      isDrawing = true;
      lastPt = null;
      if (scratchCanvas.setPointerCapture) {
        try { scratchCanvas.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
      }
      handleScratchMove(e.clientX, e.clientY);
    }

    function onPointerMove(e) {
      if (!isDrawing || phase !== "scratch") return;
      e.stopPropagation();
      handleScratchMove(e.clientX, e.clientY);
    }

    function onPointerUp(e) {
      if (!isDrawing) return;
      e.stopPropagation();
      isDrawing = false;
      lastPt = null;
    }

    scratchCanvas.addEventListener("pointerdown", onPointerDown);
    scratchCanvas.addEventListener("pointermove", onPointerMove);
    scratchCanvas.addEventListener("pointerup", onPointerUp);
    scratchCanvas.addEventListener("pointercancel", onPointerUp);

    /* ---------- Phase 3: "2027 Niyetim ★" Interactive Stamp Cards ---------- */
    var celebratedAll = false;

    function updateFootNote() {
      var selectedIds = Object.keys(selectedMap).filter(function (k) { return selectedMap[k]; });
      var allSelected = cardEls.length > 0 && selectedIds.length === cardEls.length;

      if (selectedIds.length === 0) {
        footNote.textContent = "Seneye denemek istediklerine dokun, niyetini tut ★";
      } else if (allSelected) {
        footNote.textContent = "Harikasın! 2027'nin tüm kapıları için hazırsın — seni bekliyoruz ♥";
      } else if (selectedIds.length === 1) {
        footNote.textContent = "Harika! 2027 dilek niyetin mühürlendi — şimdiden yerin hazır ✦";
      } else {
        footNote.textContent = "Süper! " + selectedIds.length + " yeni macera için 2027 niyetin mühürlendi ✦";
      }

      if (allSelected && !celebratedAll) {
        celebratedAll = true;
        triggerGrandCelebration();
      } else if (!allSelected) {
        celebratedAll = false;
      }

      if (typeof opts.onSelect === "function") opts.onSelect(selectedIds);
    }

    Array.prototype.forEach.call(cardEls, function (card) {
      card.addEventListener("click", function (e) {
        e.stopPropagation();
        var catId = card.getAttribute("data-cat");
        var next = !selectedMap[catId];
        selectedMap[catId] = next;
        card.classList.toggle("is-stamped", next);
        if (next) {
          var sRect = stage.getBoundingClientRect();
          var cRect = card.getBoundingClientRect();
          spawnSparks(cRect.right - sRect.left - 56, cRect.top - sRect.top + cRect.height * 0.5, 18, 0.95);
        }
        updateFootNote();
      });
    });

    function reset() {
      clearTimers();
      isDrawing = false;
      lastPt = null;
      hasStartedScratch = false;
      celebratedAll = false;
      selectedMap = {};
      Array.prototype.forEach.call(cardEls, function (c) { c.classList.remove("is-stamped"); });
      updateFootNote();
      hintEl.classList.remove("is-faded");
      setPhase("scratch");
      resetGrid();
      paintScratchFoil();
    }

    if (replayBtn) {
      replayBtn.addEventListener("click", function (e) {
        e.stopPropagation();
        reset();
      });
    }

    // Initialize
    resetGrid();
    resizeCanvases();
    global.addEventListener("resize", resizeCanvases);
    rafId = global.requestAnimationFrame(tickFX);

    return {
      reset: reset,
      unlockNow: triggerDoorSequence,
      play: function () {
        isPaused = false;
        stage.classList.remove("is-paused");
        return true;
      },
      pause: function () {
        isPaused = true;
        stage.classList.add("is-paused");
        return false;
      },
      destroy: function () {
        clearTimers();
        if (rafId !== null) global.cancelAnimationFrame(rafId);
        global.removeEventListener("resize", resizeCanvases);
        container.innerHTML = "";
      }
    };
  }

  global.Kapi2027Animasyon = {
    mount: mount,
    CATALOG: CATALOG
  };
})(window);
