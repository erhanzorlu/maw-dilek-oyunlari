/* ==========================================================================
   @module 27-erhan-bahce.js
   @owns   "Güneşli Bahçede Buluşma" — Küçük Erhan & kız arkadaşının bahçe
           illüstrasyonu üzerinde 60fps süzülen ortanca yaprakları, altın gün
           ışığı polenleri, kanat çırpan 2 masal kelebeği ve zarif parıltılar.
   @usage  var eb = ErhanBahceAnimasyon.mount(el, { speed: 1 });
   ========================================================================== */
(function (global) {
  "use strict";

  var SVG_NS = "http://www.w3.org/2000/svg";
  var W = 540;
  var H = 960;

  // Soft pastel hydrangea petal colors matching the garden flowers
  var PETAL_COLS = ["#F8A6C4", "#C8B2F6", "#9FC8FA", "#FFE6A8", "#F9BDD4", "#B8D6FC"];
  var POLLEN_COLS = ["#FFF8C8", "#FFE680", "#FFFFFF", "#FFD878"];

  function f(n) {
    return Math.round(n * 10) / 10;
  }

  function sparklePath(cx, cy, s) {
    var r = s * 0.24;
    var d = "";
    for (var i = 0; i < 8; i++) {
      var a = (-90 + i * 45) * (Math.PI / 180);
      var rad = i % 2 ? r : s;
      d += (i ? "L" : "M") + f(cx + Math.cos(a) * rad) + " " + f(cy + Math.sin(a) * rad);
    }
    return d + "Z";
  }

  function buildButterflyGroup(cls, mainCol, edgeCol) {
    return (
      '<g class="' + cls + '">' +
        '<circle cx="0" cy="0" r="22" fill="#FFF7C0" opacity="0.32"/>' +
        '<g class="eb-bf-wing-l">' +
          '<path d="M0 0 C-10 -14 -24 -12 -20 0 C-18 8 -8 6 0 2 Z" fill="' + mainCol + '" stroke="' + edgeCol + '" stroke-width="1.3"/>' +
          '<path d="M0 2 C-10 4 -16 14 -8 16 C-3 17 0 10 0 4 Z" fill="' + mainCol + '" stroke="' + edgeCol + '" stroke-width="1.2"/>' +
        "</g>" +
        '<g class="eb-bf-wing-r">' +
          '<path d="M0 0 C10 -14 24 -12 20 0 C18 8 8 6 0 2 Z" fill="' + mainCol + '" stroke="' + edgeCol + '" stroke-width="1.3"/>' +
          '<path d="M0 2 C10 4 16 14 8 16 C3 17 0 10 0 4 Z" fill="' + mainCol + '" stroke="' + edgeCol + '" stroke-width="1.2"/>' +
        "</g>" +
        '<ellipse cx="0" cy="4" rx="1.7" ry="6.5" fill="#5A3A28"/>' +
      "</g>"
    );
  }

  function buildFxSVG() {
    var chessSparkles =
      '<g class="eb-twinkle" style="--tw:2.1s" transform="translate(278 532)">' +
        '<path d="' + sparklePath(0, 0, 8.2) + '" fill="#FFF8CC"/>' +
      "</g>" +
      '<g class="eb-twinkle" style="--tw:2.7s;animation-delay:-0.9s" transform="translate(296 550)">' +
        '<path d="' + sparklePath(0, 0, 5.4) + '" fill="#FFE678"/>' +
      "</g>" +
      '<g class="eb-twinkle" style="--tw:2.8s;animation-delay:-1.1s" transform="translate(242 406)">' +
        '<path d="' + sparklePath(0, 0, 7.2) + '" fill="#FFE678"/>' +
      "</g>" +
      '<g class="eb-twinkle" style="--tw:2.5s;animation-delay:-0.5s" transform="translate(422 254)">' +
        '<path d="' + sparklePath(0, 0, 6.8) + '" fill="#FFFFFF"/>' +
      "</g>" +
      '<g class="eb-twinkle" style="--tw:3.1s;animation-delay:-1.7s" transform="translate(108 320)">' +
        '<path d="' + sparklePath(0, 0, 6.2) + '" fill="#FFF6C0"/>' +
      "</g>";

    return (
      '<svg class="eb-fx-svg" viewBox="0 0 ' + W + " " + H + '" preserveAspectRatio="xMidYMid slice" aria-hidden="true">' +
        '<g class="eb-pollen-layer"></g>' +
        '<g class="eb-petals-layer"></g>' +
        chessSparkles +
        buildButterflyGroup("eb-bf-1", "#FFF3A8", "#C98532") +
        buildButterflyGroup("eb-bf-2", "#FFD2E4", "#C96A88") +
      "</svg>"
    );
  }

  function mount(container, options) {
    var opts = options || {};
    var speed = typeof opts.speed === "number" && opts.speed > 0 ? opts.speed : 1;
    var artSrc = opts.artSrc || "../assets/erhan-bahce-scene.jpg?v=3";

    var stage = document.createElement("div");
    stage.className = "eb-stage";
    stage.style.setProperty("--eb-speed", String(speed));
    stage.innerHTML =
      '<div class="eb-art-wrap">' +
        '<img class="eb-art-img" src="' + artSrc + '" alt="Küçük Erhan ve kız arkadaşı güneşli ortancalı bahçede" draggable="false" />' +
      "</div>" +
      '<div class="eb-sun-layer" aria-hidden="true">' +
        '<div class="eb-sun-glow"></div>' +
        '<div class="eb-sun-beam"></div>' +
        '<div class="eb-sun-beam eb-sun-beam--b"></div>' +
        '<div class="eb-center-warmth"></div>' +
      "</div>" +
      buildFxSVG() +
      '<div class="eb-vignette" aria-hidden="true"></div>';

    container.innerHTML = "";
    container.appendChild(stage);

    var pollenLayer = stage.querySelector(".eb-pollen-layer");
    var petalsLayer = stage.querySelector(".eb-petals-layer");
    var bf1 = stage.querySelector(".eb-bf-1");
    var bf1L = bf1.querySelector(".eb-bf-wing-l");
    var bf1R = bf1.querySelector(".eb-bf-wing-r");
    var bf2 = stage.querySelector(".eb-bf-2");
    var bf2L = bf2.querySelector(".eb-bf-wing-l");
    var bf2R = bf2.querySelector(".eb-bf-wing-r");

    var reduced = !!(global.matchMedia && global.matchMedia("(prefers-reduced-motion: reduce)").matches);
    var isPaused = reduced;
    if (isPaused) stage.classList.add("is-paused");

    // 26 warm shimmering sunlight pollen motes floating lazily in the garden air
    var pollens = [];
    for (var i = 0; i < 26; i++) {
      var dot = document.createElementNS(SVG_NS, "circle");
      var r = 1.6 + (i % 4) * 1.1;
      dot.setAttribute("r", String(f(r)));
      dot.setAttribute("fill", POLLEN_COLS[i % POLLEN_COLS.length]);
      pollenLayer.appendChild(dot);
      pollens.push({
        el: dot,
        x: Math.random() * W,
        y: Math.random() * H,
        vx: -8 - Math.random() * 14,
        vy: -10 - Math.random() * 16,
        phase: Math.random() * Math.PI * 2,
        amp: 8 + Math.random() * 14,
        freq: 0.9 + Math.random() * 1.2
      });
    }

    // 20 soft hydrangea flower petals drifting diagonally across the warm breeze
    var petals = [];
    for (var p = 0; p < 20; p++) {
      var pet = document.createElementNS(SVG_NS, "path");
      pet.setAttribute("d", "M0 -6 C5 -6 7 0 0 6 C-7 0 -5 -6 0 -6 Z");
      pet.setAttribute("fill", PETAL_COLS[p % PETAL_COLS.length]);
      pet.setAttribute("stroke", "rgba(110, 74, 88, 0.25)");
      pet.setAttribute("stroke-width", "0.9");
      petalsLayer.appendChild(pet);
      petals.push({
        el: pet,
        x: Math.random() * (W + 120),
        y: Math.random() * H,
        vx: -18 - Math.random() * 24,
        vy: 24 + Math.random() * 26,
        rot: Math.random() * 360,
        vrot: (Math.random() - 0.5) * 90,
        swayPhase: Math.random() * Math.PI * 2,
        scale: 0.72 + Math.random() * 0.62
      });
    }

    var t = 1.2;

    function updateFrame(dt) {
      t += dt * speed;

      // Update floating golden pollen motes
      for (var i = 0; i < pollens.length; i++) {
        var m = pollens[i];
        m.x += m.vx * dt * speed;
        m.y += m.vy * dt * speed;
        if (m.y < -20) { m.y = H + 20; m.x = Math.random() * W; }
        if (m.x < -20) { m.x = W + 20; }
        var px = m.x + Math.sin(t * m.freq + m.phase) * m.amp;
        var alpha = 0.28 + 0.62 * (0.5 + 0.5 * Math.sin(t * 2.1 + m.phase));
        m.el.setAttribute("cx", String(f(px)));
        m.el.setAttribute("cy", String(f(m.y)));
        m.el.setAttribute("opacity", String(f(alpha)));
      }

      // Update drifting hydrangea petals
      for (var j = 0; j < petals.length; j++) {
        var pt = petals[j];
        pt.x += (pt.vx + Math.sin(t * 1.4 + pt.swayPhase) * 14) * dt * speed;
        pt.y += pt.vy * dt * speed;
        pt.rot += pt.vrot * dt * speed;
        if (pt.y > H + 28 || pt.x < -36) {
          pt.y = -20 - Math.random() * 60;
          pt.x = 60 + Math.random() * (W + 80);
        }
        var flip = 0.42 + 0.58 * Math.abs(Math.cos(t * 2.4 + pt.swayPhase));
        pt.el.setAttribute(
          "transform",
          "translate(" + f(pt.x) + " " + f(pt.y) + ") rotate(" + f(pt.rot) + ") scale(" + f(pt.scale) + " " + f(pt.scale * flip) + ")"
        );
        pt.el.setAttribute("opacity", "0.86");
      }

      // Butterfly 1: Dreamy golden butterfly gliding gently between the two children & hydrangeas
      var bx1 = 248 + Math.sin(t * 0.68) * 112;
      var by1 = 336 + Math.sin(t * 1.36 + 0.4) * 56;
      var vx1 = Math.cos(t * 0.68) * 112 * 0.68;
      var tilt1 = Math.max(-22, Math.min(22, vx1 * 0.22));
      var flap1 = 0.28 + 0.72 * Math.abs(Math.sin(t * 8.4));
      bf1.setAttribute("transform", "translate(" + f(bx1) + " " + f(by1) + ") rotate(" + f(tilt1) + ") scale(0.92)");
      bf1L.setAttribute("transform", "scale(" + f(flap1) + " 1)");
      bf1R.setAttribute("transform", "scale(" + f(flap1) + " 1)");

      // Butterfly 2: Soft blush butterfly fluttering softly near the sunlit pergola
      var bx2 = 396 + Math.cos(t * 0.56 + 1.3) * 86;
      var by2 = 196 + Math.sin(t * 1.12 + 0.9) * 44;
      var vx2 = -Math.sin(t * 0.56 + 1.3) * 86 * 0.56;
      var tilt2 = Math.max(-20, Math.min(20, vx2 * 0.24));
      var flap2 = 0.28 + 0.72 * Math.abs(Math.sin(t * 7.6 + 1.1));
      bf2.setAttribute("transform", "translate(" + f(bx2) + " " + f(by2) + ") rotate(" + f(tilt2) + ") scale(0.78)");
      bf2L.setAttribute("transform", "scale(" + f(flap2) + " 1)");
      bf2R.setAttribute("transform", "scale(" + f(flap2) + " 1)");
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
          stage.style.setProperty("--eb-speed", String(v));
        }
      },
      destroy: function () {
        if (rafId !== null) global.cancelAnimationFrame(rafId);
        container.innerHTML = "";
      }
    };
  }

  global.ErhanBahceAnimasyon = { mount: mount };
})(window);
