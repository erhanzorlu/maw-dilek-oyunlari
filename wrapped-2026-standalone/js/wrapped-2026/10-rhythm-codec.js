/* ==========================================================================
   @module 10-rhythm-codec.js
   @owns   Make-A-Wish "Dernek Ritmi" 25-Spike Optical Barcode Codec
           - 5 fixed calibration anchors (start, left-max, center-min, right-max, end)
           - 20 data spikes x 4 crisp height levels (2 bits/spike = 40 bits):
               * 16-bit volunteer ID (1..65535)
               * 8-bit CRC-8 checksum (poly 0x07 + salt 0xA5)
               * 16-bit XOR-scrambled backup ID copy for error recovery
           - Automatic perspective tilt normalization, soft-decision 1-2 spike
             error repair, and 180-degree upside-down reading support.
   ========================================================================== */
(function (global) {
  "use strict";

  var SPIKE_COUNT = 25;
  var LEVELS = [0.26, 0.50, 0.75, 1.00];
  var THRESHOLDS = [0.38, 0.625, 0.875];
  var BACKUP_XOR = 0x5A3C;

  // Fixed calibration anchor indices inside the 25 spikes (symmetric for 180-deg auto-flip!)
  var ANCHOR_LEFT_END = 0;   // Level 0 * 0.70 = 0.182 (crisp fade-in end peak)
  var ANCHOR_LEFT_MAX = 7;   // Level 3 * 1.00 = 1.000 (soaring left-center peak)
  var ANCHOR_MID_MIN = 12;   // Level 0 * 1.00 = 0.260 (rhythmic center pinch)
  var ANCHOR_RIGHT_MAX = 17; // Level 3 * 1.00 = 1.000 (soaring right-center peak)
  var ANCHOR_RIGHT_END = 24; // Level 0 * 0.70 = 0.182 (crisp fade-out end peak)

  var DATA_INDICES = [
    1, 2, 3, 4, 5, 6,
    8, 9, 10, 11,
    13, 14, 15, 16,
    18, 19, 20, 21, 22, 23
  ];

  // Symmetric natural acoustic bell envelope with organic crest undulation (zero flat ruler ceiling!)
  // Encoder multiplies by ENVELOPE[i]; decoder unwraps ENVELOPE[i] -> zero loss of optical accuracy!
  var ENVELOPE = [
    0.56,
    0.44, 0.54, 0.66, 0.76, 0.86, 0.90,
    0.98,
    0.84, 0.94, 0.82, 1.00,
    0.92,
    1.00, 0.82, 0.94, 0.84,
    0.98,
    0.90, 0.86, 0.76, 0.66, 0.54, 0.44,
    0.56
  ];

  // Aesthetic wave mask so even sequential IDs (1, 2, 3) look like rich organic soundwaves
  var WAVE_MASK = [
    1, 2, 0, 3, 1, 2,
    3, 1, 2, 0,
    2, 3, 1, 2,
    0, 3, 1, 2, 1, 0
  ];

  function crc8(id16) {
    var bytes = [(id16 >> 8) & 0xFF, id16 & 0xFF, 0xA5];
    var crc = 0x53;
    for (var i = 0; i < bytes.length; i++) {
      crc ^= bytes[i];
      for (var b = 0; b < 8; b++) {
        crc = (crc & 0x80) ? (((crc << 1) ^ 0x07) & 0xFF) : ((crc << 1) & 0xFF);
      }
    }
    return crc & 0xFF;
  }

  // Encode 16-bit volunteer ID (1..65535) into 25 normalized spike heights [0.26..1.00]
  function encodeId(rawId) {
    var id = Math.max(1, Math.min(65535, Math.floor(Number(rawId) || 1)));
    var crc = crc8(id);
    var backup = (id ^ BACKUP_XOR) & 0xFFFF;

    // Pack 40 bits into 20 2-bit symbols (MSB first):
    // symbols 0..7   = 16-bit primary ID
    // symbols 8..11  = 8-bit CRC-8
    // symbols 12..19 = 16-bit backup ID (XOR-scrambled)
    var symbols = new Array(20);
    for (var i = 0; i < 8; i++) {
      symbols[i] = (id >> (14 - i * 2)) & 0x03;
    }
    for (var c = 0; c < 4; c++) {
      symbols[8 + c] = (crc >> (6 - c * 2)) & 0x03;
    }
    for (var k = 0; k < 8; k++) {
      symbols[12 + k] = (backup >> (14 - k * 2)) & 0x03;
    }

    var levelIdx = new Array(SPIKE_COUNT);
    levelIdx[ANCHOR_LEFT_END] = 0;
    levelIdx[ANCHOR_LEFT_MAX] = 3;
    levelIdx[ANCHOR_MID_MIN] = 0;
    levelIdx[ANCHOR_RIGHT_MAX] = 3;
    levelIdx[ANCHOR_RIGHT_END] = 0;

    for (var d = 0; d < DATA_INDICES.length; d++) {
      levelIdx[DATA_INDICES[d]] = (symbols[d] ^ WAVE_MASK[d]) & 0x03;
    }

    return {
      id: id,
      crc: crc,
      levels: levelIdx,
      heights: levelIdx.map(function (lv, idx) { return LEVELS[lv] * ENVELOPE[idx]; })
    };
  }

  function unpackSymbols(syms) {
    var idA = 0;
    for (var i = 0; i < 8; i++) idA = (idA << 2) | (syms[i] & 0x03);
    var crc = 0;
    for (var c = 0; c < 4; c++) crc = (crc << 2) | (syms[8 + c] & 0x03);
    var rawB = 0;
    for (var k = 0; k < 8; k++) rawB = (rawB << 2) | (syms[12 + k] & 0x03);
    var idB = (rawB ^ BACKUP_XOR) & 0xFFFF;
    return { idA: idA, crc: crc, idB: idB };
  }

  function quantizeWithMargin(normVal) {
    var clamped = Math.max(0.05, Math.min(1.18, normVal));
    var best = 0;
    var bestDist = Infinity;
    var second = 1;
    var secondDist = Infinity;
    for (var lv = 0; lv < LEVELS.length; lv++) {
      var dist = Math.abs(clamped - LEVELS[lv]);
      if (dist < bestDist) {
        second = best;
        secondDist = bestDist;
        best = lv;
        bestDist = dist;
      } else if (dist < secondDist) {
        second = lv;
        secondDist = dist;
      }
    }
    return {
      level: best,
      runnerUp: second,
      margin: secondDist - bestDist // smaller margin = more uncertain spike
    };
  }

  // Decode a single orientation of 25 raw measured spike heights
  function decodeOrientation(rawHeights) {
    if (!rawHeights || rawHeights.length !== SPIKE_COUNT) return null;

    var maxL = rawHeights[ANCHOR_LEFT_MAX];
    var maxR = rawHeights[ANCHOR_RIGHT_MAX];
    if (maxL <= 4 || maxR <= 4) return null;

    // Perspective sanity: left & right ceiling anchors shouldn't differ by more than 2x
    var ratioLR = Math.max(maxL, maxR) / Math.min(maxL, maxR);
    if (ratioLR > 1.85) return null;

    // Linearly interpolate local ceiling height across x = 0..24 to cancel camera perspective,
    // then unwrap the known acoustic bell ENVELOPE[i] back into pure [0.26..1.00] symbol space!
    var anchorEnv = ENVELOPE[ANCHOR_LEFT_MAX];
    var norm = new Array(SPIKE_COUNT);
    for (var i = 0; i < SPIKE_COUNT; i++) {
      var t = (i - ANCHOR_LEFT_MAX) / (ANCHOR_RIGHT_MAX - ANCHOR_LEFT_MAX);
      var localMax = maxL + (maxR - maxL) * t;
      if (localMax <= 2) return null;
      norm[i] = (rawHeights[i] / localMax) * (anchorEnv / ENVELOPE[i]);
    }

    // Verify floor calibration anchors are genuinely low (prevents false triggers on random patterns)
    if (norm[ANCHOR_MID_MIN] > 0.50 || norm[ANCHOR_LEFT_END] > 0.58 || norm[ANCHOR_RIGHT_END] > 0.58) {
      return null;
    }

    // Quantize all 20 data spikes + track uncertainty margins for soft-decision repair
    var syms = new Array(20);
    var runners = new Array(20);
    var margins = new Array(20);
    for (var d = 0; d < DATA_INDICES.length; d++) {
      var q = quantizeWithMargin(norm[DATA_INDICES[d]]);
      syms[d] = (q.level ^ WAVE_MASK[d]) & 0x03;
      runners[d] = (q.runnerUp ^ WAVE_MASK[d]) & 0x03;
      margins[d] = q.margin;
    }

    // Pass 1: Direct exact dual-copy + CRC-8 match (highest confidence!)
    var u = unpackSymbols(syms);
    if (u.idA > 0 && u.idA === u.idB && crc8(u.idA) === u.crc) {
      return { id: u.idA, confidence: 1.0, repaired: 0, norm: norm };
    }

    // Pass 2: Primary vs Backup copy recovery (handles multi-spike glare/shadow on one half!)
    if (u.idA > 0 && crc8(u.idA) === u.crc) {
      return { id: u.idA, confidence: 0.92, repaired: 1, norm: norm };
    }
    if (u.idB > 0 && crc8(u.idB) === u.crc) {
      return { id: u.idB, confidence: 0.92, repaired: 1, norm: norm };
    }

    // Pass 3: Soft-decision 1-spike & 2-spike flip on the 6 most ambiguous spikes
    var order = [];
    for (var idx = 0; idx < 20; idx++) order.push(idx);
    order.sort(function (a, b) { return margins[a] - margins[b]; });
    var topUncertain = order.slice(0, 6);

    // 1-spike repair requiring FULL dual-copy + CRC agreement
    for (var a = 0; a < topUncertain.length; a++) {
      var posA = topUncertain[a];
      var origA = syms[posA];
      syms[posA] = runners[posA];
      var t1 = unpackSymbols(syms);
      if (t1.idA > 0 && t1.idA === t1.idB && crc8(t1.idA) === t1.crc) {
        return { id: t1.idA, confidence: 0.88, repaired: 1, norm: norm };
      }
      syms[posA] = origA;
    }

    // 2-spike repair requiring FULL dual-copy + CRC agreement
    for (var x = 0; x < 5; x++) {
      for (var y = x + 1; y < 6; y++) {
        var pX = topUncertain[x];
        var pY = topUncertain[y];
        var oX = syms[pX], oY = syms[pY];
        syms[pX] = runners[pX];
        syms[pY] = runners[pY];
        var t2 = unpackSymbols(syms);
        if (t2.idA > 0 && t2.idA === t2.idB && crc8(t2.idA) === t2.crc) {
          return { id: t2.idA, confidence: 0.82, repaired: 2, norm: norm };
        }
        syms[pX] = oX;
        syms[pY] = oY;
      }
    }

    return null;
  }

  function decodeHeights(rawHeights) {
    if (!rawHeights || rawHeights.length !== SPIKE_COUNT) return null;
    var forward = decodeOrientation(rawHeights);
    if (forward) {
      forward.flipped = false;
      return forward;
    }
    // Automatically try 180-degree flipped orientation if user holds card upside-down
    var rev = rawHeights.slice().reverse();
    var backward = decodeOrientation(rev);
    if (backward) {
      backward.flipped = true;
      return backward;
    }
    return null;
  }

  global.WrappedRhythmCodec = {
    SPIKE_COUNT: SPIKE_COUNT,
    LEVELS: LEVELS,
    THRESHOLDS: THRESHOLDS,
    encodeId: encodeId,
    decodeHeights: decodeHeights,
    crc8: crc8
  };
})(window);
