/* ==========================================================================
   @module 02-scene2-taken.js
   @owns   Scene 2 ("42 Kıvılcımın Yükselişi" — Dilek Alımı)
           60fps Dawn-Cerulean Canvas launching EXACTLY N (wishTakenCount)
           golden-cerulean dream sparks into a luminous celestial arch
           synchronized with a suspenseful kinetic 0 -> N editorial counter.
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

  function startSparksAndCounter(canvas, numEl, stageEl, targetCount) {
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
    var count = Math.max(1, Number(targetCount) || 42);

    // Subtle pointer parallax
    var parallax = { x: 0, y: 0, tx: 0, ty: 0 };
    var onMove = function (e) {
      var r = canvas.getBoundingClientRect();
      var nx = ((e.clientX - r.left) / r.width - 0.5) * 2;
      var ny = ((e.clientY - r.top) / r.height - 0.5) * 2;
      parallax.tx = Math.max(-1, Math.min(1, nx)) * 11;
      parallax.ty = Math.max(-1, Math.min(1, ny)) * 7;
    };
    global.addEventListener("pointermove", onMove, { passive: true });
    cleanupListeners.push(function () {
      global.removeEventListener("pointermove", onMove);
    });

    // Soft distant dawn stars in the upper cerulean sky
    var bgDust = [];
    for (var b = 0; b < 56; b++) {
      bgDust.push({
        x: Math.random() * w,
        y: Math.random() * h * 0.86,
        r: 0.45 + Math.random() * 1.15,
        phase: Math.random() * Math.PI * 2,
        speed: 1.0 + Math.random() * 1.8,
        warm: Math.random() > 0.5
      });
    }

    // Build EXACTLY `count` (e.g. 42) Dream Sparks rising into a graceful celestial arch in upper sky!
    var sparks = [];
    var goldenAngle = 2.3999632;
    var sparkPalette = ["#fff8d6", "#ffe388", "#f7c948", "#d6f3ff", "#ffffff"];
    var totalClimbSec = 2.05;

    for (var i = 0; i < count; i++) {
      var norm = count > 1 ? i / (count - 1) : 0.5;
      // Arched sky dome distribution across top 11%..33% of frame
      var arcX = w * (0.11 + norm * 0.78) + Math.sin(i * goldenAngle) * 14;
      var domeLift = Math.sin(norm * Math.PI); // Higher in center, gracefully curving at edges
      var bandJitter = ((i % 3) - 1) * 18 + Math.cos(i * 1.7) * 9;
      var arcY = h * (0.285 - domeLift * 0.125) + bandJitter;

      var startX = w * (0.18 + Math.random() * 0.64);
      var startY = h + 18 + Math.random() * 36;
      var ctrlX = (startX + arcX) * 0.5 + (Math.random() - 0.5) * 90;
      var ctrlY = h * (0.56 + Math.random() * 0.18);

      // Synchronized launch timing: most climb during the 0 -> N count-up, last few land right as N locks!
      var launchDelay = reducedMotion ? 0 : (0.08 + Math.pow(norm, 0.85) * (totalClimbSec - 0.58));
      var flightDur = reducedMotion ? 0.01 : (0.85 + Math.random() * 0.48);

      sparks.push({
        sx: startX,
        sy: startY,
        cx: ctrlX,
        cy: ctrlY,
        tx: Math.max(24, Math.min(w - 24, arcX)),
        ty: Math.max(76, Math.min(h * 0.34, arcY)),
        delay: launchDelay,
        dur: flightDur,
        size: 2.1 + (i % 4 === 0 ? 1.85 : Math.random() * 1.3),
        color: sparkPalette[i % sparkPalette.length],
        twPhase: Math.random() * Math.PI * 2,
        twSpeed: 2.2 + Math.random() * 2.4,
        driftPhase: Math.random() * Math.PI * 2,
        isCross: i % 3 !== 2,
        trail: []
      });
    }

    // Gentle ambient rising mist motes from dawn horizon
    var ambientMotes = [];
    for (var m = 0; m < 22; m++) {
      ambientMotes.push({
        x: Math.random() * w,
        y: h * (0.4 + Math.random() * 0.6),
        vy: -0.22 - Math.random() * 0.38,
        vx: (Math.random() - 0.5) * 0.18,
        r: 0.9 + Math.random() * 1.8,
        alpha: 0.15 + Math.random() * 0.28,
        warm: Math.random() > 0.45
      });
    }

    var simTime = reducedMotion ? 3.5 : 0;
    var lastFrameTs = performance.now();
    var lastDisplayed = reducedMotion ? count : 0;
    var hasLanded = reducedMotion;
    var landShimmerTime = -1;

    if (numEl) numEl.textContent = String(lastDisplayed);
    if (reducedMotion && stageEl) stageEl.classList.add("is-landed");

    function drawFourPointStar(x, y, r, color, alpha, isCross) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
      ctx.fillStyle = color;
      ctx.shadowColor = color;
      ctx.shadowBlur = r * 2.8;
      if (isCross) {
        ctx.beginPath();
        var ir = r * 0.26;
        for (var j = 0; j < 8; j++) {
          var ang = (j * Math.PI) / 4;
          var rad = j % 2 === 0 ? r : ir;
          var px = x + Math.cos(ang) * rad;
          var py = y + Math.sin(ang) * rad;
          if (j === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.arc(x, y, r * 0.55, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    function frame(now) {
      var dt = Math.min(0.05, (now - lastFrameTs) / 1000);
      lastFrameTs = now;

      if (!isPaused) {
        simTime += dt;
      }

      parallax.x += (parallax.tx - parallax.x) * 0.06;
      parallax.y += (parallax.ty - parallax.y) * 0.06;

      // Update kinetic counter: swift climb, dramatic ease-out suspense on final 3 numbers!
      if (!hasLanded) {
        var cProgress = Math.min(1, Math.max(0, (simTime - 0.14) / totalClimbSec));
        var eased = 1 - Math.pow(1 - cProgress, 3.25);
        var currentVal = Math.min(count, Math.floor(eased * count));
        if (cProgress >= 1) {
          currentVal = count;
          hasLanded = true;
          landShimmerTime = simTime;
          if (stageEl) stageEl.classList.add("is-landed");
        }
        if (currentVal !== lastDisplayed) {
          lastDisplayed = currentVal;
          if (numEl) numEl.textContent = String(currentVal);
        }
      }

      ctx.clearRect(0, 0, w, h);

      // 1. Soft Luminous Cerulean Canopy Nebula behind the 42 settled sparks
      var canopyGrad = ctx.createRadialGradient(
        w * 0.5 + parallax.x * 0.5,
        h * 0.21 + parallax.y * 0.4,
        10,
        w * 0.5,
        h * 0.22,
        w * 0.65
      );
      canopyGrad.addColorStop(0, "rgba(148, 226, 255, 0.22)");
      canopyGrad.addColorStop(0.5, "rgba(255, 224, 136, 0.08)");
      canopyGrad.addColorStop(1, "rgba(0, 88, 178, 0)");
      ctx.fillStyle = canopyGrad;
      ctx.fillRect(0, 0, w, h * 0.55);

      // 2. Distant twinkling sky dust
      for (var d = 0; d < bgDust.length; d++) {
        var bd = bgDust[d];
        var da = 0.14 + 0.36 * (0.5 + 0.5 * Math.sin(simTime * bd.speed + bd.phase));
        ctx.fillStyle = (bd.warm ? "rgba(255, 238, 182, " : "rgba(210, 240, 255, ") + da.toFixed(3) + ")";
        ctx.beginPath();
        ctx.arc(bd.x + parallax.x * 0.25, bd.y + parallax.y * 0.25, bd.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // 3. Soft rising dawn mist motes
      for (var am = 0; am < ambientMotes.length; am++) {
        var mote = ambientMotes[am];
        if (!isPaused) {
          mote.x += mote.vx;
          mote.y += mote.vy;
          if (mote.y < h * 0.25) {
            mote.y = h + 8;
            mote.x = Math.random() * w;
          }
        }
        ctx.fillStyle = (mote.warm ? "rgba(255, 236, 172, " : "rgba(186, 235, 255, ") + mote.alpha.toFixed(3) + ")";
        ctx.beginPath();
        ctx.arc(mote.x, mote.y, mote.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // 4. Subtle golden thread glow connecting adjacent settled sparks once counter lands
      if (hasLanded && sparks.length > 1) {
        var threadFade = Math.min(1, (simTime - landShimmerTime) / 0.85);
        ctx.save();
        ctx.strokeStyle = "rgba(255, 236, 176, " + (0.1 * threadFade).toFixed(3) + ")";
        ctx.lineWidth = 0.75;
        ctx.beginPath();
        for (var cIdx = 0; cIdx < sparks.length; cIdx++) {
          var spC = sparks[cIdx];
          var fx = spC.tx + parallax.x * 0.65 + Math.sin(simTime * 0.8 + spC.driftPhase) * 2.2;
          var fy = spC.ty + parallax.y * 0.55 + Math.cos(simTime * 0.7 + spC.driftPhase) * 2.2;
          if (cIdx === 0) ctx.moveTo(fx, fy);
          else ctx.lineTo(fx, fy);
        }
        ctx.stroke();
        ctx.restore();
      }

      // 5. Render all N (42) Rising & Settled Dream Sparks!
      var unisonPulse = hasLanded && landShimmerTime >= 0
        ? Math.max(0, 1 - (simTime - landShimmerTime) / 0.9)
        : 0;

      for (var sIdx = 0; sIdx < sparks.length; sIdx++) {
        var sp = sparks[sIdx];
        if (simTime < sp.delay) continue;

        var localT = Math.min(1, (simTime - sp.delay) / sp.dur);
        var px, py;

        if (localT < 1) {
          // Graceful cubic-out Bezier climb from horizon to sky dome
          var e = 1 - Math.pow(1 - localT, 2.35);
          var me = 1 - e;
          px = me * me * sp.sx + 2 * me * e * sp.cx + e * e * sp.tx;
          py = me * me * sp.sy + 2 * me * e * sp.cy + e * e * sp.ty;

          if (!isPaused) {
            sp.trail.push({ x: px, y: py });
            if (sp.trail.length > 12) sp.trail.shift();
          }

          // Draw delicate luminous rising ribbon tail
          if (sp.trail.length > 1) {
            ctx.save();
            for (var tr = 1; tr < sp.trail.length; tr++) {
              var frac = tr / sp.trail.length;
              ctx.strokeStyle = "rgba(255, 240, 190, " + (frac * 0.45).toFixed(3) + ")";
              ctx.lineWidth = frac * 2.1;
              ctx.lineCap = "round";
              ctx.beginPath();
              ctx.moveTo(sp.trail[tr - 1].x, sp.trail[tr - 1].y);
              ctx.lineTo(sp.trail[tr].x, sp.trail[tr].y);
              ctx.stroke();
            }
            ctx.restore();
          }

          drawFourPointStar(px, py, sp.size * 1.15, sp.color, 0.96, sp.isCross);
        } else {
          // Settled gently floating & twinkling in the upper 42-spark canopy
          if (sp.trail.length > 0 && !isPaused) sp.trail.shift();
          px = sp.tx + parallax.x * 0.65 + Math.sin(simTime * 0.8 + sp.driftPhase) * 2.2;
          py = sp.ty + parallax.y * 0.55 + Math.cos(simTime * 0.7 + sp.driftPhase) * 2.2;
          var twinkle = 0.56 + 0.44 * Math.sin(simTime * sp.twSpeed + sp.twPhase);
          var boostSize = sp.size * (1 + unisonPulse * 0.42);
          drawFourPointStar(px, py, boostSize, sp.color, Math.min(1, twinkle + unisonPulse * 0.35), sp.isCross);
        }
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
    return Boolean(vol && Number(vol.wishTakenCount) > 0);
  }

  function mount(container, data) {
    stopScene();
    var vol = (data && data.activeVolunteer) || { wishTakenCount: 42 };
    var parsed = Number(vol.wishTakenCount);
    var count = Number.isFinite(parsed) && parsed > 0 ? parsed : 42;

    container.innerHTML =
      '<div class="wr-s2">' +
        '<canvas class="wr-s2-canvas" id="wrS2Canvas" aria-hidden="true"></canvas>' +
        '<div class="wr-s2-veil" aria-hidden="true"></div>' +

        '<div class="wr-s2-canopy-space" aria-hidden="true"></div>' +

        '<div class="wr-s2-hero">' +
          '<div class="wr-s2-eyebrow">✦ İLK KIVILCIM ✦</div>' +
          '<div class="wr-s2-num-stage" id="wrS2NumStage">' +
            '<span class="wr-s2-num-glow" aria-hidden="true"></span>' +
            '<span class="wr-s2-num-ring" aria-hidden="true"></span>' +
            '<div class="wr-s2-number" id="wrS2Number">0</div>' +
          "</div>" +
          '<div class="wr-s2-unit-pill"><span>★</span> 2026 DİLEK ALIMI</div>' +
        "</div>" +

        '<div class="wr-s2-copy">' +
          '<h2 class="wr-s2-headline">' + esc(count) + " çocuğun hayallerini <em>keşfetmesine destek oldun.</em></h2>" +
          '<p class="wr-s2-sub">Her biri bir gülümsemenin başlangıç cümlesiydi.</p>' +
          '<div class="wr-s2-tap-hint">Durdurmak için basılı tut · İleri / geri için dokun</div>' +
        "</div>" +
      "</div>";

    var canvas = container.querySelector("#wrS2Canvas");
    var numEl = container.querySelector("#wrS2Number");
    var stageEl = container.querySelector("#wrS2NumStage");

    requestAnimationFrame(function () {
      startSparksAndCounter(canvas, numEl, stageEl, count);
    });
  }

  function setPaused(paused) {
    isPaused = Boolean(paused);
  }

  global.WrappedScene2 = {
    id: "scene2",
    theme: "scene2",
    durationMs: 7000,
    shouldInclude: shouldInclude,
    mount: mount,
    unmount: stopScene,
    setPaused: setPaused
  };
})(window);
