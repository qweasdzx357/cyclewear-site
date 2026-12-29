(function () {
  const MAX_ITEM_QTY = 20;
  const MAX_TEAM_QTY = 5000;
  const KEYS = {
    cart: "veloce_cart_v1",
    orders: "veloce_orders_v1",
    designs: "veloce_designs_v1",
    messages: "veloce_messages_v1",
  };

  function read(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (_error) {
      return fallback;
    }
  }

  function readArray(key) {
    const value = read(key, []);
    return Array.isArray(value) ? value : [];
  }

  function notifyStore() {
    document.dispatchEvent(new CustomEvent("veloce:store"));
  }

  function write(key, value, options = {}) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (_error) {
      const error = new Error("Browser storage is full");
      error.code = "STORAGE_FULL";
      throw error;
    }
    if (options.notify !== false) notifyStore();
    return value;
  }

  function clampQty(value, max = MAX_ITEM_QTY) {
    const quantity = Number(value);
    if (!Number.isFinite(quantity)) return 1;
    return Math.min(max, Math.max(1, Math.floor(quantity)));
  }

  function cartItemKey(item) {
    const size = item.size || "M";
    if (item.type === "custom") {
      return item.designId ? `custom:${item.designId}:${size}` : item.key || `custom:${Date.now()}`;
    }
    return `standard:${item.productId}:${size}`;
  }

  function normalizeCartItem(item, index) {
    if (!item || typeof item !== "object") return null;
    const normalized = Object.assign({}, item);
    normalized.qty = clampQty(normalized.qty, normalized.team ? MAX_TEAM_QTY : MAX_ITEM_QTY);
    normalized.price = Number.isFinite(Number(normalized.price)) ? Number(normalized.price) : 0;
    normalized.key =
      normalized.type === "custom" && normalized.designId
        ? cartItemKey(normalized)
        : normalized.key || cartItemKey(Object.assign({}, normalized, { key: `legacy:${index}` }));
    return normalized;
  }

  function getCart() {
    return readArray(KEYS.cart).map(normalizeCartItem).filter(Boolean);
  }

  function addCartItem(item) {
    const cart = getCart();
    const quantityMax = item.team ? MAX_TEAM_QTY : MAX_ITEM_QTY;
    const incomingQty = clampQty(item.qty || 1, quantityMax);
    const key = cartItemKey(item);
    if (item.type === "custom" && item.designId && item.design) {
      cart
        .filter((entry) => entry.type === "custom" && entry.designId === item.designId)
        .forEach((entry) => {
          entry.productId = item.productId;
          entry.name = item.name;
          entry.price = item.price;
          entry.design = JSON.parse(JSON.stringify(item.design));
        });
    }
    const existing = cart.find((entry) => entry.key === key);
    if (existing) {
      existing.qty = clampQty(existing.qty + incomingQty, existing.team ? MAX_TEAM_QTY : MAX_ITEM_QTY);
      if (item.type === "custom") {
        existing.size = item.size || "M";
      }
      if (item.team) {
        existing.team = JSON.parse(JSON.stringify(item.team));
      }
    } else {
      cart.push(
        Object.assign({}, item, {
          key,
          qty: incomingQty,
          design: item.design ? JSON.parse(JSON.stringify(item.design)) : item.design,
        }),
      );
    }
    return write(KEYS.cart, cart);
  }

  function updateCartQty(key, delta) {
    const cart = getCart();
    const entry = cart.find((item) => item.key === key);
    if (!entry) return cart;
    const change = Number.isFinite(Number(delta)) ? Number(delta) : 0;
    entry.qty = clampQty(entry.qty + change, entry.team ? MAX_TEAM_QTY : MAX_ITEM_QTY);
    return write(KEYS.cart, cart);
  }

  function removeCartItem(key) {
    return write(
      KEYS.cart,
      getCart().filter((item) => item.key !== key),
    );
  }

  function clearCart(notify = true) {
    return write(KEYS.cart, [], { notify });
  }

  function cartTotals() {
    const cart = getCart();
    const subtotal = cart.reduce((sum, item) => sum + item.price * item.qty, 0);
    const shipping = subtotal === 0 || subtotal >= 200 ? 0 : 18;
    return {
      count: cart.reduce((sum, item) => sum + item.qty, 0),
      subtotal,
      shipping,
      total: subtotal + shipping,
    };
  }

  function normalizeOrder(order) {
    if (!order || typeof order !== "object" || !order.id || !Array.isArray(order.items)) {
      return null;
    }
    const items = order.items.map(normalizeCartItem).filter(Boolean);
    if (!items.length) return null;
    const count = items.reduce((sum, item) => sum + item.qty, 0);
    const subtotal = items.reduce((sum, item) => sum + item.price * item.qty, 0);
    const shipping = subtotal === 0 || subtotal >= 200 ? 0 : 18;
    const customer =
      order.customer && typeof order.customer === "object" ? Object.assign({}, order.customer) : {};
    const totals =
      order.totals && typeof order.totals === "object"
        ? {
            count,
            subtotal: Number.isFinite(Number(order.totals.subtotal))
              ? Number(order.totals.subtotal)
              : subtotal,
            shipping: Number.isFinite(Number(order.totals.shipping))
              ? Number(order.totals.shipping)
              : shipping,
            total: Number.isFinite(Number(order.totals.total))
              ? Number(order.totals.total)
              : subtotal + shipping,
          }
        : {
            count,
            subtotal,
            shipping,
            total: subtotal + shipping,
          };
    return Object.assign({}, order, {
      id: String(order.id),
      createdAt: typeof order.createdAt === "string" ? order.createdAt : "",
      status: ["new", "review", "production"].includes(order.status) ? order.status : "new",
      payment: typeof order.payment === "string" ? order.payment : "",
      customer,
      items,
      totals,
    });
  }

  function getOrders() {
    return readArray(KEYS.orders).map(normalizeOrder).filter(Boolean);
  }

  function createOrderId(orders, stamp) {
    const datePart = [
      String(stamp.getFullYear()).slice(-2),
      String(stamp.getMonth() + 1).padStart(2, "0"),
      String(stamp.getDate()).padStart(2, "0"),
    ].join("");
    for (let attempt = 0; attempt < 30; attempt += 1) {
      const suffix = String(Math.floor(1000 + Math.random() * 9000));
      const id = `VL-${datePart}-${suffix}`;
      if (!orders.some((entry) => entry.id === id)) return id;
    }
    let suffix = String(Date.now()).slice(-6);
    while (orders.some((entry) => entry.id === `VL-${datePart}-${suffix}`)) {
      suffix = String((Number(suffix) + 1) % 1000000).padStart(6, "0");
    }
    return `VL-${datePart}-${suffix}`;
  }

  function createOrder(customer, payment) {
    const cart = getCart();
    const totals = cartTotals();
    if (!cart.length) throw new Error("Cart is empty");
    const stamp = new Date();
    const orders = getOrders();
    const previousOrders = JSON.parse(JSON.stringify(orders));
    const order = {
      id: createOrderId(orders, stamp),
      createdAt: stamp.toISOString(),
      status: "new",
      payment,
      customer,
      items: JSON.parse(JSON.stringify(cart)),
      totals,
    };
    orders.unshift(order);
    write(KEYS.orders, orders, { notify: false });
    try {
      clearCart(false);
    } catch (error) {
      try {
        write(KEYS.orders, previousOrders, { notify: false });
      } catch (_rollbackError) {
        // Preserve the original storage error when rollback is also unavailable.
      }
      throw error;
    }
    notifyStore();
    return order;
  }

  function updateOrderStatus(orderId, status) {
    const orders = getOrders();
    const order = orders.find((entry) => entry.id === orderId);
    if (order) {
      order.status = status;
      write(KEYS.orders, orders);
    }
    return order;
  }

  function normalizeSavedDesign(design) {
    if (!design || typeof design !== "object") return null;
    if (!["string", "number"].includes(typeof design.id) || !String(design.id).trim()) {
      return null;
    }
    const normalized = { id: String(design.id).trim() };
    const colorPattern = /^#[0-9a-f]{3,8}$/i;
    const allowedPatterns = ["solid", "slash", "contour", "dots", "checker", "grid"];
    const allowedSizes = ["XS", "S", "M", "L", "XL", "2XL", "3XL", "4XL", "5XL", "6XL"];

    if (typeof design.productId === "string") normalized.productId = design.productId.slice(0, 64);
    if (typeof design.modelId === "string") normalized.modelId = design.modelId.slice(0, 24);
    if (["short", "long"].includes(design.sleeveLength)) normalized.sleeveLength = design.sleeveLength;
    if (["race", "club", "relaxed"].includes(design.fit)) normalized.fit = design.fit;
    if (["aero_mesh", "matte_knit", "soft_rib"].includes(design.fabric)) normalized.fabric = design.fabric;
    if (allowedSizes.includes(design.size)) normalized.size = design.size;
    if (allowedPatterns.includes(design.pattern)) normalized.pattern = design.pattern;
    if (design.view === "front" || design.view === "back") normalized.view = design.view;
    if (typeof design.text === "string") normalized.text = design.text.slice(0, 18);
    if (typeof design.number === "string") normalized.number = design.number.slice(0, 3);
    if (typeof design.savedAt === "string") normalized.savedAt = design.savedAt;
    if (
      typeof design.logo === "string" &&
      (!design.logo ||
        /^(?:data:image\/(?:png|jpe?g|webp|gif|svg\+xml);base64,[a-z0-9+/=]+|assets\/images\/(?:client|ema)\/[a-z0-9._/-]+\.(?:png|jpe?g|webp|gif|svg))$/i.test(design.logo))
    ) {
      normalized.logo = design.logo;
    }
    if (typeof design.clientArtwork === "boolean") {
      normalized.clientArtwork = design.clientArtwork;
    }
    if (["front", "back", "both"].includes(design.logoView)) normalized.logoView = design.logoView;
    if (["front", "back", "both"].includes(design.textView)) normalized.textView = design.textView;
    if (typeof design.textColor === "string" && colorPattern.test(design.textColor)) {
      normalized.textColor = design.textColor;
    }
    ["logoX", "logoY", "textX", "textY"].forEach((key) => {
      const value = Number(design[key]);
      if (Number.isFinite(value)) normalized[key] = Math.min(1, Math.max(-1, value));
    });
    ["logoScale", "logoScaleX", "logoScaleY", "textScale"].forEach((key) => {
      const value = Number(design[key]);
      if (Number.isFinite(value)) normalized[key] = Math.min(1.8, Math.max(0.35, value));
    });
    ["logoRotation", "textRotation"].forEach((key) => {
      const value = Number(design[key]);
      if (Number.isFinite(value)) normalized[key] = Math.min(180, Math.max(-180, value));
    });
    ["base", "panel", "sleeve", "collar", "accent", "textColor"].forEach((key) => {
      if (typeof design[key] === "string" && colorPattern.test(design[key])) {
        normalized[key] = design[key];
      }
    });
    return normalized;
  }

  function getDesigns() {
    return readArray(KEYS.designs).map(normalizeSavedDesign).filter(Boolean).slice(0, 8);
  }

  function saveDesign(design) {
    const source = design && typeof design === "object" ? design : {};
    const designs = getDesigns();
    const requestedId =
      ["string", "number"].includes(typeof source.id) && String(source.id).trim()
        ? String(source.id).trim()
        : "";
    const saved = normalizeSavedDesign({
      ...source,
      savedAt: new Date().toISOString(),
      id: requestedId || `DS-${Date.now()}`,
    });
    if (!saved) throw new Error("Invalid design");
    const index = designs.findIndex((entry) => entry.id === saved.id);
    if (index >= 0) designs[index] = saved;
    else designs.unshift(saved);
    write(KEYS.designs, designs.slice(0, 8));
    return saved;
  }

  function removeDesign(id) {
    const target = typeof id === "string" || typeof id === "number" ? String(id).trim() : "";
    if (!target) return false;
    const designs = getDesigns();
    const next = designs.filter((entry) => entry.id !== target);
    if (next.length === designs.length) return false;
    write(KEYS.designs, next);
    return true;
  }

  function saveMessage(message) {
    const messages = readArray(KEYS.messages).filter((entry) => entry && typeof entry === "object");
    messages.unshift(Object.assign({ createdAt: new Date().toISOString() }, message));
    return write(KEYS.messages, messages.slice(0, 50));
  }

  window.VeloceStore = {
    getCart,
    addCartItem,
    updateCartQty,
    removeCartItem,
    clearCart,
    cartTotals,
    getOrders,
    createOrder,
    updateOrderStatus,
    getDesigns,
    saveDesign,
    removeDesign,
    saveMessage,
  };
})();
