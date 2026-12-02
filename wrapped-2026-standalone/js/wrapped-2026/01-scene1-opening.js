/* ==========================================================================
   @module 01-scene1-opening.js
   @owns   Scene 1 ("Açılış Perdesi") — 60fps Disney Shooting Golden Comet,
           130+ Physics Pixie-Dust Particles, Multi-Layer Midnight Sky &
           Golden Shockwave Launch Trigger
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

  function stopAnimation() {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    cleanupListeners.forEach(function (fn) { fn(); });
    cleanupListeners = [];
    isPaused = false;
  }

  function startOpeningCanvas(canvas, crestEl, triggerBurstRef) {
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

    // Subtle pointer parallax offset
    var parallax = { x: 0, y: 0, tx: 0, ty: 0 };
    var onMove = function (e) {
      var r = canvas.getBoundingClientRect();
      var nx = ((e.clientX - r.left) / r.width - 0.5) * 2;
      var ny = ((e.clientY - r.top) / r.height - 0.5) * 2;
      parallax.tx = Math.max(-1, Math.min(1, nx)) * 10;
      parallax.ty = Math.max(-1, Math.min(1, ny)) * 8;
    };
    global.addEventListener("pointermove", onMove, { passive: true });
    cleanupListeners.push(function () {
      global.removeEventListener("pointermove", onMove);
    });

    // Multi-depth distant night sky stars (crisp pinpoints + soft dreamy bokeh)
    var bgStars = [];
    for (var i = 0; i < 95; i++) {
      var isBokeh = i < 16;
      bgStars.push({
        x: Math.random() * w,
        y: Math.random() * h,
        r: isBokeh ? (1.8 + Math.random() * 2.5) : (0.45 + Math.random() * 1.15),
        depth: isBokeh ? 0.85 : (0.25 + Math.random() * 0.55),
        isBokeh: isBokeh,
        warm: Math.random() > 0.62,
        phase: Math.random() * Math.PI * 2,
        speed: 1.0 + Math.random() * 2.3
      });
    }

    var pixieColors = ["#fff9df", "#ffe58f", "#f2c144", "#8fdcff", "#ffffff"];
    var particles = [];
    var cometTrail = [];
    var shockwaves = [];
    var cometLanded = reducedMotion;
    var simTime = 0;
    var lastTs = performance.now();

    // Sweeping Disney-arch Shooting Comet path: upper-left -> over 2026 -> exact star center
    var starCenterX = w * 0.5;
    var starCenterY = h * 0.41;
    if (crestEl) {
      var cr = crestEl.getBoundingClientRect();
      if (cr.width > 0 && cr.height > 0) {
        starCenterX = (cr.left - rect.left) + cr.width * 0.5;
        starCenterY = (cr.top - rect.top) + cr.height * 0.5;
      }
    }
    var p0 = { x: -24, y: h * 0.22 };
    var p1 = { x: w * 0.44, y: h * 0.04 };
    var p2 = { x: starCenterX, y: starCenterY };

    function spawnPixie(x, y, vx, vy, size, life, isCross) {
      particles.push({
        x: x,
        y: y,
        vx: vx,
        vy: vy,
        size: size,
        life: life,
        maxLife: life,
        color: pixieColors[Math.floor(Math.random() * pixieColors.length)],
        tw: Math.random() * Math.PI * 2,
        isCross: isCross !== undefined ? isCross : Math.random() > 0.36
      });
    }

    // Hook external CTA burst trigger so clicking "Yolculuğu Başlat" explodes golden stardust!
    triggerBurstRef.fire = function () {
      shockwaves.push({ x: starCenterX, y: starCenterY, r: 16, alpha: 0.95, speed: 6.5, width: 3 });
      for (var k = 0; k < 70; k++) {
        var ang = (Math.PI * 2 * k) / 70 + (Math.random() - 0.5) * 0.2;
        var spd = 2.2 + Math.random() * 7.2;
        spawnPixie(
          starCenterX,
          starCenterY,
          Math.cos(ang) * spd,
          Math.sin(ang) * spd,
          2.0 + Math.random() * 4.5,
          1.1 + Math.random() * 0.9,
          true
        );
      }
    };

    function drawFourPointStar(cx, cy, r, color, alpha, isCross) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
      ctx.fillStyle = color;
      ctx.shadowColor = color;
      ctx.shadowBlur = r * 2.5;
      if (isCross) {
        ctx.beginPath();
        var ir = r * 0.24;
        for (var j = 0; j < 8; j++) {
          var a = (j * Math.PI) / 4;
          var rad = j % 2 === 0 ? r : ir;
          var px = cx + Math.cos(a) * rad;
          var py = cy + Math.sin(a) * rad;
          if (j === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.arc(cx, cy, r * 0.44, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    function frame(now) {
      var dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;
      if (!isPaused) {
        simTime += dt;
      }
      var elapsed = simTime;
      parallax.x += (parallax.tx - parallax.x) * 0.06;
      parallax.y += (parallax.ty - parallax.y) * 0.06;

      ctx.clearRect(0, 0, w, h);

      // 1. Soft Celestial Nebula Veil
      var neb = ctx.createRadialGradient(
        starCenterX + parallax.x * 0.6,
        starCenterY + parallax.y * 0.6,
        14,
        starCenterX,
        starCenterY,
        w * 0.72
      );
      neb.addColorStop(0, "rgba(0, 169, 224, 0.22)");
      neb.addColorStop(0.42, "rgba(0, 74, 173, 0.12)");
      neb.addColorStop(1, "rgba(0, 10, 34, 0)");
      ctx.fillStyle = neb;
      ctx.fillRect(0, 0, w, h);

      // 2. Multi-depth twinkling background stars
      for (var s = 0; s < bgStars.length; s++) {
        var bs = bgStars[s];
        var sx = bs.x + parallax.x * bs.depth;
        var sy = bs.y + parallax.y * bs.depth;
        var alpha = (bs.isBokeh ? 0.08 : 0.18) + (bs.isBokeh ? 0.12 : 0.56) * (0.5 + 0.5 * Math.sin(elapsed * bs.speed + bs.phase));
        ctx.fillStyle = (bs.warm ? "rgba(255, 236, 174, " : "rgba(202, 234, 255, ") + alpha.toFixed(3) + ")";
        ctx.beginPath();
        ctx.arc(sx, sy, bs.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // 3. Dramatic Shooting Golden Comet (0.18s -> 0.88s) — Fikir 2 Signature!
      var cStart = 0.18;
      var cDur = 0.68;
      if (!cometLanded && elapsed >= cStart) {
        var t = Math.min(1, (elapsed - cStart) / cDur);
        var ease = 1 - Math.pow(1 - t, 2.4);
        var mt = 1 - ease;
        var cx = mt * mt * p0.x + 2 * mt * ease * p1.x + ease * ease * p2.x;
        var cy = mt * mt * p0.y + 2 * mt * ease * p1.y + ease * ease * p2.y;
        cometTrail.push({ x: cx, y: cy });
        if (cometTrail.length > 34) cometTrail.shift();

        // Shed lush shimmering golden pixie dust along the entire arc
        for (var m = 0; m < 4; m++) {
          spawnPixie(
            cx + (Math.random() - 0.5) * 14,
            cy + (Math.random() - 0.5) * 14,
            (Math.random() - 0.5) * 1.35,
            0.35 + Math.random() * 1.15,
            1.6 + Math.random() * 3.8,
            1.2 + Math.random() * 1.5
          );
        }

        // Draw luminous tapered golden-ivory comet ribbon
        if (cometTrail.length > 1) {
          ctx.save();
          ctx.shadowColor = "#ffd966";
          ctx.shadowBlur = 16;
          for (var tr = 1; tr < cometTrail.length; tr++) {
            var frac = tr / cometTrail.length;
            ctx.strokeStyle = "rgba(255, 236, 168, " + (frac * 0.92).toFixed(3) + ")";
            ctx.lineWidth = frac * 6.0;
            ctx.lineCap = "round";
            ctx.beginPath();
            ctx.moveTo(cometTrail[tr - 1].x, cometTrail[tr - 1].y);
            ctx.lineTo(cometTrail[tr].x, cometTrail[tr].y);
            ctx.stroke();
          }
          ctx.restore();
        }
        drawFourPointStar(cx, cy, 13, "#fffce6", 1, true);

        // Starburst ignition when comet lands into the 3D Golden Star Crest!
        if (t >= 1) {
          cometLanded = true;
          shockwaves.push({ x: starCenterX, y: starCenterY, r: 14, alpha: 0.92, speed: 3.4, width: 2.2 });
          shockwaves.push({ x: starCenterX, y: starCenterY, r: 6, alpha: 0.65, speed: 2.1, width: 1.2 });
          for (var b = 0; b < 84; b++) {
            var ang = (Math.PI * 2 * b) / 84 + (Math.random() - 0.5) * 0.25;
            var spd = 1.0 + Math.random() * 5.0;
            spawnPixie(
              starCenterX,
              starCenterY,
              Math.cos(ang) * spd,
              Math.sin(ang) * spd - 0.4,
              1.6 + Math.random() * 4.4,
              1.5 + Math.random() * 2.1
            );
          }
        }
      }

      // 4. Ongoing gentle rising golden pixie dust after arrival (keeps midnight sky alive!)
      if (cometLanded && !reducedMotion && Math.random() < 0.36 && particles.length < 72) {
        spawnPixie(
          w * (0.14 + Math.random() * 0.72),
          h * (0.58 + Math.random() * 0.38),
          (Math.random() - 0.5) * 0.32,
          -0.35 - Math.random() * 0.55,
          1.3 + Math.random() * 2.5,
          1.8 + Math.random() * 1.4
        );
      }

      // 5. Expanding Golden Shockwave Rings
      for (var rIdx = shockwaves.length - 1; rIdx >= 0; rIdx--) {
        var sw = shockwaves[rIdx];
        if (!isPaused) {
          sw.r += sw.speed;
          sw.alpha *= 0.935;
        }
        if (sw.alpha <= 0.01) {
          shockwaves.splice(rIdx, 1);
          continue;
        }
        ctx.save();
        ctx.strokeStyle = "rgba(255, 228, 142, " + sw.alpha.toFixed(3) + ")";
        ctx.lineWidth = sw.width;
        ctx.shadowColor = "#ffd966";
        ctx.shadowBlur = 14;
        ctx.beginPath();
        ctx.arc(sw.x, sw.y, sw.r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // 6. Update & Render All Pixie-Dust Particles
      for (var pIdx = particles.length - 1; pIdx >= 0; pIdx--) {
        var pt = particles[pIdx];
        if (!isPaused) {
          pt.x += pt.vx;
          pt.y += pt.vy;
          pt.vx *= 0.974;
          pt.vy = pt.vy * 0.974 + (pt.vy > -0.15 ? 0.012 : 0);
          pt.life -= 0.015;
        }
        if (pt.life <= 0) {
          particles.splice(pIdx, 1);
          continue;
        }
        var ratio = pt.life / pt.maxLife;
        var twAlpha = ratio * (0.52 + 0.48 * Math.sin(elapsed * 8.5 + pt.tw));
        drawFourPointStar(pt.x, pt.y, pt.size, pt.color, twAlpha, pt.isCross);
      }

      if (!reducedMotion) {
        rafId = requestAnimationFrame(frame);
      }
    }

    rafId = requestAnimationFrame(frame);
  }

  function mount(container, data, onNext) {
    stopAnimation();
    var vol = (data && data.activeVolunteer) || { firstName: "Ayşe" };
    var year = (data && data.year) || 2026;
    var isCommunityOnly = Boolean(data && data.viewerMode === "community");
    var headlineHtml = isCommunityOnly
      ? "<em>" + esc(vol.firstName) + "</em>, " + esc(year) + "'da ailemizin bir parçasıydın"
      : "<em>" + esc(vol.firstName) + "</em>, " + esc(year) + " gökyüzünde bazı izler bıraktın";
    var subText = isCommunityOnly
      ? "Gelin, hep birlikte çocukların hayallerine kattığımız " + year + " ışığına bakalım."
      : "Hazırsan, bir yıl boyunca çocukların hayallerine kattığın ışığa birlikte bakalım.";
    var hintText = isCommunityOnly
      ? "Make-A-Wish Türkiye 2026 topluluk özeti"
      : "7 sahnelik kişisel 2026 hikayen";

    container.innerHTML =
      '<div class="wr-s1">' +
        '<canvas class="wr-s1-canvas" id="wrS1Canvas" aria-hidden="true"></canvas>' +
        '<div class="wr-s1-vignette" aria-hidden="true"></div>' +
        '<div class="wr-s1-watermark" aria-hidden="true">' + esc(year) + "</div>" +

        '<div class="wr-s1-celestial">' +
          '<div class="wr-s1-crest" id="wrS1Crest" aria-hidden="true">' +
            '<span class="wr-s1-corona"></span>' +
            '<span class="wr-s1-ring wr-s1-ring--outer"></span>' +
            '<span class="wr-s1-ring wr-s1-ring--mid"></span>' +
            '<span class="wr-s1-ring wr-s1-ring--inner"></span>' +
            '<svg class="wr-s1-star-svg" viewBox="0 0 100 100">' +
              '<defs>' +
                '<linearGradient id="wrS1GoldA" x1="0%" y1="0%" x2="100%" y2="100%">' +
                  '<stop offset="0%" stop-color="#fff9db"/>' +
                  '<stop offset="48%" stop-color="#f6cc52"/>' +
                  '<stop offset="100%" stop-color="#c4830b"/>' +
                "</linearGradient>" +
                '<linearGradient id="wrS1GoldB" x1="0%" y1="0%" x2="100%" y2="100%">' +
                  '<stop offset="0%" stop-color="#eab42c"/>' +
                  '<stop offset="100%" stop-color="#875304"/>' +
                "</linearGradient>" +
              "</defs>" +
              '<polygon points="50,5 63.5,33.5 95,38 72,59.5 77.5,91 50,76 22.5,91 28,59.5 5,38 36.5,33.5" fill="url(#wrS1GoldA)" stroke="#fff4c4" stroke-width="1.4" stroke-linejoin="round"/>' +
              '<polygon points="50,5 50,52 63.5,33.5" fill="#fff8d6" opacity="0.78"/>' +
              '<polygon points="95,38 50,52 72,59.5" fill="url(#wrS1GoldB)" opacity="0.62"/>' +
              '<polygon points="77.5,91 50,52 50,76" fill="url(#wrS1GoldB)" opacity="0.74"/>' +
              '<polygon points="22.5,91 50,52 28,59.5" fill="#f7cb4f" opacity="0.48"/>' +
              '<polygon points="5,38 50,52 36.5,33.5" fill="#fff4c4" opacity="0.66"/>' +
              '<circle cx="50" cy="52" r="5.5" fill="#fffdf2" opacity="0.92"/>' +
            "</svg>" +
          "</div>" +
        "</div>" +

        '<div class="wr-s1-copy">' +
          '<div class="wr-s1-eyebrow">✦ ' + esc(year) + " GÖNÜLLÜ ÖZETİN ✦</div>" +
          '<h1 class="wr-s1-headline">' + headlineHtml + "</h1>" +
          '<p class="wr-s1-sub">' + esc(subText) + "</p>" +
          '<div class="wr-s1-cta-wrap">' +
            '<button type="button" class="wr-s1-cta" id="wrS1StartBtn">' +
              '<span>✦</span> <span>Yolculuğu Başlat</span> <i class="ph-bold ph-arrow-right"></i>' +
            "</button>" +
            '<span class="wr-s1-hint">' + esc(hintText) + "</span>" +
          "</div>" +
        "</div>" +

        '<div class="wr-s1-next-toast" id="wrS1NextToast">✦ Sahne 1 hazır! Beğendiysen şimdi Sahne 2 (Dilek Alımı) tasarımına geçelim.</div>' +
      "</div>";

    var triggerBurstRef = { fire: function () {} };
    var canvas = container.querySelector("#wrS1Canvas");
    var crest = container.querySelector("#wrS1Crest");
    requestAnimationFrame(function () {
      startOpeningCanvas(canvas, crest, triggerBurstRef);
    });

    // Subtle crest parallax on desktop mouse move
    if (crest) {
      var onCrestMove = function (e) {
        var rect = container.getBoundingClientRect();
        var dx = ((e.clientX - rect.left) / rect.width - 0.5) * 14;
        var dy = ((e.clientY - rect.top) / rect.height - 0.5) * 10;
        crest.style.transform = "translate3d(" + dx.toFixed(1) + "px, " + dy.toFixed(1) + "px, 0)";
      };
      global.addEventListener("pointermove", onCrestMove, { passive: true });
      cleanupListeners.push(function () {
        global.removeEventListener("pointermove", onCrestMove);
      });
    }

    var startBtn = container.querySelector("#wrS1StartBtn");
    if (startBtn) {
      startBtn.addEventListener("click", function () {
        triggerBurstRef.fire();
        var flash = document.getElementById("wrTransitionFlash");
        if (flash) {
          flash.classList.add("is-burst");
          setTimeout(function () { flash.classList.remove("is-burst"); }, 520);
        }
        if (typeof onNext === "function") {
          setTimeout(function () { onNext(); }, 340);
        }
      });
    }
  }

  function setPaused(paused) {
    isPaused = Boolean(paused);
  }

  global.WrappedScene1 = {
    id: "scene1",
    theme: "scene1",
    durationMs: 7500,
    mount: mount,
    unmount: stopAnimation,
    setPaused: setPaused
  };
})(window);
