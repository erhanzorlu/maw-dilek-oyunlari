/* ==========================================================================
   @module 06-scene6-community.js
   @owns   Scene 6 ("Birlikte Yarattığımız Mucize" — Dernek Geneli 2026)
           60fps Precision Starry Turkey Map (Natural Earth 50m Anatolia +
           Thrace + Island Geometry from 06b-turkey-geo.js) with exact GPS
           volunteer city beacons, silk-thin golden unity arcs, rising dream
           sparks, live kinetic national totals & Mod A / Mod B support.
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

  function formatTr(n) {
    return Math.round(Number(n) || 0).toLocaleString("tr-TR");
  }

  // Graceful unity arcs linking real GPS city hubs across Turkey
  var UNITY_LINKS = [
    [0, 3], [0, 2], [0, 1], [1, 3], [2, 5], [3, 5], [3, 8],
    [3, 10], [3, 9], [8, 12], [9, 11], [9, 14], [12, 13], [13, 15], [14, 15]
  ];

  function stopScene() {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    cleanupListeners.forEach(function (fn) { fn(); });
    cleanupListeners = [];
    isPaused = false;
  }

  function startTurkeyConstellationCanvas(canvas, counters, targets) {
    if (!canvas || !canvas.getContext) return;
    var geo = global.WRAPPED_TURKEY_GEO;
    if (!geo || !geo.polys || !geo.polys.length) return;

    var ctx = canvas.getContext("2d");
    var dpr = Math.min(global.devicePixelRatio || 1, 2);
    var rect = canvas.getBoundingClientRect();
    var w = Math.max(300, rect.width || 410);
    var h = Math.max(540, rect.height || 730);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    var reducedMotion = Boolean(global.matchMedia && global.matchMedia("(prefers-reduced-motion: reduce)").matches);

    // True geographic aspect ratio (cos 39 deg = 0.4208) inside upper sanctuary
    var mapW = Math.min(w * 0.89, 372);
    var mapH = mapW * (geo.aspect || 0.4208);
    var mapX = (w - mapW) * 0.5;
    var mapY = h * 0.145;

    var projectedPolys = geo.polys.map(function (poly) {
      return poly.map(function (pt) {
        return {
          x: mapX + pt[0] * mapW,
          y: mapY + pt[1] * mapH
        };
      });
    });

    var beaconPts = (geo.cities || []).map(function (b, idx) {
      return {
        name: b.name,
        x: mapX + b.x * mapW,
        y: mapY + b.y * mapH,
        major: Boolean(b.major),
        delay: 0.25 + idx * 0.07,
        phase: Math.random() * Math.PI * 2,
        speed: 2.2 + Math.random() * 1.8
      };
    });

    // Subtle pointer parallax
    var parallax = { x: 0, y: 0, tx: 0, ty: 0 };
    var onMove = function (e) {
      var r = canvas.getBoundingClientRect();
      var nx = ((e.clientX - r.left) / r.width - 0.5) * 2;
      var ny = ((e.clientY - r.top) / r.height - 0.5) * 2;
      parallax.tx = Math.max(-1, Math.min(1, nx)) * 9;
      parallax.ty = Math.max(-1, Math.min(1, ny)) * 6;
    };
    global.addEventListener("pointermove", onMove, { passive: true });
    cleanupListeners.push(function () {
      global.removeEventListener("pointermove", onMove);
    });

    // Background twinkling sky stars
    var skyStars = [];
    for (var s = 0; s < 54; s++) {
      skyStars.push({
        x: Math.random() * w,
        y: Math.random() * h * 0.85,
        r: 0.45 + Math.random() * 1.1,
        phase: Math.random() * Math.PI * 2,
        speed: 1.0 + Math.random() * 1.9,
        warm: Math.random() > 0.45
      });
    }

    // Rising dream sparks lifting organically from Turkish cities
    var risingSparks = [];
    for (var sp = 0; sp < 28; sp++) {
      var host = beaconPts[sp % Math.max(1, beaconPts.length)];
      if (!host) continue;
      risingSparks.push({
        baseX: host.x,
        baseY: host.y,
        x: host.x + (Math.random() - 0.5) * 12,
        y: host.y - Math.random() * 58,
        vy: -0.22 - Math.random() * 0.38,
        vx: (Math.random() - 0.5) * 0.14,
        r: 0.85 + Math.random() * 1.5,
        life: Math.random(),
        phase: Math.random() * Math.PI * 2
      });
    }

    var simTime = reducedMotion ? 3.2 : 0;
    var lastTs = performance.now();
    var countDur = 1.9;

    function updateCounters(t) {
      var prog = Math.min(1, Math.max(0, (t - 0.14) / countDur));
      var ease = 1 - Math.pow(1 - prog, 3.0);
      if (counters.fulfilled) counters.fulfilled.textContent = formatTr(Math.round(targets.fulfilled * ease));
      if (counters.volunteers) counters.volunteers.textContent = formatTr(Math.round(targets.volunteers * ease));
      if (counters.hours) counters.hours.textContent = formatTr(Math.round(targets.hours * ease)) + " saat";
    }

    if (reducedMotion) updateCounters(3.2);

    function drawFourPointStar(x, y, r, color, alpha) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
      ctx.fillStyle = color;
      ctx.shadowColor = color;
      ctx.shadowBlur = r * 2.6;
      ctx.beginPath();
      var ir = r * 0.28;
      for (var k = 0; k < 8; k++) {
        var a = (k * Math.PI) / 4;
        var rad = k % 2 === 0 ? r : ir;
        var px = x + Math.cos(a) * rad;
        var py = y + Math.sin(a) * rad;
        if (k === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    function tracePolygons() {
      ctx.beginPath();
      for (var p = 0; p < projectedPolys.length; p++) {
        var pts = projectedPolys[p];
        for (var i = 0; i < pts.length; i++) {
          if (i === 0) ctx.moveTo(pts[i].x, pts[i].y);
          else ctx.lineTo(pts[i].x, pts[i].y);
        }
        ctx.closePath();
      }
    }

    function frame(now) {
      var dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;
      if (!isPaused) simTime += dt;

      parallax.x += (parallax.tx - parallax.x) * 0.055;
      parallax.y += (parallax.ty - parallax.y) * 0.055;

      updateCounters(simTime);

      ctx.clearRect(0, 0, w, h);

      // 1. Background Twinkling Stars
      for (var i = 0; i < skyStars.length; i++) {
        var st = skyStars[i];
        var sa = 0.12 + 0.36 * (0.5 + 0.5 * Math.sin(simTime * st.speed + st.phase));
        ctx.fillStyle = (st.warm ? "rgba(255, 238, 182, " : "rgba(206, 240, 255, ") + sa.toFixed(3) + ")";
        ctx.beginPath();
        ctx.arc(st.x + parallax.x * 0.2, st.y + parallax.y * 0.2, st.r, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.save();
      ctx.translate(parallax.x * 0.6, parallax.y * 0.5);

      var mapCx = mapX + mapW * 0.5;
      var mapCy = mapY + mapH * 0.5;
      var reveal = Math.min(1, Math.max(0, (simTime - 0.08) / 1.15));

      // 2. Soft Luminous Sky-Gold Halo behind Turkey
      var mapHalo = ctx.createRadialGradient(mapCx, mapCy, 14, mapCx, mapCy, mapW * 0.58);
      mapHalo.addColorStop(0, "rgba(255, 234, 162, " + (0.24 * reveal).toFixed(3) + ")");
      mapHalo.addColorStop(0.48, "rgba(82, 204, 255, " + (0.18 * reveal).toFixed(3) + ")");
      mapHalo.addColorStop(1, "rgba(0, 74, 168, 0)");
      ctx.fillStyle = mapHalo;
      ctx.beginPath();
      ctx.ellipse(mapCx, mapCy, mapW * 0.62, mapH * 0.9, 0, 0, Math.PI * 2);
      ctx.fill();

      // 3. Precision Natural Earth Turkey Silhouette (Anatolia + Thrace + Island)
      ctx.save();
      tracePolygons();

      // Rich illuminated frosted-sapphire & champagne landmass fill
      var fillGrad = ctx.createLinearGradient(mapX, mapY, mapX + mapW, mapY + mapH);
      fillGrad.addColorStop(0, "rgba(170, 232, 255, " + (0.22 * reveal).toFixed(3) + ")");
      fillGrad.addColorStop(0.5, "rgba(255, 236, 174, " + (0.25 * reveal).toFixed(3) + ")");
      fillGrad.addColorStop(1, "rgba(154, 224, 255, " + (0.19 * reveal).toFixed(3) + ")");
      ctx.fillStyle = fillGrad;
      ctx.fill();

      // Subtle inner elevation highlight shimmer sweeping gently left-to-right
      ctx.save();
      ctx.clip();
      var sweepX = mapX + ((simTime * 0.16) % 1.6 - 0.3) * mapW;
      var shimmer = ctx.createLinearGradient(sweepX - 60, mapY, sweepX + 60, mapY + mapH);
      shimmer.addColorStop(0, "rgba(255, 248, 214, 0)");
      shimmer.addColorStop(0.5, "rgba(255, 248, 214, " + (0.18 * reveal).toFixed(3) + ")");
      shimmer.addColorStop(1, "rgba(255, 248, 214, 0)");
      ctx.fillStyle = shimmer;
      ctx.fillRect(mapX, mapY, mapW, mapH);
      ctx.restore();

      // Razor-sharp golden coastline stroke (shows real Bosphorus, Aegean bays, Antalya, Hatay, Sinop!)
      ctx.lineJoin = "round";
      ctx.lineCap = "round";
      ctx.strokeStyle = "rgba(255, 240, 186, " + (0.78 * reveal).toFixed(3) + ")";
      ctx.lineWidth = 1.25;
      ctx.shadowColor = "rgba(255, 222, 126, 0.85)";
      ctx.shadowBlur = 9;
      ctx.stroke();
      ctx.restore();

      // 4. Delicate Silk-Thin Golden Unity Arcs connecting volunteer cities
      var linkProg = Math.min(1, Math.max(0, (simTime - 0.5) / 1.0));
      if (linkProg > 0 && beaconPts.length >= 16) {
        ctx.save();
        ctx.strokeStyle = "rgba(255, 240, 184, " + (0.3 * linkProg).toFixed(3) + ")";
        ctx.lineWidth = 0.8;
        for (var l = 0; l < UNITY_LINKS.length; l++) {
          var a = beaconPts[UNITY_LINKS[l][0]];
          var b = beaconPts[UNITY_LINKS[l][1]];
          var midX = (a.x + b.x) * 0.5;
          var midY = (a.y + b.y) * 0.5 - 9;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.quadraticCurveTo(midX, midY, b.x, b.y);
          ctx.stroke();
        }
        ctx.restore();
      }

      // 5. Glowing GPS City Volunteer Beacons across Turkey
      for (var bi = 0; bi < beaconPts.length; bi++) {
        var bc = beaconPts[bi];
        if (simTime < bc.delay) continue;
        var bFade = Math.min(1, (simTime - bc.delay) / 0.45);
        var pulse = 0.68 + 0.32 * Math.sin(simTime * bc.speed + bc.phase);

        var auraR = bc.major ? 14 : 8.5;
        var bg = ctx.createRadialGradient(bc.x, bc.y, 1, bc.x, bc.y, auraR);
        bg.addColorStop(0, "rgba(255, 246, 204, " + (0.68 * bFade * pulse).toFixed(3) + ")");
        bg.addColorStop(1, "rgba(255, 212, 92, 0)");
        ctx.fillStyle = bg;
        ctx.beginPath();
        ctx.arc(bc.x, bc.y, auraR, 0, Math.PI * 2);
        ctx.fill();

        drawFourPointStar(
          bc.x,
          bc.y,
          bc.major ? 4.8 * (0.9 + pulse * 0.16) : 3.0,
          bc.major ? "#fffdf0" : "#dff5ff",
          bFade * (0.78 + pulse * 0.22)
        );
      }

      // 6. Gentle Rising Wish-Sparks floating upward off Turkey into the sky
      for (var rIdx = 0; rIdx < risingSparks.length; rIdx++) {
        var rs = risingSparks[rIdx];
        if (!isPaused) {
          rs.x += rs.vx + Math.sin(simTime * 1.4 + rs.phase) * 0.1;
          rs.y += rs.vy;
          rs.life -= dt * 0.34;
          if (rs.life <= 0) {
            rs.x = rs.baseX + (Math.random() - 0.5) * 10;
            rs.y = rs.baseY;
            rs.life = 0.8 + Math.random() * 0.3;
          }
        }
        var ra = Math.sin(rs.life * Math.PI) * 0.72 * reveal;
        if (ra > 0.02) {
          ctx.fillStyle = "rgba(255, 242, 192, " + ra.toFixed(3) + ")";
          ctx.beginPath();
          ctx.arc(rs.x, rs.y, rs.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      ctx.restore();

      if (!reducedMotion) {
        rafId = requestAnimationFrame(frame);
      }
    }

    rafId = requestAnimationFrame(frame);
  }

  function mount(container, data) {
    stopScene();
    var cs = (data && data.communitySummary) || {
      year: 2026,
      totalWishesFulfilled: 312,
      totalWishesTaken: 1240,
      totalVolunteerHours: 4850,
      activeVolunteerCount: 420
    };
    var isCommunityOnly = Boolean(data && data.viewerMode === "community");

    var subCopy = isCommunityOnly
      ? "Bu büyük ailenin parçası olduğun için teşekkürler. 2027'de gökyüzünde senin yıldızın da parlayacak."
      : "Senin yaktığın ışık, Türkiye'nin dört bir yanındaki yüzlerce gönüllünün ışığıyla birleşti.";

    var modBBadge = isCommunityOnly
      ? '<div class="wr-s6-modb-badge">✦ 2027\'de yeni dilek yolculuklarında buluşalım</div>'
      : "";

    container.innerHTML =
      '<div class="wr-s6">' +
        '<canvas class="wr-s6-canvas" id="wrS6Canvas" aria-hidden="true"></canvas>' +
        '<div class="wr-s6-scrim" aria-hidden="true"></div>' +

        '<div class="wr-s6-map-space" aria-hidden="true"></div>' +

        '<div class="wr-s6-content">' +
          '<div class="wr-s6-eyebrow">✦ BİRLİKTE YARATTIĞIMIZ MUCİZE ✦</div>' +

          '<div class="wr-s6-hero-stat">' +
            '<div class="wr-s6-big-num" id="wrS6Fulfilled">0</div>' +
            '<div class="wr-s6-big-label">★ ' + esc(cs.year || 2026) + " GERÇEKLEŞEN DİLEK</div>" +
          "</div>" +

          '<div class="wr-s6-stats-row">' +
            '<div class="wr-s6-stat-card">' +
              '<div class="wr-s6-stat-val" id="wrS6Volunteers">0</div>' +
              '<div class="wr-s6-stat-lbl">Aktif Gönüllü</div>' +
            "</div>" +
            '<div class="wr-s6-stat-card">' +
              '<div class="wr-s6-stat-val" id="wrS6Hours">0 saat</div>' +
              '<div class="wr-s6-stat-lbl">Toplam Gönüllü Emeği</div>' +
            "</div>" +
          "</div>" +

          '<h2 class="wr-s6-headline">Türkiye\'nin dört bir yanında <em>tek bir gökyüzünde</em> buluştuk.</h2>' +
          '<p class="wr-s6-sub">' + esc(subCopy) + "</p>" +
          modBBadge +
        "</div>" +
      "</div>";

    var canvas = container.querySelector("#wrS6Canvas");
    var counters = {
      fulfilled: container.querySelector("#wrS6Fulfilled"),
      volunteers: container.querySelector("#wrS6Volunteers"),
      hours: container.querySelector("#wrS6Hours")
    };
    var targets = {
      fulfilled: Number(cs.totalWishesFulfilled) || 312,
      volunteers: Number(cs.activeVolunteerCount) || 420,
      hours: Number(cs.totalVolunteerHours) || 4850
    };

    requestAnimationFrame(function () {
      startTurkeyConstellationCanvas(canvas, counters, targets);
    });
  }

  function setPaused(paused) {
    isPaused = Boolean(paused);
  }

  global.WrappedScene6 = {
    id: "scene6",
    theme: "scene6",
    durationMs: 8000,
    mount: mount,
    unmount: stopScene,
    setPaused: setPaused
  };
})(window);
