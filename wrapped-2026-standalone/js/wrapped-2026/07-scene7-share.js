/* ==========================================================================
   @module 07-scene7-share.js
   @owns   Scene 7 ("Paylaşılabilir Özet Story Kartı" — Grand Finale)
           Renders the EXACT 1080x1920 Disney/Gala poster live at 60fps
           (with swaying floating golden lanterns, rotating sunburst rays &
           twinkling comet pixie dust), 3 luxury themes (Gece Masalı,
           Altın Şafak, Fener Gecesi) & 1-click 1080x1920 HD PNG export!
   ========================================================================== */
(function (global) {
  "use strict";

  var rafId = null;
  var isPaused = false;
  var activeTheme = "lantern";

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
    document.body.removeAttribute("data-card-light");
    isPaused = false;
  }

  function startLivePosterLoop(canvas, data) {
    if (!canvas || !canvas.getContext || !global.WrappedStoryExporter) return;
    var ctx = canvas.getContext("2d");

    // Native 9:16 crisp resolution scaled cleanly into the live phone viewport
    var targetW = 1080;
    var targetH = 1920;
    canvas.width = targetW;
    canvas.height = targetH;

    var reducedMotion = Boolean(global.matchMedia && global.matchMedia("(prefers-reduced-motion: reduce)").matches);
    var simTime = 0;
    var lastTs = performance.now();

    function frame(now) {
      var dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;
      if (!isPaused) simTime += dt;

      ctx.clearRect(0, 0, targetW, targetH);
      global.WrappedStoryExporter.paintToContext(ctx, data, activeTheme, simTime);

      if (!reducedMotion) {
        rafId = requestAnimationFrame(frame);
      }
    }

    var ready = (document.fonts && document.fonts.ready) ? document.fonts.ready : Promise.resolve();
    ready.then(function () {
      lastTs = performance.now();
      rafId = requestAnimationFrame(frame);
    });
  }

  function mount(container, data) {
    stopScene();

    container.innerHTML =
      '<div class="wr-s7" id="wrS7Root" data-theme="' + esc(activeTheme) + '">' +
        '<canvas class="wr-s7-live-canvas" id="wrS7LiveCanvas" aria-label="Make-A-Wish Wrapped 2026 Paylaşılabilir Story Afişi"></canvas>' +
        '<div class="wr-s7-control-scrim" aria-hidden="true"></div>' +

        '<div class="wr-s7-controls" data-no-story-tap="true">' +
          '<div class="wr-s7-themes" role="radiogroup" aria-label="Afiş Renk Teması">' +
            '<button type="button" class="wr-s7-theme-btn' + (activeTheme === "lantern" ? " is-active" : "") + '" data-card-theme="lantern">' +
              '<span class="wr-s7-swatch wr-s7-swatch--lantern"></span> Fener Gecesi' +
            "</button>" +
            '<button type="button" class="wr-s7-theme-btn' + (activeTheme === "night" ? " is-active" : "") + '" data-card-theme="night">' +
              '<span class="wr-s7-swatch wr-s7-swatch--night"></span> Gece Masalı' +
            "</button>" +
            '<button type="button" class="wr-s7-theme-btn' + (activeTheme === "emerald" ? " is-active" : "") + '" data-card-theme="emerald">' +
              '<span class="wr-s7-swatch wr-s7-swatch--emerald"></span> Zümrüt Masalı' +
            "</button>" +
          "</div>" +

          '<div class="wr-s7-btn-row">' +
            '<button type="button" class="wr-s7-dl-btn" id="wrS7DownloadBtn">' +
              '<i class="ph-bold ph-download-simple"></i> <span>1080×1920 Story İndir</span>' +
            "</button>" +
            '<button type="button" class="wr-s7-restart-btn" id="wrS7RestartBtn" title="Hikayeyi Baştan İzle">' +
              '<i class="ph-bold ph-arrow-counter-clockwise"></i> Baştan' +
            "</button>" +
          "</div>" +
        "</div>" +
      "</div>";

    var rootEl = container.querySelector("#wrS7Root");
    var canvas = container.querySelector("#wrS7LiveCanvas");
    requestAnimationFrame(function () {
      startLivePosterLoop(canvas, data);
    });

    // 3 Luxury Poster Themes
    container.querySelectorAll("[data-card-theme]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        activeTheme = btn.getAttribute("data-card-theme") || "night";
        if (rootEl) rootEl.setAttribute("data-theme", activeTheme);
        container.querySelectorAll("[data-card-theme]").forEach(function (b) {
          b.classList.toggle("is-active", b === btn);
        });
      });
    });

    // Native 1080x1920 HD PNG Export
    var dlBtn = container.querySelector("#wrS7DownloadBtn");
    if (dlBtn) {
      dlBtn.addEventListener("click", function () {
        if (!global.WrappedStoryExporter) return;
        var origHtml = dlBtn.innerHTML;
        dlBtn.disabled = true;
        dlBtn.innerHTML = '<i class="ph-bold ph-sparkle"></i> <span>Hazırlanıyor...</span>';
        global.WrappedStoryExporter.exportPng(data, activeTheme).then(function () {
          dlBtn.disabled = false;
          dlBtn.classList.add("is-done");
          dlBtn.innerHTML = '<i class="ph-bold ph-check"></i> <span>Story İndirildi!</span>';
          setTimeout(function () {
            dlBtn.classList.remove("is-done");
            dlBtn.innerHTML = origHtml;
          }, 2600);
        });
      });
    }

    // Restart Story from Scene 1
    var restartBtn = container.querySelector("#wrS7RestartBtn");
    if (restartBtn) {
      restartBtn.addEventListener("click", function () {
        if (global.WrappedEngine && typeof global.WrappedEngine.goTo === "function") {
          global.WrappedEngine.goTo(0);
        }
      });
    }
  }

  function setPaused(paused) {
    isPaused = Boolean(paused);
  }

  global.WrappedScene7 = {
    id: "scene7",
    theme: "scene7",
    durationMs: 12000,
    mount: mount,
    unmount: stopScene,
    setPaused: setPaused
  };
})(window);
