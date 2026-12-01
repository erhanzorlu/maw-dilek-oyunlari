/* ==========================================================================
   @module 11-rhythm-renderer.js
   @owns   Make-A-Wish "Dernek Ritmi" Visual Soundwave Renderer (Canvas + SVG)
           Renders the dramatic double-layered soundwave aesthetic:
             - Pure white matte background + crisp horizontal center axis
             - Soft light-gray organic echo wave behind (luma ~202 -> invisible
               to dark-ink scanner threshold, lush & artistic to human eyes!)
             - 25 razor-sharp jet-black symmetrical diamond spikes encoding ID
             - Bottom caption ("Bu yılki dernek ritmin için okut") + optional
               subtle volunteer name tag for print sorting
             - One-click 300-DPI PNG and print-ready vector SVG export
   ========================================================================== */
(function (global) {
  "use strict";

  var DEFAULT_CAPTION = "Bu yılki dernek ritmin için okut";

  function escXml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function slugify(str) {
    return String(str || "gonullu")
      .toLowerCase()
      .replace(/ğ/g, "g").replace(/ü/g, "u").replace(/ş/g, "s")
      .replace(/ı/g, "i").replace(/ö/g, "o").replace(/ç/g, "c")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "gonullu";
  }

  // Deterministic pseudo-random [0..1) for rich organic sub-detail without breaking determinism
  function hash01(seed, idx) {
    var x = Math.sin((seed * 12.9898 + idx * 78.233) * 1.13) * 43758.5453;
    return x - Math.floor(x);
  }

  // Geometry layout shared identically by Canvas (PNG/Preview) and SVG export
  function computeGeometry(W, H, encoded) {
    var padX = W * 0.088;
    var waveW = W - padX * 2;
    var cy = H * 0.43;
    var maxHalfH = H * 0.345;
    var n = encoded.heights.length;
    var slotW = waveW / n;
    // Razor-sharp triangular needle tip (~2.4% slotW) — crisp visually, solid flanks for blurry cameras!
    var tipHalfW = Math.max(1.2, slotW * 0.024);

    return {
      W: W,
      H: H,
      padX: padX,
      waveW: waveW,
      cy: cy,
      maxHalfH: maxHalfH,
      n: n,
      slotW: slotW,
      tipHalfW: tipHalfW
    };
  }

  // Build ONE continuous organic neutral-gray reverb echo tightly hugging the black soundwave.
  // Drawn in neutral gray (#a9acb0, luma ~171 -> authentic reference tone, invisible to dark scanner!)
  // Because scanner ignores this layer completely, top & bottom can have subtle organic audio asymmetry!
  function buildGrayEchoPoints(g, encoded) {
    var h = encoded.heights;
    var n = g.n;
    var topPts = [];
    var botPts = [];
    var startX = g.padX - g.slotW * 0.42;
    var endX = g.padX + (n + 0.42) * g.slotW;
    topPts.push([startX, g.cy]);
    botPts.push([startX, g.cy]);

    for (var i = -1; i < n; i++) {
      var leftH = i >= 0 ? h[i] : 0.07;
      var rightH = i + 1 < n ? h[i + 1] : 0.07;
      var localAvg = (leftH + rightH) * 0.5;
      var localMax = Math.max(leftH, rightH);
      var jTop = hash01(encoded.id + 13, i + 7);
      var jBot = hash01(encoded.id + 71, i + 19);
      var jShift = hash01(encoded.id + 41, i + 5);
      var isOuter = (i <= 1 || i >= n - 2);

      // Phase-shifted organically behind the black silhouette (peeking selectively, never a uniform fence!)
      var px = g.padX + (i + 0.88 + (jShift - 0.5) * 0.32) * g.slotW;
      var scaleTop = isOuter ? (0.48 + jTop * 0.25) : (0.42 + jTop * 0.44);
      var scaleBot = isOuter ? (0.48 + jBot * 0.25) : (0.42 + jBot * 0.44);

      var peakTop = Math.min(0.84, Math.max(0.05, (localAvg * 0.55 + localMax * 0.45) * scaleTop)) * g.maxHalfH;
      var peakBot = Math.min(0.84, Math.max(0.05, (localAvg * 0.55 + localMax * 0.45) * scaleBot)) * g.maxHalfH;

      // Occasional expressive gray accent in center valleys (matching reference image!)
      if (i >= 5 && i <= n - 6 && jTop > 0.72) {
        peakTop = Math.min(0.82 * g.maxHalfH, Math.max(peakTop, localMax * 0.84 * g.maxHalfH));
      }
      if (i >= 5 && i <= n - 6 && jBot > 0.72) {
        peakBot = Math.min(0.82 * g.maxHalfH, Math.max(peakBot, localMax * 0.84 * g.maxHalfH));
      }

      topPts.push([px, g.cy - peakTop]);
      botPts.push([px, g.cy + peakBot]);

      if (i < n - 1) {
        var vx = px + g.slotW * (0.42 + (jShift - 0.5) * 0.12);
        var valTop = peakTop * (0.24 + jBot * 0.22);
        var valBot = peakBot * (0.24 + jTop * 0.22);
        topPts.push([vx, g.cy - valTop]);
        botPts.push([vx, g.cy + valBot]);
      }
    }

    topPts.push([endX, g.cy]);
    botPts.push([endX, g.cy]);

    var poly = topPts.slice();
    for (var b = botPts.length - 2; b >= 1; b--) {
      poly.push(botPts[b]);
    }
    return poly;
  }

  // Build ONE continuous razor-sharp jet-black soundwave silhouette polygon encoding all 25 exact spike heights!
  // Clean straight-flanked triangular acoustic spikes + organic varied valleys -> matches reference artwork!
  function buildBlackWavePoints(g, encoded) {
    var h = encoded.heights;
    var n = g.n;
    var topPts = [];

    // Crisp outer left tip of spike #0 (locks scanner xMin cleanly)
    topPts.push([g.padX + g.slotW * 0.04, g.cy]);

    for (var i = 0; i < n; i++) {
      var cx = g.padX + (i + 0.5) * g.slotW;
      var peakH = h[i] * g.maxHalfH;
      var tf = g.tipHalfW;

      // Pure razor-sharp triangular peak (no artificial shelf kink!)
      topPts.push([cx - tf, g.cy - peakH]);
      topPts.push([cx + tf, g.cy - peakH]);

      // Organic connected valley on the boundary between slot i and slot i+1
      if (i < n - 1) {
        var vj = hash01(encoded.id + 37, i);
        var vxJitter = (hash01(encoded.id + 83, i) - 0.5) * 0.10;
        var vx = g.padX + (i + 1.0 + vxJitter) * g.slotW;
        var minNeighbor = Math.min(h[i], h[i + 1]) * g.maxHalfH;
        var isEdge = (i <= 2 || i >= n - 4);
        // Thick connected black acoustic core in center; delicate wispy pinches at both ends!
        var valleyFactor = isEdge
          ? (0.06 + vj * 0.14)
          : (minNeighbor > g.maxHalfH * 0.42 ? (0.28 + vj * 0.24) : (0.12 + vj * 0.20));
        var valleyH = Math.max(g.maxHalfH * 0.022, minNeighbor * valleyFactor);
        topPts.push([vx, g.cy - valleyH]);
      }
    }

    // Crisp outer right tip of spike #24 (locks scanner xMax cleanly)
    topPts.push([g.padX + (n - 0.04) * g.slotW, g.cy]);

    // Mirror bottom silhouette cleanly so vertical span at every slot center is exactly 2 * peakH
    var poly = topPts.slice();
    for (var b = topPts.length - 2; b >= 1; b--) {
      var dy = g.cy - topPts[b][1];
      poly.push([topPts[b][0], g.cy + dy]);
    }
    return poly;
  }

  function fillPoly(ctx, pts, color) {
    if (!pts || pts.length < 3) return;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (var i = 1; i < pts.length; i++) {
      ctx.lineTo(pts[i][0], pts[i][1]);
    }
    ctx.closePath();
    ctx.fill();
  }

  function polyToSvgPoints(pts) {
    var out = new Array(pts.length);
    for (var i = 0; i < pts.length; i++) {
      out[i] = pts[i][0].toFixed(1) + "," + pts[i][1].toFixed(1);
    }
    return out.join(" ");
  }

  // Draw crisp widely-tracked caption text on Canvas (matches geometric spacing in reference artwork)
  function drawTrackedText(ctx, text, centerX, y, trackingPx) {
    if (!text) return;
    var chars = Array.from(text);
    var totalW = 0;
    var widths = new Array(chars.length);
    for (var i = 0; i < chars.length; i++) {
      widths[i] = ctx.measureText(chars[i]).width;
      totalW += widths[i] + (i < chars.length - 1 ? trackingPx : 0);
    }
    var x = centerX - totalW * 0.5;
    ctx.textAlign = "left";
    for (var j = 0; j < chars.length; j++) {
      ctx.fillText(chars[j], x, y);
      x += widths[j] + trackingPx;
    }
  }

  function drawToCanvas(canvas, options) {
    if (!canvas || !canvas.getContext || !global.WrappedRhythmCodec) return null;
    var opts = options || {};
    var W = opts.width || 1600;
    var H = opts.height || 660;
    canvas.width = W;
    canvas.height = H;
    var ctx = canvas.getContext("2d");

    var encoded = global.WrappedRhythmCodec.encodeId(opts.id || 1042);
    var g = computeGeometry(W, H, encoded);
    var grayPoly = buildGrayEchoPoints(g, encoded);
    var blackPoly = buildBlackWavePoints(g, encoded);
    var caption = opts.caption !== undefined ? opts.caption : DEFAULT_CAPTION;
    var showName = Boolean(opts.showName && opts.fullName);

    // 1. Pure Matte White Quiet-Zone Background
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, W, H);

    // 2. Continuous Organic Neutral-Gray Echo Silhouette (#b0b2b6, luma ~178 -> invisible to scanner!)
    fillPoly(ctx, grayPoly, "#b0b2b6");

    // 3. Delicate Crisp Audio Silence Baseline Tail (1.6px -> < minCol=3 in scanner so xMin/xMax stay locked!)
    ctx.strokeStyle = "#181a1f";
    ctx.lineWidth = Math.max(1.3, H * 0.0025);
    ctx.beginPath();
    ctx.moveTo(g.padX * 0.44, g.cy);
    ctx.lineTo(W - g.padX * 0.44, g.cy);
    ctx.stroke();

    // 4. Continuous Lush Jet-Black Rhythm Wave Silhouette (#000000)
    fillPoly(ctx, blackPoly, "#000000");

    // 5. Crisp Geometric Black Caption ("Bu yılki dernek ritmin için okut")
    if (caption) {
      ctx.fillStyle = "#08090c";
      var fontSize = Math.round(H * 0.068);
      ctx.font = '600 ' + fontSize + 'px "Plus Jakarta Sans", -apple-system, sans-serif';
      ctx.textBaseline = "middle";
      drawTrackedText(ctx, caption, W * 0.5, H * 0.868, fontSize * 0.085);
    }

    // Optional subtle volunteer sort label in very bottom corner (does not touch waveform!)
    if (showName) {
      ctx.fillStyle = "#9ca3af";
      ctx.font = '600 ' + Math.round(H * 0.030) + 'px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = "right";
      ctx.textBaseline = "middle";
      ctx.fillText(String(opts.fullName) + " · #" + encoded.id, W - g.padX * 0.44, H * 0.95);
    }

    return encoded;
  }

  function buildSvgString(options) {
    if (!global.WrappedRhythmCodec) return "";
    var opts = options || {};
    var W = opts.width || 1600;
    var H = opts.height || 660;
    var encoded = global.WrappedRhythmCodec.encodeId(opts.id || 1042);
    var g = computeGeometry(W, H, encoded);
    var grayPoly = buildGrayEchoPoints(g, encoded);
    var blackPoly = buildBlackWavePoints(g, encoded);
    var caption = opts.caption !== undefined ? opts.caption : DEFAULT_CAPTION;
    var showName = Boolean(opts.showName && opts.fullName);
    var fontSize = Math.round(H * 0.068);

    var captionSvg = caption
      ? '<text x="' + (W * 0.5) + '" y="' + (H * 0.878).toFixed(1) +
        '" text-anchor="middle" fill="#08090c" font-family="Plus Jakarta Sans, Arial, sans-serif" font-size="' +
        fontSize + '" font-weight="600" letter-spacing="' + (fontSize * 0.085).toFixed(1) + '">' + escXml(caption) + "</text>"
      : "";

    var nameSvg = showName
      ? '<text x="' + (W - g.padX * 0.44).toFixed(1) + '" y="' + (H * 0.954).toFixed(1) +
        '" text-anchor="end" fill="#9ca3af" font-family="Plus Jakarta Sans, Arial, sans-serif" font-size="' +
        Math.round(H * 0.030) + '" font-weight="600">' + escXml(opts.fullName + " · #" + encoded.id) + "</text>"
      : "";

    return (
      '<?xml version="1.0" encoding="UTF-8"?>\n' +
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + W + " " + H + '" width="' + W + '" height="' + H + '">\n' +
        '  <rect width="' + W + '" height="' + H + '" fill="#ffffff"/>\n' +
        '  <polygon id="decorative-echo" points="' + polyToSvgPoints(grayPoly) + '" fill="#b0b2b6"/>\n' +
        '  <line x1="' + (g.padX * 0.44).toFixed(1) + '" y1="' + g.cy.toFixed(1) +
        '" x2="' + (W - g.padX * 0.44).toFixed(1) + '" y2="' + g.cy.toFixed(1) +
        '" stroke="#181a1f" stroke-width="' + Math.max(1.3, H * 0.0025).toFixed(2) + '"/>\n' +
        '  <polygon id="rhythm-code" data-id="' + encoded.id + '" points="' + polyToSvgPoints(blackPoly) + '" fill="#000000"/>\n' +
        "  " + captionSvg + "\n" +
        (nameSvg ? "  " + nameSvg + "\n" : "") +
      "</svg>\n"
    );
  }

  function downloadPng(options) {
    var canvas = document.createElement("canvas");
    var encoded = drawToCanvas(canvas, options);
    if (!encoded) return;
    var fname = "dernek-ritmi-" + slugify(options && options.fullName) + "-" + encoded.id + ".png";
    canvas.toBlob(function (blob) {
      if (!blob) return;
      var url = URL.createObjectURL(blob);
      var a = document.createElement("a");
      a.href = url;
      a.download = fname;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(function () { URL.revokeObjectURL(url); }, 1200);
    }, "image/png");
  }

  function downloadSvg(options) {
    var svg = buildSvgString(options);
    if (!svg) return;
    var fname = "dernek-ritmi-" + slugify(options && options.fullName) + "-" + (options.id || 1042) + ".svg";
    var blob = new Blob([svg], { type: "image/svg+xml;charset=utf-8" });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = fname;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 1200);
  }

  global.WrappedRhythmRenderer = {
    DEFAULT_CAPTION: DEFAULT_CAPTION,
    drawToCanvas: drawToCanvas,
    buildSvgString: buildSvgString,
    downloadPng: downloadPng,
    downloadSvg: downloadSvg
  };
})(window);
