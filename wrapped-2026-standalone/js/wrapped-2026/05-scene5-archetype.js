/* ==========================================================================
   @module 05-scene5-archetype.js
   @owns   Scene 5 ("2026 Gönüllü Arketipin" — Altın Nişan / Tören Madalyonu)
           Data-driven 4-Archetype Resolver (shared with Scene 7 Story Card)
           + Sculpted Metallic Gold Crest Seal SVG + 60fps Gala Light Rays
           & Champagne Stardust Burst Canvas.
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

  function resolveArchetype(data) {
    var vol = (data && data.activeVolunteer) || {};
    var hTaken = (data && data.hoursPerTaken) || 1;
    var hFul = (data && data.hoursPerFulfilled) || 5;
    var taken = Math.max(0, Number(vol.wishTakenCount) || 0);
    var ful = Math.max(0, Number(vol.wishFulfilledCount) || 0);
    var totalHours = taken * hTaken + ful * hFul;

    if (totalHours >= 100) {
      return {
        key: "guardian",
        title: "Yıldız Muhafızı",
        eyebrow: "2026 GÖNÜLLÜ UNVANIN",
        manifesto: "2026'nın gökyüzünde en uzun süre parlayan ışıklarından biri sendin.",
        sub: "Hem dileklerin kapısını araladın hem de çocukların en büyük hayallerine kol kanat gerdin.",
        traits: ["Öncü Işık", "Sarsılmaz Umut", "İlham Kaynağı"]
      };
    }

    if (ful >= 3 && taken >= 15) {
      return {
        key: "bearer",
        title: "Işık Taşıyıcısı",
        eyebrow: "2026 GÖNÜLLÜ UNVANIN",
        manifesto: "Hem hayalleri ilk duyan kulak, hem onları göğe uçuran el oldun.",
        sub: "Bir çocuğun kalbindeki kıvılcımı dinleyip onu gerçeğe taşıyan en sıcak yol arkadaşıydın.",
        traits: ["Dinleyici", "Yol Arkadaşı", "Işık Taşıyan"]
      };
    }

    if (ful >= 2 && ful * hFul >= taken * hTaken) {
      return {
        key: "architect",
        title: "Mucize Mimarı",
        eyebrow: "2026 GÖNÜLLÜ UNVANIN",
        manifesto: "Hayalleri sabırla ve özenle gerçeğe dönüştürdün.",
        sub: "İmkansız görünen dileklerin adım adım gülümsemeye dönüşmesinde senin emeğin var.",
        traits: ["Özenli", "Sabırlı", "Hayal Kurucu"]
      };
    }

    return {
      key: "explorer",
      title: "Hayal Kaşifi",
      eyebrow: "2026 GÖNÜLLÜ UNVANIN",
      manifesto: "En sessiz hayalleri bile dinleyip ilk kıvılcımı yakan pusulaydın.",
      sub: "Çocukların dünyasına kulak verip her dilek yolculuğunun en sihirli ilk adımını attın.",
      traits: ["Meraklı", "Şefkatli", "İlk Kıvılcım"]
    };
  }

  // Sculpted 10-Facet 3D Jewelry Gold Star + Diagonal Stardust Comet Streaks (cohesive with Scene 1 & Scene 7!)
  function buildInnerEmblemSvg(key) {
    var backOrnament = key === "explorer"
      ? '<polygon points="0,-52 7,-7 52,0 7,7 0,52 -7,7 -52,0 -7,-7" fill="url(#wrS5Gold)" opacity="0.34"/>'
      : '<path d="M -46,28 Q -20,12 -2,-12 L 10,-2 Q -14,18 -46,28 Z" fill="url(#wrS5Gold)" opacity="0.52"/>' +
        '<path d="M -38,10 Q -18,-2 -3,-19 L 4,-12 Q -14,3 -38,10 Z" fill="#bfe9ff" opacity="0.38"/>';

    var crown = key === "guardian"
      ? '<path d="M -13,-37 L -16,-48 L -6,-42 L 0,-51 L 6,-42 L 16,-48 L 13,-37 Z" fill="url(#wrS5Gold)" stroke="#fff8d6" stroke-width="0.9"/>'
      : "";

    var sy = key === "guardian" ? 2 : -4;
    var sx = key === "explorer" ? 0 : 3;

    // 10-facet sculpted 3D star polygons centered at (sx, sy), radius ~38
    return (
      '<g transform="translate(100 100)">' +
        backOrnament +
        '<g transform="translate(' + sx + " " + sy + ')">' +
          '<polygon points="0,-38 9.4,-12.9 36.1,-11.7 15.2,4.9 22.3,30.7 0,16 -22.3,30.7 -15.2,4.9 -36.1,-11.7 -9.4,-12.9" fill="url(#wrS5Gold)" stroke="#fff8d6" stroke-width="1.2" stroke-linejoin="round"/>' +
          '<polygon points="0,0 0,-38 9.4,-12.9" fill="#fffbe2"/>' +
          '<polygon points="0,0 9.4,-12.9 36.1,-11.7" fill="#d69418"/>' +
          '<polygon points="0,0 36.1,-11.7 15.2,4.9" fill="#ffe796"/>' +
          '<polygon points="0,0 15.2,4.9 22.3,30.7" fill="#a86708"/>' +
          '<polygon points="0,0 22.3,30.7 0,16" fill="#f5c242"/>' +
          '<polygon points="0,0 0,16 -22.3,30.7" fill="#8a4f04"/>' +
          '<polygon points="0,0 -22.3,30.7 -15.2,4.9" fill="#e8ae28"/>' +
          '<polygon points="0,0 -15.2,4.9 -36.1,-11.7" fill="#b8740c"/>' +
          '<polygon points="0,0 -36.1,-11.7 -9.4,-12.9" fill="#fff3be"/>' +
          '<polygon points="0,0 -9.4,-12.9 0,-38" fill="#e2a628"/>' +
          '<polygon points="0,-6 1.6,-1.6 6,0 1.6,1.6 0,6 -1.6,1.6 -6,0 -1.6,-1.6" fill="#fffef6"/>' +
          crown +
        "</g>" +
        '<polygon points="-33,-24 -31.8,-20.5 -28.5,-19.3 -31.8,-18.1 -33,-14.6 -34.2,-18.1 -37.5,-19.3 -34.2,-20.5" fill="#fffbe0"/>' +
        '<polygon points="36,18 37,20.8 39.8,21.8 37,22.8 36,25.6 35,22.8 32.2,21.8 35,20.8" fill="#ffe494"/>' +
      "</g>"
    );
  }

  function buildMedallionSvg(key, year) {
    return (
      '<svg class="wr-s5-seal-svg" viewBox="0 0 200 200" aria-hidden="true">' +
        "<defs>" +
          '<linearGradient id="wrS5Gold" x1="0%" y1="0%" x2="100%" y2="100%">' +
            '<stop offset="0%" stop-color="#fffbe0"/>' +
            '<stop offset="46%" stop-color="#f5c94e"/>' +
            '<stop offset="100%" stop-color="#bd7c0c"/>' +
          "</linearGradient>" +
          '<linearGradient id="wrS5GoldDeep" x1="0%" y1="0%" x2="100%" y2="100%">' +
            '<stop offset="0%" stop-color="#e8ae28"/>' +
            '<stop offset="100%" stop-color="#7c4804"/>' +
          "</linearGradient>" +
          '<radialGradient id="wrS5Enamel" cx="50%" cy="38%" r="60%">' +
            '<stop offset="0%" stop-color="#193d8c"/>' +
            '<stop offset="68%" stop-color="#0b1f54"/>' +
            '<stop offset="100%" stop-color="#050e2b"/>' +
          "</radialGradient>" +
        "</defs>" +
        // Outer metallic gold ceremonial ring
        '<circle cx="100" cy="100" r="92" fill="url(#wrS5Gold)" opacity="0.96"/>' +
        '<circle cx="100" cy="100" r="85" fill="#09183f"/>' +
        '<circle cx="100" cy="100" r="81" fill="none" stroke="url(#wrS5Gold)" stroke-width="1.6" stroke-dasharray="2.5 5.5" opacity="0.85"/>' +
        // Deep royal sapphire enamel face
        '<circle cx="100" cy="100" r="72" fill="url(#wrS5Enamel)" stroke="url(#wrS5Gold)" stroke-width="2.4"/>' +
        '<circle cx="100" cy="100" r="65" fill="none" stroke="rgba(255,244,198,0.28)" stroke-width="0.9"/>' +
        // Archetype bespoke sculpted gold emblem
        buildInnerEmblemSvg(key) +
        // Subtle tiny year engraving along bottom rim
        '<text x="100" y="158" text-anchor="middle" fill="#ffe9a6" font-family="Plus Jakarta Sans, sans-serif" font-size="9.5" font-weight="800" letter-spacing="3.5" opacity="0.9">' + esc(year) + "</text>" +
      "</svg>"
    );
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

  function startCeremonyCanvas(canvas, sealEl) {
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

    var cx = w * 0.5;
    var cy = h * 0.33;
    if (sealEl) {
      var sr = sealEl.getBoundingClientRect();
      if (sr.width > 0 && sr.height > 0) {
        cx = (sr.left - rect.left) + sr.width * 0.5;
        cy = (sr.top - rect.top) + sr.height * 0.5;
      }
    }

    var parallax = { x: 0, y: 0, tx: 0, ty: 0 };
    var onMove = function (e) {
      var r = canvas.getBoundingClientRect();
      var nx = ((e.clientX - r.left) / r.width - 0.5) * 2;
      var ny = ((e.clientY - r.top) / r.height - 0.5) * 2;
      parallax.tx = Math.max(-1, Math.min(1, nx)) * 10;
      parallax.ty = Math.max(-1, Math.min(1, ny)) * 7;
      if (sealEl) {
        sealEl.style.transform = "translate3d(" + (parallax.tx * 0.8).toFixed(1) + "px," + (parallax.ty * 0.7).toFixed(1) + "px,0)";
      }
    };
    global.addEventListener("pointermove", onMove, { passive: true });
    cleanupListeners.push(function () {
      global.removeEventListener("pointermove", onMove);
    });

    // Distant royal sky stars
    var bgStars = [];
    for (var i = 0; i < 64; i++) {
      bgStars.push({
        x: Math.random() * w,
        y: Math.random() * h,
        r: 0.45 + Math.random() * 1.2,
        phase: Math.random() * Math.PI * 2,
        speed: 1.0 + Math.random() * 2.0,
        warm: Math.random() > 0.3
      });
    }

    // Ceremonial gold pixie dust burst when the seal stamps in (~0.45s)
    var burstParticles = [];
    var burstFired = reducedMotion;
    var shockwave = null;
    var palette = ["#fffbe0", "#ffe388", "#f3c143", "#dceeff"];

    function fireStampBurst() {
      shockwave = { r: 62, alpha: 0.82 };
      for (var k = 0; k < 58; k++) {
        var ang = (Math.PI * 2 * k) / 58 + (Math.random() - 0.5) * 0.24;
        var spd = 1.4 + Math.random() * 4.4;
        burstParticles.push({
          x: cx + Math.cos(ang) * 48,
          y: cy + Math.sin(ang) * 48,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 0.25,
          size: 1.4 + Math.random() * 3.4,
          life: 1.3 + Math.random() * 1.4,
          maxLife: 2.5,
          color: palette[k % palette.length],
          tw: Math.random() * Math.PI * 2,
          isCross: k % 2 === 0
        });
      }
    }

    var simTime = reducedMotion ? 2.5 : 0;
    var lastTs = performance.now();

    function drawSpark(x, y, r, color, alpha, isCross) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
      ctx.fillStyle = color;
      ctx.shadowColor = color;
      ctx.shadowBlur = r * 2.5;
      if (isCross) {
        ctx.beginPath();
        var ir = r * 0.25;
        for (var j = 0; j < 8; j++) {
          var a = (j * Math.PI) / 4;
          var rad = j % 2 === 0 ? r : ir;
          var px = x + Math.cos(a) * rad;
          var py = y + Math.sin(a) * rad;
          if (j === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.arc(x, y, r * 0.45, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    function frame(now) {
      var dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;
      if (!isPaused) simTime += dt;

      parallax.x += (parallax.tx - parallax.x) * 0.055;
      parallax.y += (parallax.ty - parallax.y) * 0.055;

      if (!burstFired && simTime >= 0.44) {
        burstFired = true;
        fireStampBurst();
      }

      ctx.clearRect(0, 0, w, h);

      // 1. Slow Rotating Champagne Gala Sunburst Rays behind the Seal
      var rayFade = Math.min(1, simTime / 0.9);
      ctx.save();
      ctx.translate(cx + parallax.x * 0.4, cy + parallax.y * 0.4);
      ctx.rotate(simTime * 0.065);
      var rayCount = 14;
      for (var r = 0; r < rayCount; r++) {
        var a0 = (r / rayCount) * Math.PI * 2;
        var spread = 0.09;
        var rayLen = w * 0.78;
        var grad = ctx.createRadialGradient(0, 0, 28, 0, 0, rayLen);
        grad.addColorStop(0, "rgba(255, 232, 152, " + (0.14 * rayFade).toFixed(3) + ")");
        grad.addColorStop(0.55, "rgba(240, 195, 75, " + (0.045 * rayFade).toFixed(3) + ")");
        grad.addColorStop(1, "rgba(240, 195, 75, 0)");
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.arc(0, 0, rayLen, a0 - spread, a0 + spread);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();

      // 2. Twinkling Royal Sky Stars
      for (var s = 0; s < bgStars.length; s++) {
        var bs = bgStars[s];
        var sa = 0.14 + 0.46 * (0.5 + 0.5 * Math.sin(simTime * bs.speed + bs.phase));
        ctx.fillStyle = (bs.warm ? "rgba(255, 236, 174, " : "rgba(202, 228, 255, ") + sa.toFixed(3) + ")";
        ctx.beginPath();
        ctx.arc(bs.x + parallax.x * 0.22, bs.y + parallax.y * 0.22, bs.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // 3. Expanding Ceremonial Gold Shockwave Ring
      if (shockwave) {
        if (!isPaused) {
          shockwave.r += 3.1;
          shockwave.alpha *= 0.935;
        }
        if (shockwave.alpha <= 0.01) {
          shockwave = null;
        } else {
          ctx.save();
          ctx.strokeStyle = "rgba(255, 232, 154, " + shockwave.alpha.toFixed(3) + ")";
          ctx.lineWidth = 2.0;
          ctx.shadowColor = "#ffd966";
          ctx.shadowBlur = 12;
          ctx.beginPath();
          ctx.arc(cx, cy, shockwave.r, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
      }

      // 4. Ongoing gentle floating gold dust after stamp
      if (burstFired && !reducedMotion && !isPaused && Math.random() < 0.24 && burstParticles.length < 44) {
        burstParticles.push({
          x: w * (0.12 + Math.random() * 0.76),
          y: h * (0.52 + Math.random() * 0.42),
          vx: (Math.random() - 0.5) * 0.26,
          vy: -0.32 - Math.random() * 0.45,
          size: 1.2 + Math.random() * 2.2,
          life: 1.8,
          maxLife: 1.8,
          color: palette[Math.floor(Math.random() * palette.length)],
          tw: Math.random() * Math.PI * 2,
          isCross: Math.random() > 0.45
        });
      }

      // 5. Render Burst & Ambient Champagne Pixie Dust
      for (var p = burstParticles.length - 1; p >= 0; p--) {
        var pt = burstParticles[p];
        if (!isPaused) {
          pt.x += pt.vx;
          pt.y += pt.vy;
          pt.vx *= 0.972;
          pt.vy *= 0.976;
          pt.life -= dt;
        }
        if (pt.life <= 0) {
          burstParticles.splice(p, 1);
          continue;
        }
        var ratio = Math.min(1, pt.life / pt.maxLife);
        var twAlpha = ratio * (0.54 + 0.46 * Math.sin(simTime * 7.5 + pt.tw));
        drawSpark(pt.x, pt.y, pt.size, pt.color, twAlpha, pt.isCross);
      }

      if (!reducedMotion) {
        rafId = requestAnimationFrame(frame);
      }
    }

    rafId = requestAnimationFrame(frame);
  }

  function mount(container, data) {
    stopScene();
    var year = (data && data.year) || 2026;
    var arch = resolveArchetype(data);

    var traitsHtml = arch.traits
      .map(function (t) { return '<span class="wr-s5-trait">' + esc(t) + "</span>"; })
      .join("");

    container.innerHTML =
      '<div class="wr-s5">' +
        '<canvas class="wr-s5-canvas" id="wrS5Canvas" aria-hidden="true"></canvas>' +
        '<div class="wr-s5-frame" aria-hidden="true"></div>' +

        '<div class="wr-s5-medallion-stage">' +
          '<div class="wr-s5-seal-wrap" id="wrS5SealWrap">' +
            '<span class="wr-s5-seal-halo" aria-hidden="true"></span>' +
            '<span class="wr-s5-orbit" aria-hidden="true"></span>' +
            buildMedallionSvg(arch.key, year) +
          "</div>" +
        "</div>" +

        '<div class="wr-s5-copy">' +
          '<div class="wr-s5-eyebrow">✦ ' + esc(arch.eyebrow) + " ✦</div>" +
          '<h2 class="wr-s5-title">' + esc(arch.title) + "</h2>" +
          '<div class="wr-s5-traits">' + traitsHtml + "</div>" +
          '<p class="wr-s5-manifesto">“' + esc(arch.manifesto) + '”</p>' +
          '<p class="wr-s5-sub">' + esc(arch.sub) + "</p>" +
        "</div>" +
      "</div>";

    var canvas = container.querySelector("#wrS5Canvas");
    var sealWrap = container.querySelector("#wrS5SealWrap");
    requestAnimationFrame(function () {
      startCeremonyCanvas(canvas, sealWrap);
    });
  }

  function setPaused(paused) {
    isPaused = Boolean(paused);
  }

  global.WrappedArchetype = {
    resolve: resolveArchetype
  };

  function shouldInclude(data) {
    if (data && data.viewerMode === "community") return false;
    return true;
  }

  global.WrappedScene5 = {
    id: "scene5",
    theme: "scene5",
    durationMs: 7800,
    shouldInclude: shouldInclude,
    mount: mount,
    unmount: stopScene,
    setPaused: setPaused
  };
})(window);
