/* ==========================================================================
   @module 07b-story-card-exporter.js
   @owns   Luxury Disney / Gala 1080x1920 HD Instagram Story Poster Engine
           Renders BOTH the animated live preview canvas (with drifting
           lanterns, flickering flames & twinkling pixie dust) AND the exact
           razor-sharp 1080x1920 downloadable PNG poster across 3 distinct
           high-craft palettes:
             1. "night"   — Gece Masalı (Midnight Sapphire + Cerulean + Gold)
             2. "ivory"   — Altın Şafak (Luxury Ivory Parchment + Royal Blue + Gold Foil)
             3. "lantern" — Fener Gecesi (Disney Tangled Twilight + Candlelight Amber)
   ========================================================================== */
(function (global) {
  "use strict";

  var THEMES = {
    night: {
      isLight: false,
      skyStops: [[0, "#001033"], [0.36, "#002b7a"], [0.74, "#031a4d"], [1, "#00091e"]],
      nebulaA: "rgba(0, 174, 239, 0.34)",
      nebulaB: "rgba(255, 206, 86, 0.24)",
      horizonGlow: "rgba(255, 198, 84, 0.28)",
      archStroke: "rgba(255, 232, 158, 0.62)",
      archInner: "rgba(154, 224, 255, 0.26)",
      watermark: "rgba(255, 240, 188, 0.08)",
      brandText: "#ffe89e",
      nameText: "rgba(232, 244, 255, 0.94)",
      titleStops: ["#fffef4", "#ffe494", "#e3a124"],
      ribbonBg: "rgba(2, 18, 56, 0.54)",
      ribbonBorder: "rgba(255, 230, 154, 0.44)",
      statVal: "#fff9e2",
      statLbl: "rgba(216, 236, 255, 0.88)",
      divider: "rgba(255, 232, 158, 0.34)",
      quoteText: "#ffffff",
      handleText: "#ffe38c",
      starWarm: "#fff3c4",
      starCool: "#9fe3ff",
      showLanterns: true
    },
    emerald: {
      isLight: false,
      skyStops: [[0, "#031a17"], [0.34, "#084036"], [0.70, "#105e4e"], [1, "#04201b"]],
      nebulaA: "rgba(38, 178, 146, 0.32)",
      nebulaB: "rgba(255, 214, 110, 0.24)",
      horizonGlow: "rgba(255, 212, 108, 0.38)",
      archStroke: "rgba(255, 234, 166, 0.72)",
      archInner: "rgba(146, 238, 212, 0.30)",
      watermark: "rgba(220, 255, 242, 0.08)",
      brandText: "#ffe99e",
      nameText: "#f2fffb",
      titleStops: ["#ffffff", "#ffefc0", "#eab032"],
      ribbonBg: "rgba(3, 28, 24, 0.54)",
      ribbonBorder: "rgba(255, 228, 152, 0.48)",
      statVal: "#fffcf0",
      statLbl: "rgba(216, 246, 236, 0.90)",
      divider: "rgba(255, 228, 152, 0.40)",
      quoteText: "#f8fffc",
      handleText: "#ffe699",
      starWarm: "#fff4cc",
      starCool: "#a6f5df",
      showLanterns: true
    },
    lantern: {
      isLight: false,
      skyStops: [[0, "#0b0d29"], [0.34, "#241948"], [0.70, "#4e2844"], [1, "#1e1022"]],
      nebulaA: "rgba(255, 178, 56, 0.34)",
      nebulaB: "rgba(218, 102, 48, 0.28)",
      horizonGlow: "rgba(255, 186, 68, 0.42)",
      archStroke: "rgba(255, 224, 138, 0.66)",
      archInner: "rgba(255, 178, 92, 0.28)",
      watermark: "rgba(255, 224, 152, 0.085)",
      brandText: "#ffdf8c",
      nameText: "rgba(255, 242, 218, 0.94)",
      titleStops: ["#fffdf2", "#ffd972", "#ec9b26"],
      ribbonBg: "rgba(26, 12, 32, 0.56)",
      ribbonBorder: "rgba(255, 214, 122, 0.48)",
      statVal: "#fff8df",
      statLbl: "rgba(255, 232, 200, 0.88)",
      divider: "rgba(255, 214, 122, 0.36)",
      quoteText: "#fffaf0",
      handleText: "#ffd97d",
      starWarm: "#ffe494",
      starCool: "#ffbf7a",
      showLanterns: true
    }
  };

  function formatTr(n) {
    return Math.round(Number(n) || 0).toLocaleString("tr-TR");
  }

  function slugify(str) {
    return String(str || "gonullu")
      .toLowerCase()
      .replace(/ğ/g, "g").replace(/ü/g, "u").replace(/ş/g, "s")
      .replace(/ı/g, "i").replace(/ö/g, "o").replace(/ç/g, "c")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "gonullu";
  }

  function drawStar(ctx, x, y, rOuter, rInner, points, fill, stroke, lineWidth) {
    ctx.beginPath();
    for (var i = 0; i < points * 2; i++) {
      var a = (i * Math.PI) / points - Math.PI / 2;
      var rad = i % 2 === 0 ? rOuter : rInner;
      var px = x + Math.cos(a) * rad;
      var py = y + Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = lineWidth || 1.5;
      ctx.stroke();
    }
  }

  // Sculpted Disney Floating Paper Sky-Lantern for Poster Borders & Atmosphere
  function drawPosterLantern(ctx, x, y, scale, alpha, tilt, flicker, isLight) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(tilt);
    ctx.scale(scale, scale);
    ctx.globalAlpha = alpha;

    var lw = 44;
    var lh = 58;

    // Warm golden glow halo
    var halo = ctx.createRadialGradient(0, 6, 4, 0, 4, 86);
    halo.addColorStop(0, isLight ? "rgba(240, 174, 42, 0.36)" : "rgba(255, 224, 134, 0.44)");
    halo.addColorStop(0.45, isLight ? "rgba(230, 146, 26, 0.14)" : "rgba(255, 168, 48, 0.18)");
    halo.addColorStop(1, "rgba(255, 160, 40, 0)");
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(0, 4, 86, 0, Math.PI * 2);
    ctx.fill();

    // Curved paper silhouette
    ctx.beginPath();
    ctx.moveTo(-16, -lh * 0.48);
    ctx.quadraticCurveTo(0, -lh * 0.58, 16, -lh * 0.48);
    ctx.bezierCurveTo(lw * 0.62, -lh * 0.22, lw * 0.55, lh * 0.16, 13, lh * 0.46);
    ctx.quadraticCurveTo(0, lh * 0.51, -13, lh * 0.46);
    ctx.bezierCurveTo(-lw * 0.55, lh * 0.16, -lw * 0.62, -lh * 0.22, -16, -lh * 0.48);
    ctx.closePath();

    var grad = ctx.createRadialGradient(0, lh * 0.2, 3, 0, -2, 42);
    grad.addColorStop(0, "#fffdf2");
    grad.addColorStop(0.28, "#ffe488");
    grad.addColorStop(0.65, "#f0a028");
    grad.addColorStop(1, "#b85a10");
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.strokeStyle = "rgba(255, 238, 180, 0.55)";
    ctx.lineWidth = 1;
    ctx.stroke();

    // Glowing mini star emblem on lantern face
    drawStar(ctx, 0, -3, 8.5, 3.6, 5, "rgba(255, 250, 224, " + (0.62 + flicker * 0.2).toFixed(2) + ")");

    // Bottom wire hoop & tiny flame
    ctx.fillStyle = "#5c2708";
    ctx.beginPath();
    ctx.ellipse(0, lh * 0.46, 12, 2.8, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#fffef5";
    ctx.beginPath();
    ctx.arc(0, lh * 0.41, 3.2 + flicker, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  // Sweeping Disney Comet Ribbon curving gracefully cleanly BELOW the top brand header
  function drawCometArc(ctx, W, H, t, simTime) {
    var p0 = { x: -30, y: H * 0.26 };
    var p1 = { x: W * 0.48, y: H * 0.155 };
    var p2 = { x: W * 0.87, y: H * 0.25 };

    ctx.save();
    // Luminous sweeping tail ribbon
    var steps = 42;
    for (var i = 1; i <= steps; i++) {
      var u0 = (i - 1) / steps;
      var u1 = i / steps;
      var m0 = 1 - u0, m1 = 1 - u1;
      var x0 = m0 * m0 * p0.x + 2 * m0 * u0 * p1.x + u0 * u0 * p2.x;
      var y0 = m0 * m0 * p0.y + 2 * m0 * u0 * p1.y + u0 * u0 * p2.y;
      var x1 = m1 * m1 * p0.x + 2 * m1 * u1 * p1.x + u1 * u1 * p2.x;
      var y1 = m1 * m1 * p0.y + 2 * m1 * u1 * p1.y + u1 * u1 * p2.y;

      ctx.strokeStyle = t.isLight
        ? "rgba(212, 152, 28, " + (u1 * 0.56).toFixed(3) + ")"
        : "rgba(255, 236, 166, " + (u1 * 0.72).toFixed(3) + ")";
      ctx.lineWidth = u1 * 7.5;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y1);
      ctx.stroke();
    }

    // Shed shimmering pixie dust along the comet arc
    for (var k = 0; k < 34; k++) {
      var u = (k + 0.5) / 34;
      var mu = 1 - u;
      var cx = mu * mu * p0.x + 2 * mu * u * p1.x + u * u * p2.x;
      var cy = mu * mu * p0.y + 2 * mu * u * p1.y + u * u * p2.y;
      var spread = Math.sin(k * 4.7) * (16 + u * 34);
      var drop = Math.abs(Math.cos(k * 3.1)) * (10 + u * 32);
      var tw = 0.5 + 0.5 * Math.sin(simTime * 3.5 + k * 1.4);
      var r = (2.5 + (k % 4) * 1.4) * (0.75 + tw * 0.35);
      ctx.globalAlpha = (0.35 + u * 0.6) * (0.6 + tw * 0.4);
      drawStar(ctx, cx + spread, cy + drop, r * 2.1, r * 0.5, 4, k % 3 === 0 ? t.starCool : t.starWarm);
    }

    // Blazing Comet Star Head
    ctx.globalAlpha = 1;
    var headGlow = ctx.createRadialGradient(p2.x, p2.y, 4, p2.x, p2.y, 64);
    headGlow.addColorStop(0, t.isLight ? "rgba(232, 168, 32, 0.65)" : "rgba(255, 248, 212, 0.92)");
    headGlow.addColorStop(0.5, t.isLight ? "rgba(232, 168, 32, 0.18)" : "rgba(255, 214, 96, 0.32)");
    headGlow.addColorStop(1, "rgba(255, 214, 96, 0)");
    ctx.fillStyle = headGlow;
    ctx.beginPath();
    ctx.arc(p2.x, p2.y, 64, 0, Math.PI * 2);
    ctx.fill();
    drawStar(ctx, p2.x, p2.y, 24, 6, 4, t.isLight ? "#d48f12" : "#fffef4");
    ctx.restore();
  }

  // Ornate Disney Storybook Celestial Arch Frame (Zero Boring Dashed Rectangles!)
  function drawStorybookArch(ctx, W, H, t) {
    var left = 64;
    var right = W - 64;
    var topY = 172;
    var archStartY = 470;
    var botY = H - 178;
    var cx = W * 0.5;
    var archR = (right - left) * 0.5;

    function traceArch(inset) {
      var l = left + inset;
      var r = right - inset;
      var b = botY - inset;
      var rad = (r - l) * 0.5;
      var arcCy = topY + inset + rad;
      ctx.beginPath();
      ctx.moveTo(l, b - 28);
      ctx.quadraticCurveTo(l, b, l + 28, b);
      ctx.lineTo(r - 28, b);
      ctx.quadraticCurveTo(r, b, r, b - 28);
      ctx.lineTo(r, arcCy);
      ctx.arc(cx, arcCy, rad, 0, Math.PI, true);
      ctx.closePath();
    }

    ctx.save();
    // Outer metallic gold arch
    traceArch(0);
    ctx.strokeStyle = t.archStroke;
    ctx.lineWidth = 3.2;
    ctx.stroke();

    // Inner parallel celestial hairline
    traceArch(18);
    ctx.strokeStyle = t.archInner;
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Top crown radiant star sitting at apex of the arch
    drawStar(ctx, cx, topY, 22, 6, 4, t.brandText);
    drawStar(ctx, cx - 56, topY + 7, 9, 2.8, 4, t.brandText);
    drawStar(ctx, cx + 56, topY + 7, 9, 2.8, 4, t.brandText);

    // Subtle Art-Deco corner flourishes at bottom left & right
    [[left + 24, botY - 24], [right - 24, botY - 24]].forEach(function (pt) {
      drawStar(ctx, pt[0], pt[1], 11, 3.2, 4, t.brandText);
    });

    // Subtle concentric astrolabe arcs behind the centerpiece
    ctx.strokeStyle = t.archInner;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(cx, archStartY + 135, archR * 0.56, 0, Math.PI * 2);
    ctx.stroke();

    ctx.setLineDash([6, 12]);
    ctx.strokeStyle = t.archStroke;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(cx, archStartY + 135, archR * 0.66, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Sculpted 3D Metallic Gold Ceremonial Medallion with Rotating Sunburst Rays
  function drawHeroMedallion(ctx, cx, cy, R, key, year, simTime, isLight) {
    ctx.save();
    ctx.translate(cx, cy);

    // 1. Soft Gala Sunburst Light Rays behind Medallion
    ctx.save();
    ctx.rotate(simTime * 0.08);
    var rays = 16;
    for (var r = 0; r < rays; r++) {
      var a = (r / rays) * Math.PI * 2;
      var rg = ctx.createRadialGradient(0, 0, R * 0.4, 0, 0, R * 2.15);
      rg.addColorStop(0, isLight ? "rgba(218, 158, 32, 0.24)" : "rgba(255, 232, 152, 0.22)");
      rg.addColorStop(0.55, isLight ? "rgba(218, 158, 32, 0.06)" : "rgba(240, 195, 75, 0.06)");
      rg.addColorStop(1, "rgba(240, 195, 75, 0)");
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, R * 2.15, a - 0.08, a + 0.08);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // 2. Warm Radiant Corona
    var halo = ctx.createRadialGradient(0, 0, R * 0.2, 0, 0, R * 1.65);
    halo.addColorStop(0, isLight ? "rgba(232, 174, 48, 0.36)" : "rgba(255, 238, 174, 0.5)");
    halo.addColorStop(0.5, isLight ? "rgba(232, 174, 48, 0.12)" : "rgba(240, 192, 68, 0.18)");
    halo.addColorStop(1, "rgba(240, 192, 68, 0)");
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(0, 0, R * 1.65, 0, Math.PI * 2);
    ctx.fill();

    // 3. Beveled Gold Outer Seal Ring
    var gold = ctx.createLinearGradient(-R, -R, R, R);
    gold.addColorStop(0, "#fffbe0");
    gold.addColorStop(0.45, "#f6cc52");
    gold.addColorStop(0.78, "#d4941a");
    gold.addColorStop(1, "#9a5d08");

    ctx.shadowColor = isLight ? "rgba(110, 68, 8, 0.28)" : "rgba(0, 6, 26, 0.65)";
    ctx.shadowBlur = 32;
    ctx.shadowOffsetY = 12;
    ctx.fillStyle = gold;
    ctx.beginPath();
    ctx.arc(0, 0, R, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;

    ctx.fillStyle = "#08173c";
    ctx.beginPath();
    ctx.arc(0, 0, R * 0.91, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.setLineDash([5, 9]);
    ctx.strokeStyle = gold;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, R * 0.86, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // 4. Deep Royal Sapphire Enamel Face
    var enamel = ctx.createRadialGradient(0, -R * 0.18, R * 0.08, 0, 0, R * 0.78);
    enamel.addColorStop(0, "#1d48a6");
    enamel.addColorStop(0.66, "#0b2058");
    enamel.addColorStop(1, "#040d28");
    ctx.fillStyle = enamel;
    ctx.strokeStyle = gold;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, R * 0.77, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // 5. Iconic Make-A-Wish Swooping Swirl & Star Emblem (Matches official Make-A-Wish brand mark!)
    drawMakeAWishSwirlStar(ctx, R, gold, key);

    ctx.fillStyle = "#ffe9a6";
    ctx.font = '800 20px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = "center";
    ctx.fillText(String(year), 0, R * 0.62);

    ctx.restore();
  }

  // Sculpted 10-Facet 3D Jewelry Gold Star (matches Scene 1's signature 3D star + sleek diagonal comet streaks)
  function drawMakeAWishSwirlStar(ctx, R, gold, key) {
    var s = R / 100;
    ctx.save();
    ctx.scale(s, s);

    // Subtle soft celestial radial glow behind the 3D star
    var coreGlow = ctx.createRadialGradient(0, -4, 4, 0, -4, 62);
    coreGlow.addColorStop(0, "rgba(255, 244, 196, 0.42)");
    coreGlow.addColorStop(0.55, "rgba(246, 204, 82, 0.14)");
    coreGlow.addColorStop(1, "rgba(246, 204, 82, 0)");
    ctx.fillStyle = coreGlow;
    ctx.beginPath();
    ctx.arc(0, -4, 62, 0, Math.PI * 2);
    ctx.fill();

    // Subtle archetype background ornament (behind the 3D star)
    if (key === "explorer") {
      // Delicate 4-point compass needles behind star
      ctx.fillStyle = "rgba(255, 232, 158, 0.48)";
      drawStar(ctx, 0, -4, 58, 9, 4, "rgba(255, 232, 158, 0.34)");
    } else {
      // Sleek diagonal Make-A-Wish shooting-star light streaks from lower-left (NO crescent!)
      ctx.save();
      var streak1 = ctx.createLinearGradient(-56, 36, 12, -16);
      streak1.addColorStop(0, "rgba(255, 232, 158, 0)");
      streak1.addColorStop(0.55, "rgba(255, 236, 174, 0.45)");
      streak1.addColorStop(1, "rgba(255, 250, 224, 0.85)");
      ctx.fillStyle = streak1;
      ctx.beginPath();
      ctx.moveTo(-54, 34);
      ctx.quadraticCurveTo(-24, 16, -2, -14);
      ctx.lineTo(12, -2);
      ctx.quadraticCurveTo(-18, 22, -54, 34);
      ctx.closePath();
      ctx.fill();

      var streak2 = ctx.createLinearGradient(-46, 12, 6, -26);
      streak2.addColorStop(0, "rgba(154, 224, 255, 0)");
      streak2.addColorStop(0.6, "rgba(186, 236, 255, 0.32)");
      streak2.addColorStop(1, "rgba(255, 252, 232, 0.7)");
      ctx.fillStyle = streak2;
      ctx.beginPath();
      ctx.moveTo(-46, 12);
      ctx.quadraticCurveTo(-22, -2, -4, -22);
      ctx.lineTo(4, -14);
      ctx.quadraticCurveTo(-18, 4, -46, 12);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // 10-Facet Sculpted 3D Metallic Gold Star (center cx=4, cy=-5, outerR=44, innerR=18.5)
    var sx = key === "explorer" ? 0 : 4;
    var sy = key === "guardian" ? 1 : -5;
    var outerR = key === "guardian" ? 39 : 44;
    var innerR = outerR * 0.42;

    var pts = [];
    for (var i = 0; i < 10; i++) {
      var ang = (i * Math.PI) / 5 - Math.PI / 2;
      var rad = i % 2 === 0 ? outerR : innerR;
      pts.push({ x: sx + Math.cos(ang) * rad, y: sy + Math.sin(ang) * rad });
    }

    // Drop shadow for real 3D jewelry elevation off the navy enamel
    ctx.save();
    ctx.shadowColor = "rgba(0, 6, 24, 0.72)";
    ctx.shadowBlur = 14;
    ctx.shadowOffsetY = 6;
    ctx.fillStyle = gold;
    ctx.beginPath();
    pts.forEach(function (p, idx) {
      if (idx === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    });
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Paint all 10 alternating sunlit & shadowed 3D bevel facets!
    var facetColors = [
      "#fffbe2", "#d69418",
      "#ffe796", "#a86708",
      "#f5c242", "#8a4f04",
      "#e8ae28", "#b8740c",
      "#fff3be", "#e2a628"
    ];
    for (var f = 0; f < 10; f++) {
      var p1 = pts[f];
      var p2 = pts[(f + 1) % 10];
      ctx.fillStyle = facetColors[f];
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.closePath();
      ctx.fill();
    }

    // Crisp bright metallic edge highlight & center jewel glint
    ctx.strokeStyle = "rgba(255, 250, 224, 0.82)";
    ctx.lineWidth = 1.25;
    ctx.lineJoin = "round";
    ctx.beginPath();
    pts.forEach(function (p, idx) {
      if (idx === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    });
    ctx.closePath();
    ctx.stroke();

    // Subtle crisp center specular spark
    drawStar(ctx, sx, sy, 6.5, 1.8, 4, "#fffef6");

    // Royal miniature crown for "guardian" (100+ hours)
    if (key === "guardian") {
      ctx.fillStyle = gold;
      ctx.strokeStyle = "#fff8d6";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(sx - 15, sy - 42);
      ctx.lineTo(sx - 18, sy - 54);
      ctx.lineTo(sx - 7, sy - 47);
      ctx.lineTo(sx, sy - 57);
      ctx.lineTo(sx + 7, sy - 47);
      ctx.lineTo(sx + 18, sy - 54);
      ctx.lineTo(sx + 15, sy - 42);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // Delicate flanking 4-point diamond sparkles
    drawStar(ctx, -38, -28, 5.2, 1.4, 4, "#fffbe0");
    drawStar(ctx, 44, 24, 4.4, 1.2, 4, "#ffe494");
    drawStar(ctx, -30, 34, 3.6, 1.0, 4, "#b8eaff");

    ctx.restore();
  }

  // Bespoke Mini Story Icons drawn right above each stat (Joyful Child, Lantern, Hourglass, Star)
  function drawStatMiniIcon(ctx, cx, cy, type, accent) {
    ctx.save();
    ctx.translate(cx, cy);
    if (type === "child") {
      // Warm joyful child silhouette with arms gently raised toward their wish (zero AI sparkles!)
      ctx.fillStyle = accent;
      ctx.strokeStyle = accent;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      // Child head
      ctx.beginPath();
      ctx.arc(0, -11, 5.8, 0, Math.PI * 2);
      ctx.fill();
      // Raised joyful open arms forming a warm welcoming arc
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(-13, -7);
      ctx.quadraticCurveTo(-7, 0, 0, -1);
      ctx.quadraticCurveTo(7, 0, 13, -7);
      ctx.stroke();
      // Gently flared child torso
      ctx.beginPath();
      ctx.moveTo(-4.8, -1.5);
      ctx.lineTo(4.8, -1.5);
      ctx.lineTo(7.2, 12.5);
      ctx.quadraticCurveTo(0, 14.5, -7.2, 12.5);
      ctx.closePath();
      ctx.fill();
    } else if (type === "lantern") {
      // Sculpted tapered sky-lantern silhouette with curved dome, inner glow & bottom rim flame
      ctx.beginPath();
      ctx.moveTo(-7, -15);
      ctx.quadraticCurveTo(0, -18, 7, -15);
      ctx.bezierCurveTo(14, -7, 13, 3, 6, 12);
      ctx.quadraticCurveTo(0, 14, -6, 12);
      ctx.bezierCurveTo(-13, 3, -14, -7, -7, -15);
      ctx.closePath();
      ctx.fillStyle = accent;
      ctx.fill();
      // Warm glowing inner belly
      ctx.fillStyle = "rgba(255, 253, 236, 0.72)";
      ctx.beginPath();
      ctx.ellipse(0, 2, 5.2, 6.5, 0, 0, Math.PI * 2);
      ctx.fill();
      // Crisp tiny bottom bronze hoop & flame dot
      ctx.strokeStyle = "#7a3b08";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-6, 13);
      ctx.lineTo(6, 13);
      ctx.stroke();
      ctx.fillStyle = "#fffdf2";
      ctx.beginPath();
      ctx.arc(0, 10, 2.2, 0, Math.PI * 2);
      ctx.fill();
    } else if (type === "hourglass") {
      ctx.strokeStyle = accent;
      ctx.lineWidth = 2.6;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(-11, -13); ctx.lineTo(11, -13);
      ctx.moveTo(-11, 13); ctx.lineTo(11, 13);
      ctx.moveTo(-9, -13); ctx.lineTo(9, 13);
      ctx.moveTo(9, -13); ctx.lineTo(-9, 13);
      ctx.stroke();
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.moveTo(-6, 11); ctx.lineTo(6, 11); ctx.lineTo(0, 3); ctx.closePath();
      ctx.fill();
    } else {
      drawStar(ctx, 0, 0, 15, 6.2, 5, accent);
    }
    ctx.restore();
  }

  function drawTurkeyPosterMap(ctx, cx, cy, mapW, isLight) {
    var geo = global.WRAPPED_TURKEY_GEO;
    if (!geo || !geo.polys) return;
    var mapH = mapW * (geo.aspect || 0.4208);
    var mapX = cx - mapW * 0.5;
    var mapY = cy - mapH * 0.5;

    ctx.save();
    ctx.beginPath();
    geo.polys.forEach(function (poly) {
      poly.forEach(function (pt, idx) {
        var px = mapX + pt[0] * mapW;
        var py = mapY + pt[1] * mapH;
        if (idx === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.closePath();
    });
    ctx.fillStyle = isLight ? "rgba(0, 51, 153, 0.14)" : "rgba(255, 236, 174, 0.24)";
    ctx.fill();
    ctx.strokeStyle = isLight ? "rgba(0, 51, 153, 0.72)" : "rgba(255, 240, 186, 0.88)";
    ctx.lineWidth = 2.8;
    ctx.lineJoin = "round";
    ctx.shadowColor = isLight ? "rgba(0, 51, 153, 0.2)" : "rgba(255, 220, 122, 0.85)";
    ctx.shadowBlur = 16;
    ctx.stroke();

    (geo.cities || []).forEach(function (c) {
      var bx = mapX + c.x * mapW;
      var by = mapY + c.y * mapH;
      drawStar(ctx, bx, by, c.major ? 10 : 6, c.major ? 2.8 : 1.7, 4, isLight ? "#c7830e" : "#fffbe0");
    });
    ctx.restore();
  }

  function wrapLines(ctx, text, maxW) {
    var words = String(text || "").split(" ");
    var lines = [];
    var cur = "";
    for (var i = 0; i < words.length; i++) {
      var test = cur ? cur + " " + words[i] : words[i];
      if (ctx.measureText(test).width > maxW && cur) {
        lines.push(cur);
        cur = words[i];
      } else {
        cur = test;
      }
    }
    if (cur) lines.push(cur);
    return lines;
  }

  // Master 1080x1920 Luxury Poster Renderer (Used for BOTH live animated preview & HD PNG export!)
  function paintPosterToContext(ctx, data, themeKey, simTime) {
    var W = 1080;
    var H = 1920;
    var time = Number(simTime) || 0;
    var t = THEMES[themeKey] || THEMES.lantern;
    var year = (data && data.year) || 2026;
    var isCommunity = Boolean(data && data.viewerMode === "community");
    var vol = (data && data.activeVolunteer) || { firstName: "Ayşe", fullName: "Ayşe Demir", wishTakenCount: 42, wishFulfilledCount: 5 };
    var cs = (data && data.communitySummary) || { totalWishesFulfilled: 312, activeVolunteerCount: 420, totalVolunteerHours: 4850 };
    var hTaken = (data && data.hoursPerTaken) || 1;
    var hFul = (data && data.hoursPerFulfilled) || 5;
    var taken = Math.max(0, Number(vol.wishTakenCount) || 0);
    var ful = Math.max(0, Number(vol.wishFulfilledCount) || 0);
    var totalHours = taken * hTaken + ful * hFul;
    var displayName = (vol.fullName || vol.firstName || "Ayşe Demir").trim();
    var arch = global.WrappedArchetype ? global.WrappedArchetype.resolve(data) : { key: "bearer", title: "Işık Taşıyıcısı", traits: ["Dinleyici", "Yol Arkadaşı", "Işık Taşıyan"] };

    // 1. Rich Multi-Layered Sky Atmosphere
    var sky = ctx.createLinearGradient(0, 0, 0, H);
    t.skyStops.forEach(function (st) { sky.addColorStop(st[0], st[1]); });
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H);

    // Volumetric celestial clouds / nebula color harmony
    var neb1 = ctx.createRadialGradient(W * 0.25, H * 0.28, 30, W * 0.25, H * 0.28, W * 0.72);
    neb1.addColorStop(0, t.nebulaA);
    neb1.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = neb1;
    ctx.fillRect(0, 0, W, H);

    var neb2 = ctx.createRadialGradient(W * 0.78, H * 0.62, 30, W * 0.78, H * 0.62, W * 0.68);
    neb2.addColorStop(0, t.nebulaB);
    neb2.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = neb2;
    ctx.fillRect(0, 0, W, H);

    // Warm Golden Dawn / Lantern Mist Rising from Bottom Horizon
    var hor = ctx.createRadialGradient(W * 0.5, H * 0.96, 40, W * 0.5, H * 0.96, W * 0.95);
    hor.addColorStop(0, t.horizonGlow);
    hor.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = hor;
    ctx.fillRect(0, 0, W, H);

    // 2. Twinkling Starfield & Dreamy Bokeh Particles
    for (var s = 0; s < 120; s++) {
      var sx = ((s * 293.7) % 1030) + 25;
      var sy = ((s * 467.3) % 1850) + 35;
      var tw = 0.45 + 0.55 * Math.sin(time * (1.4 + (s % 4) * 0.45) + s * 1.3);
      var warm = s % 3 !== 0;
      ctx.save();
      ctx.globalAlpha = (t.isLight ? 0.34 : 0.62) * tw;
      if (s % 11 === 0) {
        drawStar(ctx, sx, sy, 8.5, 2.2, 4, warm ? t.starWarm : t.starCool);
      } else {
        ctx.fillStyle = warm ? t.starWarm : t.starCool;
        ctx.beginPath();
        ctx.arc(sx, sy, (s % 6 === 0) ? 3.8 : 1.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // 3. Sweeping Disney Golden Comet & Pixie Dust Ribbon
    drawCometArc(ctx, W, H, t, time);

    // 4. Floating Volumetric Golden Wish Lanterns Framing the Poster (Zero Text/Ribbon Overlap!)
    if (t.showLanterns) {
      var lanternSpecs = [
        { x: 146, y: 422, sc: 0.72, a: 0.90, ph: 0.4 },
        { x: 938, y: 468, sc: 0.84, a: 0.94, ph: 1.9 },
        { x: 124, y: 1425, sc: 0.90, a: 0.92, ph: 3.1 },
        { x: 956, y: 1465, sc: 0.76, a: 0.88, ph: 4.5 },
        { x: 224, y: 270, sc: 0.46, a: 0.64, ph: 2.3 },
        { x: 874, y: 318, sc: 0.48, a: 0.62, ph: 5.2 }
      ];
      lanternSpecs.forEach(function (ln) {
        var bob = Math.sin(time * 1.1 + ln.ph) * 9;
        var sway = Math.cos(time * 0.8 + ln.ph) * 0.055;
        var flk = 0.5 + 0.5 * Math.sin(time * 7.2 + ln.ph * 2);
        drawPosterLantern(ctx, ln.x, ln.y + bob, ln.sc, ln.a, sway, flk, t.isLight);
      });
    }

    // 5. Ornate Disney Storybook Celestial Arch Frame (Instagram Safe-Zone Friendly!)
    drawStorybookArch(ctx, W, H, t);

    // 6. Brand Signature Inside Upper Arch (Generous clearance above comet ribbon!)
    ctx.textAlign = "center";
    ctx.fillStyle = t.brandText;
    ctx.font = '800 24px "Plus Jakarta Sans", sans-serif';
    ctx.fillText("★   MAKE-A-WISH TÜRKİYE   ·   " + year + " WRAPPED   ★", W * 0.5, 286);

    // 7. Centerpiece Hero Artwork (Clean 3D Sculpted Medallion + Unobstructed Sunburst OR Glowing Turkey Map in Mod B)
    if (isCommunity) {
      drawTurkeyPosterMap(ctx, W * 0.5, 600, 680, t.isLight);
    } else {
      drawHeroMedallion(ctx, W * 0.5, 595, 168, arch.key, year, time, t.isLight);
    }

    // 8. Volunteer Full Name & Editorial Foil Archetype Title
    ctx.fillStyle = t.nameText;
    ctx.font = '800 34px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(displayName.toUpperCase(), W * 0.5, 868);

    var titleGrad = ctx.createLinearGradient(W * 0.22, 910, W * 0.78, 1015);
    titleGrad.addColorStop(0, t.titleStops[0]);
    titleGrad.addColorStop(0.5, t.titleStops[1]);
    titleGrad.addColorStop(1, t.titleStops[2]);
    ctx.save();
    ctx.fillStyle = titleGrad;
    ctx.shadowColor = t.isLight ? "rgba(0, 40, 120, 0.14)" : "rgba(0, 6, 24, 0.55)";
    ctx.shadowBlur = 18;
    ctx.font = '800 92px "Bricolage Grotesque", "Plus Jakarta Sans", sans-serif';
    ctx.fillText(isCommunity ? "2026 Aile Özeti" : arch.title, W * 0.5, 982);
    ctx.restore();

    // Trait whisper line right under title
    if (!isCommunity && arch.traits && arch.traits.length) {
      ctx.fillStyle = t.brandText;
      ctx.font = '700 22px "Plus Jakarta Sans", sans-serif';
      ctx.fillText("✦  " + arch.traits.join("   ·   ") + "  ✦", W * 0.5, 1044);
    }

    // 9. Luxury Celestial Glass Ribbon Stat Strip (Bespoke Story Icons + Hairline Dividers — NO Boring Boxes!)
    var stats = isCommunity
      ? [
          { v: formatTr(cs.totalWishesFulfilled), l: "Gerçekleşen Dilek", icon: "lantern" },
          { v: formatTr(cs.activeVolunteerCount), l: "Aktif Gönüllü", icon: "star" },
          { v: formatTr(cs.totalVolunteerHours), l: "Saat Emeği", icon: "hourglass" }
        ]
      : (ful > 0
          ? [
              { v: formatTr(taken), l: "Dilek Alımı", icon: "child" },
              { v: formatTr(ful), l: "Gerçekleştirme", icon: "lantern" },
              { v: formatTr(totalHours), l: "Saat Umut", icon: "hourglass" }
            ]
          : [
              { v: formatTr(taken), l: "Dilek Alımı", icon: "child" },
              { v: formatTr(totalHours), l: "Saat Umut", icon: "hourglass" }
            ]);

    var ribW = stats.length === 2 ? 700 : 860;
    var ribH = 228;
    var ribX = (W - ribW) * 0.5;
    var ribY = 1096;

    ctx.save();
    ctx.fillStyle = t.ribbonBg;
    ctx.strokeStyle = t.ribbonBorder;
    ctx.lineWidth = 2.4;
    ctx.shadowColor = t.isLight ? "rgba(100, 72, 20, 0.14)" : "rgba(0, 4, 18, 0.45)";
    ctx.shadowBlur = 28;
    ctx.beginPath();
    ctx.roundRect(ribX, ribY, ribW, ribH, 34);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.stroke();

    var colW = ribW / stats.length;
    var iconAccent = t.isLight ? "#d48f14" : "#ffe48c";
    stats.forEach(function (st, idx) {
      var colCx = ribX + colW * (idx + 0.5);

      // Vertical delicate gold hairline separator between columns
      if (idx > 0) {
        var sepX = ribX + colW * idx;
        var sepGrad = ctx.createLinearGradient(sepX, ribY + 32, sepX, ribY + ribH - 32);
        sepGrad.addColorStop(0, "rgba(255,232,158,0)");
        sepGrad.addColorStop(0.5, t.divider);
        sepGrad.addColorStop(1, "rgba(255,232,158,0)");
        ctx.strokeStyle = sepGrad;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(sepX, ribY + 32);
        ctx.lineTo(sepX, ribY + ribH - 32);
        ctx.stroke();
      }

      drawStatMiniIcon(ctx, colCx, ribY + 52, st.icon, iconAccent);

      ctx.fillStyle = t.statVal;
      ctx.font = '900 78px "Barlow Condensed", "Bricolage Grotesque", sans-serif';
      ctx.fillText(st.v, colCx, ribY + 148);

      ctx.fillStyle = t.statLbl;
      ctx.font = '700 22px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(st.l, colCx, ribY + 190);
    });
    ctx.restore();

    // 10. Gold Flourish Divider + 1st-Person Shareable Quote (Positioned Cleanly Above Live Dock!)
    ctx.strokeStyle = t.divider;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(W * 0.30, 1384);
    ctx.lineTo(W * 0.70, 1384);
    ctx.stroke();
    drawStar(ctx, W * 0.5, 1384, 13, 3.6, 4, iconAccent);

    var quote = isCommunity
      ? "“2026'da Make-A-Wish Türkiye ailesinin bir parçası oldum.”"
      : "“2026'da çocukların hayallerine ışık oldum.”";
    ctx.fillStyle = t.quoteText;
    ctx.font = '700 42px "Bricolage Grotesque", "Plus Jakarta Sans", sans-serif';
    var qLines = wrapLines(ctx, quote, 760);
    qLines.forEach(function (ln, li) {
      ctx.fillText(ln, W * 0.5, 1464 + li * 58);
    });

    // 11. Official Handle & Hashtag Inside Safe-Zone & Clear of Live Preview Dock
    ctx.fillStyle = t.handleText;
    ctx.font = '800 25px "Plus Jakarta Sans", sans-serif';
    ctx.fillText("@makeawishturkiye   ·   #BirDilekTut", W * 0.5, 1598);
  }

  function renderStoryCanvas(data, themeKey) {
    var canvas = document.createElement("canvas");
    canvas.width = 1080;
    canvas.height = 1920;
    var ctx = canvas.getContext("2d");
    paintPosterToContext(ctx, data, themeKey, 1.2);
    return canvas;
  }

  function exportStoryPng(data, themeKey) {
    var ready = (document.fonts && document.fonts.ready) ? document.fonts.ready : Promise.resolve();
    return ready.then(function () {
      var canvas = renderStoryCanvas(data, themeKey);
      var vol = (data && data.activeVolunteer) || {};
      var fileName = "make-a-wish-wrapped-" + ((data && data.year) || 2026) + "-" + slugify(vol.fullName || vol.firstName) + ".png";

      return new Promise(function (resolve) {
        canvas.toBlob(function (blob) {
          if (!blob) {
            resolve(false);
            return;
          }
          var isTouch = Boolean(global.matchMedia && global.matchMedia("(pointer: coarse)").matches);
          var file = typeof File !== "undefined" ? new File([blob], fileName, { type: "image/png" }) : null;
          if (isTouch && file && navigator.canShare && navigator.canShare({ files: [file] })) {
            navigator.share({
              title: "Make-A-Wish Türkiye 2026 Wrapped",
              text: "2026'da çocukların hayallerine ışık oldum. @makeawishturkiye #BirDilekTut",
              files: [file]
            }).then(function () { resolve(true); }).catch(function () {
              triggerDownload(blob, fileName);
              resolve(true);
            });
            return;
          }

          triggerDownload(blob, fileName);
          resolve(true);
        }, "image/png");
      });
    });
  }

  function triggerDownload(blob, fileName) {
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
  }

  global.WrappedStoryExporter = {
    paintToContext: paintPosterToContext,
    renderCanvas: renderStoryCanvas,
    exportPng: exportStoryPng
  };
})(window);
