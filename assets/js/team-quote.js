(function () {
  const config = window.VELOCE_COMMERCE_CONFIG || {};
  const sizes = Array.isArray(config.sizes) ? config.sizes : ["XS", "S", "M", "L", "XL", "XXL"];
  const fits = ["race", "club", "relaxed"];
  const fabrics = ["aero_mesh", "matte_knit", "soft_rib"];
  const maxEntries = Math.max(1, Number(config.maxRosterEntries) || 300);
  const maxQty = Math.max(1, Number(config.maxQuantityPerEntry) || 99);

  function roundMoney(value) {
    return Math.round(Number(value) || 0);
  }

  function normalizeSize(value) {
    const size = String(value || "").trim().toUpperCase();
    return sizes.includes(size) ? size : "";
  }

  function normalizeEntry(input) {
    const source = input && typeof input === "object" ? input : {};
    const name = String(source.name || "").trim().slice(0, 40);
    const number = String(source.number || "").trim().replace(/[^A-Za-z0-9]/g, "").slice(0, 3);
    const size = normalizeSize(source.size);
    const qty = Math.max(1, Math.min(maxQty, Math.floor(Number(source.qty) || 1)));
    if (!name || !size) return null;
    return { name, number, size, qty };
  }

  function parseRoster(text) {
    const items = [];
    const errors = [];
    const lines = String(text || "")
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean);
    lines.forEach((line, index) => {
      let parts = line.split(/[,，\t;；]+/).map((part) => part.trim()).filter(Boolean);
      if (parts.length === 1) parts = line.split(/\s+/).filter(Boolean);
      if (parts.length < 2 || parts.length > 4) {
        errors.push({ line: index + 1, reason: "format" });
        return;
      }
      let [name, second, third, fourth] = parts;
      let number = "";
      let size = "";
      let qty = 1;
      if (normalizeSize(second)) {
        size = normalizeSize(second);
        qty = Math.max(1, Math.min(maxQty, Number(third) || 1));
      } else if (normalizeSize(third)) {
        number = second === "-" || second === "—" ? "" : second;
        size = normalizeSize(third);
        qty = Math.max(1, Math.min(maxQty, Number(fourth) || 1));
      } else {
        errors.push({ line: index + 1, reason: "size" });
        return;
      }
      const entry = normalizeEntry({ name, number, size, qty });
      if (!entry) {
        errors.push({ line: index + 1, reason: "format" });
        return;
      }
      items.push(entry);
    });
    return { items, errors };
  }

  function unitPrice(size, fit, fabric) {
    const base = Number(config.baseCustomPrice) || 148;
    return roundMoney(
      base +
        (Number(config.fabricSurcharge?.[fabric]) || 0) +
        (Number(config.fitSurcharge?.[fit]) || 0) +
        (Number(config.sizeSurcharge?.[size]) || 0),
    );
  }

  function quote(roster, options = {}) {
    const entries = (Array.isArray(roster) ? roster : []).map(normalizeEntry).filter(Boolean).slice(0, maxEntries);
    const fit = fits.includes(options.fit) ? options.fit : "race";
    const fabric = fabrics.includes(options.fabric) ? options.fabric : "aero_mesh";
    const rush = Boolean(options.rush);
    const counts = Object.fromEntries(sizes.map((size) => [size, 0]));
    let totalQty = 0;
    let subtotal = 0;
    for (const entry of entries) {
      counts[entry.size] += entry.qty;
      totalQty += entry.qty;
      subtotal += unitPrice(entry.size, fit, fabric) * entry.qty;
    }
    subtotal = roundMoney(subtotal);
    const tiers = [...(config.volumeTiers || [])].sort((a, b) => Number(a.minQuantity) - Number(b.minQuantity));
    let tier = { minQuantity: 1, discount: 0 };
    for (const candidate of tiers) {
      if (totalQty >= Number(candidate.minQuantity || 0)) tier = candidate;
    }
    const discountRate = Math.max(0, Math.min(0.9, Number(tier.discount) || 0));
    const discountAmount = roundMoney(subtotal * discountRate);
    const afterDiscount = roundMoney(subtotal - discountAmount);
    const rushRate = rush ? Math.max(0, Number(config.rushRate) || 0) : 0;
    const rushAmount = roundMoney(afterDiscount * rushRate);
    const total = roundMoney(afterDiscount + rushAmount);
    return {
      entries,
      totalQty,
      counts,
      fit,
      fabric,
      rush,
      subtotal,
      discountRate,
      discountAmount,
      rushRate,
      rushAmount,
      total,
      totalPerPiece: totalQty ? total / totalQty : 0,
      nextTier:
        tiers.find((candidate) => Number(candidate.minQuantity) > totalQty) || null,
      maxEntries,
      maxQty,
      provisional: Boolean(config.provisional),
      currency: config.currency || "USD",
      locale: config.locale || "en-US",
    };
  }

  window.VeloceTeamQuote = {
    sizes,
    normalizeEntry,
    parseRoster,
    unitPrice,
    quote,
  };
})();
