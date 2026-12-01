/* ==========================================================================
   @module 04-scene4-hours.js
   @owns   Scene 4 ("Altın Yıldız Tozu Kum Saati" — Hediye Ettiğin Zaman)
           60fps Sculpted Celestial Glass & Gold Hourglass with flowing golden
           stardust sand synchronized to kinetic 0 -> totalHours counter +
           dynamic human-scale translation ("2 gün 19 saat").
   ========================================================================== */
(function (global) {
  "use strict";

  var rafId = null;
  var cleanupListeners = [];
  var isPaused = false;

  function esc(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function computeHours(data) {
    var vol = (data && data.activeVolunteer) || {};
    var hTaken = (data && data.hoursPerTaken) || 1;
    var hFul = (data && data.hoursPerFulfilled) || 5;
    var taken = Math.max(0, Number(vol.wishTakenCount) || 0);
    var ful = Math.max(0, Number(vol.wishFulfilledCount) || 0);
    var takenHours = taken * hTaken;
    var fulHours = ful * hFul;
    var total = takenHours + fulHours;
    return {
      taken: taken,
      fulfilled: ful,
      takenHours: takenHours,
      fulfilledHours: fulHours,
      totalHours: total
    };
  }

  function buildHumanScaleCopy(totalHours) {
    if (totalHours >= 24) {
      var days = Math.floor(totalHours / 24);
      var rem = totalHours % 24;
      var spanText = rem === 0
        ? "Tam " + days + " gün"
        : "Tam " + days + " gün " + rem + " saat";
      var subText = rem >= 12
        ? "Neredeyse " + (days + 1) + " tam gün boyunca çocukların hayallerine umut taşıdın."
        : "Ayırdığın her saat, bir çocuğun ömür boyu hatırlayacağı bir gülümseme oldu.";
      return {
        headline: "<em>" + esc(spanText) + "</em> boyunca çocukların hayallerine eşlik ettin.",
        sub: subText
      };
    }

    var films = Math.max(1, Math.round(totalHours / 2));
    return {
      headline: "<em>" + esc(films) + " masal filmi</em> uzunluğunda umut hediye ettin.",
      sub: "Dilek yolculuklarında ayırdığın her dakika, bir çocuğun yüzünde ışık oldu."
    };
  }

  function stopScene() {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    cleanupListeners.forEach(function (fn) { fn(); });
    cleanupListeners = [];
    isPaused = false;
  }

  // Draw sculpted crystal-glass & metallic-gold hourglass filled with glowing golden stardust
  function drawHourglass(ctx, cx, cy, scale, flowProgress, simTime, fallingGrains, splashSparks) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(scale, scale);

    var topY = -98;
    var botY = 98;
    var neckY = 0;
    var bulbW = 54;
    var neckW = 6.5;

    // 1. Volumetric Warm Golden Sunset Aura behind the Hourglass
    var aura = ctx.createRadialGradient(0, 8, 10, 0, 4, 134);
    aura.addColorStop(0, "rgba(255, 224, 136, " + (0.28 + flowProgress * 0.14).toFixed(3) + ")");
    aura.addColorStop(0.45, "rgba(235, 142, 58, 0.16)");
    aura.addColorStop(1, "rgba(42, 20, 48, 0)");
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, 4, 134, 0, Math.PI * 2);
    ctx.fill();

    // 2. Thin Brushed-Gold Outer Support Pillars (left & right slender rods)
    [-58, 58].forEach(function (px) {
      var rodGrad = ctx.createLinearGradient(px - 2, topY, px + 2, botY);
      rodGrad.addColorStop(0, "#ffe8a4");
      rodGrad.addColorStop(0.5, "#d89c2e");
      rodGrad.addColorStop(1, "#ffe8a4");
      ctx.strokeStyle = rodGrad;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(px, topY + 6);
      ctx.lineTo(px, botY - 6);
      ctx.stroke();

      // Tiny decorative gold bead at center of each pillar
      ctx.fillStyle = "#fff1be";
      ctx.beginPath();
      ctx.arc(px, 0, 3.2, 0, Math.PI * 2);
      ctx.fill();
    });

    // Helper: trace full blown-glass hourglass silhouette path
    function traceGlassPath() {
      ctx.beginPath();
      ctx.moveTo(-42, topY + 8);
      ctx.lineTo(42, topY + 8);
      // Right upper bulb curve into pinched waist
      ctx.bezierCurveTo(bulbW, topY + 34, bulbW * 0.88, -26, neckW, neckY);
      // Right lower bulb curve
      ctx.bezierCurveTo(bulbW * 0.88, 26, bulbW, botY - 34, 42, botY - 8);
      ctx.lineTo(-42, botY - 8);
      // Left lower bulb curve into waist
      ctx.bezierCurveTo(-bulbW, botY - 34, -bulbW * 0.88, 26, -neckW, neckY);
      // Left upper bulb curve
      ctx.bezierCurveTo(-bulbW * 0.88, -26, -bulbW, topY + 34, -42, topY + 8);
      ctx.closePath();
    }

    // 3. Dark Translucent Crystal Glass Interior Backdrop
    traceGlassPath();
    var glassFill = ctx.createLinearGradient(-bulbW, 0, bulbW, 0);
    glassFill.addColorStop(0, "rgba(255, 240, 200, 0.16)");
    glassFill.addColorStop(0.25, "rgba(22, 16, 48, 0.34)");
    glassFill.addColorStop(0.75, "rgba(26, 14, 44, 0.42)");
    glassFill.addColorStop(1, "rgba(255, 224, 160, 0.14)");
    ctx.fillStyle = glassFill;
    ctx.fill();

    // 4. Clipped Interior: Upper Depleting Stardust + Center Stream + Lower Rising Golden Dune
    ctx.save();
    traceGlassPath();
    ctx.clip();

    // 4A. Upper Chamber Stardust (gently depletes from 78% -> 14% as flowProgress goes 0 -> 1)
    var upperFill = 0.78 - flowProgress * 0.64;
    var upperTopY = -12 - upperFill * 68;
    var upperGrad = ctx.createLinearGradient(0, upperTopY, 0, 2);
    upperGrad.addColorStop(0, "#fff8d8");
    upperGrad.addColorStop(0.45, "#f7c954");
    upperGrad.addColorStop(1, "#d1841d");
    ctx.fillStyle = upperGrad;
    ctx.beginPath();
    ctx.moveTo(-60, upperTopY);
    // Gentle funnel dip in the center where stardust drains into the neck
    ctx.quadraticCurveTo(0, upperTopY + 12 + flowProgress * 8, 60, upperTopY);
    ctx.lineTo(60, 4);
    ctx.lineTo(-60, 4);
    ctx.closePath();
    ctx.fill();

    // Shimmer highlight line on top surface of upper stardust
    ctx.strokeStyle = "rgba(255, 252, 232, 0.72)";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-48, upperTopY + 1);
    ctx.quadraticCurveTo(0, upperTopY + 12 + flowProgress * 8, 48, upperTopY + 1);
    ctx.stroke();

    // 4B. Lower Chamber Accumulating Golden Stardust Dune (grows smoothly from 10% -> 82%)
    var lowerFill = 0.1 + flowProgress * 0.72;
    var dunePeakY = (botY - 12) - lowerFill * 66;
    var duneBaseY = (botY - 8) - lowerFill * 34;

    // Warm inner glow radiating from the growing stardust dune
    var duneGlow = ctx.createRadialGradient(0, dunePeakY + 16, 4, 0, dunePeakY + 18, 56);
    duneGlow.addColorStop(0, "rgba(255, 248, 212, 0.85)");
    duneGlow.addColorStop(0.55, "rgba(250, 198, 72, 0.35)");
    duneGlow.addColorStop(1, "rgba(250, 176, 52, 0)");
    ctx.fillStyle = duneGlow;
    ctx.beginPath();
    ctx.arc(0, dunePeakY + 16, 56, 0, Math.PI * 2);
    ctx.fill();

    var lowerGrad = ctx.createLinearGradient(0, dunePeakY, 0, botY);
    lowerGrad.addColorStop(0, "#fffbe6");
    lowerGrad.addColorStop(0.32, "#ffd972");
    lowerGrad.addColorStop(0.75, "#e69a28");
    lowerGrad.addColorStop(1, "#ad5d10");
    ctx.fillStyle = lowerGrad;
    ctx.beginPath();
    ctx.moveTo(-60, botY);
    ctx.lineTo(-60, duneBaseY);
    ctx.quadraticCurveTo(-18, duneBaseY - 4, 0, dunePeakY);
    ctx.quadraticCurveTo(18, duneBaseY - 4, 60, duneBaseY);
    ctx.lineTo(60, botY);
    ctx.closePath();
    ctx.fill();

    // Twinkling embedded gold grains inside the lower stardust dune
    for (var g = 0; g < 16; g++) {
      var gx = Math.sin(g * 3.7) * 32;
      var gy = dunePeakY + 10 + ((g * 17) % Math.max(12, Math.floor((botY - 14) - dunePeakY)));
      if (gy < botY - 10) {
        var ga = 0.35 + 0.55 * (0.5 + 0.5 * Math.sin(simTime * 5.2 + g * 1.9));
        ctx.fillStyle = "rgba(255, 253, 236, " + ga.toFixed(3) + ")";
        ctx.beginPath();
        ctx.arc(gx, gy, 1.15, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 4C. Luminous Pouring Stardust Stream from Neck to Lower Dune Peak
    var streamAlpha = flowProgress < 0.995 ? 0.92 : (0.55 + 0.25 * Math.sin(simTime * 4));
    var streamGrad = ctx.createLinearGradient(0, -4, 0, dunePeakY + 2);
    streamGrad.addColorStop(0, "rgba(255, 252, 232, " + streamAlpha.toFixed(3) + ")");
    streamGrad.addColorStop(0.55, "rgba(255, 218, 108, " + (streamAlpha * 0.95).toFixed(3) + ")");
    streamGrad.addColorStop(1, "rgba(255, 244, 198, " + streamAlpha.toFixed(3) + ")");
    ctx.save();
    ctx.strokeStyle = streamGrad;
    ctx.lineWidth = 2.6;
    ctx.shadowColor = "#ffd966";
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.moveTo(0, -2);
    ctx.lineTo(0, dunePeakY + 2);
    ctx.stroke();
    ctx.restore();

    // Falling shimmering stardust grains along the vertical stream
    for (var f = 0; f < fallingGrains.length; f++) {
      var fg = fallingGrains[f];
      var gyPos = fg.prog * (dunePeakY + 1);
      ctx.fillStyle = "#fffdf0";
      ctx.beginPath();
      ctx.arc(fg.ox, gyPos, fg.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Micro-sparkles bouncing off the golden dune peak
    for (var sp = 0; sp < splashSparks.length; sp++) {
      var sk = splashSparks[sp];
      ctx.fillStyle = "rgba(255, 246, 204, " + Math.max(0, sk.life).toFixed(3) + ")";
      ctx.beginPath();
      ctx.arc(sk.x, dunePeakY + sk.y, sk.r, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore(); // end glass clip

    // 5. Crisp Glass Edge Rim & Specular Blown-Glass Reflections
    traceGlassPath();
    ctx.strokeStyle = "rgba(255, 242, 206, 0.54)";
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Left glossy glass curve highlight
    ctx.strokeStyle = "rgba(255, 255, 255, 0.42)";
    ctx.lineWidth = 2.1;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-34, topY + 20);
    ctx.quadraticCurveTo(-44, -46, -24, -18);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(-26, 22);
    ctx.quadraticCurveTo(-44, 52, -34, botY - 20);
    ctx.stroke();

    // Right delicate warm rim bounce highlight
    ctx.strokeStyle = "rgba(255, 224, 152, 0.28)";
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(35, topY + 24);
    ctx.quadraticCurveTo(43, -44, 24, -18);
    ctx.stroke();

    // 6. Sculpted Metallic Gold Top & Bottom Crowns
    function drawCrown(yPos, isTop) {
      var dir = isTop ? -1 : 1;
      var capGrad = ctx.createLinearGradient(-66, yPos, 66, yPos);
      capGrad.addColorStop(0, "#b97914");
      capGrad.addColorStop(0.24, "#fbe18f");
      capGrad.addColorStop(0.5, "#fff7d2");
      capGrad.addColorStop(0.76, "#e0a52c");
      capGrad.addColorStop(1, "#9a5d0c");

      // Main beveled cap plate
      ctx.fillStyle = capGrad;
      ctx.beginPath();
      ctx.roundRect(-64, yPos - 5, 128, 10, 5);
      ctx.fill();

      // Inner collar lip touching the glass
      ctx.fillStyle = "#e8b444";
      ctx.beginPath();
      ctx.roundRect(-48, yPos + (isTop ? 5 : -9), 96, 4.5, 2.5);
      ctx.fill();

      // Subtle outer decorative molding
      ctx.strokeStyle = "rgba(255, 250, 224, 0.52)";
      ctx.lineWidth = 0.85;
      ctx.beginPath();
      ctx.moveTo(-58, yPos + dir * 2);
      ctx.lineTo(58, yPos + dir * 2);
      ctx.stroke();
    }

    drawCrown(topY + 3, true);
    drawCrown(botY - 3, false);

    // Tiny luminous Make-A-Wish 4-point star finial crowning the very top
    ctx.save();
    ctx.translate(0, topY - 12);
    ctx.fillStyle = "#fff6cf";
    ctx.shadowColor = "#ffd966";
    ctx.shadowBlur = 12;
    ctx.beginPath();
    for (var k = 0; k < 8; k++) {
      var a = (k * Math.PI) / 4;
      var rad = k % 2 === 0 ? 7.5 : 2.1;
      var fx = Math.cos(a) * rad;
      var fy = Math.sin(a) * rad;
      if (k === 0) ctx.moveTo(fx, fy);
      else ctx.lineTo(fx, fy);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    ctx.restore();
  }

  function startHourglassCanvas(canvas, numEl, statRowEl, totalHours) {
    if (!canvas || !canvas.getContext) return;
    var ctx = canvas.getContext("2d");
    var dpr = Math.min(global.devicePixelRatio || 1, 2);
    var rect = canvas.getBoundingClientRect();
    var w = Math.max(300, rect.width || 410);
    var h = Math.max(540, rect.height || 730);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    var reducedMotion = Boolean(global.matchMedia && global.matchMedia("(prefers-reduced-motion: reduce)").matches);
    var target = Math.max(1, Number(totalHours) || 67);
    var climbDur = 1.95;

    // Gentle pointer parallax
    var parallax = { x: 0, y: 0, tx: 0, ty: 0 };
    var onMove = function (e) {
      var r = canvas.getBoundingClientRect();
      var nx = ((e.clientX - r.left) / r.width - 0.5) * 2;
      var ny = ((e.clientY - r.top) / r.height - 0.5) * 2;
      parallax.tx = Math.max(-1, Math.min(1, nx)) * 10;
      parallax.ty = Math.max(-1, Math.min(1, ny)) * 7;
    };
    global.addEventListener("pointermove", onMove, { passive: true });
    cleanupListeners.push(function () {
      global.removeEventListener("pointermove", onMove);
    });

    // Dusk twilight stars
    var skyStars = [];
    for (var i = 0; i < 52; i++) {
      skyStars.push({
        x: Math.random() * w,
        y: Math.random() * h * 0.72,
        r: 0.45 + Math.random() * 1.1,
        phase: Math.random() * Math.PI * 2,
        speed: 1.0 + Math.random() * 1.8,
        warm: Math.random() > 0.32
      });
    }

    // Floating warm golden stardust motes orbiting softly around the hourglass
    var magicMotes = [];
    for (var m = 0; m < 28; m++) {
      magicMotes.push({
        x: w * (0.14 + Math.random() * 0.72),
        y: h * (0.1 + Math.random() * 0.65),
        vx: (Math.random() - 0.5) * 0.2,
        vy: -0.18 - Math.random() * 0.36,
        r: 0.9 + Math.random() * 2.0,
        phase: Math.random() * Math.PI * 2,
        alpha: 0.24 + Math.random() * 0.5
      });
    }

    // Falling golden sand grains inside the hourglass stream
    var fallingGrains = [];
    for (var g = 0; g < 18; g++) {
      fallingGrains.push({
        prog: g / 18,
        speed: 0.85 + Math.random() * 0.45,
        ox: (Math.random() - 0.5) * 3.4,
        r: 0.85 + Math.random() * 0.85
      });
    }

    // Tiny golden sparks bouncing off the rising lower dune peak
    var splashSparks = [];
    for (var sp = 0; sp < 10; sp++) {
      splashSparks.push({
        x: (Math.random() - 0.5) * 14,
        y: -Math.random() * 12,
        vx: (Math.random() - 0.5) * 0.55,
        vy: -0.35 - Math.random() * 0.5,
        life: Math.random(),
        r: 0.8 + Math.random() * 0.9
      });
    }

    var simTime = reducedMotion ? climbDur + 0.5 : 0;
    var lastTs = performance.now();
    var lastDisplayed = reducedMotion ? target : 0;
    var hasLanded = reducedMotion;

    if (numEl) numEl.textContent = String(lastDisplayed);
    if (reducedMotion && statRowEl) statRowEl.classList.add("is-landed");

    // Responsive hourglass placement inside upper sanctuary
    var hgScale = Math.min(1.02, Math.max(0.76, h / 740));
    var hgX = w * 0.5;
    var hgY = h * 0.285;

    function frame(now) {
      var dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;

      if (!isPaused) {
        simTime += dt;

        // Animate falling stream grains
        for (var fi = 0; fi < fallingGrains.length; fi++) {
          fallingGrains[fi].prog += dt * fallingGrains[fi].speed;
          if (fallingGrains[fi].prog >= 1) {
            fallingGrains[fi].prog = 0;
            fallingGrains[fi].ox = (Math.random() - 0.5) * 3.2;
          }
        }

        // Animate tiny splash sparkles at dune peak
        for (var si = 0; si < splashSparks.length; si++) {
          var sk = splashSparks[si];
          sk.x += sk.vx;
          sk.y += sk.vy;
          sk.vy += 0.025;
          sk.life -= dt * 1.45;
          if (sk.life <= 0) {
            sk.x = (Math.random() - 0.5) * 4;
            sk.y = 0;
            sk.vx = (Math.random() - 0.5) * 0.7;
            sk.vy = -0.35 - Math.random() * 0.65;
            sk.life = 0.75 + Math.random() * 0.25;
          }
        }
      }

      parallax.x += (parallax.tx - parallax.x) * 0.055;
      parallax.y += (parallax.ty - parallax.y) * 0.055;

      var rawProg = Math.min(1, Math.max(0, (simTime - 0.12) / climbDur));
      var flowEase = 1 - Math.pow(1 - rawProg, 2.75);

      if (!hasLanded) {
        var curVal = Math.min(target, Math.floor(flowEase * target));
        if (rawProg >= 1) {
          curVal = target;
          hasLanded = true;
          if (statRowEl) statRowEl.classList.add("is-landed");
        }
        if (curVal !== lastDisplayed) {
          lastDisplayed = curVal;
          if (numEl) numEl.textContent = String(curVal);
        }
      }

      ctx.clearRect(0, 0, w, h);

      // 1. Twinkling Sunset Dusk Stars
      for (var s = 0; s < skyStars.length; s++) {
        var st = skyStars[s];
        var sa = 0.14 + 0.4 * (0.5 + 0.5 * Math.sin(simTime * st.speed + st.phase));
        ctx.fillStyle = (st.warm ? "rgba(255, 228, 174, " : "rgba(218, 226, 255, ") + sa.toFixed(3) + ")";
        ctx.beginPath();
        ctx.arc(st.x + parallax.x * 0.2, st.y + parallax.y * 0.2, st.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // 2. Ambient Floating Stardust Motes
      for (var mi = 0; mi < magicMotes.length; mi++) {
        var mt = magicMotes[mi];
        if (!isPaused) {
          mt.x += mt.vx + Math.sin(simTime * 1.1 + mt.phase) * 0.14;
          mt.y += mt.vy;
          if (mt.y < 36) {
            mt.y = h * 0.72;
            mt.x = w * (0.14 + Math.random() * 0.72);
          }
        }
        var ma = mt.alpha * (0.55 + 0.45 * Math.sin(simTime * 4.0 + mt.phase));
        ctx.save();
        ctx.fillStyle = "rgba(255, 226, 146, " + ma.toFixed(3) + ")";
        ctx.shadowColor = "#ffc44d";
        ctx.shadowBlur = mt.r * 3;
        ctx.beginPath();
        ctx.arc(mt.x + parallax.x * 0.42, mt.y + parallax.y * 0.42, mt.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 3. Sculpted Floating Golden Hourglass (with gentle buoyancy hover!)
      var hoverY = Math.sin(simTime * 1.35) * 4.2;
      drawHourglass(
        ctx,
        hgX + parallax.x * 0.65,
        hgY + hoverY + parallax.y * 0.55,
        hgScale,
        flowEase,
        simTime,
        fallingGrains,
        splashSparks
      );

      if (!reducedMotion) {
        rafId = requestAnimationFrame(frame);
      }
    }

    rafId = requestAnimationFrame(frame);
  }

  function shouldInclude(data) {
    if (data && data.viewerMode === "community") return false;
    return computeHours(data).totalHours > 0;
  }

  function mount(container, data) {
    stopScene();
    var h = computeHours(data);
    var human = buildHumanScaleCopy(h.totalHours);

    var chips = [];
    if (h.takenHours > 0) {
      chips.push('<span class="wr-s4-chip wr-s4-chip--sky"><span>★</span> ' + esc(h.takenHours) + "s Dilek Alımı</span>");
    }
    if (h.fulfilledHours > 0) {
      chips.push('<span class="wr-s4-chip"><span>✦</span> ' + esc(h.fulfilledHours) + "s Dilek Gerçekleştirme</span>");
    }

    container.innerHTML =
      '<div class="wr-s4">' +
        '<canvas class="wr-s4-canvas" id="wrS4Canvas" aria-hidden="true"></canvas>' +
        '<div class="wr-s4-scrim" aria-hidden="true"></div>' +

        '<div class="wr-s4-hourglass-space" aria-hidden="true"></div>' +

        '<div class="wr-s4-content">' +
          '<div class="wr-s4-eyebrow">✦ 2026 HEDİYE ETTİĞİN ZAMAN ✦</div>' +
          '<div class="wr-s4-stat-row" id="wrS4StatRow">' +
            '<span class="wr-s4-stat-glow" aria-hidden="true"></span>' +
            '<span class="wr-s4-number" id="wrS4Number">0</span>' +
            '<span class="wr-s4-unit">saat</span>' +
          "</div>" +
          (chips.length ? '<div class="wr-s4-breakdown">' + chips.join("") + "</div>" : "") +
          '<h2 class="wr-s4-headline">' + human.headline + "</h2>" +
          '<p class="wr-s4-sub">' + esc(human.sub) + "</p>" +
        "</div>" +
      "</div>";

    var canvas = container.querySelector("#wrS4Canvas");
    var numEl = container.querySelector("#wrS4Number");
    var statRowEl = container.querySelector("#wrS4StatRow");

    requestAnimationFrame(function () {
      startHourglassCanvas(canvas, numEl, statRowEl, h.totalHours);
    });
  }

  function setPaused(paused) {
    isPaused = Boolean(paused);
  }

  global.WrappedScene4 = {
    id: "scene4",
    theme: "scene4",
    durationMs: 7600,
    shouldInclude: shouldInclude,
    mount: mount,
    unmount: stopScene,
    setPaused: setPaused
  };
})(window);
