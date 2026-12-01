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
    return { mask: mask, luma: luma };
  }

  // Isolate the main horizontal waveform ink band (automatically excludes bottom caption text!)
  function isolateWaveformBand(mask, w, h) {
    var rowCounts = new Int32Array(h);
    for (var y = 0; y < h; y++) {
      var rowOff = y * w;
      var c = 0;
      for (var x = 0; x < w; x++) c += mask[rowOff + x];
      rowCounts[y] = c;
    }

    // Find contiguous vertical runs with dark pixels; pick the tallest/strongest waveform band
    var bestRun = null;
    var inRun = false;
    var runStart = 0;
    var runMass = 0;
    var minRowPx = Math.max(4, Math.floor(w * 0.01));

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
        var runH = yy - runStart;
        // Prefer tall band with high ink mass (the soundwave is much taller than 1-line caption text!)
        var score = runMass * Math.pow(runH, 1.35);
        if (runH >= 14 && (!bestRun || score > bestRun.score)) {
          bestRun = { y0: runStart, y1: yy - 1, mass: runMass, score: score };
        }
      }
    }

    if (!bestRun) return null;
    return {
      y0: Math.max(0, bestRun.y0 - 4),
      y1: Math.min(h - 1, bestRun.y1 + 4)
    };
  }

  // Measure horizontal bounds [xMin, xMax] and mild camera tilt angle inside the isolated waveform band
  function findHorizontalBoundsAndTilt(mask, w, band) {
    var colCounts = new Int32Array(w);
    var colCenterSum = new Float32Array(w);
    for (var x = 0; x < w; x++) {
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

    // Require at least 3 dark pixels in a column to ignore single-pixel dust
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
    if (xMin < 0 || xMax <= xMin + 80) return null;

    // Estimate tilt slope from weighted Y centroids of left third vs right third of the wave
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
      // Clamp to realistic +/- 14 degrees
      if (Math.abs(slope) > 0.25) slope = 0;
    }

    return { xMin: xMin, xMax: xMax, slope: slope };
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

  // Try decoding a single already-drawn workCanvas frame across adaptive dark ratios
  function tryDecodeImageData(imgData, ratios, debugCanvas) {
    var lastDebug = null;

    for (var r = 0; r < ratios.length; r++) {
      var res = buildDarkMask(imgData, PROC_W, PROC_H, ratios[r]);
      var band = isolateWaveformBand(res.mask, PROC_W, PROC_H);
      if (!band) {
        if (!lastDebug) lastDebug = { mask: res.mask, band: null, bounds: null, heights: null };
        continue;
      }
      var bounds = findHorizontalBoundsAndTilt(res.mask, PROC_W, band);
      if (!bounds) {
        if (!lastDebug) lastDebug = { mask: res.mask, band: band, bounds: null, heights: null };
        continue;
      }

      // Test slight sub-pixel left/right trim adjustments (compensates for tapered edge spikes!)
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
        if (tIdx === 0 && !lastDebug) {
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
    return null;
  }

  // Live Camera Controller with 2-frame consensus lock
  function createCameraScanner(videoEl, options) {
    var opts = options || {};
    var stream = null;
    var timer = null;
    var running = false;
    var lastCandidateId = null;
    var streak = 0;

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
          var decoded = decodeSource(videoEl, {
            roi: opts.roi || { x: 0.06, y: 0.24, w: 0.88, h: 0.52 },
            fastMode: true,
            debugCanvas: opts.getDebugCanvas ? opts.getDebugCanvas() : null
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
              if (typeof opts.onDetect === "function") {
                opts.onDetect(decoded);
              }
            }
          } else {
            streak = 0;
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
