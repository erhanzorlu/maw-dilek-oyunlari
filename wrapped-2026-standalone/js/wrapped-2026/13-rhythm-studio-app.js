/* ==========================================================================
   @module 13-rhythm-studio-app.js
   @owns   Make-A-Wish "Dernek Ritmi" Studio & Scanner UI Controller
           - Built-in demo roster (Erhan Zorlu, Ayşe Demir, Mert Yılmaz, Deniz Arslan)
           - Custom volunteer/URL builder persisted purely in localStorage (0 DB!)
           - Instant print-ready PNG/SVG export + one-click optical decode check
           - Live camera scanning & uploaded photo scanning -> opens matched
             volunteer's personalized 7-scene Wrapped 2026 (or custom target URL)
   ========================================================================== */
(function (global) {
  "use strict";

  var STORAGE_KEY = "maw_rhythm_studio_roster_v3";

  var DEFAULT_ROSTER = [
    {
      id: 1042,
      fullName: "Erhan Zorlu",
      taken: 28,
      fulfilled: 0,
      familyCalls: 0,
      hasFamilyCalls: true,
      events: 3,
      hospitalVisits: 2,
      officeSupport: 4,
      hasCar: false,
      hasEducation: false,
      hasToys: false,
      hasSiteGame: true,
      awardTitle: "Site Mimarı",
      customUrl: ""
    },
    {
      id: 2001,
      fullName: "Gurbet Atış",
      taken: 22,
      fulfilled: 4,
      familyCalls: 23,
      events: 0,
      hospitalVisits: 0,
      officeSupport: 0,
      hasCar: true,
      hasEducation: false,
      hasToys: false,
      hasSiteGame: false,
      awardTitle: "Yıldızı Parlayanlar",
      customUrl: ""
    }
  ];

  var roster = [];
  var selectedId = 2001;
  var formMode = "edit"; // "edit" | "create"
  var cameraCtrl = null;
  var autoRedirectTimer = null;

  function normalizePerson(p) {
    return {
      id: Number(p.id) || 1042,
      fullName: String(p.fullName || "").trim() || "Gönüllü",
      taken: Math.max(0, parseInt(p.taken, 10) || 0),
      fulfilled: Math.max(0, parseInt(p.fulfilled, 10) || 0),
      familyCalls: Math.max(0, parseInt(p.familyCalls, 10) || 0),
      hasFamilyCalls: Boolean(p.hasFamilyCalls || (parseInt(p.familyCalls, 10) || 0) > 0),
      events: Math.max(0, parseInt(p.events, 10) || (p.hasEvent ? 1 : 0)),
      hospitalVisits: Math.max(0, parseInt(p.hospitalVisits, 10) || (p.hasHospital ? 1 : 0)),
      officeSupport: Math.max(0, parseInt(p.officeSupport, 10) || (p.hasOffice ? 1 : 0)),
      hasCar: Boolean(p.hasCar),
      hasEducation: Boolean(p.hasEducation),
      hasToys: Boolean(p.hasToys),
      hasSiteGame: Boolean(p.hasSiteGame),
      awardTitle: String(p.awardTitle || "").trim(),
      customUrl: String(p.customUrl || "").trim()
    };
  }

  function esc(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function loadRoster() {
    var baseList = [];
    if (global.WRAPPED_VOLUNTEERS_2026) {
      Object.keys(global.WRAPPED_VOLUNTEERS_2026).forEach(function (k) {
        baseList.push(normalizePerson(global.WRAPPED_VOLUNTEERS_2026[k]));
      });
    } else {
      baseList = DEFAULT_ROSTER.map(normalizePerson);
    }

    try {
      var raw = global.localStorage && global.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) {
          roster = parsed.map(normalizePerson);
          // Automatically merge any newly added volunteers from volunteers-2026.js!
          baseList.forEach(function (bp) {
            if (!findById(bp.id)) roster.push(bp);
          });
          selectedId = roster[roster.length - 1].id;
          return;
        }
      }
    } catch (_) {}

    roster = baseList;
    selectedId = roster.length ? roster[0].id : 1042;
  }

  function saveRoster() {
    try {
      if (global.localStorage) {
        global.localStorage.setItem(STORAGE_KEY, JSON.stringify(roster));
      }
    } catch (_) {}
  }

  function findById(id) {
    var num = Number(id);
    for (var i = 0; i < roster.length; i++) {
      if (Number(roster[i].id) === num) return roster[i];
    }
    return null;
  }

  function buildTargetUrl(person) {
    if (person.customUrl && person.customUrl.trim()) {
      return person.customUrl.trim();
    }
    return "./wrapped-2026.html?id=" + encodeURIComponent(String(person.id));
  }

  function formatPersonMeta(p) {
    if (p.customUrl) return "Özel hedef link";
    var parts = [];
    if (p.taken > 0) parts.push(p.taken + " alım");
    if (p.fulfilled > 0) parts.push(p.fulfilled + " gerç.");
    if (p.familyCalls > 0) parts.push(p.familyCalls + " arama");
    if (p.hasCar) parts.push("araç");
    if (p.events > 0) parts.push("etkinlik");
    if (p.hospitalVisits > 0) parts.push("hastane");
    if (p.officeSupport > 0) parts.push("ofis");
    if (p.hasEducation) parts.push("eğitim");
    if (p.hasToys) parts.push("oyuncak");
    if (p.hasSiteGame) parts.push("oyun");
    if (p.awardTitle) parts.push(p.awardTitle);
    if (parts.length === 0) return "Henüz katkı girilmedi";
    return parts.join(" · ");
  }

  function exportVolunteersJsFile() {
    var map = {};
    for (var i = 0; i < roster.length; i++) {
      var p = normalizePerson(roster[i]);
      map[p.id] = {
        fullName: p.fullName,
        wishTakenCount: p.taken,
        wishFulfilledCount: p.fulfilled,
        familyCallsCount: p.familyCalls,
        hasEvent: p.events > 0,
        hasHospital: p.hospitalVisits > 0,
        hasOffice: p.officeSupport > 0,
        hasCar: p.hasCar,
        hasEducation: p.hasEducation,
        hasToys: p.hasToys,
        hasSiteGame: p.hasSiteGame,
        awardTitle: p.awardTitle || "",
        customUrl: p.customUrl || ""
      };
    }
    var content =
      "/* Make-A-Wish Wrapped 2026 — Statik Gönüllü Verisi (Vercel için hazır)\n" +
      "   Üretilme: " + new Date().toISOString() + " · Toplam: " + roster.length + " kişi */\n" +
      "(function (global) {\n" +
      '  "use strict";\n' +
      "  global.WRAPPED_VOLUNTEERS_2026 = " + JSON.stringify(map, null, 2) + ";\n" +
      "})(window);\n";
    var blob = new Blob([content], { type: "application/javascript;charset=utf-8" });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = "volunteers-2026.js";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 1200);
  }

  function nextUniqueId() {
    for (var tries = 0; tries < 50; tries++) {
      var cand = 1000 + Math.floor(Math.random() * 58000);
      if (!findById(cand)) return cand;
    }
    return 5000 + roster.length;
  }

  function init() {
    loadRoster();

    var tabBtns = document.querySelectorAll("[data-rs-tab]");
    var panels = document.querySelectorAll("[data-rs-panel]");
    var peopleList = document.getElementById("rsPeopleList");
    var peopleCount = document.getElementById("rsPeopleCount");
    var previewCanvas = document.getElementById("rsPreviewCanvas");
    var captionInput = document.getElementById("rsCaptionInput");
    var showNameCheck = document.getElementById("rsShowNameCheck");
    var genStatus = document.getElementById("rsGenStatus");

    var personForm = document.getElementById("rsPersonForm");
    var btnNewMode = document.getElementById("rsBtnNewMode");
    var formTitle = document.getElementById("rsFormTitle");
    var formIdBadge = document.getElementById("rsFormIdBadge");
    var inputName = document.getElementById("rsInputName");
    var inputTaken = document.getElementById("rsInputTaken");
    var inputFul = document.getElementById("rsInputFul");
    var inputEvents = document.getElementById("rsInputEvents");
    var inputHospital = document.getElementById("rsInputHospital");
    var inputOffice = document.getElementById("rsInputOffice");
    var inputUrl = document.getElementById("rsInputUrl");
    var btnSavePerson = document.getElementById("rsBtnSavePerson");
    var btnDeletePerson = document.getElementById("rsBtnDeletePerson");
    var btnExportJs = document.getElementById("rsBtnExportJs");

    var btnPng = document.getElementById("rsBtnPng");
    var btnSvg = document.getElementById("rsBtnSvg");
    var btnSelfTest = document.getElementById("rsBtnSelfTest");
    var btnOpenWrapped = document.getElementById("rsBtnOpenWrapped");

    // Scanner elements
    var videoEl = document.getElementById("rsVideo");
    var camPlaceholder = document.getElementById("rsCamPlaceholder");
    var reticleBox = document.getElementById("rsReticleBox");
    var reticleHint = document.getElementById("rsReticleHint");
    var btnStartCam = document.getElementById("rsBtnStartCam");
    var btnStopCam = document.getElementById("rsBtnStopCam");
    var photoInput = document.getElementById("rsPhotoInput");
    var debugCheck = document.getElementById("rsDebugCheck");
    var autoNavCheck = document.getElementById("rsAutoNavCheck");
    var debugWrap = document.getElementById("rsDebugWrap");
    var debugCanvas = document.getElementById("rsDebugCanvas");
    var scanStatus = document.getElementById("rsScanStatus");
    var resultCard = document.getElementById("rsResultCard");
    var resultName = document.getElementById("rsResultName");
    var resultSub = document.getElementById("rsResultSub");
    var resultGoBtn = document.getElementById("rsResultGoBtn");

    function switchTab(name) {
      tabBtns.forEach(function (b) { b.classList.toggle("is-active", b.getAttribute("data-rs-tab") === name); });
      panels.forEach(function (p) { p.classList.toggle("is-active", p.getAttribute("data-rs-panel") === name); });
      if (name !== "scanner" && cameraCtrl && cameraCtrl.isRunning()) {
        stopCameraUi();
      }
    }

    tabBtns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        switchTab(btn.getAttribute("data-rs-tab"));
      });
    });

    function getCurrentRenderOptions() {
      var person = findById(selectedId) || roster[0];
      return {
        id: person.id,
        fullName: person.fullName,
        caption: captionInput ? captionInput.value : undefined,
        showName: Boolean(showNameCheck && showNameCheck.checked),
        width: 1600,
        height: 660
      };
    }

    function fillFormForSelected() {
      var person = findById(selectedId) || roster[0];
      if (!person) return;
      formMode = "edit";
      if (formTitle) formTitle.textContent = "Seçili Kişiyi Düzenle";
      if (formIdBadge) formIdBadge.textContent = "#" + person.id;
      if (inputName) inputName.value = person.fullName;
      if (inputTaken) inputTaken.value = String(person.taken);
      if (inputFul) inputFul.value = String(person.fulfilled);
      if (inputEvents) inputEvents.value = String(person.events);
      if (inputHospital) inputHospital.value = String(person.hospitalVisits);
      if (inputOffice) inputOffice.value = String(person.officeSupport);
      if (inputUrl) inputUrl.value = person.customUrl || "";
      if (btnSavePerson) btnSavePerson.innerHTML = '<i class="ph-bold ph-check"></i> Değişiklikleri Kaydet';
      if (btnDeletePerson) {
        btnDeletePerson.style.display = "inline-flex";
        btnDeletePerson.disabled = roster.length <= 1;
      }
    }

    function switchToCreateMode() {
      formMode = "create";
      if (formTitle) formTitle.textContent = "Yeni Kişi Ekle";
      if (formIdBadge) formIdBadge.textContent = "YENİ KOD";
      if (inputName) { inputName.value = ""; inputName.focus(); }
      if (inputTaken) inputTaken.value = "0";
      if (inputFul) inputFul.value = "0";
      if (inputEvents) inputEvents.value = "0";
      if (inputHospital) inputHospital.value = "0";
      if (inputOffice) inputOffice.value = "0";
      if (inputUrl) inputUrl.value = "";
      if (btnSavePerson) btnSavePerson.innerHTML = '<i class="ph-bold ph-plus"></i> Ekle &amp; Ritim Kodu Üret';
      if (btnDeletePerson) btnDeletePerson.style.display = "none";
    }

    function renderPeopleList() {
      if (peopleCount) peopleCount.textContent = String(roster.length);
      if (!peopleList) return;
      peopleList.innerHTML = roster.map(function (p) {
        return (
          '<button type="button" class="rs-person-btn' + (p.id === selectedId ? " is-selected" : "") + '" data-pid="' + p.id + '">' +
            '<div>' +
              '<div class="rs-person-name">' + esc(p.fullName) + "</div>" +
              '<div class="rs-person-meta">' + esc(formatPersonMeta(p)) + "</div>" +
            "</div>" +
            '<span class="rs-person-id">#' + esc(p.id) + "</span>" +
          "</button>"
        );
      }).join("");

      peopleList.querySelectorAll("[data-pid]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          selectedId = Number(btn.getAttribute("data-pid"));
          renderPeopleList();
          fillFormForSelected();
          renderSelectedWaveform();
        });
      });
    }

    function renderSelectedWaveform() {
      var person = findById(selectedId) || roster[0];
      if (!person || !previewCanvas || !global.WrappedRhythmRenderer) return;
      var opts = getCurrentRenderOptions();
      var enc = global.WrappedRhythmRenderer.drawToCanvas(previewCanvas, opts);
      var targetUrl = buildTargetUrl(person);
      if (btnOpenWrapped) btnOpenWrapped.href = targetUrl;
      if (genStatus && enc) {
        genStatus.className = "rs-status-box";
        genStatus.innerHTML =
          "<strong>" + esc(person.fullName) + "</strong> için benzersiz 25 iğneli Dernek Ritmi hazır (Kod <strong>#" + enc.id +
          "</strong> · CRC: <code>0x" + enc.crc.toString(16).toUpperCase().padStart(2, "0") + "</code>). " +
          "Okutulunca açılacak hedef: <code>" + esc(targetUrl) + "</code>";
      }
    }

    if (captionInput) captionInput.addEventListener("input", renderSelectedWaveform);
    if (showNameCheck) showNameCheck.addEventListener("change", renderSelectedWaveform);

    if (btnPng) {
      btnPng.addEventListener("click", function () {
        global.WrappedRhythmRenderer.downloadPng(getCurrentRenderOptions());
      });
    }
    if (btnSvg) {
      btnSvg.addEventListener("click", function () {
        global.WrappedRhythmRenderer.downloadSvg(getCurrentRenderOptions());
      });
    }

    // One-click optical decode self-test (feeds rendered canvas directly through the computer vision scanner!)
    if (btnSelfTest) {
      btnSelfTest.addEventListener("click", function () {
        var decoded = global.WrappedRhythmScanner.decodeSource(previewCanvas, {});
        if (decoded && decoded.id === selectedId) {
          var matched = findById(decoded.id);
          genStatus.className = "rs-status-box is-ok";
          genStatus.innerHTML =
            "✓ <strong>Optik Doğrulama Başarılı!</strong> Tarayıcı motoru bu görseli <strong>" +
            esc(matched ? matched.fullName : ("#" + decoded.id)) + "</strong> (#" + decoded.id +
            ") olarak %100 doğru çözdü (Güven: %" + Math.round(decoded.confidence * 100) + ").";
        } else {
          genStatus.className = "rs-status-box is-err";
          genStatus.textContent = "Optik doğrulama eşleşmedi — lütfen yeniden deneyin.";
        }
      });
    }

    if (btnNewMode) {
      btnNewMode.addEventListener("click", switchToCreateMode);
    }

    if (btnExportJs) {
      btnExportJs.addEventListener("click", function () {
        exportVolunteersJsFile();
        if (genStatus) {
          genStatus.className = "rs-status-box is-ok";
          genStatus.innerHTML =
            "✓ <strong>volunteers-2026.js</strong> indirildi (" + roster.length +
            " kişi). Bu dosyayı Vercel reposuna koyduğunda tüm telefonlarda bu güncel veriler açılır.";
        }
      });
    }

    if (btnDeletePerson) {
      btnDeletePerson.addEventListener("click", function () {
        if (roster.length <= 1) return;
        var target = findById(selectedId);
        if (!target) return;
        roster = roster.filter(function (p) { return Number(p.id) !== Number(selectedId); });
        selectedId = roster[0].id;
        saveRoster();
        renderPeopleList();
        fillFormForSelected();
        renderSelectedWaveform();
        if (genStatus) {
          genStatus.className = "rs-status-box";
          genStatus.innerHTML = "<strong>" + esc(target.fullName) + "</strong> listeden kaldırıldı.";
        }
      });
    }

    // Save edits to selected person (preserving their Rhythm ID!) OR create new person
    if (personForm) {
      personForm.addEventListener("submit", function (e) {
        e.preventDefault();
        var name = (inputName.value || "").trim();
        if (!name) return;

        var fields = {
          fullName: name,
          taken: Math.max(0, parseInt(inputTaken.value, 10) || 0),
          fulfilled: Math.max(0, parseInt(inputFul.value, 10) || 0),
          events: Math.max(0, parseInt(inputEvents.value, 10) || 0),
          hospitalVisits: Math.max(0, parseInt(inputHospital.value, 10) || 0),
          officeSupport: Math.max(0, parseInt(inputOffice.value, 10) || 0),
          customUrl: (inputUrl.value || "").trim()
        };

        if (formMode === "edit") {
          var existing = findById(selectedId);
          if (existing) {
            existing.fullName = fields.fullName;
            existing.taken = fields.taken;
            existing.fulfilled = fields.fulfilled;
            existing.events = fields.events;
            existing.hospitalVisits = fields.hospitalVisits;
            existing.officeSupport = fields.officeSupport;
            existing.customUrl = fields.customUrl;
            saveRoster();
            renderPeopleList();
            fillFormForSelected();
            renderSelectedWaveform();
            if (genStatus) {
              genStatus.className = "rs-status-box is-ok";
              genStatus.innerHTML =
                "✓ <strong>" + esc(existing.fullName) + "</strong> güncellendi. Ritim Kodu (<strong>#" +
                existing.id + "</strong>) değişmedi — ödül baskısını yenilemene gerek yok!";
            }
            return;
          }
        }

        // Create mode: mint new unique ID
        var created = normalizePerson(Object.assign({ id: nextUniqueId() }, fields));
        roster.unshift(created);
        selectedId = created.id;
        saveRoster();
        renderPeopleList();
        fillFormForSelected();
        renderSelectedWaveform();
        if (genStatus) {
          genStatus.className = "rs-status-box is-ok";
          genStatus.innerHTML =
            "✓ <strong>" + esc(created.fullName) + "</strong> eklendi ve benzersiz Dernek Ritmi (<strong>#" +
            created.id + "</strong>) üretildi.";
        }
      });
    }

    // Scanner handling
    function setReticleUi(state, text) {
      if (reticleBox) {
        reticleBox.classList.toggle("is-seeing", state === "seeing");
        reticleBox.classList.toggle("is-locking", state === "locking");
        reticleBox.classList.toggle("is-locked", state === "locked");
      }
      if (reticleHint && text) {
        reticleHint.textContent = text;
      }
    }

    function handleDecoded(decoded, sourceLabel) {
      if (autoRedirectTimer) {
        clearTimeout(autoRedirectTimer);
        autoRedirectTimer = null;
      }

      if (navigator.vibrate) {
        try { navigator.vibrate(55); } catch (_) {}
      }

      var person = findById(decoded.id);
      if (!person) {
        setReticleUi("seeing", "Kod #" + decoded.id + " okundu (bu cihazda kayıtlı değil)");
        scanStatus.className = "rs-status-box is-err";
        scanStatus.innerHTML =
          "Kod okundu (<strong>#" + decoded.id + "</strong>) ancak bu cihazdaki listede kayıtlı kişi bulunamadı.";
        if (resultCard) resultCard.classList.remove("is-show");
        return;
      }

      setReticleUi("locked", "✓ " + person.fullName + " okundu!");

      var targetUrl = buildTargetUrl(person);
      var flipTxt = decoded.flipped ? " · 180° ters çevrildi" : "";
      var repairTxt = decoded.repaired > 0 ? (" · " + decoded.repaired + " iğne onarıldı") : "";

      scanStatus.className = "rs-status-box is-ok";
      scanStatus.innerHTML =
        "✓ <strong>" + esc(sourceLabel) + " ile kilitlendi!</strong> Kod <strong>#" + decoded.id +
        "</strong> (Güven: %" + Math.round(decoded.confidence * 100) + flipTxt + repairTxt + ").";

      if (resultCard && resultName && resultSub && resultGoBtn) {
        resultName.textContent = "✦ " + person.fullName;
        resultSub.textContent = person.customUrl
          ? ("Hedef: " + person.customUrl)
          : formatPersonMeta(person);
        resultGoBtn.href = targetUrl;
        resultCard.classList.add("is-show");
      }

      if (autoNavCheck && autoNavCheck.checked) {
        stopCameraUi();
        setReticleUi("locked", "✓ " + person.fullName + " açılıyor…");
        autoRedirectTimer = setTimeout(function () {
          global.location.href = targetUrl;
        }, 700);
      } else {
        setTimeout(function () {
          if (reticleBox) reticleBox.classList.remove("is-locked");
        }, 1200);
      }
    }

    function stopCameraUi() {
      if (cameraCtrl) cameraCtrl.stop();
      if (camPlaceholder) camPlaceholder.classList.remove("is-hidden");
      if (btnStartCam) btnStartCam.disabled = false;
      if (btnStopCam) btnStopCam.disabled = true;
      setReticleUi("idle", "Siyah ritim dalgasını yatay olarak çerçeveye hizala");
    }

    cameraCtrl = global.WrappedRhythmScanner.createCameraScanner(videoEl, {
      reticleEl: reticleBox,
      requiredStreak: 2,
      getDebugCanvas: function () { return (debugCheck && debugCheck.checked) ? debugCanvas : null; },
      onStatus: function (state) {
        if (state === "locking") {
          setReticleUi("locking", "Kilitleniyor… Sabit tut");
        } else if (state === "seeing") {
          setReticleUi("seeing", "Dalga görüldü · Sabit tut…");
        } else if (state === "edge") {
          setReticleUi("idle", "Biraz yakınlaştır — sadece beyaz kart kutuda olsun");
        } else if (state === "searching") {
          setReticleUi("idle", "Taranıyor… Siyah dalgayı sarı kutuya hizala");
        }
      },
      onDetect: function (decoded) {
        handleDecoded(decoded, "Canlı Kamera");
      }
    });

    if (btnStartCam) {
      btnStartCam.addEventListener("click", function () {
        scanStatus.className = "rs-status-box";
        scanStatus.textContent = "Kamera açılıyor... Ödülün üzerindeki siyah ritim dalgasını sarı kutuya hizala.";
        btnStartCam.disabled = true;
        cameraCtrl.start().then(function () {
          if (camPlaceholder) camPlaceholder.classList.add("is-hidden");
          if (btnStopCam) btnStopCam.disabled = false;
          scanStatus.textContent = "Kamera aktif! Siyah ritim dalgasını sarı çerçeve içine yatay hizala.";
        }).catch(function (err) {
          btnStartCam.disabled = false;
          scanStatus.className = "rs-status-box is-err";
          scanStatus.textContent = "Kamera açılamadı: " + (err && err.message ? err.message : "İzin reddedildi.");
        });
      });
    }

    if (btnStopCam) {
      btnStopCam.addEventListener("click", function () {
        stopCameraUi();
        scanStatus.className = "rs-status-box";
        scanStatus.textContent = "Kamera durduruldu.";
      });
    }

    if (debugCheck && debugWrap) {
      debugCheck.addEventListener("change", function () {
        debugWrap.classList.toggle("is-show", debugCheck.checked);
      });
    }

    // Upload / Photo Decode Fallback (Works with downloaded PNG or real phone camera photo!)
    if (photoInput) {
      photoInput.addEventListener("change", function () {
        var file = photoInput.files && photoInput.files[0];
        if (!file) return;
        var reader = new FileReader();
        reader.onload = function (ev) {
          var img = new Image();
          img.onload = function () {
            var decoded = global.WrappedRhythmScanner.decodeSource(img, {
              debugCanvas: (debugCheck && debugCheck.checked) ? debugCanvas : null
            });
            if (decoded) {
              handleDecoded(decoded, "Fotoğraf");
            } else {
              scanStatus.className = "rs-status-box is-err";
              scanStatus.textContent = "Bu fotoğrafta geçerli bir Dernek Ritmi kodu bulunamadı. Dalganın yatay ve net göründüğünden emin ol.";
              if (resultCard) resultCard.classList.remove("is-show");
            }
          };
          img.src = ev.target.result;
        };
        reader.readAsDataURL(file);
        photoInput.value = "";
      });
    }

    renderPeopleList();
    fillFormForSelected();
    renderSelectedWaveform();
  }

  document.addEventListener("DOMContentLoaded", init);
})(window);
