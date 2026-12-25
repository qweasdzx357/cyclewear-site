(function () {
  // Provisional commercial rules for the team configurator and quote engine.
  // Replace these values with the factory's approved price list before launch.
  window.VELOCE_COMMERCE_CONFIG = {
    provisional: true,
    currency: "USD",
    locale: "en-US",
    baseCustomPrice: 148,
    maxRosterEntries: 300,
    maxQuantityPerEntry: 99,
    sizes: ["XS", "S", "M", "L", "XL", "XXL"],
    fitSurcharge: {
      race: 0,
      club: 0,
      relaxed: 0,
    },
    fabricSurcharge: {
      aero_mesh: 0,
      matte_knit: 8,
      soft_rib: 6,
    },
    sizeSurcharge: {
      XS: 0,
      S: 0,
      M: 0,
      L: 0,
      XL: 4,
      XXL: 8,
    },
    volumeTiers: [
      { minQuantity: 1, discount: 0 },
      { minQuantity: 5, discount: 0.05 },
      { minQuantity: 10, discount: 0.1 },
      { minQuantity: 20, discount: 0.15 },
    ],
    rushRate: 0.2,
  };
})();
