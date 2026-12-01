/* ==========================================================================
   @module 12-rhythm-scanner.js
   @owns   Make-A-Wish "Dernek Ritmi" Optical Computer Vision Scanner
           Decodes 25-spike soundwave rhythm codes from:
             1. Live mobile/desktop camera stream (getUserMedia, 15fps)
             2. Uploaded PNG / JPG / phone-captured photos
           Features:
             - Regional column-adaptive lighting normalization (immune to uneven
               side shadows and rejects light-gray decorative echo wave!)
             - Automatic waveform band isolation (ignores bottom caption text!)
             - Automatic tilt/rotation correction (+/- 12 deg)
             - Multi-offset sub-pixel slot alignment + 3-frame consensus lock
             - Live optional visual debug overlay canvas
   ========================================================================== */
(function (global) {
  "use strict";

  var PROC_W = 640;
  var PROC_H = 360;

  var workCanvas = null;
  var workCtx = null;

  function ensureWorkCanvas() {
    if (!workCanvas) {
      workCanvas = document.createElement("canvas");
      workCanvas.width = PROC_W;
      workCanvas.height = PROC_H;
      workCtx = workCanvas.getContext("2d", { willReadFrequently: true });
    }
    return workCtx;
  }

  // Extract grayscale luma buffer & local column white-paper baseline (85th percentile per column)
  function buildDarkMask(imgData, w, h, darkRatio) {
    var data = imgData.data;
    var luma = new Uint8Array(w * h);
    for (var i = 0, p = 0; i < data.length; i += 4, p++) {
      luma[p] = (data[i] * 77 + data[i + 1] * 150 + data[i + 2] * 29) >> 8;
    }

    // Compute per-column local paper brightness (sampled every 4px vertically)
    var colBg = new Float32Array(w);
    var sampleBuf = [];
    for (var x = 0; x < w; x++) {
      sampleBuf.length = 0;
      for (var y = 0; y < h; y += 4) {
        sampleBuf.push(luma[y * w + x]);
      }
      sampleBuf.sort(function (a, b) { return a - b; });
      colBg[x] = sampleBuf[Math.floor(sampleBuf.length * 0.86)] || 220;
    }

    // Smooth column baselines horizontally so single dark vertical spikes don't drag background down
    var smoothBg = new Float32Array(w);
    var rad = 22;
    for (var sx = 0; sx < w; sx++) {
      var sum = 0, cnt = 0;
      var x0 = Math.max(0, sx - rad);
      var x1 = Math.min(w - 1, sx + rad);
      for (var k = x0; k <= x1; k += 2) {
        sum += colBg[k];
        cnt++;
      }
      smoothBg[sx] = Math.max(80, sum / Math.max(1, cnt));
    }

    // Threshold: jet-black ink is well below darkRatio * localPaperWhite,
    // while decorative light-gray echo (#c9cdd4 ~ 0.80 * paperWhite) is completely rejected!
    var mask = new Uint8Array(w * h);
    for (var yy = 0; yy < h; yy++) {
      var rowOff = yy * w;
      for (var xx = 0; xx < w; xx++) {
        if (luma[rowOff + xx] < smoothBg[xx] * darkRatio) {
          mask[rowOff + xx] = 1;
        }
      }
    }
    return { mask: mask, luma: luma, colBg: colBg, smoothBg: smoothBg };
  }

  // Identify interior white-paper columns (excludes dark screen/table/plaque bezels on left & right!)
  function detectPaperColumns(mask, w, h, colBg) {
    var colDark = new Int32Array(w);
    var isPaper = new Uint8Array(w);
    var paperCount = 0;
    var inkPaperCount = 0;
    var inkLightCount = 0;

    for (var x = 0; x < w; x++) {
      var d = 0;
      for (var y = 0; y < h; y++) {
        if (mask[y * w + x]) d++;
      }
      colDark[x] = d;
      var bgOk = !colBg || colBg[x] >= 115;
      if (bgOk && d < h * 0.92) {
        isPaper[x] = 1;
        paperCount++;
        if (d >= 3) {
          inkPaperCount++;
          if (d < h * 0.72) inkLightCount++;
        }
      }
    }

    // If most inked paper columns have plenty of white vertical margin (<72% dark), also strip dark card-edge borders (>=72% dark)
    if (inkPaperCount > 0 && inkLightCount >= Math.floor(inkPaperCount * 0.45)) {
      paperCount = 0;
      for (var xx = 0; xx < w; xx++) {
        if (isPaper[xx] && colDark[xx] >= h * 0.72) {
          isPaper[xx] = 0;
        }
        if (isPaper[xx]) paperCount++;
      }
    }

    if (paperCount < Math.floor(w * 0.25)) {
      isPaper.fill(1);
    }
    return isPaper;
  }

  // Isolate candidate horizontal waveform ink bands (excludes dark page/table borders & caption text!)
  function findCandidateBands(mask, w, h, isPaper) {
    var rowCounts = new Int32Array(h);
    var activePaperCols = 0;
    for (var px = 0; px < w; px++) {
      if (!isPaper || isPaper[px]) activePaperCols++;
    }
    for (var y = 0; y < h; y++) {
      var rowOff = y * w;
      var c = 0;
      for (var x = 0; x < w; x++) {
        if (mask[rowOff + x] && (!isPaper || isPaper[x])) c++;
      }
      rowCounts[y] = c;
    }

    var runs = [];
    var inRun = false;
    var runStart = 0;
    var runMass = 0;
    var minRowPx = Math.max(4, Math.floor(activePaperCols * 0.01));

    for (var yy = 0; yy <= h; yy++) {
      var active = yy < h && rowCounts[yy] >= minRowPx;
      if (active && !inRun) {
        inRun = true;
        runStart = yy;
        runMass = rowCounts[yy];
      } else if (active && inRun) {
        runMass += rowCounts[yy];
      } else if (!active && inRun) {
        inRun = false;
        var y0 = runStart;
        var y1 = yy - 1;
        var runH = y1 - y0 + 1;
        if (runH < 14) continue;

        // Estimate active horizontal span & ink density inside this band (on paper columns)
        var minX = w, maxX = -1;
        for (var ry = y0; ry <= y1; ry += 2) {
          var ro = ry * w;
          for (var rx = 0; rx < w; rx++) {
            if (mask[ro + rx] && (!isPaper || isPaper[rx])) {
              if (rx < minX) minX = rx;
              if (rx > maxX) maxX = rx;
            }
          }
        }
        var spanX = Math.max(1, maxX - minX + 1);
        var fillRatio = runMass / (spanX * runH);
        var touchesEdge = (y0 <= 2 || y1 >= h - 3);
        var centerDist = Math.abs(((y0 + y1) * 0.5) - h * 0.5) / h;

        var score = runMass * Math.pow(runH, 1.35);
        // Demote dark screen/table borders touching top/bottom edges and solid dark bars
        if (touchesEdge) score *= 0.14;
        if (fillRatio > 0.72) score *= 0.18;
        score *= (1.28 - centerDist);

        runs.push({
          y0: Math.max(0, y0 - 4),
          y1: Math.min(h - 1, y1 + 4),
          mass: runMass,
          score: score,
          touchesEdge: touchesEdge,
          fillRatio: fillRatio
        });
      }
    }

    runs.sort(function (a, b) { return b.score - a.score; });
    return runs.slice(0, 3);
  }

  function computeTiltForSpan(colCounts, colCenterSum, xMin, xMax, minCol) {
    var span = xMax - xMin;
    var lSum = 0, lW = 0, rSum = 0, rW = 0;
    var lEnd = xMin + Math.floor(span * 0.35);
    var rStart = xMin + Math.floor(span * 0.65);

    for (var cx = xMin; cx <= xMax; cx++) {
      if (colCounts[cx] < minCol) continue;
      if (cx <= lEnd) { lSum += colCenterSum[cx] * colCounts[cx]; lW += colCounts[cx]; }
      else if (cx >= rStart) { rSum += colCenterSum[cx] * colCounts[cx]; rW += colCounts[cx]; }
    }

    var slope = 0;
    if (lW > 10 && rW > 10) {
      var yL = lSum / lW;
      var yR = rSum / rW;
      var dx = span * 0.65;
      slope = (yR - yL) / Math.max(1, dx);
      if (Math.abs(slope) > 0.25) slope = 0;
    }
    return slope;
  }

  // Measure horizontal bounds [xMin, xMax] and mild camera tilt angle inside an isolated waveform band.
  // Excludes dark left/right borders via isPaper & checks interior clusters if bezels touch frame edges.
  function findHorizontalBoundsCandidates(mask, w, band, isPaper) {
    var colCounts = new Int32Array(w);
    var colCenterSum = new Float32Array(w);
    for (var x = 0; x < w; x++) {
      if (isPaper && !isPaper[x]) continue;
      var cnt = 0, ySum = 0;
      for (var y = band.y0; y <= band.y1; y++) {
        if (mask[y * w + x]) {
          cnt++;
          ySum += y;
        }
      }
      colCounts[x] = cnt;
      colCenterSum[x] = cnt > 0 ? ySum / cnt : 0;
    }

    var minCol = 3;
    var xMin = -1, xMax = -1;
    for (var lx = 2; lx < w - 2; lx++) {
      if (colCounts[lx] >= minCol && (colCounts[lx + 1] >= minCol || colCounts[lx + 2] >= minCol)) {
        xMin = lx;
        break;
      }
    }
    for (var rx = w - 3; rx >= 2; rx--) {
      if (colCounts[rx] >= minCol && (colCounts[rx - 1] >= minCol || colCounts[rx - 2] >= minCol)) {
        xMax = rx;
        break;
      }
    }
    if (xMin < 0 || xMax <= xMin + 80) return [];

    var out = [];

    // Check for cleanly separated interior wave cluster (handles dark side rims touching card edge!)
    var clusters = [];
    var inC = false, cStart = 0, cMass = 0, gap = 0;
    for (var cx = xMin; cx <= xMax + 1; cx++) {
      var dark = cx <= xMax && colCounts[cx] >= minCol;
      if (dark) {
        if (!inC) { inC = true; cStart = cx; cMass = 0; }
        cMass += colCounts[cx];
        gap = 0;
      } else if (inC) {
        gap++;
        if (gap >= 6 || cx > xMax) {
          var cEnd = cx - gap;
          if (cEnd - cStart >= 80) {
            clusters.push({ xMin: cStart, xMax: cEnd, mass: cMass });
          }
          inC = false;
          gap = 0;
        }
      }
    }
    if (clusters.length > 1) {
      clusters.sort(function (a, b) { return b.mass - a.mass; });
      var bestC = clusters[0];
      if (bestC.xMin !== xMin || bestC.xMax !== xMax) {
        out.push({
          xMin: bestC.xMin,
          xMax: bestC.xMax,
          slope: computeTiltForSpan(colCounts, colCenterSum, bestC.xMin, bestC.xMax, minCol)
        });
      }
    }

    out.push({
      xMin: xMin,
      xMax: xMax,
      slope: computeTiltForSpan(colCounts, colCenterSum, xMin, xMax, minCol)
    });
    return out;
  }

  // Measure vertical span of each of the 25 spikes inside [xMin, xMax]
  function measure25Spikes(mask, w, h, band, xMin, xMax, slope) {
    var N = global.WrappedRhythmCodec.SPIKE_COUNT;
    var span = xMax - xMin;
    var slotW = span / N;
    var midX = (xMin + xMax) * 0.5;
    var heights = new Array(N);

    for (var i = 0; i < N; i++) {
      // Sample central 54% of each slot to stay well inside the spike body & away from neighbors
      var sx0 = Math.max(0, Math.floor(xMin + (i + 0.23) * slotW));
      var sx1 = Math.min(w - 1, Math.ceil(xMin + (i + 0.77) * slotW));
      var yShift = Math.round((xMin + (i + 0.5) * slotW - midX) * slope);
      var yLow = Math.max(0, band.y0 + yShift);
      var yHigh = Math.min(h - 1, band.y1 + yShift);

      var bestH = 0;
      for (var x = sx0; x <= sx1; x++) {
        var topY = -1, botY = -1;
        for (var y = yLow; y <= yHigh; y++) {
          if (mask[y * w + x]) {
            if (topY < 0) topY = y;
            botY = y;
          }
        }
        if (topY >= 0) {
          var colH = botY - topY + 1;
          if (colH > bestH) bestH = colH;
        }
      }
      heights[i] = bestH;
    }
    return heights;
  }

  // Draw live engineering debug visualization (threshold mask + 25 detected bars)
  function renderDebugView(debugCanvas, mask, w, h, band, bounds, heights, decoded) {
    if (!debugCanvas || !debugCanvas.getContext) return;
    debugCanvas.width = w;
    debugCanvas.height = h;
    var ctx = debugCanvas.getContext("2d");
    var img = ctx.createImageData(w, h);
    for (var i = 0; i < mask.length; i++) {
      var v = mask[i] ? 18 : 244;
      var o = i * 4;
      img.data[o] = v;
      img.data[o + 1] = v;
      img.data[o + 2] = v;
      img.data[o + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);

    if (band && bounds) {
      ctx.strokeStyle = decoded ? "#10b981" : "#f59e0b";
      ctx.lineWidth = 2;
      ctx.strokeRect(bounds.xMin, band.y0, bounds.xMax - bounds.xMin, band.y1 - band.y0);

      if (heights && heights.length === 25) {
        var slotW = (bounds.xMax - bounds.xMin) / 25;
        ctx.fillStyle = decoded ? "rgba(16, 185, 129, 0.52)" : "rgba(0, 130, 223, 0.45)";
        var cy = (band.y0 + band.y1) * 0.5;
        for (var k = 0; k < 25; k++) {
          var x = bounds.xMin + (k + 0.35) * slotW;
          var hh = heights[k] * 0.5;
          ctx.fillRect(x, cy - hh, slotW * 0.3, heights[k]);
        }
      }
    }
  }

  // Estimate dominant orientation angle (degrees) of dark ink via 2nd central moments
  function estimatePrincipalAngleDeg(mask, w, h) {
    var count = 0;
    var sx = 0, sy = 0;
    for (var y = 0; y < h; y++) {
      var off = y * w;
      for (var x = 0; x < w; x++) {
        if (mask[off + x]) {
          sx += x;
          sy += y;
          count++;
        }
      }
    }
    if (count < 80) return 0;
    var mx = sx / count;
    var my = sy / count;

    var mu20 = 0, mu02 = 0, mu11 = 0;
    for (var yy = 0; yy < h; yy++) {
      var roff = yy * w;
      var dy = yy - my;
      for (var xx = 0; xx < w; xx++) {
        if (mask[roff + xx]) {
          var dx = xx - mx;
          mu20 += dx * dx;
          mu02 += dy * dy;
          mu11 += dx * dy;
        }
      }
    }
    if (mu20 <= mu02 * 1.15) return 0;
    var rad = 0.5 * Math.atan2(2 * mu11, mu20 - mu02);
    var deg = (rad * 180) / Math.PI;
    if (Math.abs(deg) > 24) return 0;
    return deg;
  }

  // Draw ROI into workCanvas preserving 1:1 aspect ratio + optional counter-rotation deskew
  function drawFrameDeskewed(ctx, sourceEl, sx, sy, rw, rh, deg) {
    ctx.save();
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, PROC_W, PROC_H);

    // Preserve exact square pixel aspect ratio so tilted spikes never shear!
    var fitScale = Math.min(PROC_W / rw, PROC_H / rh);
    var dw = rw * fitScale;
    var dh = rh * fitScale;

    ctx.translate(PROC_W * 0.5, PROC_H * 0.5);
    if (deg && Math.abs(deg) > 0.25) {
      ctx.rotate((-deg * Math.PI) / 180);
    }
    ctx.drawImage(sourceEl, sx, sy, rw, rh, -dw * 0.5, -dh * 0.5, dw, dh);
    ctx.restore();
    return ctx.getImageData(0, 0, PROC_W, PROC_H);
  }

  // Try decoding a single already-drawn workCanvas frame across adaptive dark ratios & top candidate bands
  function tryDecodeImageData(imgData, ratios, debugCanvas) {
    var lastDebug = null;

    for (var r = 0; r < ratios.length; r++) {
      var res = buildDarkMask(imgData, PROC_W, PROC_H, ratios[r]);
      var isPaper = detectPaperColumns(res.mask, PROC_W, PROC_H, res.colBg);
      var bands = findCandidateBands(res.mask, PROC_W, PROC_H, isPaper);
      if (!bands.length) {
        if (!lastDebug) lastDebug = { mask: res.mask, band: null, bounds: null, heights: null };
        continue;
      }

      for (var bIdx = 0; bIdx < bands.length; bIdx++) {
        var band = bands[bIdx];
        var boundsList = findHorizontalBoundsCandidates(res.mask, PROC_W, band, isPaper);
        if (!boundsList.length) {
          if (!lastDebug) lastDebug = { mask: res.mask, band: band, bounds: null, heights: null };
          continue;
        }

        for (var hIdx = 0; hIdx < boundsList.length; hIdx++) {
          var bounds = boundsList[hIdx];
          var span = bounds.xMax - bounds.xMin;
          var trims = [
            [0, 0],
            [-span * 0.008, span * 0.008],
            [span * 0.006, -span * 0.006],
            [-span * 0.015, span * 0.015]
          ];

          for (var tIdx = 0; tIdx < trims.length; tIdx++) {
            var x0 = Math.max(0, bounds.xMin + trims[tIdx][0]);
            var x1 = Math.min(PROC_W - 1, bounds.xMax + trims[tIdx][1]);
            var heights = measure25Spikes(res.mask, PROC_W, PROC_H, band, x0, x1, bounds.slope);
            if (bIdx === 0 && hIdx === 0 && tIdx === 0 && !lastDebug) {
              lastDebug = { mask: res.mask, band: band, bounds: bounds, heights: heights };
            }
            var decoded = global.WrappedRhythmCodec.decodeHeights(heights);
            if (decoded) {
              if (debugCanvas) {
                renderDebugView(debugCanvas, res.mask, PROC_W, PROC_H, band, { xMin: x0, xMax: x1 }, heights, decoded);
              }
              return { decoded: decoded, debug: lastDebug };
            }
          }
        }
      }
    }
    return { decoded: null, debug: lastDebug };
  }

  // Decode from any image/video/canvas source (with automatic principal-axis tilt deskew!)
  function decodeSource(sourceEl, options) {
    if (!sourceEl || !global.WrappedRhythmCodec) return null;
    var opts = options || {};
    var ctx = ensureWorkCanvas();
    var sw = sourceEl.videoWidth || sourceEl.naturalWidth || sourceEl.width;
    var sh = sourceEl.videoHeight || sourceEl.naturalHeight || sourceEl.height;
    if (!sw || !sh) return null;

    // Optional normalized ROI crop (e.g. live camera guide box)
    var roi = opts.roi || { x: 0, y: 0, w: 1, h: 1 };
    var sx = Math.floor(sw * roi.x);
    var sy = Math.floor(sh * roi.y);
    var rw = Math.max(16, Math.floor(sw * roi.w));
    var rh = Math.max(16, Math.floor(sh * roi.h));

    // Pass 1: Fast 0-degree level pass (solves aligned captures in ~3ms)
    var img0 = drawFrameDeskewed(ctx, sourceEl, sx, sy, rw, rh, 0);
    var baseRatios = opts.fastMode ? [0.54, 0.44] : [0.54, 0.44, 0.62];
    var pass0 = tryDecodeImageData(img0, baseRatios, opts.debugCanvas);
    if (pass0.decoded) {
      pass0.decoded.deskewDeg = 0;
      return pass0.decoded;
    }

    // Pass 2: Automatic principal-axis deskew + small fallback sweep for tilted handheld phone shots
    var estDeg = pass0.debug && pass0.debug.mask
      ? estimatePrincipalAngleDeg(pass0.debug.mask, PROC_W, PROC_H)
      : 0;

    var rawAngles = opts.fastMode
      ? [estDeg, 6, -6]
      : [estDeg, estDeg - 2.5, estDeg + 2.5, 6, -6, 11, -11, 16, -16];

    var tested = [0];
    var deskewRatios = opts.fastMode ? [0.54] : [0.54, 0.44];

    for (var a = 0; a < rawAngles.length; a++) {
      var deg = rawAngles[a];
      if (!isFinite(deg) || Math.abs(deg) < 1.2) continue;
      var duplicate = false;
      for (var t = 0; t < tested.length; t++) {
        if (Math.abs(tested[t] - deg) < 1.8) { duplicate = true; break; }
      }
      if (duplicate) continue;
      tested.push(deg);

      var imgR = drawFrameDeskewed(ctx, sourceEl, sx, sy, rw, rh, deg);
      var passR = tryDecodeImageData(imgR, deskewRatios, opts.debugCanvas);
      if (passR.decoded) {
        passR.decoded.deskewDeg = Math.round(deg * 10) / 10;
        return passR.decoded;
      }
    }

    if (opts.debugCanvas && pass0.debug) {
      renderDebugView(opts.debugCanvas, pass0.debug.mask, PROC_W, PROC_H, pass0.debug.band, pass0.debug.bounds, pass0.debug.heights, null);
    }
    if (typeof opts.onDiagnostics === "function") {
      var dbg = pass0.debug;
      opts.onDiagnostics({
        hasBand: Boolean(dbg && dbg.band && dbg.bounds),
        touchesEdge: Boolean(dbg && dbg.band && dbg.band.touchesEdge)
      });
    }
    return null;
  }

  // Exact mapping of the on-screen reticle box onto the intrinsic video frame
  // accounting for CSS object-fit: cover cropping (critical on portrait mobile cameras!)
  function computeCoverRoi(videoEl, reticleEl, fallbackRoi) {
    if (!videoEl || !reticleEl) return fallbackRoi;
    var vw = videoEl.videoWidth;
    var vh = videoEl.videoHeight;
    var vr = videoEl.getBoundingClientRect();
    var rr = reticleEl.getBoundingClientRect();
    if (!vw || !vh || !vr.width || !vr.height || !rr.width || !rr.height) {
      return fallbackRoi;
    }

    var scale = Math.max(vr.width / vw, vr.height / vh);
    var renderedW = vw * scale;
    var renderedH = vh * scale;
    var offsetX = (vr.width - renderedW) * 0.5;
    var offsetY = (vr.height - renderedH) * 0.5;

    var rx0 = (rr.left - vr.left - offsetX) / scale;
    var ry0 = (rr.top - vr.top - offsetY) / scale;
    var rx1 = (rr.right - vr.left - offsetX) / scale;
    var ry1 = (rr.bottom - vr.top - offsetY) / scale;

    // Slight breathing margin so slightly-oversized waves still decode smoothly
    var padX = (rx1 - rx0) * 0.03;
    var padY = (ry1 - ry0) * 0.06;
    rx0 = Math.max(0, rx0 - padX);
    ry0 = Math.max(0, ry0 - padY);
    rx1 = Math.min(vw, rx1 + padX);
    ry1 = Math.min(vh, ry1 + padY);

    var rw = Math.max(16, rx1 - rx0);
    var rh = Math.max(16, ry1 - ry0);
    return {
      x: rx0 / vw,
      y: ry0 / vh,
      w: rw / vw,
      h: rh / vh
    };
  }

  // Live Camera Controller with 2-frame consensus lock & real-time framing feedback
  function createCameraScanner(videoEl, options) {
    var opts = options || {};
    var stream = null;
    var timer = null;
    var running = false;
    var lastCandidateId = null;
    var streak = 0;
    var lastStatusEmit = 0;

    function emitStatus(state, extra) {
      if (typeof opts.onStatus !== "function") return;
      var now = Date.now();
      if (state !== "locked" && state !== "locking" && now - lastStatusEmit < 220) return;
      lastStatusEmit = now;
      opts.onStatus(state, extra || {});
    }

    function stop() {
      running = false;
      if (timer) { clearInterval(timer); timer = null; }
      if (stream) {
        stream.getTracks().forEach(function (tr) { tr.stop(); });
        stream = null;
      }
      if (videoEl) videoEl.srcObject = null;
      lastCandidateId = null;
      streak = 0;
    }

    function start() {
      stop();
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        return Promise.reject(new Error("Tarayıcı kamera erişimini desteklemiyor (HTTPS gereklidir)."));
      }
      return navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: "environment" },
          width: { ideal: 1280 },
          height: { ideal: 720 }
        },
        audio: false
      }).then(function (mediaStream) {
        stream = mediaStream;
        videoEl.srcObject = stream;
        videoEl.setAttribute("playsinline", "true");
        return videoEl.play();
      }).then(function () {
        running = true;
        timer = setInterval(function () {
          if (!running || !videoEl || videoEl.readyState < 2) return;
          var fallbackRoi = opts.roi || { x: 0.06, y: 0.24, w: 0.88, h: 0.52 };
          var activeRoi = opts.reticleEl
            ? computeCoverRoi(videoEl, opts.reticleEl, fallbackRoi)
            : fallbackRoi;

          var frameDiag = null;
          var decoded = decodeSource(videoEl, {
            roi: activeRoi,
            fastMode: true,
            debugCanvas: opts.getDebugCanvas ? opts.getDebugCanvas() : null,
            onDiagnostics: function (d) { frameDiag = d; }
          });

          if (decoded) {
            if (decoded.id === lastCandidateId) {
              streak++;
            } else {
              lastCandidateId = decoded.id;
              streak = 1;
            }
            if (streak >= (opts.requiredStreak || 2)) {
              streak = 0;
              lastCandidateId = null;
              emitStatus("locked", { id: decoded.id });
              if (typeof opts.onDetect === "function") {
                opts.onDetect(decoded);
              }
            } else {
              emitStatus("locking", { id: decoded.id });
            }
          } else {
            streak = 0;
            if (frameDiag && frameDiag.hasBand) {
              emitStatus(frameDiag.touchesEdge ? "edge" : "seeing");
            } else {
              emitStatus("searching");
            }
          }
        }, 70);
      });
    }

    return {
      start: start,
      stop: stop,
      isRunning: function () { return running; }
    };
  }

  global.WrappedRhythmScanner = {
    decodeSource: decodeSource,
    createCameraScanner: createCameraScanner
  };
})(window);
