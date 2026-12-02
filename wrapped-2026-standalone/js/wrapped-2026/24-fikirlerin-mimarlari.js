/* ==========================================================================
   @module 24-fikirlerin-mimarlari.js
   @owns   "Fikirlerin Mimarları" — Nurcan & Fatma Nur için el çizimi
           teşekkür animasyonu. Özel risograf/kuru boya illüstrasyonu üzerinde:
           • Açık fikir defterinden gökyüzüne doğru tam S-kıvrımı izleyen
             60fps canlı yıldız tozları ve minik parlayan yıldızlar
           • Fener parıltısı, kalem ucu ışıltısı, Yıldız maskot aurası
           • Kemerli atölye penceresinde parıldayan yıldızlar ve kayan dilek yıldızı
   @usage  var fm = FikirlerinMimarlariAnimasyon.mount(el, { speed: 1 });
           fm.pause(); fm.play(); fm.toggle(); fm.setSpeed(1); fm.destroy();
   ========================================================================== */
(function (global) {
  "use strict";

  var SVG_NS = "http://www.w3.org/2000/svg";
  var W = 540;
  var H = 960;

  var MAGIC_COLORS = ["#FFF7C2", "#FFD95A", "#68EFE0", "#FF9BC6", "#B7A6FF", "#FFFFFF"];

  // Exact piecewise S-curve waypoints following the illustrated rainbow swirl
  // erupting from Erhan's glowing laptop past the handset, flying VW Beetle,
  // gamepad & golden lantern up into the twilight sky!
  var SWIRL_PTS = [
    { x: 244, y: 634 },
    { x: 196, y: 534 },
    { x: 254, y: 448 },
    { x: 312, y: 392 },
    { x: 170, y: 334 },
    { x: 266, y: 268 },
    { x: 442, y: 204 },
    { x: 422, y: 92 },
    { x: 320, y: 12 }
  ];

  // Twinkling stars aligned cleanly inside the arched twilight window
  var WINDOW_STARS = [
    [146, 178, 5.0, "#FFF4B8"], [186, 122, 4.4, "#FFFFFF"], [238, 96, 5.2, "#FFE066"],
    [296, 144, 4.0, "#D8F0FF"], [144, 250, 4.4, "#FFF4B8"], [238, 198, 3.8, "#FFFFFF"],
    [354, 188, 4.4, "#FFE066"], [388, 326, 4.6, "#FFF4B8"], [312, 314, 3.8, "#FFFFFF"],
    [138, 360, 4.6, "#FFE066"], [398, 250, 4.0, "#D8F0FF"], [268, 344, 4.2, "#FFF4B8"]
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

  function sparkle(cx, cy, s, fill) {
    return '<path d="' + starPath(cx, cy, s, s * 0.24, 0, 4) + '" fill="' + fill + '"/>';
  }

  // Smooth Catmull-Rom interpolation along SWIRL_PTS for t in [0, 1]
  function sampleSwirl(t) {
    var segs = SWIRL_PTS.length - 1;
    var scaled = Math.max(0, Math.min(0.9999, t)) * segs;
    var idx = Math.floor(scaled);
    var u = scaled - idx;

    var p0 = SWIRL_PTS[Math.max(0, idx - 1)];
    var p1 = SWIRL_PTS[idx];
    var p2 = SWIRL_PTS[Math.min(segs, idx + 1)];
    var p3 = SWIRL_PTS[Math.min(segs, idx + 2)];

    var u2 = u * u;
    var u3 = u2 * u;

    var x = 0.5 * (
      (2 * p1.x) +
      (-p0.x + p2.x) * u +
      (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * u2 +
      (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * u3
    );
    var y = 0.5 * (
      (2 * p1.y) +
      (-p0.y + p2.y) * u +
      (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * u2 +
      (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * u3
    );
    return { x: x, y: y };
  }

  function buildFxSVG() {
    var twinkles = "";
    WINDOW_STARS.forEach(function (st, idx) {
      twinkles +=
        '<g class="fm-twinkle" style="--tw:' + f(2.0 + (idx % 5) * 0.42) + 's;animation-delay:-' + f(idx * 0.31) + 's">' +
          sparkle(st[0], st[1], st[2], st[3]) +
        "</g>";
    });

    // Subtle enchanted sparkles around the glowing laptop edge & little Yıldız mascot
    var accents =
      '<g class="fm-pencil-spark" transform="translate(218 648)">' +
        sparkle(0, 0, 8.2, "#FFF7BF") +
        '<circle cx="10" cy="-10" r="2.2" fill="#68EFE0" opacity="0.9"/>' +
      "</g>" +
      '<g class="fm-pencil-spark" style="animation-delay:-0.9s" transform="translate(322 652)">' +
        sparkle(0, 0, 7.6, "#FFE066") +
      "</g>" +
      '<g class="fm-star-aura" transform="translate(454 734)">' +
        sparkle(-28, -26, 6.4, "#FFF6B8") +
        sparkle(26, -18, 5.2, "#FF9BC6") +
      "</g>";

    return (
      '<svg class="fm-fx-svg" viewBox="0 0 ' + W + " " + H + '" preserveAspectRatio="xMidYMid slice" aria-hidden="true">' +
        '<defs>' +
          '<linearGradient id="fmCometGrad" x1="0" y1="0" x2="1" y2="0">' +
            '<stop offset="0" stop-color="#FFF7C2" stop-opacity="0"/>' +
            '<stop offset="0.7" stop-color="#FFE066" stop-opacity="0.75"/>' +
            '<stop offset="1" stop-color="#FFFFFF" stop-opacity="1"/>' +
          "</linearGradient>" +
        "</defs>" +
        twinkles +
        '<g class="fm-comet-layer">' +
          '<line class="fm-comet-line" x1="0" y1="0" x2="0" y2="0" stroke="url(#fmCometGrad)" stroke-width="2.6" stroke-linecap="round" opacity="0"/>' +
        "</g>" +
        '<g class="fm-motes-layer"></g>' +
        accents +
      "</svg>"
    );
  }

  function mount(container, options) {
    var opts = options || {};
    var speed = typeof opts.speed === "number" && opts.speed > 0 ? opts.speed : 1;
    var artSrc = opts.artSrc || "../assets/team-ekip-scene.jpg";

    var stage = document.createElement("div");
    stage.className = "fm-stage";
    stage.style.setProperty("--fm-speed", String(speed));
    stage.innerHTML =
      '<div class="fm-art-wrap">' +
        '<img class="fm-art-img" src="' + artSrc + '" alt="Nurcan, Fatma Nur ve Erhan masal atölyesinde bilgisayar başında animasyonları hazırlarken" draggable="false" />' +
      "</div>" +
      '<div class="fm-glow-layer" aria-hidden="true">' +
        '<div class="fm-glow-book"></div>' +
        '<div class="fm-glow-swirl"></div>' +
        '<div class="fm-glow-lantern"></div>' +
      "</div>" +
      buildFxSVG() +
      '<div class="fm-vignette" aria-hidden="true"></div>';

    container.innerHTML = "";
    container.appendChild(stage);

    var motesLayer = stage.querySelector(".fm-motes-layer");
    var cometLine  = stage.querySelector(".fm-comet-line");

    var reducedMotion = !!(global.matchMedia && global.matchMedia("(prefers-reduced-motion: reduce)").matches);
    var isPaused = reducedMotion;
    if (isPaused) stage.classList.add("is-paused");

    // 32 rising stardust motes flowing smoothly along the illustrated rainbow S-curve
    var motes = [];
    for (var i = 0; i < 32; i++) {
      var kind = i % 3; // 0 = 4-point sparkle, 1 = 5-point mini star, 2 = soft glowing dot
      var col = MAGIC_COLORS[i % MAGIC_COLORS.length];
      var el;
      var sz = kind === 2 ? (2.2 + (i % 3) * 1.1) : (4.2 + (i % 4) * 1.5);
      if (kind === 0) {
        el = document.createElementNS(SVG_NS, "path");
        el.setAttribute("d", starPath(0, 0, sz, sz * 0.25, 0, 4));
        el.setAttribute("fill", col);
      } else if (kind === 1) {
        el = document.createElementNS(SVG_NS, "path");
        el.setAttribute("d", starPath(0, 0, sz, sz * 0.44, 0, 5));
        el.setAttribute("fill", col);
      } else {
        el = document.createElementNS(SVG_NS, "circle");
        el.setAttribute("r", String(f(sz)));
        el.setAttribute("fill", col);
      }
      motesLayer.appendChild(el);
      motes.push({
        el: el,
        t: i / 32,
        rate: 0.11 + (i % 5) * 0.018,
        offsetX: (Math.random() - 0.5) * 56,
        offsetY: (Math.random() - 0.5) * 26,
        wobbleAmp: 6 + Math.random() * 14,
        wobbleFreq: 3.5 + Math.random() * 2.5,
        phase: Math.random() * Math.PI * 2,
        rot: Math.random() * 360,
        vrot: (Math.random() - 0.5) * 90
      });
    }

    // Gentle occasional shooting star across the starry studio window
    var cometTimer = 1.6;
    var cometDur = 0.85;
    var cometCycle = 5.4;

    function updateFrame(dt) {
      for (var i = 0; i < motes.length; i++) {
        var m = motes[i];
        m.t += dt * speed * m.rate;
        if (m.t >= 1) {
          m.t -= 1;
          m.offsetX = (Math.random() - 0.5) * 60;
        }
        m.rot += dt * speed * m.vrot;
        var pt = sampleSwirl(m.t);
        var spread = 0.35 + m.t * 0.95;
        var x = pt.x + m.offsetX * spread + Math.sin(m.t * Math.PI * m.wobbleFreq + m.phase) * m.wobbleAmp;
        var y = pt.y + m.offsetY * spread;
        var alpha = m.t < 0.12 ? (m.t / 0.12) : (m.t > 0.82 ? (1 - m.t) / 0.18 : 1);
        var sc = 0.5 + Math.sin(m.t * Math.PI) * 0.65;

        m.el.setAttribute("transform", "translate(" + f(x) + " " + f(y) + ") rotate(" + f(m.rot) + ") scale(" + f(sc) + ")");
        m.el.setAttribute("opacity", String(f(Math.max(0, Math.min(0.95, alpha)))));
      }

      // Shooting wish-star gliding gently across upper left window sky
      cometTimer = (cometTimer + dt * speed) % cometCycle;
      if (cometTimer < cometDur) {
        var cp = cometTimer / cometDur;
        var headX = 248 - cp * 155;
        var headY = 104 + cp * 76;
        var tailLen = 46 * Math.sin(cp * Math.PI);
        var tailX = headX + tailLen * 0.9;
        var tailY = headY - tailLen * 0.44;
        cometLine.setAttribute("x1", String(f(tailX)));
        cometLine.setAttribute("y1", String(f(tailY)));
        cometLine.setAttribute("x2", String(f(headX)));
        cometLine.setAttribute("y2", String(f(headY)));
        cometLine.setAttribute("opacity", String(f(Math.sin(cp * Math.PI) * 0.9)));
      } else {
        cometLine.setAttribute("opacity", "0");
      }
    }

    updateFrame(0);

    var rafId = null;
    var lastTime = null;
    function tick(now) {
      if (lastTime === null) lastTime = now;
      var dt = Math.min(0.05, Math.max(0, (now - lastTime) / 1000));
      lastTime = now;
      if (!isPaused) updateFrame(dt);
      rafId = global.requestAnimationFrame(tick);
    }
    rafId = global.requestAnimationFrame(tick);

    return {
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
      toggle: function () {
        return isPaused ? this.play() : this.pause();
      },
      setSpeed: function (v) {
        if (typeof v === "number" && v > 0) {
          speed = v;
          stage.style.setProperty("--fm-speed", String(v));
        }
      },
      destroy: function () {
        if (rafId !== null) global.cancelAnimationFrame(rafId);
        container.innerHTML = "";
      }
    };
  }

  global.FikirlerinMimarlariAnimasyon = { mount: mount };
})(window);
