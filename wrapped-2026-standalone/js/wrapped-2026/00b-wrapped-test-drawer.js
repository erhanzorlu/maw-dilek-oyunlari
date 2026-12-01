/* ==========================================================================
   @module 00b-wrapped-test-drawer.js
   @owns   DEMO-ONLY Presentation & Live Data Tester Panel
           Lives strictly OUTSIDE the 9:16 Story frame so the presenter can
           type custom numbers (Dilek Alımı, Dilek Gerçekleştirme, İsim, Saat)
           or pick presets (1 fener, 5 fener, 15 fener, 0 gerçekleştirme) and
           see every scene update immediately.
           -> REMOVE THIS SINGLE SCRIPT TAG WHEN GOING LIVE!
   ========================================================================== */
(function (global) {
  "use strict";

  function injectStyles() {
    if (document.getElementById("wrTestDrawerStyle")) return;
    var style = document.createElement("style");
    style.id = "wrTestDrawerStyle";
    style.textContent =
      ".wr-test-backdrop{position:fixed;inset:0;z-index:80;background:rgba(1,8,24,0.46);backdrop-filter:blur(4px);opacity:0;pointer-events:none;transition:opacity 0.22s ease;}" +
      ".wr-test-backdrop.is-open{opacity:1;pointer-events:auto;}" +
      ".wr-test-drawer{position:fixed;top:50%;right:22px;transform:translateY(-50%) translateX(24px);width:min(330px,calc(100vw - 28px));max-height:calc(100dvh - 36px);overflow-y:auto;z-index:90;padding:18px 18px 16px;border-radius:22px;background:rgba(4,18,52,0.94);border:1px solid rgba(246,204,82,0.34);box-shadow:0 28px 72px rgba(0,4,18,0.78),0 0 0 1px rgba(255,255,255,0.06) inset;backdrop-filter:blur(16px);color:#f0f6ff;font-family:'Plus Jakarta Sans',sans-serif;opacity:0;pointer-events:none;transition:opacity 0.22s ease,transform 0.24s cubic-bezier(0.22,1,0.36,1);}" +
      ".wr-test-drawer.is-open{opacity:1;pointer-events:auto;transform:translateY(-50%) translateX(0);}" +
      ".wr-td-head{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:12px;}" +
      ".wr-td-title{display:flex;align-items:center;gap:7px;font-size:13.5px;font-weight:800;color:#fff6d6;letter-spacing:0.01em;}" +
      ".wr-td-close{width:28px;height:28px;border-radius:50%;border:1px solid rgba(255,255,255,0.16);background:rgba(255,255,255,0.06);color:#dbeafe;cursor:pointer;display:grid;place-items:center;font-size:14px;}" +
      ".wr-td-close:hover{background:rgba(255,255,255,0.16);color:#fff;}" +
      ".wr-td-presets{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-bottom:14px;}" +
      ".wr-td-mode-row{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-bottom:12px;padding:4px;border-radius:12px;background:rgba(0,10,34,0.7);border:1px solid rgba(255,255,255,0.12);}" +
      ".wr-td-mode-btn{border:none;background:transparent;color:rgba(210,230,255,0.74);border-radius:9px;padding:7px 6px;font-family:inherit;font-size:11px;font-weight:800;cursor:pointer;transition:all 0.15s ease;}" +
      ".wr-td-mode-btn.is-on{background:rgba(246,204,82,0.2);color:#fff5cf;box-shadow:0 0 0 1px rgba(246,204,82,0.48) inset;}" +
      ".wr-td-preset{border:1px solid rgba(255,255,255,0.14);background:rgba(255,255,255,0.05);color:#dcebff;border-radius:11px;padding:7px 8px;font-family:inherit;font-size:11px;font-weight:700;cursor:pointer;text-align:left;transition:all 0.15s ease;}" +
      ".wr-td-preset:hover{border-color:rgba(246,204,82,0.55);background:rgba(246,204,82,0.12);color:#fff;}" +
      ".wr-td-preset small{display:block;font-size:10px;font-weight:600;color:rgba(196,222,255,0.68);margin-top:2px;}" +
      ".wr-td-field{margin-bottom:11px;}" +
      ".wr-td-label{display:flex;align-items:center;justify-content:space-between;font-size:11px;font-weight:700;color:rgba(214,232,255,0.84);margin-bottom:5px;}" +
      ".wr-td-label strong{color:#ffe48f;font-size:12px;}" +
      ".wr-td-row{display:flex;align-items:center;gap:8px;}" +
      ".wr-td-input,.wr-td-select{width:100%;height:36px;padding:0 11px;border-radius:10px;border:1px solid rgba(255,255,255,0.18);background:rgba(0,12,38,0.75);color:#ffffff;font-family:inherit;font-size:13px;font-weight:700;outline:none;}" +
      ".wr-td-input:focus,.wr-td-select:focus{border-color:rgba(246,204,82,0.75);box-shadow:0 0 0 3px rgba(246,204,82,0.16);}" +
      ".wr-td-input--num{width:76px;text-align:center;flex-shrink:0;}" +
      ".wr-td-range{flex:1;accent-color:#f0c34b;cursor:pointer;}" +
      ".wr-td-summary{padding:9px 11px;border-radius:11px;background:rgba(0,169,224,0.12);border:1px solid rgba(112,210,255,0.26);font-size:11.5px;color:#e0f4ff;line-height:1.45;margin:12px 0;}" +
      ".wr-td-summary strong{color:#ffe48f;}" +
      ".wr-td-apply{width:100%;height:39px;border:none;border-radius:999px;background:linear-gradient(135deg,#fbe088 0%,#e6b235 55%,#c78b12 100%);color:#00143b;font-family:inherit;font-size:12.5px;font-weight:800;cursor:pointer;box-shadow:0 10px 24px rgba(212,155,30,0.32);transition:transform 0.14s ease,filter 0.14s ease;}" +
      ".wr-td-apply:hover{filter:brightness(1.06);transform:translateY(-1px);}" +
      ".wr-td-apply:active{transform:scale(0.98);}" +
      ".wr-td-note{margin-top:8px;font-size:10px;color:rgba(190,214,248,0.58);text-align:center;}" +
      ".wr-mobile-test-fab{display:none;position:fixed;bottom:14px;right:14px;z-index:70;width:38px;height:38px;border-radius:50%;border:1px solid rgba(255,232,158,0.42);background:rgba(0,18,54,0.78);color:#ffe48f;backdrop-filter:blur(8px);cursor:pointer;align-items:center;justify-content:center;font-size:16px;box-shadow:0 8px 22px rgba(0,6,22,0.5);}" +
      "@media(min-width:960px){.wr-test-backdrop.is-open{background:transparent;backdrop-filter:none;pointer-events:none;}}" +
      "@media(max-width:520px){.wr-mobile-test-fab{display:inline-flex;}.wr-test-drawer{right:14px;left:14px;width:auto;}}";
    document.head.appendChild(style);
  }

  function buildDrawer() {
    injectStyles();

    var data = global.WRAPPED_MOCK_DATA;
    if (!data || !data.activeVolunteer) return;
    var vol = data.activeVolunteer;

    // 1. Add subtle "Veri Testi" button inside desktop external bar (outside 9:16 frame)
    var actionsBar = document.querySelector(".wr-ext-actions");
    var triggerBtn = null;
    if (actionsBar && !document.getElementById("wrBtnTestData")) {
      triggerBtn = document.createElement("button");
      triggerBtn.type = "button";
      triggerBtn.id = "wrBtnTestData";
      triggerBtn.className = "wr-ext-btn";
      triggerBtn.title = "Sayıları Elle Gir & Test Et";
      triggerBtn.innerHTML = '<i class="ph-bold ph-sliders-horizontal"></i> Veri Testi';
      actionsBar.appendChild(triggerBtn);
    }

    // Mobile floating trigger (outside Story DOM)
    var mobileFab = document.createElement("button");
    mobileFab.type = "button";
    mobileFab.className = "wr-mobile-test-fab";
    mobileFab.title = "Veri Testi";
    mobileFab.innerHTML = '<i class="ph-bold ph-sliders-horizontal"></i>';
    document.body.appendChild(mobileFab);

    // 2. Backdrop + Drawer DOM
    var backdrop = document.createElement("div");
    backdrop.className = "wr-test-backdrop";
    document.body.appendChild(backdrop);

    var drawer = document.createElement("aside");
    drawer.className = "wr-test-drawer";
    drawer.setAttribute("aria-label", "Canlı Veri Test Paneli");
    drawer.innerHTML =
      '<div class="wr-td-head">' +
        '<div class="wr-td-title"><i class="ph-fill ph-sparkle"></i> Canlı Veri Testi</div>' +
        '<button type="button" class="wr-td-close" id="wrTdClose" title="Kapat"><i class="ph-bold ph-x"></i></button>' +
      "</div>" +

      '<div class="wr-td-mode-row" role="group" aria-label="Gönüllü Modu">' +
        '<button type="button" class="wr-td-mode-btn is-on" data-mode="active">Aktif Gönüllü</button>' +
        '<button type="button" class="wr-td-mode-btn" data-mode="community">Eşik Altı (Mod B)</button>' +
      "</div>" +

      '<div class="wr-td-presets">' +
        '<button type="button" class="wr-td-preset" data-preset="default">Ayşe (Varsayılan)<small>42 alım · 5 gerç.</small></button>' +
        '<button type="button" class="wr-td-preset" data-preset="solo">Tek Fener<small>14 alım · 1 gerç.</small></button>' +
        '<button type="button" class="wr-td-preset" data-preset="festival">Işık Festivali<small>50 alım · 15 gerç.</small></button>' +
        '<button type="button" class="wr-td-preset" data-preset="takenOnly">Sadece Alım<small>24 alım · 0 gerç.</small></button>' +
      "</div>" +

      '<form id="wrTdForm">' +
        '<div class="wr-td-field">' +
          '<label class="wr-td-label" for="wrTdName"><span>Gönüllü Adı Soyadı</span></label>' +
          '<input class="wr-td-input" id="wrTdName" type="text" maxlength="36" />' +
        "</div>" +

        '<div class="wr-td-field">' +
          '<label class="wr-td-label" for="wrTdTaken"><span>Dilek Alımı (1 saat/adet)</span><strong id="wrTdTakenVal">42</strong></label>' +
          '<div class="wr-td-row">' +
            '<input class="wr-td-range" id="wrTdTakenRange" type="range" min="0" max="80" step="1" />' +
            '<input class="wr-td-input wr-td-input--num" id="wrTdTaken" type="number" min="0" max="200" step="1" />' +
          "</div>" +
        "</div>" +

        '<div class="wr-td-field">' +
          '<label class="wr-td-label" for="wrTdFulfilled"><span>Dilek Gerçekleştirme (5 saat/adet)</span><strong id="wrTdFulfilledVal">5</strong></label>' +
          '<div class="wr-td-row">' +
            '<input class="wr-td-range" id="wrTdFulfilledRange" type="range" min="0" max="20" step="1" />' +
            '<input class="wr-td-input wr-td-input--num" id="wrTdFulfilled" type="number" min="0" max="25" step="1" />' +
          "</div>" +
        "</div>" +

        '<div class="wr-td-summary" id="wrTdSummary"></div>' +

        '<button type="submit" class="wr-td-apply">✦ Uygula &amp; Sahneyi Yeniden Oynat</button>' +
        '<div class="wr-td-note">Sadece maket testi içindir · Canlıda tek satırda kaldırılır</div>' +
      "</form>";
    document.body.appendChild(drawer);

    var nameIn = drawer.querySelector("#wrTdName");
    var takenIn = drawer.querySelector("#wrTdTaken");
    var takenRange = drawer.querySelector("#wrTdTakenRange");
    var takenVal = drawer.querySelector("#wrTdTakenVal");
    var fulIn = drawer.querySelector("#wrTdFulfilled");
    var fulRange = drawer.querySelector("#wrTdFulfilledRange");
    var fulVal = drawer.querySelector("#wrTdFulfilledVal");
    var summaryEl = drawer.querySelector("#wrTdSummary");

    function updateSummary() {
      var t = Math.max(0, parseInt(takenIn.value, 10) || 0);
      var f = Math.max(0, parseInt(fulIn.value, 10) || 0);
      var hrs = t * (data.hoursPerTaken || 1) + f * (data.hoursPerFulfilled || 5);
      takenVal.textContent = String(t);
      fulVal.textContent = String(f);
      var archLabel = "";
      if (global.WrappedArchetype && typeof global.WrappedArchetype.resolve === "function") {
        var previewArch = global.WrappedArchetype.resolve({
          hoursPerTaken: data.hoursPerTaken,
          hoursPerFulfilled: data.hoursPerFulfilled,
          activeVolunteer: { wishTakenCount: t, wishFulfilledCount: f }
        });
        archLabel = "<br/>Arketip: <strong>" + previewArch.title + "</strong>";
      }
      var skipNote = f === 0 ? " · <em>Sahne 3 atlanır</em>" : "";
      summaryEl.innerHTML =
        "Hesaplanan Süre: <strong>" + hrs + " saat</strong> (" + t + "×1s + " + f + "×5s)" + skipNote + archLabel;
    }

    var modeBtns = drawer.querySelectorAll("[data-mode]");
    function syncModeButtons() {
      var curMode = data.viewerMode === "community" ? "community" : "active";
      modeBtns.forEach(function (b) {
        b.classList.toggle("is-on", b.getAttribute("data-mode") === curMode);
      });
    }

    modeBtns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        data.viewerMode = btn.getAttribute("data-mode") === "community" ? "community" : "active";
        syncModeButtons();
        if (global.WrappedEngine && typeof global.WrappedEngine.goTo === "function") {
          global.WrappedEngine.goTo(data.viewerMode === "community" ? 1 : 0);
        }
      });
    });

    function syncFromData() {
      syncModeButtons();
      nameIn.value = vol.fullName || vol.firstName || "Ayşe Demir";
      takenIn.value = String(vol.wishTakenCount);
      takenRange.value = String(Math.min(80, vol.wishTakenCount));
      fulIn.value = String(vol.wishFulfilledCount);
      fulRange.value = String(Math.min(20, vol.wishFulfilledCount));
      updateSummary();
    }

    takenRange.addEventListener("input", function () {
      takenIn.value = takenRange.value;
      updateSummary();
    });
    takenIn.addEventListener("input", function () {
      takenRange.value = String(Math.min(80, Math.max(0, parseInt(takenIn.value, 10) || 0)));
      updateSummary();
    });
    fulRange.addEventListener("input", function () {
      fulIn.value = fulRange.value;
      updateSummary();
    });
    fulIn.addEventListener("input", function () {
      fulRange.value = String(Math.min(20, Math.max(0, parseInt(fulIn.value, 10) || 0)));
      updateSummary();
    });

    function openDrawer() {
      syncFromData();
      backdrop.classList.add("is-open");
      drawer.classList.add("is-open");
      if (triggerBtn) triggerBtn.classList.add("is-active");
    }

    function closeDrawer() {
      backdrop.classList.remove("is-open");
      drawer.classList.remove("is-open");
      if (triggerBtn) triggerBtn.classList.remove("is-active");
    }

    if (triggerBtn) {
      triggerBtn.addEventListener("click", function () {
        if (drawer.classList.contains("is-open")) closeDrawer();
        else openDrawer();
      });
    }
    mobileFab.addEventListener("click", openDrawer);
    backdrop.addEventListener("click", closeDrawer);
    drawer.querySelector("#wrTdClose").addEventListener("click", closeDrawer);

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && drawer.classList.contains("is-open")) {
        closeDrawer();
      }
    });

    function applyValues(closeAfter) {
      var full = (nameIn.value || "").trim() || "Ayşe Demir";
      var first = full.split(/\s+/)[0] || full;
      var t = Math.max(0, Math.min(200, parseInt(takenIn.value, 10) || 0));
      var f = Math.max(0, Math.min(25, parseInt(fulIn.value, 10) || 0));
      var hrs = t * (data.hoursPerTaken || 1) + f * (data.hoursPerFulfilled || 5);

      vol.firstName = first;
      vol.fullName = full;
      vol.wishTakenCount = t;
      vol.wishFulfilledCount = f;
      vol.totalHours = hrs;

      if (closeAfter) closeDrawer();

      if (global.WrappedEngine && typeof global.WrappedEngine.reloadCurrent === "function") {
        global.WrappedEngine.reloadCurrent();
        if (f === 0 && global.WrappedEngine.showToast) {
          global.WrappedEngine.showToast("✦ 0 gerçekleştirme: Sahne 3 otomatik atlanacak şekilde güncellendi.");
        }
      }
    }

    drawer.querySelector("#wrTdForm").addEventListener("submit", function (e) {
      e.preventDefault();
      applyValues(true);
    });

    var presets = {
      default: { name: "Ayşe Demir", taken: 42, fulfilled: 5 },
      solo: { name: "Zeynep Kaya", taken: 14, fulfilled: 1 },
      festival: { name: "Mert Yılmaz", taken: 50, fulfilled: 15 },
      takenOnly: { name: "Deniz Arslan", taken: 24, fulfilled: 0 }
    };

    drawer.querySelectorAll("[data-preset]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var p = presets[btn.getAttribute("data-preset")];
        if (!p) return;
        nameIn.value = p.name;
        takenIn.value = String(p.taken);
        takenRange.value = String(Math.min(80, p.taken));
        fulIn.value = String(p.fulfilled);
        fulRange.value = String(Math.min(20, p.fulfilled));
        updateSummary();
        applyValues(false);
      });
    });

    syncFromData();
  }

  document.addEventListener("DOMContentLoaded", buildDrawer);
})(window);
