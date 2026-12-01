/* ==========================================================================
   @module 99-wrapped-engine.js
   @owns   Make-A-Wish Wrapped 2026 — Instagram Story Orchestrator
           - Smooth atmospheric cross-fade transitions & desktop tone morphing
           - Auto-advancing live segmented progress bars
           - Press-and-hold anywhere to pause (finger or mouse), release to resume
           - Short tap left (32%) = previous, short tap right (68%) = next
           - Keyboard (ArrowLeft / ArrowRight / Space / R) & external controls
   ========================================================================== */
(function (global) {
  "use strict";

  var TOTAL_PLANNED_SCENES = 7;
  var DEFAULT_DURATION_MS = 7000;
  var HOLD_PAUSE_DELAY_MS = 150;

  var currentIndex = 0;
  var activeScene = null;
  var activeLayer = null;

  var progressRaf = null;
  var elapsedMs = 0;
  var currentDurationMs = DEFAULT_DURATION_MS;
  var lastTickTs = 0;
  var holdPaused = false;
  var manualPaused = false;
  var finishedCurrent = false;
  var toastTimer = null;

  function getScenes() {
    var candidates = [
      global.WrappedScene1,
      global.WrappedScene2,
      global.WrappedScene3,
      global.WrappedScene4,
      global.WrappedScene5,
      global.WrappedScene6,
      global.WrappedScene7,
      global.WrappedScene8
    ];
    return candidates.filter(function (sc) {
      if (!sc) return false;
      if (typeof sc.shouldInclude === "function") {
        return sc.shouldInclude(global.WRAPPED_MOCK_DATA);
      }
      return true;
    });
  }

  function isEffectivelyPaused() {
    return holdPaused || manualPaused;
  }

  function applyPauseState() {
    var paused = isEffectivelyPaused();
    var frame = document.getElementById("wrPhoneFrame");
    if (frame) {
      frame.classList.toggle("is-story-paused", paused);
    }
    var pauseBtn = document.getElementById("wrBtnPause");
    if (pauseBtn) {
      pauseBtn.classList.toggle("is-active", manualPaused);
      pauseBtn.setAttribute("aria-pressed", manualPaused ? "true" : "false");
      pauseBtn.innerHTML = manualPaused
        ? '<i class="ph-fill ph-play"></i>'
        : '<i class="ph-fill ph-pause"></i>';
      pauseBtn.title = manualPaused ? "Devam Et (Space)" : "Duraklat (Space)";
    }
    if (activeScene && typeof activeScene.setPaused === "function") {
      activeScene.setPaused(paused);
    }
  }

  function showToast(message) {
    var el = document.getElementById("wrGlobalToast");
    if (!el) return;
    el.textContent = message;
    el.classList.add("is-show");
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      el.classList.remove("is-show");
    }, 3000);
  }

  function renderProgressStructure(activeIdx, activeCount) {
    var row = document.getElementById("wrProgressRow");
    if (!row) return;
    var isCommunityOnly = Boolean(global.WRAPPED_MOCK_DATA && global.WRAPPED_MOCK_DATA.viewerMode === "community");
    var segTotal = isCommunityOnly ? Math.max(1, activeCount || 2) : TOTAL_PLANNED_SCENES;
    var html = [];
    for (var i = 0; i < segTotal; i++) {
      var cls = i < activeIdx ? "wr-prog-seg is-done" : i === activeIdx ? "wr-prog-seg is-active" : "wr-prog-seg";
      html.push('<div class="' + cls + '" data-seg="' + i + '"><div class="wr-prog-fill"></div></div>');
    }
    row.innerHTML = html.join("");
  }

  function setActiveBarProgress(ratio) {
    var fill = document.querySelector('#wrProgressRow .wr-prog-seg[data-seg="' + currentIndex + '"] .wr-prog-fill');
    if (fill) {
      var clamped = Math.max(0, Math.min(1, ratio));
      fill.style.transform = "scaleX(" + clamped.toFixed(4) + ")";
    }
  }

  function stopProgressLoop() {
    if (progressRaf) {
      cancelAnimationFrame(progressRaf);
      progressRaf = null;
    }
  }

  function startProgressLoop() {
    stopProgressLoop();
    elapsedMs = 0;
    finishedCurrent = false;
    lastTickTs = performance.now();
    setActiveBarProgress(0);

    function tick(now) {
      var dt = Math.min(80, now - lastTickTs);
      lastTickTs = now;

      if (!isEffectivelyPaused() && !finishedCurrent) {
        elapsedMs += dt;
        var ratio = elapsedMs / currentDurationMs;
        setActiveBarProgress(ratio);

        if (elapsedMs >= currentDurationMs) {
          finishedCurrent = true;
          var scenes = getScenes();
          if (currentIndex + 1 < scenes.length) {
            goToScene(currentIndex + 1);
            return;
          }
          // Stay cleanly at 100% on the final built scene so presenter isn't booted back
          setActiveBarProgress(1);
        }
      }

      progressRaf = requestAnimationFrame(tick);
    }

    progressRaf = requestAnimationFrame(tick);
  }

  function goToScene(index) {
    var scenes = getScenes();
    var viewport = document.getElementById("wrSceneViewport");
    if (!viewport || scenes.length === 0) return;

    if (index < 0) {
      index = 0;
    }
    if (index >= scenes.length) {
      showToast("✦ Sahne " + (scenes.length + 1) + " sırada! Beğendiysen birlikte tasarlayalım.");
      return;
    }

    var prevScene = activeScene;
    var prevLayer = activeLayer;

    currentIndex = index;
    var nextScene = scenes[currentIndex];
    activeScene = nextScene;
    currentDurationMs = Number(nextScene.durationMs) || DEFAULT_DURATION_MS;

    // Gradually morph outer desktop ambient & frame glow to match this scene's world
    document.body.setAttribute("data-scene", nextScene.theme || nextScene.id || ("scene" + (currentIndex + 1)));

    // Create fresh scene layer for smooth cross-fade dissolve
    var newLayer = document.createElement("div");
    newLayer.className = "wr-scene-layer is-entering";
    viewport.appendChild(newLayer);
    activeLayer = newLayer;

    // Mount next scene into the new layer
    nextScene.mount(newLayer, global.WRAPPED_MOCK_DATA, function () {
      goToScene(currentIndex + 1);
    });

    // Trigger smooth atmospheric cross-fade on next animation frame
    requestAnimationFrame(function () {
      newLayer.classList.remove("is-entering");
      newLayer.classList.add("is-current");

      if (prevLayer && prevLayer !== newLayer) {
        prevLayer.classList.remove("is-current");
        prevLayer.classList.add("is-leaving");
        setTimeout(function () {
          if (prevScene && prevScene !== activeScene && typeof prevScene.unmount === "function") {
            prevScene.unmount();
          }
          if (prevLayer && prevLayer.parentNode) {
            prevLayer.parentNode.removeChild(prevLayer);
          }
        }, 760);
      }
    });

    renderProgressStructure(currentIndex, scenes.length);
    applyPauseState();
    startProgressLoop();
  }

  function nextScene() {
    goToScene(currentIndex + 1);
  }

  function prevScene() {
    if (currentIndex > 0) {
      goToScene(currentIndex - 1);
    } else {
      goToScene(0);
    }
  }

  function bindStoryGestures() {
    var frame = document.getElementById("wrPhoneFrame");
    if (!frame) return;

    var downTime = 0;
    var downX = 0;
    var downY = 0;
    var holdTimer = null;
    var didHold = false;
    var tracking = false;

    function clearHoldTimer() {
      if (holdTimer) {
        clearTimeout(holdTimer);
        holdTimer = null;
      }
    }

    frame.addEventListener("pointerdown", function (e) {
      // Ignore right-click or clicks on explicit interactive controls (e.g. CTA button)
      if (e.button !== undefined && e.button !== 0) return;
      if (e.target && e.target.closest("button, a, input, [data-no-story-tap]")) return;

      tracking = true;
      didHold = false;
      downTime = performance.now();
      downX = e.clientX;
      downY = e.clientY;

      clearHoldTimer();
      holdTimer = setTimeout(function () {
        if (!tracking) return;
        didHold = true;
        holdPaused = true;
        applyPauseState();
      }, HOLD_PAUSE_DELAY_MS);
    });

    function finishPointer(e, cancelled) {
      if (!tracking) return;
      tracking = false;
      clearHoldTimer();

      if (didHold) {
        holdPaused = false;
        applyPauseState();
        return;
      }

      if (cancelled) return;

      var elapsed = performance.now() - downTime;
      var moveDist = Math.hypot((e.clientX || downX) - downX, (e.clientY || downY) - downY);

      // Short, intentional Instagram Story tap -> left 32% = prev, right 68% = next
      if (elapsed < 260 && moveDist < 16) {
        var rect = frame.getBoundingClientRect();
        var relX = (e.clientX - rect.left) / rect.width;
        if (relX < 0.32) {
          prevScene();
        } else {
          nextScene();
        }
      }
    }

    frame.addEventListener("pointerup", function (e) { finishPointer(e, false); });
    frame.addEventListener("pointercancel", function (e) { finishPointer(e, true); });
    frame.addEventListener("pointerleave", function (e) {
      if (tracking && didHold) finishPointer(e, true);
    });

    // Prevent long-press mobile context menu inside Story frame
    frame.addEventListener("contextmenu", function (e) {
      e.preventDefault();
    });
  }

  document.addEventListener("DOMContentLoaded", function () {
    bindStoryGestures();

    var prevBtn = document.getElementById("wrBtnPrev");
    var nextBtn = document.getElementById("wrBtnNext");
    var pauseBtn = document.getElementById("wrBtnPause");
    var replayBtn = document.getElementById("wrBtnReplay");

    if (prevBtn) prevBtn.addEventListener("click", prevScene);
    if (nextBtn) nextBtn.addEventListener("click", nextScene);
    if (pauseBtn) {
      pauseBtn.addEventListener("click", function () {
        manualPaused = !manualPaused;
        applyPauseState();
      });
    }
    if (replayBtn) {
      replayBtn.addEventListener("click", function () {
        manualPaused = false;
        goToScene(currentIndex);
      });
    }

    document.addEventListener("keydown", function (e) {
      var tag = e.target && e.target.tagName ? e.target.tagName.toUpperCase() : "";
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;

      if (e.key === "ArrowRight") {
        e.preventDefault();
        nextScene();
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        prevScene();
      } else if (e.key === " ") {
        e.preventDefault();
        manualPaused = !manualPaused;
        applyPauseState();
      } else if (e.key === "r" || e.key === "R") {
        manualPaused = false;
        goToScene(currentIndex);
      }
    });

    goToScene(0);
  });

  function reloadCurrent() {
    var scenes = getScenes();
    if (scenes.length === 0) return;
    var safeIdx = Math.min(currentIndex, scenes.length - 1);
    manualPaused = false;
    goToScene(safeIdx);
  }

  global.WrappedEngine = {
    goTo: goToScene,
    next: nextScene,
    prev: prevScene,
    reloadCurrent: reloadCurrent,
    showToast: showToast,
    togglePause: function () {
      manualPaused = !manualPaused;
      applyPauseState();
    }
  };
})(window);
