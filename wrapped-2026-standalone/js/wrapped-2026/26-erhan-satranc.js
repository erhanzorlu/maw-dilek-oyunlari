/* ==========================================================================
   @module 26-erhan-satranc.js
   @owns   "Küçük Erhan & Yıldız Satranç Oynuyor" — Erhan Zorlu (#1042)
           kişisel 9:16 sürpriz sahnesi.
           • Satranç tahtasından yükselip duvardaki yıldızlı pencereye doğru
             süzülen 60fps sıcak altın & pastel yıldız tozları
           • Düşünen kırmızı fularlı Yıldız'ın üstünde minik oyun kıvılcımı
           • Sağ üstteki gece penceresinde parıldayan yıldızlar ve kayan yıldız
   @usage  var es = ErhanSatrancAnimasyon.mount(el, { speed: 1 });
   ========================================================================== */
(function (global) {
  "use strict";

  var SVG_NS = "http://www.w3.org/2000/svg";
  var W = 540;
  var H = 960;

  var MAGIC_COLS = ["#FFF6C4", "#FFE066", "#FF9BC6", "#7CEEE0", "#C3B2FF", "#FFFFFF"];

  // Exact rising golden dust stream waypoints from the glowing chessboard up past the sofa & wallpaper
  var STREAM_PTS = [
    { x: 184, y: 668 },
    { x: 146, y: 586 },
    { x: 250, y: 492 },
    { x: 356, y: 368 },
    { x: 332, y: 230 },
    { x: 362, y: 120 },
    { x: 344, y: 36 }
  ];

  // Twinkling stars aligned cleanly inside the starry twilight window on the top right
  var WINDOW_STARS = [
    [442, 34, 4.4, "#FFF6C2"], [494, 52, 3.8, "#FFFFFF"], [454, 134, 4.8, "#FFE066"],
    [514, 152, 3.6, "#D8F0FF"], [436, 214, 4.4, "#FFF6C2"], [486, 224, 4.2, "#FFFFFF"],
    [522, 266, 3.8, "#FFE066"], [458, 286, 4.6, "#FFF6C2"], [502, 186, 3.6, "#FFFFFF"]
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

  function sampleStream(t) {
    var segs = STREAM_PTS.length - 1;
    var scaled = Math.max(0, Math.min(0.9999, t)) * segs;
    var idx = Math.floor(scaled);
    var u = scaled - idx;

    var p0 = STREAM_PTS[Math.max(0, idx - 1)];
    var p1 = STREAM_PTS[idx];
    var p2 = STREAM_PTS[Math.min(segs, idx + 1)];
    var p3 = STREAM_PTS[Math.min(segs, idx + 2)];

    var u2 = u * u, u3 = u2 * u;
    return {
      x: 0.5 * ((2 * p1.x) + (-p0.x + p2.x) * u + (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * u2 + (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * u3),
      y: 0.5 * ((2 * p1.y) + (-p0.y + p2.y) * u + (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * u2 + (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * u3)
    };
  }

  function buildFxSVG() {
    var twinkles = WINDOW_STARS.map(function (st, idx) {
      return (
        '<g class="es-twinkle" style="--tw:' + f(2.1 + (idx % 4) * 0.45) + 's;animation-delay:-' + f(idx * 0.34) + 's">' +
          sparkle(st[0], st[1], st[2], st[3]) +
        "</g>"
      );
    }).join("");

    // Playful tiny sparkles right above the pondering Yıldız mascot & glowing chess piece
    var accents =
      '<g class="es-think-spark" transform="translate(466 472)">' +
        sparkle(0, 0, 7.2, "#FFE066") +
        '<circle cx="12" cy="-10" r="2.2" fill="#FFF7C8"/>' +
      "</g>" +
      '<g class="es-think-spark" style="animation-delay:-1.2s" transform="translate(274 624)">' +
        sparkle(0, 0, 6.8, "#FFF8C8") +
      "</g>";

    return (
      '<svg class="es-fx-svg" viewBox="0 0 ' + W + " " + H + '" preserveAspectRatio="xMidYMid slice" aria-hidden="true">' +
        "<defs>" +
          '<linearGradient id="esCometGrad" x1="0" y1="0" x2="1" y2="0">' +
            '<stop offset="0" stop-color="#FFF7C2" stop-opacity="0"/>' +
            '<stop offset="0.7" stop-color="#FFE066" stop-opacity="0.75"/>' +
            '<stop offset="1" stop-color="#FFFFFF" stop-opacity="1"/>' +
          "</linearGradient>" +
        "</defs>" +
        twinkles +
        '<line class="es-comet-line" x1="0" y1="0" x2="0" y2="0" stroke="url(#esCometGrad)" stroke-width="2.2" stroke-linecap="round" opacity="0"/>' +
        '<g class="es-motes-layer"></g>' +
        accents +
      "</svg>"
    );
  }

  function mount(container, options) {
    var opts = options || {};
    var speed = typeof opts.speed === "number" && opts.speed > 0 ? opts.speed : 1;
    var artSrc = opts.artSrc || "../assets/erhan-satranc-scene.jpg";

    var stage = document.createElement("div");
    stage.className = "es-stage";
    stage.style.setProperty("--es-speed", String(speed));
    stage.innerHTML =
      '<div class="es-art-wrap">' +
        '<img class="es-art-img" src="' + artSrc + '" alt="Küçük Erhan ve kırmızı fularlı Yıldız birlikte satranç oynuyor" draggable="false" />' +
      "</div>" +
      '<div class="es-glow-layer" aria-hidden="true">' +
        '<div class="es-glow-board"></div>' +
        '<div class="es-glow-stream"></div>' +
      "</div>" +
      buildFxSVG() +
      '<div class="es-vignette" aria-hidden="true"></div>';

    container.innerHTML = "";
    container.appendChild(stage);

    var motesLayer = stage.querySelector(".es-motes-layer");
    var cometLine  = stage.querySelector(".es-comet-line");

    var reducedMotion = !!(global.matchMedia && global.matchMedia("(prefers-reduced-motion: reduce)").matches);
    var isPaused = reducedMotion;
    if (isPaused) stage.classList.add("is-paused");

    // 28 warm golden & pastel stardust particles rising gently from the glowing chessboard
    var motes = [];
    for (var i = 0; i < 28; i++) {
      var kind = i % 3;
      var col = MAGIC_COLS[i % MAGIC_COLS.length];
      var el;
      var sz = kind === 2 ? (2.0 + (i % 3) * 1.0) : (4.0 + (i % 4) * 1.4);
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
        t: i / 28,
        rate: 0.10 + (i % 5) * 0.016,
        offsetX: (Math.random() - 0.5) * 66,
        offsetY: (Math.random() - 0.5) * 28,
        wobbleAmp: 6 + Math.random() * 12,
        wobbleFreq: 3.0 + Math.random() * 2.2,
        phase: Math.random() * Math.PI * 2,
        rot: Math.random() * 360,
        vrot: (Math.random() - 0.5) * 80
      });
    }

    var cometTimer = 1.4;
    var cometDur = 0.72;
    var cometCycle = 5.2;

    function updateFrame(dt) {
      for (var i = 0; i < motes.length; i++) {
        var m = motes[i];
        m.t += dt * speed * m.rate;
        if (m.t >= 1) {
          m.t -= 1;
          m.offsetX = (Math.random() - 0.5) * 68;
        }
        m.rot += dt * speed * m.vrot;
        var pt = sampleStream(m.t);
        var spread = 0.42 + m.t * 0.82;
        var x = pt.x + m.offsetX * spread + Math.sin(m.t * Math.PI * m.wobbleFreq + m.phase) * m.wobbleAmp;
        var y = pt.y + m.offsetY * spread;
        var alpha = m.t < 0.14 ? (m.t / 0.14) : (m.t > 0.80 ? (1 - m.t) / 0.20 : 1);
        var sc = 0.52 + Math.sin(m.t * Math.PI) * 0.62;
        m.el.setAttribute("transform", "translate(" + f(x) + " " + f(y) + ") rotate(" + f(m.rot) + ") scale(" + f(sc) + ")");
        m.el.setAttribute("opacity", String(f(Math.max(0, Math.min(0.95, alpha)))));
      }

      // Tiny shooting star inside the starry window pane (top-right)
      cometTimer = (cometTimer + dt * speed) % cometCycle;
      if (cometTimer < cometDur) {
        var cp = cometTimer / cometDur;
        var hx = 524 - cp * 94;
        var hy = 132 + cp * 54;
        var tl = 34 * Math.sin(cp * Math.PI);
        cometLine.setAttribute("x1", String(f(hx + tl * 0.86)));
        cometLine.setAttribute("y1", String(f(hy - tl * 0.5)));
        cometLine.setAttribute("x2", String(f(hx)));
        cometLine.setAttribute("y2", String(f(hy)));
        cometLine.setAttribute("opacity", String(f(Math.sin(cp * Math.PI) * 0.88)));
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
      play: function () { isPaused = false; stage.classList.remove("is-paused"); return true; },
      pause: function () { isPaused = true; stage.classList.add("is-paused"); return false; },
      toggle: function () { return isPaused ? this.play() : this.pause(); },
      setSpeed: function (v) {
        if (typeof v === "number" && v > 0) {
          speed = v;
          stage.style.setProperty("--es-speed", String(v));
        }
      },
      destroy: function () {
        if (rafId !== null) global.cancelAnimationFrame(rafId);
        container.innerHTML = "";
      }
    };
  }

  global.ErhanSatrancAnimasyon = { mount: mount };
})(window);
