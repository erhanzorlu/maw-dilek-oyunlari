/* ==========================================================================
   @module 03-scene3-fulfilled.js
   @owns   Scene 3 ("Altın Dilek Fenerleri" — Dilek Gerçekleştirme)
           Disney Tangled-inspired 60fps Canvas launching EXACTLY N
           (wishFulfilledCount, 1..15) sculpted paper sky-lanterns with
           flickering inner candle flames, Make-A-Wish star emblems, warm
           volumetric amber halos, rising embers & 3D parallax depth.
           Auto-skipped when wishFulfilledCount <= 0.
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

  function stopScene() {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    cleanupListeners.forEach(function (fn) { fn(); });
    cleanupListeners = [];
    isPaused = false;
  }

  // Curated cinematic layouts so 1, 2, 3, 4, 5..15 lanterns ALWAYS look like a composed Disney frame
  function buildLanternLayout(count, w, h) {
    var safeCount = Math.max(1, Math.min(20, count));
    var slots = [];

    // Hand-tuned golden-ratio slots for the most common counts (1..5)
    var curated = {
      1: [
        { nx: 0.50, ny: 0.38, scale: 1.52, depth: 1.0 }
      ],
      2: [
        { nx: 0.37, ny: 0.42, scale: 1.24, depth: 1.0 },
        { nx: 0.66, ny: 0.29, scale: 0.96, depth: 0.68 }
      ],
      3: [
        { nx: 0.50, ny: 0.42, scale: 1.26, depth: 1.0 },
        { nx: 0.24, ny: 0.30, scale: 0.92, depth: 0.66 },
        { nx: 0.77, ny: 0.27, scale: 0.86, depth: 0.60 }
      ],
      4: [
        { nx: 0.44, ny: 0.44, scale: 1.22, depth: 1.0 },
        { nx: 0.74, ny: 0.35, scale: 0.98, depth: 0.78 },
        { nx: 0.22, ny: 0.30, scale: 0.88, depth: 0.64 },
        { nx: 0.56, ny: 0.21, scale: 0.74, depth: 0.48 }
      ],
      5: [
        { nx: 0.50, ny: 0.43, scale: 1.24, depth: 1.0 },
        { nx: 0.23, ny: 0.36, scale: 0.96, depth: 0.78 },
        { nx: 0.78, ny: 0.34, scale: 0.94, depth: 0.76 },
        { nx: 0.36, ny: 0.21, scale: 0.76, depth: 0.54 },
        { nx: 0.67, ny: 0.19, scale: 0.72, depth: 0.50 }
      ]
    };

    if (curated[safeCount]) {
      slots = curated[safeCount];
    } else {
      // Algorithmic 3-depth festival layout for 6..15+ lanterns (zero overlaps, balanced sky dome)
      var cols = safeCount <= 9 ? 3 : 4;
      var rows = Math.ceil(safeCount / cols);
      var idx = 0;
      for (var r = 0; r < rows; r++) {
        var itemsInRow = Math.min(cols, safeCount - idx);
        var rowFrac = rows > 1 ? r / (rows - 1) : 0.5;
        // Top rows = further back (smaller), lower rows = closer foreground (larger)
        var baseY = 0.17 + rowFrac * 0.34;
        var baseScale = 0.62 + rowFrac * 0.42;
        var baseDepth = 0.44 + rowFrac * 0.56;
        for (var c = 0; c < itemsInRow; c++) {
          var colFrac = itemsInRow > 1 ? c / (itemsInRow - 1) : 0.5;
          var xPad = itemsInRow === 2 ? 0.26 : 0.16;
          var jitterX = Math.sin(idx * 2.39996) * 0.045;
          var jitterY = Math.cos(idx * 1.9) * 0.032;
          slots.push({
            nx: Math.max(0.13, Math.min(0.87, xPad + colFrac * (1 - xPad * 2) + jitterX)),
            ny: Math.max(0.15, Math.min(0.54, baseY + jitterY)),
            scale: baseScale * (0.94 + ((idx * 37) % 14) / 100),
            depth: baseDepth
          });
          idx++;
        }
      }
    }

    // Sort back-to-front by depth so foreground lanterns naturally overlap distant ones
    var sorted = slots.slice().sort(function (a, b) { return a.depth - b.depth; });

    return sorted.map(function (s, i) {
      var tx = w * s.nx;
      var ty = h * s.ny;
      return {
        tx: tx,
        ty: ty,
        sx: tx + (Math.sin(i * 2.1) * 28),
        sy: h + 65 + (i % 3) * 34,
        scale: s.scale,
        depth: s.depth,
        delay: 0.08 + i * (safeCount > 8 ? 0.1 : 0.18),
        riseDur: 1.55 + (1 - s.depth) * 0.55,
        swayPhase: Math.random() * Math.PI * 2,
        swaySpeed: 0.72 + Math.random() * 0.42,
        bobPhase: Math.random() * Math.PI * 2,
        bobSpeed: 0.85 + Math.random() * 0.45,
        flickerPhase: Math.random() * Math.PI * 2
      };
    });
  }

  // Draw one sculpted Disney-Tangled golden paper lantern with inner candle flame & Make-A-Wish star
  function drawLantern(ctx, x, y, scale, depth, angle, flicker, alpha) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.scale(scale, scale);
    ctx.globalAlpha = Math.max(0, Math.min(1, alpha));

    var lw = 48; // top-belly half-width reference
    var lh = 64; // height

    // 1. Volumetric Warm Golden Halo radiating into the twilight sky
    var haloR = 76 * (0.94 + flicker * 0.12);
    var halo = ctx.createRadialGradient(0, 6, 4, 0, 4, haloR);
    halo.addColorStop(0, "rgba(255, 236, 166, " + (0.42 * depth).toFixed(3) + ")");
    halo.addColorStop(0.38, "rgba(255, 178, 56, " + (0.22 * depth).toFixed(3) + ")");
    halo.addColorStop(0.72, "rgba(224, 114, 24, " + (0.07 * depth).toFixed(3) + ")");
    halo.addColorStop(1, "rgba(224, 114, 24, 0)");
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(0, 4, haloR, 0, Math.PI * 2);
    ctx.fill();

    // 2. Sculpted Curved Sky-Lantern Silhouette Path
    ctx.beginPath();
    ctx.moveTo(-18, -lh * 0.48);
    ctx.quadraticCurveTo(0, -lh * 0.58, 18, -lh * 0.48); // softly domed top
    ctx.bezierCurveTo(lw * 0.62, -lh * 0.24, lw * 0.56, lh * 0.14, 14, lh * 0.46); // curved right side
    ctx.quadraticCurveTo(0, lh * 0.51, -14, lh * 0.46); // bottom rim curve
    ctx.bezierCurveTo(-lw * 0.56, lh * 0.14, -lw * 0.62, -lh * 0.24, -18, -lh * 0.48); // curved left side
    ctx.closePath();

    // Rich internal candle-lit paper illumination gradient
    var bodyGrad = ctx.createRadialGradient(0, lh * 0.22, 3, 0, -2, 46);
    bodyGrad.addColorStop(0, "#fffdf2");
    bodyGrad.addColorStop(0.26, "#ffe68a");
    bodyGrad.addColorStop(0.62, "#f3a833");
    bodyGrad.addColorStop(0.88, "#cc6b18");
    bodyGrad.addColorStop(1, "#9a450e");
    ctx.fillStyle = bodyGrad;
    ctx.fill();

    // Subtle warm sunlit paper edge highlight
    ctx.strokeStyle = "rgba(255, 236, 178, 0.48)";
    ctx.lineWidth = 0.85;
    ctx.stroke();

    // Clip inner details to lantern body
    ctx.save();
    ctx.clip();

    // 3. Delicate Vertical Paper Lantern Ribs (craft texture)
    ctx.strokeStyle = "rgba(148, 66, 12, 0.26)";
    ctx.lineWidth = 0.8;
    [-9, 9].forEach(function (rx) {
      ctx.beginPath();
      ctx.moveTo(rx * 0.72, -lh * 0.54);
      ctx.quadraticCurveTo(rx * 1.48, -2, rx * 0.64, lh * 0.5);
      ctx.stroke();
    });

    // Subtle upper warm dusk shading on lantern crown
    var crownShade = ctx.createLinearGradient(0, -lh * 0.55, 0, -lh * 0.12);
    crownShade.addColorStop(0, "rgba(116, 44, 8, 0.42)");
    crownShade.addColorStop(1, "rgba(116, 44, 8, 0)");
    ctx.fillStyle = crownShade;
    ctx.fillRect(-35, -lh * 0.6, 70, lh * 0.5);

    // 4. Make-A-Wish Golden Star Crest Motif Glowing on Lantern Face
    ctx.save();
    ctx.translate(0, -4);
    ctx.fillStyle = "rgba(255, 250, 224, " + (0.58 + flicker * 0.18).toFixed(3) + ")";
    ctx.shadowColor = "rgba(255, 240, 170, 0.9)";
    ctx.shadowBlur = 8;
    ctx.beginPath();
    for (var p = 0; p < 10; p++) {
      var a = (p * Math.PI) / 5 - Math.PI / 2;
      var rad = p % 2 === 0 ? 10.5 : 4.5;
      var sx = Math.cos(a) * rad;
      var sy = Math.sin(a) * rad;
      if (p === 0) ctx.moveTo(sx, sy);
      else ctx.lineTo(sx, sy);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    ctx.restore(); // end clip

    // 5. Bottom Wire Rim & Blazing Warm Inner Candle Flame
    ctx.fillStyle = "#5c2708";
    ctx.beginPath();
    ctx.ellipse(0, lh * 0.46, 13.5, 3.2, 0, 0, Math.PI * 2);
    ctx.fill();

    // Warm golden inner opening glow
    var openingGrad = ctx.createRadialGradient(0, lh * 0.44, 1, 0, lh * 0.44, 13);
    openingGrad.addColorStop(0, "rgba(255, 252, 232, 0.96)");
    openingGrad.addColorStop(0.55, "rgba(255, 206, 86, 0.72)");
    openingGrad.addColorStop(1, "rgba(255, 160, 40, 0)");
    ctx.fillStyle = openingGrad;
    ctx.beginPath();
    ctx.ellipse(0, lh * 0.45, 12.2, 2.8, 0, 0, Math.PI * 2);
    ctx.fill();

    // Tiny animated teardrop flame core
    var fH = 6.2 + flicker * 1.9;
    ctx.fillStyle = "#fffef5";
    ctx.shadowColor = "#ffcf54";
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.moveTo(0, lh * 0.44 - fH);
    ctx.quadraticCurveTo(3.2, lh * 0.44 - fH * 0.25, 0, lh * 0.45);
    ctx.quadraticCurveTo(-3.2, lh * 0.44 - fH * 0.25, 0, lh * 0.44 - fH);
    ctx.fill();

    ctx.restore();
  }

  function startLanternCanvas(canvas, fulfilledCount) {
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
    var lanterns = buildLanternLayout(fulfilledCount, w, h);

    // 3D depth parallax pointer tracking
    var parallax = { x: 0, y: 0, tx: 0, ty: 0 };
    var onMove = function (e) {
      var r = canvas.getBoundingClientRect();
      var nx = ((e.clientX - r.left) / r.width - 0.5) * 2;
      var ny = ((e.clientY - r.top) / r.height - 0.5) * 2;
      parallax.tx = Math.max(-1, Math.min(1, nx)) * 14;
      parallax.ty = Math.max(-1, Math.min(1, ny)) * 9;
    };
    global.addEventListener("pointermove", onMove, { passive: true });
    cleanupListeners.push(function () {
      global.removeEventListener("pointermove", onMove);
    });

    // Distant twilight sky stars (soft warm & pale blue)
    var stars = [];
    for (var s = 0; s < 54; s++) {
      stars.push({
        x: Math.random() * w,
        y: Math.random() * h * 0.68,
        r: 0.45 + Math.random() * 1.1,
        phase: Math.random() * Math.PI * 2,
        speed: 1.1 + Math.random() * 1.8,
        warm: Math.random() > 0.38
      });
    }

    // Soft floating golden embers rising from the lanterns
    var embers = [];
    for (var e = 0; e < 38; e++) {
      embers.push({
        x: Math.random() * w,
        y: h * (0.1 + Math.random() * 0.9),
        vx: (Math.random() - 0.5) * 0.25,
        vy: -0.25 - Math.random() * 0.52,
        r: 0.9 + Math.random() * 2.1,
        alpha: 0.22 + Math.random() * 0.55,
        phase: Math.random() * Math.PI * 2
      });
    }

    var simTime = reducedMotion ? 4.0 : 0;
    var lastTs = performance.now();

    function frame(now) {
      var dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;
      if (!isPaused) {
        simTime += dt;
      }

      parallax.x += (parallax.tx - parallax.x) * 0.055;
      parallax.y += (parallax.ty - parallax.y) * 0.055;

      ctx.clearRect(0, 0, w, h);

      // 1. Soft Twilight Horizon Reflection Mist
      var mist = ctx.createRadialGradient(w * 0.5, h * 0.72, 20, w * 0.5, h * 0.72, w * 0.78);
      mist.addColorStop(0, "rgba(255, 192, 82, 0.14)");
      mist.addColorStop(0.55, "rgba(218, 128, 42, 0.06)");
      mist.addColorStop(1, "rgba(10, 14, 34, 0)");
      ctx.fillStyle = mist;
      ctx.fillRect(0, 0, w, h);

      // 2. Twinkling Distant Twilight Stars
      for (var st = 0; st < stars.length; st++) {
        var star = stars[st];
        var sa = 0.16 + 0.42 * (0.5 + 0.5 * Math.sin(simTime * star.speed + star.phase));
        ctx.fillStyle = (star.warm ? "rgba(255, 232, 176, " : "rgba(196, 224, 255, ") + sa.toFixed(3) + ")";
        ctx.beginPath();
        ctx.arc(star.x + parallax.x * 0.18, star.y + parallax.y * 0.18, star.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // 3. Gently Drifting Golden Embers (back layer)
      for (var em = 0; em < embers.length; em++) {
        var ember = embers[em];
        if (!isPaused) {
          ember.x += ember.vx + Math.sin(simTime * 1.4 + ember.phase) * 0.14;
          ember.y += ember.vy;
          if (ember.y < -12) {
            ember.y = h + 12;
            ember.x = Math.random() * w;
          }
        }
        var ea = ember.alpha * (0.6 + 0.4 * Math.sin(simTime * 4.5 + ember.phase));
        ctx.save();
        ctx.fillStyle = "rgba(255, 222, 130, " + ea.toFixed(3) + ")";
        ctx.shadowColor = "#ffba42";
        ctx.shadowBlur = ember.r * 3;
        ctx.beginPath();
        ctx.arc(ember.x + parallax.x * 0.35, ember.y + parallax.y * 0.35, ember.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 4. Render All N Sculpted Floating Golden Lanterns (back-to-front depth order)
      for (var i = 0; i < lanterns.length; i++) {
        var ln = lanterns[i];
        if (simTime < ln.delay) continue;

        var t = Math.min(1, (simTime - ln.delay) / ln.riseDur);
        var ease = 1 - Math.pow(1 - t, 2.6);

        var curX = ln.sx + (ln.tx - ln.sx) * ease;
        var curY = ln.sy + (ln.ty - ln.sy) * ease;

        // Continuous organic warm-air sway & gentle floating buoyancy
        var swayX = Math.sin(simTime * ln.swaySpeed + ln.swayPhase) * (4.5 * ln.depth);
        var bobY = Math.cos(simTime * ln.bobSpeed + ln.bobPhase) * (5.5 * ln.depth);
        var tilt = Math.sin(simTime * ln.swaySpeed + ln.swayPhase) * 0.065;

        // Authentic soft candle flicker
        var flicker =
          0.5 +
          0.32 * Math.sin(simTime * 6.8 + ln.flickerPhase) +
          0.18 * Math.sin(simTime * 13.4 + ln.flickerPhase * 1.7);

        var fadeIn = Math.min(1, t * 2.2);
        var depthOpacity = (0.72 + ln.depth * 0.28) * fadeIn;

        drawLantern(
          ctx,
          curX + swayX + parallax.x * ln.depth,
          curY + bobY + parallax.y * ln.depth,
          ln.scale,
          ln.depth,
          tilt,
          flicker,
          depthOpacity
        );
      }

      if (!reducedMotion) {
        rafId = requestAnimationFrame(frame);
      }
    }

    rafId = requestAnimationFrame(frame);
  }

  function shouldInclude(data) {
    if (data && data.viewerMode === "community") return false;
    var vol = data && data.activeVolunteer;
    return Boolean(vol && Number(vol.wishFulfilledCount) > 0);
  }

  function mount(container, data) {
    stopScene();
    var vol = (data && data.activeVolunteer) || { wishFulfilledCount: 5 };
    var count = Math.max(1, Number(vol.wishFulfilledCount) || 5);

    var headlineHtml = count === 1
      ? "1 dilek gerçekleştirdin, <em>gökyüzünde yeni bir ışık doğdu.</em>"
      : esc(count) + " dilek gerçekleştirdin, <em>her biri göğe yükselen bir ışık oldu.</em>";

    container.innerHTML =
      '<div class="wr-s3">' +
        '<canvas class="wr-s3-canvas" id="wrS3Canvas" aria-hidden="true"></canvas>' +
        '<div class="wr-s3-scrim" aria-hidden="true"></div>' +

        '<div class="wr-s3-copy">' +
          '<div class="wr-s3-eyebrow">✦ 2026 DİLEK GERÇEKLEŞTİRME ✦</div>' +
          '<h2 class="wr-s3-headline">' + headlineHtml + "</h2>" +
          '<p class="wr-s3-sub">Gökyüzündeki her bir fener, gerçeğe dönüştürdüğün bir çocuğun hayali.</p>' +
          '<div class="wr-s3-whisper">★ ' + esc(count) + " DİLEK GERÇEKLEŞTİRME · " + esc(count) + " FENER</div>" +
        "</div>" +
      "</div>";

    var canvas = container.querySelector("#wrS3Canvas");
    requestAnimationFrame(function () {
      startLanternCanvas(canvas, count);
    });
  }

  function setPaused(paused) {
    isPaused = Boolean(paused);
  }

  global.WrappedScene3 = {
    id: "scene3",
    theme: "scene3",
    durationMs: 7600,
    shouldInclude: shouldInclude,
    mount: mount,
    unmount: stopScene,
    setPaused: setPaused
  };
})(window);
