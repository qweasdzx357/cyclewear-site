(function () {
  let selectedOrderId = null;
  let rootRef = null;
  let backendOrders = [];

  function t(key) {
    return window.VeloceI18n.t(key);
  }

  function esc(value) {
    return window.VeloceData.escapeXml(String(value ?? ""));
  }

  function itemLabel(item) {
    const product = window.VeloceData.products.find((entry) => entry.id === item.productId);
    if (!product) return item.name;
    const localized = window.VeloceData.localizeProduct(product, window.VeloceI18n.getLanguage());
    return item.type === "custom" ? `${localized.name} — ${t("cart.custom")}` : localized.name;
  }

  function statusLabel(status) {
    return t(`admin.status.${status}`);
  }

  function mount(root) {
    rootRef = root;
    renderAdmin();
    if (window.VeloceAi) {
      window.VeloceAi.getOrders().then((result) => {
        if (!result.ok || !Array.isArray(result.orders) || rootRef !== root) return;
        backendOrders = result.orders;
        renderAdmin();
      });
    }
  }

  function combinedOrders() {
    const merged = new Map();
    for (const order of window.VeloceStore.getOrders()) merged.set(order.id, order);
    for (const order of backendOrders) merged.set(order.id, { ...(merged.get(order.id) || {}), ...order });
    return [...merged.values()].sort((a, b) =>
      String(b.receivedAt || b.createdAt).localeCompare(String(a.receivedAt || a.createdAt)),
    );
  }

  function renderAdmin() {
    const orders = combinedOrders();
    if (!selectedOrderId || !orders.some((order) => order.id === selectedOrderId)) {
      selectedOrderId = orders[0]?.id || null;
    }
    rootRef.innerHTML = template(orders);
    window.VeloceI18n.apply(rootRef);
    attach();
  }

  function template(orders) {
    const revenue = orders.reduce((sum, order) => sum + order.totals.total, 0);
    const customCount = orders.reduce(
      (sum, order) =>
        sum + order.items.filter((item) => item.type === "custom").reduce((count, item) => count + item.qty, 0),
      0,
    );
    return `
      <section class="page-shell admin-page">
        <div class="page-intro page-intro--split reveal">
          <div>
            <p class="eyebrow" data-i18n="admin.kicker"></p>
            <h1 class="display-title" data-i18n="admin.title"></h1>
          </div>
          <p class="lede" data-i18n="admin.subtitle"></p>
        </div>

        <div class="metric-row">
          <article class="metric-card">
            <span class="metric-value">${orders.length}</span>
            <span class="metric-label" data-i18n="admin.orders"></span>
          </article>
          <article class="metric-card metric-card--acid">
            <span class="metric-value">${money(revenue)}</span>
            <span class="metric-label" data-i18n="admin.revenue"></span>
          </article>
          <article class="metric-card">
            <span class="metric-value">${customCount}</span>
            <span class="metric-label" data-i18n="admin.custom"></span>
          </article>
        </div>

        ${
          orders.length
            ? `<div class="admin-layout">
                <section class="order-list-card reveal">
                  <div class="section-mini-head">
                    <span>ORDERS</span>
                    <span>${orders.length.toString().padStart(2, "0")}</span>
                  </div>
                  <div class="order-list" id="order-list">
                    ${orders.map(orderCard).join("")}
                  </div>
                </section>
                <section class="order-detail-card reveal" id="order-detail">
                  ${detailMarkup(orders.find((order) => order.id === selectedOrderId) || orders[0])}
                </section>
              </div>`
            : `<div class="empty-state empty-state--panel reveal">
                <span class="empty-state-icon">□</span>
                <h2 data-i18n="admin.empty"></h2>
                <a class="button button--primary" href="#/cart" data-i18n="common.viewCart"></a>
              </div>`
        }
      </section>`;
  }

  function orderCard(order) {
    const selected = order.id === selectedOrderId;
    return `
      <button type="button" class="order-row ${selected ? "is-active" : ""}" data-order-id="${esc(order.id)}">
        <span>
          <strong>${esc(order.id)}</strong>
          <small>${esc(order.customer.name)} · ${formatDate(order.createdAt)}</small>
        </span>
        <span class="order-row-meta">
          <span class="status-pill status-pill--${esc(order.status)}">${esc(statusLabel(order.status))}</span>
          <strong>${money(order.totals.total)}</strong>
        </span>
      </button>`;
  }

  function detailMarkup(order) {
    if (!order) return "";
    const apiBase = window.VeloceAi?.apiBase?.() || "";
    const previews = order.items
      .map((item) => {
        const previewDesign = item.design || findProductDesign(item.productId);
        const preview = previewDesign ? window.VeloceStudio.previewMarkup(previewDesign) : "";
        return `
          <div class="production-preview">
            <div class="production-preview-art">${preview}</div>
            <div class="production-preview-meta">
              <span class="mini-label">${esc(item.type === "custom" ? t("cart.custom") : itemLabel(item))}</span>
              <strong>${esc(itemLabel(item))}</strong>
              <span>${esc(item.size || "M")} × ${esc(item.qty)} · ${esc((item.design && item.design.pattern) || "standard")}</span>
              <p>${esc(item.design ? `${t("studio.text")}: ${item.design.text || "—"}` : t("product.kicker"))}</p>
              ${
                item.vectors?.front
                  ? `<p class="backend-vector-links"><a href="${esc(apiBase + item.vectors.front)}" target="_blank" rel="noopener" download>${esc(t("admin.vectorFront"))}</a><a href="${esc(apiBase + item.vectors.back)}" target="_blank" rel="noopener" download>${esc(t("admin.vectorBack"))}</a></p>`
                  : ""
              }
              ${
                item.team?.roster?.length
                  ? `<div class="admin-team-roster">
                      <strong>${esc(item.team.name || t("team.defaultName"))}</strong>
                      <span>${esc(t("team.rosterCount").replace("{count}", String(item.team.roster.length)))} · ${esc(String(item.team.quote?.totalQty || item.qty))} ${esc(t("team.pieces"))}</span>
                      <ul>${item.team.roster
                        .map(
                          (rider) =>
                            `<li><b>${esc(rider.number ? `#${rider.number}` : "—")}</b> ${esc(rider.name)} <span>${esc(rider.size)} × ${esc(String(rider.qty))}</span></li>`,
                        )
                        .join("")}</ul>
                    </div>`
                  : ""
              }
            </div>
          </div>`;
      })
      .join("");
    return `
      <div class="order-detail-head">
        <div>
          <p class="eyebrow">${esc(order.id)}</p>
          <h2>${esc(order.customer.name)}</h2>
          <p class="muted">${esc(order.customer.email)} · ${esc(order.customer.city)}, ${esc(order.customer.country)}</p>
        </div>
        <select class="compact-select status-select" id="order-status" aria-label="Order status">
          <option value="new" ${order.status === "new" ? "selected" : ""}>${esc(statusLabel("new"))}</option>
          <option value="review" ${order.status === "review" ? "selected" : ""}>${esc(statusLabel("review"))}</option>
          <option value="production" ${order.status === "production" ? "selected" : ""}>${esc(statusLabel("production"))}</option>
        </select>
      </div>

      <div class="production-preview-list">${previews}</div>

      <div class="detail-section">
        <h3 data-i18n="admin.items"></h3>
        <div class="order-item-list">
          ${order.items
            .map(
              (item) => `
                <div class="order-item-line">
                  <span><strong>${esc(itemLabel(item))}</strong><small>${esc(item.size || "M")} × ${item.qty}</small></span>
                  <strong>${money(item.price * item.qty)}</strong>
                </div>`,
            )
            .join("")}
        </div>
      </div>

      <div class="detail-section detail-grid">
        <div>
          <h3 data-i18n="admin.customer"></h3>
          <p>${esc(order.customer.name)}<br>${esc(order.customer.address)}<br>${esc(order.customer.city)} ${esc(order.customer.postal)}<br>${esc(order.customer.country)}</p>
        </div>
        <div>
          <h3 data-i18n="admin.placed"></h3>
          <p>${esc(formatDate(order.createdAt))}<br>${esc(order.payment)}</p>
        </div>
      </div>

      <div class="order-totals">
        <span>${t("common.subtotal")} <strong>${money(order.totals.subtotal)}</strong></span>
        <span>${t("common.shipping")} <strong>${order.totals.shipping ? money(order.totals.shipping) : t("common.free")}</strong></span>
        <span>${t("common.total")} <strong>${money(order.totals.total)}</strong></span>
      </div>

      <div class="admin-actions">
        <button type="button" class="button button--dark button--small" id="export-order" data-i18n="admin.exportJson"></button>
        <button type="button" class="button button--line button--small" id="print-order" data-i18n="admin.print"></button>
      </div>`;
  }

  function findProductDesign(productId) {
    return window.VeloceData.products.find((product) => product.id === productId)?.design || null;
  }

  function attach() {
    const root = rootRef;
    root.onclick = (event) => {
      const row = event.target.closest("[data-order-id]");
      if (row) {
        selectedOrderId = row.dataset.orderId;
        mount(root);
        return;
      }
      if (event.target.closest("#export-order")) {
        exportOrder();
        return;
      }
      if (event.target.closest("#print-order")) {
        printOrder();
      }
    };
    const status = root.querySelector("#order-status");
    if (status) {
      status.onchange = () => {
        try {
          window.VeloceStore.updateOrderStatus(selectedOrderId, status.value);
        } catch (_error) {
          window.VeloceApp.toast(t("toast.storageFull"));
          return;
        }
        mount(root);
        window.VeloceApp.toast(t("toast.saved"));
      };
    }
  }

  function selectedOrder() {
    return combinedOrders().find((order) => order.id === selectedOrderId);
  }

  function exportOrder() {
    const order = selectedOrder();
    if (!order) return;
    const payload = {
      order: order.id,
      createdAt: order.createdAt,
      status: order.status,
      customer: order.customer,
      payment: order.payment,
      items: order.items.map((item) => ({
        sku: item.productId,
        name: itemLabel(item),
        type: item.type,
        size: item.size,
        qty: item.qty,
        design: item.design || null,
      })),
      totals: order.totals,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${order.id}-production-request.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function printOrder() {
    const order = selectedOrder();
    if (!order) return;
    const sheets = order.items.map((item) => ({
      design: item.design || findProductDesign(item.productId),
      meta: {
        product: itemLabel(item),
        size: item.size || "M",
        specs: t("studio.specs"),
        previewLabel: t("studio.clientPreview"),
        disclaimer: t("studio.disclaimer"),
      },
    }));
    window.VeloceStudio.openProductionSheet(sheets, {
      title: `${t("studio.sheetTitle")} · ${order.id}`,
      specs: t("studio.specs"),
      previewLabel: t("studio.clientPreview"),
      disclaimer: t("studio.disclaimer"),
    });
  }

  function formatDate(value) {
    try {
      return new Date(value).toLocaleString(window.VeloceI18n.getLanguage(), {
        year: "numeric",
        month: "short",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch (_error) {
      return value;
    }
  }

  function money(value) {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      maximumFractionDigits: 0,
    }).format(value);
  }

  window.VeloceAdmin = { mount };
})();
