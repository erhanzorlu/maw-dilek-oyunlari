/* ==========================================================================
   @module 00-wrapped-mock-data.js
   @layer  Contract-First Mock Data for Make-A-Wish Wrapped 2026 Maket
   @owns   Clean 2026 volunteer & community summary contract matching real
           DB capabilities (WishTaken=1h, WishFulfilled=5h, Aug+ Online Hour)
   ========================================================================== */
(function (global) {
  "use strict";

  global.WRAPPED_MOCK_DATA = {
    year: 2026,
    viewerMode: "active", // "active" (7-scene personal journey) | "community" (Mod B: below-threshold community summary)
    hoursPerTaken: 1,
    hoursPerFulfilled: 5,

    activeVolunteer: {
      firstName: "Ayşe",
      fullName: "Ayşe Demir",
      cityName: "Bursa",
      wishTakenCount: 42,
      wishFulfilledCount: 5,
      // Derived: (42 * 1) + (5 * 5) = 67 hours
      totalHours: 67,
      // Clean August 2026+ Online Wish-Taking Peak Hour Window
      onlinePeakWindow: "19:00 – 21:00",
      onlinePeakLabel: "Akşam Yıldızı",
      onlineSampleCount: 16
    },

    communitySummary: {
      year: 2026,
      totalWishesFulfilled: 312,
      totalWishesTaken: 1240,
      totalVolunteerHours: 4850,
      activeVolunteerCount: 420
    }
  };

  // Static URL personalization for Dernek Ritmi scanner links (?n=Erhan+Zorlu&t=31&f=4&mode=active)
  try {
    var qs = new URLSearchParams(global.location && global.location.search ? global.location.search : "");
    var qName = (qs.get("n") || "").trim();
    var qTaken = qs.get("t");
    var qFul = qs.get("f");
    var qMode = qs.get("mode");
    var d = global.WRAPPED_MOCK_DATA;
    if (qMode === "community" || qMode === "active") {
      d.viewerMode = qMode;
    }
    if (qName) {
      d.activeVolunteer.fullName = qName;
      d.activeVolunteer.firstName = qName.split(/\s+/)[0] || qName;
    }
    if (qTaken !== null && qTaken !== "" && isFinite(Number(qTaken))) {
      d.activeVolunteer.wishTakenCount = Math.max(0, Math.floor(Number(qTaken)));
    }
    if (qFul !== null && qFul !== "" && isFinite(Number(qFul))) {
      d.activeVolunteer.wishFulfilledCount = Math.max(0, Math.floor(Number(qFul)));
    }
    d.activeVolunteer.totalHours =
      d.activeVolunteer.wishTakenCount * d.hoursPerTaken +
      d.activeVolunteer.wishFulfilledCount * d.hoursPerFulfilled;
  } catch (_) {}
})(window);
