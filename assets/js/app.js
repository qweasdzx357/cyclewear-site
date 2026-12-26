(function () {
  const data = window.VeloceData;
  const store = window.VeloceStore;
  const i18n = window.VeloceI18n;
  const legal = window.VeloceLegal;
  const app = document.getElementById("app");
  const header = document.getElementById("site-header");
  const footer = document.getElementById("site-footer");
  const drawer = document.getElementById("cart-drawer");
  const backdrop = document.getElementById("drawer-backdrop");
  const toastEl = document.getElementById("toast");
  const backToTop = document.getElementById("back-to-top");
  const announcement = document.getElementById("announcement-bar");
  let toastTimer = null;
  let backdropTimer = null;
  let backdropFrame = null;
  let lastOrderId = null;
  let revealObserver = null;
  let homeAtelier = null;
  let refRailResizeHandler = null;
  let shopState = { category: "All", sort: "featured" };
  const studioAssetVersion = "20261314";
  const studioScripts = [
    "assets/js/vendor/three.min.js",
    "assets/js/studio-3d.js",
    "assets/js/studio-3d-pro.js",
    "assets/js/studio.js",
  ];
  let studioAssetsPromise = null;

  function loadScript(src) {
    return new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = `${src}?v=${studioAssetVersion}`;
      script.async = false;
      script.onload = resolve;
      script.onerror = () => reject(new Error(`Unable to load ${src}`));
      document.body.appendChild(script);
    });
  }

  function ensureStudioAssets() {
    if (window.VeloceStudio) return Promise.resolve();
    if (!studioAssetsPromise) {
      studioAssetsPromise = studioScripts
        .reduce((promise, src) => promise.then(() => loadScript(src)), Promise.resolve())
        .catch((error) => {
          studioAssetsPromise = null;
          throw error;
        });
    }
    return studioAssetsPromise;
  }

  function t(key) {
    return i18n.t(key);
  }

  function esc(value) {
    return data.escapeXml(String(value ?? ""));
  }

  function money(value) {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      maximumFractionDigits: 0,
    }).format(value);
  }

  function localizeProduct(product) {
    return product ? data.localizeProduct(product, i18n.getLanguage()) : product;
  }

  function cartItemLabel(item) {
    const product = localizeProduct(data.products.find((entry) => entry.id === item.productId));
    if (!product) return item.name;
    return item.type === "custom" ? `${product.name} — ${t("cart.custom")}` : product.name;
  }

  function normalizedPath() {
    return parseRoute().path.replace(/\/+$/, "") || "/";
  }

  function captureFormState(root) {
    const snapshot = {};
    root.querySelectorAll("form[id]").forEach((form) => {
      const values = {};
      form.querySelectorAll("input[name], textarea[name], select[name]").forEach((control) => {
        if (control.type === "file" || control.disabled) return;
        if (control.type === "radio" || control.type === "checkbox") {
          if (control.checked) values[control.name] = control.value;
          return;
        }
        values[control.name] = control.value;
      });
      snapshot[form.id] = values;
    });
    return snapshot;
  }

  function restoreFormState(root, snapshot) {
    if (!snapshot) return;
    Object.entries(snapshot).forEach(([formId, values]) => {
      const form = root.querySelector(`#${formId}`);
      if (!form || !values) return;
      form.querySelectorAll("input[name], textarea[name], select[name]").forEach((control) => {
        if (control.type === "file" || control.disabled || !(control.name in values)) return;
        if (control.type === "radio" || control.type === "checkbox") {
          control.checked = control.value === String(values[control.name]);
          return;
        }
        control.value = values[control.name];
      });
    });
  }

  function captureInteractiveState() {
    const path = normalizedPath();
    let productState = null;
    if (path.startsWith("/product/")) {
      const currentQty = Number(document.querySelector("#product-qty")?.textContent);
      productState = {
        size: document.querySelector("#product-sizes .is-active")?.dataset.size || "",
        qty: Number.isFinite(currentQty) ? currentQty : 1,
      };
    }
    return {
      path,
      forms: captureFormState(app),
      productState,
      studioDraft:
        path === "/studio" && window.VeloceStudio?.exportDraft
          ? window.VeloceStudio.exportDraft()
          : null,
    };
  }

  function attachImageStates(root) {
    root.querySelectorAll("img").forEach((image) => {
      if (image.dataset.imageState) return;
      const finish = (state) => {
        image.dataset.imageState = state;
        image.classList.toggle("is-image-loaded", state === "loaded");
        image.classList.toggle("is-image-error", state === "error");
      };
      image.addEventListener("load", () => finish("loaded"), { once: true });
      image.addEventListener("error", () => finish("error"), { once: true });
      if (image.complete) finish(image.naturalWidth > 0 ? "loaded" : "error");
      else finish("loading");
    });
  }

  function currentNavigationPath(path) {
    if (path.startsWith("/product/") || path === "/cart" || path === "/order-confirmed") return "/shop";
    return path;
  }

  function updateActiveNavigation(path) {
    const activePath = currentNavigationPath(path);
    document.querySelectorAll(".primary-nav a[href^='#/'], .footer-links a[href^='#/']").forEach((link) => {
      const target = link.getAttribute("href").replace(/^#/, "").split("?")[0].replace(/\/+$/, "") || "/";
      if (target === activePath) link.setAttribute("aria-current", "page");
      else link.removeAttribute("aria-current");
    });
  }

  function syncBackToTop() {
    if (!backToTop) return;
    backToTop.classList.toggle("is-visible", window.scrollY > Math.max(680, window.innerHeight * 0.9));
  }

  function icon(name) {
    if (name === "bag") {
      return `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 8h12l1 12H5L6 8Z"/><path d="M9 9V6a3 3 0 0 1 6 0v3"/></svg>`;
    }
    if (name === "arrow") {
      return `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h15M14 6l6 6-6 6"/></svg>`;
    }
    if (name === "close") {
      return `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 5 14 14M19 5 5 19"/></svg>`;
    }
    if (name === "menu") {
      return `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg>`;
    }
    if (name === "check") {
      return `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12 4 4 10-10"/></svg>`;
    }
    if (name === "rotate") {
      return `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 7v5h-5"/><path d="M4.8 16a8 8 0 1 0 1.7-9.5L4 9"/></svg>`;
    }
    return "";
  }

  function productCard(product, index = 0) {
    const localized = localizeProduct(product);
    const studioAssets = {
      "apex-race": "assets/images/products/apex-studio.webp?v=20261280",
      "ridge-gravel": "assets/images/products/ridge-studio.webp?v=20261280",
      "night-tempo": "assets/images/products/tempo-studio.webp?v=20261280",
    };
    const colorFields = ["base", "panel", "sleeve", "collar", "accent"]
      .map((key) => `<i style="--chip:${product.design[key]}"></i>`)
      .join("");
    const visual = `<img class="product-photo product-photo--studio" src="${studioAssets[product.id]}" alt="" loading="${index < 2 ? "eager" : "lazy"}" fetchpriority="${index === 0 ? "high" : "auto"}" decoding="async" />`;
    return `
      <article class="product-card product-card--${esc(product.id)} reveal">
        <a class="product-visual" href="#/product/${esc(product.id)}" aria-label="${esc(localized.name)}">
          <span class="product-badge">${esc(localized.badge)}</span>
          <span class="product-index">0${data.products.indexOf(product) + 1}</span>
          ${visual}
          <span class="product-hover-panel">
            <span>LIVE 3D READY</span>
            <b>360° CUSTOM PREVIEW <i>${icon("arrow")}</i></b>
          </span>
        </a>
        <div class="product-card-body">
          <div>
            <p class="product-collection">${esc(localized.collection)}<span class="product-fit"> / ${esc(localized.fit)}</span></p>
            <h3><a href="#/product/${esc(product.id)}">${esc(localized.name)}</a></h3>
          </div>
          <strong class="product-price">${money(product.price)}</strong>
        </div>
        <p class="product-card-summary">${esc(localized.summary)}</p>
        <div class="product-color-build" aria-label="${esc(t("product.colorBuild"))}">
          <span data-i18n="product.colorBuild"></span>
          <div aria-hidden="true">${colorFields}</div>
          <small data-i18n="product.colorBuildParts"></small>
        </div>
        <div class="product-card-foot">
          <span>${esc(localized.fit)} · ★ ${product.rating}</span>
          <a href="#/product/${esc(product.id)}" class="circle-link" aria-label="${esc(localized.name)}">${icon("arrow")}</a>
        </div>
      </article>`;
  }

  function renderChrome() {
    announcement.innerHTML = `<div class="announcement-track"><span>${esc(t("announcement"))}</span></div>`;
    if (backToTop) i18n.apply(backToTop);
    const totals = store.cartTotals();
    const langOptions = Object.entries(i18n.languages)
      .map(
        ([code, label]) =>
          `<option value="${code}" ${i18n.getLanguage() === code ? "selected" : ""}>${label}</option>`,
      )
      .join("");
    const mobileLangOptions = Object.entries(i18n.languages)
      .map(
        ([code, label]) =>
          `<option value="${code}" ${i18n.getLanguage() === code ? "selected" : ""}>${label}</option>`,
      )
      .join("");
    header.innerHTML = `
      <div class="header-inner">
        <a class="mobile-home-link" href="#/" data-i18n="nav.home"></a>
        <a class="brand-lockup" href="#/" aria-label="VELOCE home">
          <span class="brand-mark">V</span>
          <span class="brand-word">VELOCE<small>CUSTOM CYCLING</small></span>
        </a>
        <nav class="primary-nav" id="primary-nav" aria-label="Primary navigation">
          <a class="nav-home" href="#/" data-i18n="nav.home"></a>
          <a href="#/shop" data-i18n="nav.shop"></a>
          <a href="#/studio" data-i18n="nav.studio"></a>
          <a href="#/about" data-i18n="nav.about"></a>
          <a href="#/support" data-i18n="nav.support"></a>
          <label class="nav-language">
            <span data-i18n="nav.language"></span>
            <select id="mobile-language-select" class="language-picker" aria-label="Language">${mobileLangOptions}</select>
          </label>
        </nav>
        <div class="header-tools">
          <label class="language-select">
            <span class="sr-only">Language</span>
            <select id="language-select" class="language-picker" aria-label="Language">${langOptions}</select>
          </label>
          <button type="button" class="bag-button" id="open-cart" aria-label="${esc(t("nav.cart"))}">
            ${icon("bag")}<span>${esc(t("nav.cart"))}</span><b id="cart-count">${totals.count}</b>
          </button>
          <button type="button" class="menu-button" id="menu-toggle" aria-label="Menu" aria-expanded="false">${icon("menu")}</button>
        </div>
      </div>`;
    footer.innerHTML = `
      <div class="footer-inner">
        <div class="footer-lead">
          <a class="brand-lockup brand-lockup--footer" href="#/">
            <span class="brand-mark">V</span>
            <span class="brand-word">VELOCE<small>CUSTOM CYCLING</small></span>
          </a>
          <p data-i18n="footer.tagline"></p>
        </div>
        <div class="footer-links">
          <a href="#/" data-i18n="footer.home"></a>
          <a href="#/shop" data-i18n="footer.shop"></a>
          <a href="#/studio" data-i18n="footer.studio"></a>
          <a href="#/support" data-i18n="footer.support"></a>
          <a href="#/about" data-i18n="footer.about"></a>
          <a href="#/admin" data-i18n="footer.admin"></a>
        </div>
        <div class="footer-policy-links" aria-label="Legal and store policies">
          <a href="#/privacy" data-i18n="footer.privacy"></a>
          <a href="#/terms" data-i18n="footer.terms"></a>
          <a href="#/shipping-returns" data-i18n="footer.shipping"></a>
          <a href="#/cookie-notice" data-i18n="footer.cookies"></a>
        </div>
        <div class="footer-meta">
          <span>© 2026 VELOCE</span>
          <span data-i18n="footer.rights"></span>
        </div>
      </div>`;
    i18n.apply(header);
    i18n.apply(footer);
    header.querySelectorAll(".language-picker").forEach((select) => {
      select.addEventListener("change", (event) => {
        const interactiveState = captureInteractiveState();
        i18n.setLanguage(event.target.value);
        renderChrome();
        renderRoute(interactiveState);
      });
    });
    header.querySelector("#open-cart").addEventListener("click", openCart);
    header.querySelector("#menu-toggle").addEventListener("click", toggleMenu);
    renderDrawer();
  }

  function updateCartCount() {
    const el = header.querySelector("#cart-count");
    if (el) el.textContent = String(store.cartTotals().count);
  }

  function toggleMenu() {
    const nav = header.querySelector("#primary-nav");
    const button = header.querySelector("#menu-toggle");
    const open = nav.classList.toggle("is-open");
    button.setAttribute("aria-expanded", String(open));
  }

  function closeMenu() {
    const nav = header.querySelector("#primary-nav");
    const button = header.querySelector("#menu-toggle");
    if (nav) nav.classList.remove("is-open");
    if (button) button.setAttribute("aria-expanded", "false");
  }

  function renderDrawer() {
    const cart = store.getCart();
    const totals = store.cartTotals();
    drawer.classList.toggle("is-empty", cart.length === 0);
    drawer.innerHTML = `
      <div class="drawer-head">
        <div><span class="eyebrow">KIT BAG / ${String(totals.count).padStart(2, "0")}</span><h2 data-i18n="nav.cart"></h2></div>
        <button type="button" class="icon-button" id="close-cart" aria-label="Close cart">${icon("close")}</button>
      </div>
      <div class="drawer-body">
        ${
          cart.length
            ? cart
                .map((item) => {
                  const product = data.products.find((entry) => entry.id === item.productId);
                  const design = item.design || product?.design;
                  return `
                    <article class="drawer-item">
                      <div class="drawer-item-art">${design ? data.jerseySvg(design, { shadow: false }) : ""}</div>
                      <div class="drawer-item-info">
                        <strong>${esc(cartItemLabel(item))}</strong>
                        <small>${esc(item.size || "M")} · ${esc(t("common.quantity"))} ${item.qty}</small>
                        <span>${money(item.price * item.qty)}</span>
                      </div>
                      <button type="button" class="mini-remove" data-remove-cart="${esc(item.key)}" aria-label="${esc(t("common.remove"))}">×</button>
                    </article>`;
                })
                .join("")
            : `<div class="drawer-empty"><p data-i18n="common.cartEmpty"></p><a href="#/shop" class="button button--line button--small" data-close-cart data-i18n="common.continue"></a></div>`
        }
      </div>
      ${
        cart.length
          ? `<div class="drawer-foot">
        <div class="drawer-total"><span data-i18n="common.total"></span><strong>${money(totals.total)}</strong></div>
        <a href="#/cart" class="button button--primary button--full" data-close-cart data-i18n="common.viewCart"></a>
      </div>`
          : ""
      }`;
    i18n.apply(drawer);
  }

  function openCart() {
    renderDrawer();
    drawer.classList.add("is-open");
    drawer.setAttribute("aria-hidden", "false");
    clearTimeout(backdropTimer);
    if (backdropFrame) cancelAnimationFrame(backdropFrame);
    backdrop.hidden = false;
    backdropFrame = requestAnimationFrame(() => {
      backdropFrame = null;
      if (drawer.classList.contains("is-open")) backdrop.classList.add("is-visible");
    });
    document.body.classList.add("drawer-open");
  }

  function closeCart() {
    drawer.classList.remove("is-open");
    drawer.setAttribute("aria-hidden", "true");
    backdrop.classList.remove("is-visible");
    if (backdropFrame) {
      cancelAnimationFrame(backdropFrame);
      backdropFrame = null;
    }
    clearTimeout(backdropTimer);
    backdropTimer = setTimeout(() => {
      backdropTimer = null;
      if (!drawer.classList.contains("is-open")) backdrop.hidden = true;
    }, 220);
    document.body.classList.remove("drawer-open");
  }

  function toast(message) {
    toastEl.textContent = message;
    toastEl.classList.add("is-visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove("is-visible"), 2600);
  }

  function hideToast() {
    clearTimeout(toastTimer);
    toastEl.classList.remove("is-visible");
  }

  function homeTemplate() {
    return `
      <div class="home-page">
        <section class="hero-section">
          <div class="hero-copy reveal">
            <p class="eyebrow" data-i18n="home.kicker"></p>
            <h1 class="hero-title"><span data-i18n="home.title1"></span><br><em data-i18n="home.title2"></em></h1>
            <p class="hero-lede" data-i18n="home.subtitle"></p>
            <div class="button-row">
              <a href="#/studio" class="button button--primary"><span data-i18n="common.customize"></span>${icon("arrow")}</a>
              <a href="#/shop" class="button button--ghost" data-i18n="common.shopNow"></a>
            </div>
            <div class="hero-proof" aria-label="Product capabilities">
              <div><strong>05</strong><span data-i18n="home.proof1Label"></span></div>
              <div><strong>360°</strong><span data-i18n="home.proof2Label"></span></div>
              <div><strong>01</strong><span data-i18n="home.proof3Label"></span></div>
            </div>
            <p class="hero-note"><span class="pulse-dot"></span><span data-i18n="home.heroNote"></span></p>
          </div>
          <div class="hero-art reveal">
            <div class="hero-number">01</div>
            <div class="hero-orbit hero-orbit--one"></div>
            <div class="hero-orbit hero-orbit--two"></div>
            <div class="hero-client-glow"></div>
            <img
              id="hero-look-image"
              class="hero-client-image"
              src="assets/images/client/amber-angle.webp?v=20261280"
              alt=""
              data-i18n-alt="home.heroLabelAngle"
              fetchpriority="high"
              decoding="async"
            />
            <div class="hero-client-chip"><span>CLIENT CONCEPT / 01</span><strong id="hero-view-name">AMBER · ANGLE</strong></div>
            <div class="hero-view-switch" role="group" aria-label="Product view">
              <button type="button" class="is-active" data-hero-view="angle"><i>01</i><span data-i18n="home.heroViewAngle"></span></button>
              <button type="button" data-hero-view="front"><i>02</i><span data-i18n="home.heroViewFront"></span></button>
              <button type="button" data-hero-view="back"><i>03</i><span data-i18n="home.heroViewBack"></span></button>
            </div>
            <div class="hero-spec-card"><span>CLIENT SERIES</span><strong>ALLEZ / KOM</strong><small>RAGLAN · MICRO-MESH · 3-POCKET</small></div>
            <div class="hero-wordmark">VELOCE</div>
          </div>
        </section>

        <section class="marquee-strip" aria-hidden="true">
          <div><span>MADE TO MOVE</span><i>✦</i><span>RIDER-LED DESIGN</span><i>✦</i><span>SMALL BATCH</span><i>✦</i><span>MADE TO MOVE</span><i>✦</i></div>
        </section>

        <section class="page-shell feature-section">
          <div class="feature-card reveal">
            <span class="feature-index">01 /</span>
            <div class="feature-icon">↗</div>
            <h3 data-i18n="home.feature1Title"></h3>
            <p data-i18n="home.feature1Body"></p>
          </div>
          <div class="feature-card feature-card--acid reveal">
            <span class="feature-index">02 /</span>
            <div class="feature-icon">◉</div>
            <h3 data-i18n="home.feature2Title"></h3>
            <p data-i18n="home.feature2Body"></p>
          </div>
          <div class="feature-card feature-card--dark reveal">
            <span class="feature-index">03 /</span>
            <div class="feature-icon">⌁</div>
            <h3 data-i18n="home.feature3Title"></h3>
            <p data-i18n="home.feature3Body"></p>
          </div>
        </section>

        <section class="page-shell products-section">
          <div class="section-head reveal">
            <div>
              <p class="eyebrow">THE STARTING GRID / 03</p>
              <h2 class="display-title" data-i18n="home.bestTitle"></h2>
            </div>
            <p data-i18n="home.bestSubtitle"></p>
          </div>
          <div class="product-grid">${data.products.map(productCard).join("")}</div>
        </section>

        <section class="construction-section" id="construction-file">
          <div class="page-shell construction-intro reveal">
            <div>
              <p class="eyebrow" data-i18n="home.constructionKicker"></p>
              <h2 class="display-title" data-i18n="home.constructionTitle"></h2>
            </div>
            <p class="lede" data-i18n="home.constructionBody"></p>
          </div>
          <div class="page-shell construction-layout">
            <div class="construction-stage reveal">
              <div class="construction-image-stack">
                <img class="construction-image is-active" data-construction-image="collar" src="assets/images/details/collar-zip.webp?v=20261280" alt="" data-i18n-alt="home.constructionAltCollar" loading="lazy" decoding="async" />
                <img class="construction-image" data-construction-image="raglan" src="assets/images/details/raglan-mesh.webp?v=20261280" alt="" data-i18n-alt="home.constructionAltRaglan" loading="lazy" decoding="async" />
                <img class="construction-image" data-construction-image="pocket" src="assets/images/details/pocket-system.webp?v=20261280" alt="" data-i18n-alt="home.constructionAltPocket" loading="lazy" decoding="async" />
                <img class="construction-image" data-construction-image="hem" src="assets/images/details/hem-gripper.webp?v=20261280" alt="" data-i18n-alt="home.constructionAltHem" loading="lazy" decoding="async" />
              </div>
              <div class="construction-stage-top">
                <span data-i18n="home.detailStageLabel"></span>
                <b><i id="construction-index">01</i> / 04</b>
              </div>
              <div class="construction-stage-bottom">
                <div>
                  <small>FOCUSED DETAIL</small>
                  <strong id="construction-stage-title" data-i18n="home.detailCollarTitle"></strong>
                </div>
                <span>AMBER / ALLEZ · KOM</span>
              </div>
            </div>
            <div class="construction-copy reveal">
              <p class="construction-caption"><span>THE CONSTRUCTION FILE</span><span>4 FOCUS POINTS</span></p>
              <div class="detail-list" role="tablist" aria-label="Construction details">
                <button type="button" class="is-active" role="tab" aria-selected="true" data-detail="collar" data-title-key="home.detailCollarTitle" data-body-key="home.detailCollarBody">
                  <span>01</span><span><strong data-i18n="home.detailCollarTitle"></strong><small>COLLAR / ZIP</small></span><i>↗</i>
                </button>
                <button type="button" role="tab" aria-selected="false" data-detail="raglan" data-title-key="home.detailRaglanTitle" data-body-key="home.detailRaglanBody">
                  <span>02</span><span><strong data-i18n="home.detailRaglanTitle"></strong><small>RAGLAN / MESH</small></span><i>↗</i>
                </button>
                <button type="button" role="tab" aria-selected="false" data-detail="pocket" data-title-key="home.detailPocketTitle" data-body-key="home.detailPocketBody">
                  <span>03</span><span><strong data-i18n="home.detailPocketTitle"></strong><small>REAR / 3-POCKET</small></span><i>↗</i>
                </button>
                <button type="button" role="tab" aria-selected="false" data-detail="hem" data-title-key="home.detailHemTitle" data-body-key="home.detailHemBody">
                  <span>04</span><span><strong data-i18n="home.detailHemTitle"></strong><small>HEM / BINDING</small></span><i>↗</i>
                </button>
              </div>
              <div class="detail-readout" aria-live="polite">
                <span>DETAIL READOUT / <b id="detail-readout-index">01</b></span>
                <p id="construction-description" data-i18n="home.detailCollarBody"></p>
              </div>
              <div class="construction-foot">
                <p data-i18n="home.detailNote"></p>
                <a href="#/studio" class="button button--dark"><span data-i18n="home.detailCta"></span>${icon("arrow")}</a>
              </div>
            </div>
          </div>
        </section>

        <section class="page-shell client-board-section">
          <div class="client-board-copy reveal">
            <p class="eyebrow" data-i18n="home.clientKicker"></p>
            <h2 class="display-title" data-i18n="home.clientTitle"></h2>
            <p class="lede" data-i18n="home.clientBody"></p>
            <div class="palette-console" role="group" aria-label="Client colorways" data-i18n-aria="home.clientGroupAria">
              <button type="button" class="is-active" data-board-view="all"><i class="palette-all">✦</i><span data-i18n="home.paletteFull"></span></button>
              <button type="button" data-board-view="amber"><i style="--swatch:#e9a000"></i><span>AMBER</span></button>
              <button type="button" data-board-view="dune"><i style="--swatch:#a8987b"></i><span>DUNE</span></button>
              <button type="button" data-board-view="ivory"><i style="--swatch:#e8e7de"></i><span>IVORY</span></button>
              <button type="button" data-board-view="sage"><i style="--swatch:#b8c8b8"></i><span>SAGE</span></button>
            </div>
            <p class="palette-hint" id="palette-hint" data-i18n="home.paletteHint"></p>
            <a href="#/studio" class="button button--dark"><span data-i18n="home.clientCta"></span>${icon("arrow")}</a>
          </div>
          <figure class="client-board-art reveal">
            <img
              id="client-board-image"
              src="assets/images/client/colorway-pattern-board.webp?v=20261280"
              alt=""
              data-i18n-alt="home.clientBoardAlt"
              loading="lazy"
              decoding="async"
            />
            <figcaption><span data-i18n="home.clientSourceLabel"></span><span id="client-board-caption"></span></figcaption>
          </figure>
        </section>

        <section class="studio-promo">
          <div class="studio-promo-art reveal">
            <div class="studio-promo-grid"></div>
            <div class="studio-promo-jersey">
              <img
                class="studio-promo-render"
                src="assets/images/products/atelier-studio.webp?v=20261280"
                alt=""
                loading="lazy"
                decoding="async"
              />
              <canvas
                class="studio-promo-canvas"
                id="home-atelier-canvas"
                role="img"
                aria-label="Live 3D cycling jersey sample, drag to rotate"
                data-i18n-aria="home.atelierCanvasAlt"
              ></canvas>
            </div>
            <span class="studio-promo-spec">ATELIER / DUNE STONE</span>
            <span class="studio-promo-tag">LIVE 3D · DRAG TO ROTATE</span>
          </div>
          <div class="studio-promo-copy reveal">
            <p class="eyebrow" data-i18n="home.studioKicker"></p>
            <h2 class="display-title" data-i18n="home.studioTitle"></h2>
            <p class="lede" data-i18n="home.studioBody"></p>
            <ul class="check-list">
              <li>${icon("check")}<span data-i18n="home.studioBullet1"></span></li>
              <li>${icon("check")}<span data-i18n="home.studioBullet2"></span></li>
              <li>${icon("check")}<span data-i18n="home.studioBullet3"></span></li>
            </ul>
            <a href="#/studio" class="button button--dark"><span data-i18n="common.customize"></span>${icon("arrow")}</a>
          </div>
        </section>

        <section class="page-shell process-section">
          <div class="section-head reveal">
            <div>
              <p class="eyebrow">WORKFLOW / 04 STEPS</p>
              <h2 class="display-title" data-i18n="home.processTitle"></h2>
            </div>
          </div>
          <div class="process-grid">
            ${[
              ["01", "home.step1", "home.step1Body"],
              ["02", "home.step2", "home.step2Body"],
              ["03", "home.step3", "home.step3Body"],
              ["04", "home.step4", "home.step4Body"],
            ]
              .map(
                (step) => `
                  <article class="process-card reveal">
                    <span>${step[0]}</span>
                    <h3 data-i18n="${step[1]}"></h3>
                    <p data-i18n="${step[2]}"></p>
                  </article>`,
              )
              .join("")}
          </div>
        </section>

        <section class="quote-section">
          <div class="page-shell quote-inner reveal">
            <div class="quote-topline">
              <span data-i18n="home.quoteLabel"></span>
              <span data-i18n="home.quoteSeries"></span>
            </div>
            <div class="quote-body">
              <div class="quote-mark" aria-hidden="true">“</div>
              <blockquote data-i18n="home.quote"></blockquote>
            </div>
            <div class="quote-footer">
              <div class="quote-rider">
                <span aria-hidden="true">MT</span>
                <p data-i18n="home.quoteBy"></p>
              </div>
              <div class="quote-specs" aria-label="Product specifications">
                <span data-i18n="home.quoteSpecFit"></span>
                <span data-i18n="home.quoteSpecPockets"></span>
                <span data-i18n="home.quoteSpecKnit"></span>
              </div>
            </div>
          </div>
        </section>

        <section class="page-shell newsletter-section reveal">
          <div>
            <p class="eyebrow">VELOCE DISPATCH / 01</p>
            <h2 class="display-title" data-i18n="home.newsletterTitle"></h2>
            <p data-i18n="home.newsletterBody"></p>
          </div>
          <form class="newsletter-form" id="newsletter-form">
            <label class="sr-only" for="newsletter-email" data-i18n="home.emailPlaceholder"></label>
            <input id="newsletter-email" type="email" required data-i18n-placeholder="home.emailPlaceholder" />
            <button type="submit" class="button button--dark" data-i18n="home.subscribe"></button>
          </form>
        </section>
      </div>`;
  }

  /*
   * Collection 2027.01 — editorial storefront.
   * The commerce controls keep their original hooks; the composition is rebuilt
   * around three ideas borrowed from the best cycling labels: a powerful first
   * image, product restraint, and the custom studio as the lead story.
   */
  function homeTemplateV2Legacy() {
    return `
      <div class="home-page home-page--editorial">
        <section class="hero-section">
          <div class="hero-copy reveal">
            <p class="eyebrow" data-i18n="home.kicker"></p>
            <h1 class="hero-title"><span data-i18n="home.title1"></span><br><em data-i18n="home.title2"></em></h1>
            <p class="hero-lede" data-i18n="home.subtitle"></p>
            <div class="button-row">
              <a href="#/studio" class="button button--primary"><span data-i18n="common.customize"></span>${icon("arrow")}</a>
              <a href="#/shop" class="button button--ghost" data-i18n="common.shopNow"></a>
            </div>
            <div class="hero-proof" aria-label="Product capabilities">
              <div><strong>05</strong><span data-i18n="home.proof1Label"></span></div>
              <div><strong>360°</strong><span data-i18n="home.proof2Label"></span></div>
              <div><strong>01</strong><span data-i18n="home.proof3Label"></span></div>
            </div>
            <p class="hero-note"><span class="pulse-dot"></span><span data-i18n="home.heroNote"></span></p>
          </div>
          <div class="hero-art reveal">
            <div class="hero-number">01</div>
            <img
              id="hero-look-image"
              class="hero-client-image"
              src="assets/images/client/amber-angle.webp?v=20261280"
              alt=""
              data-i18n-alt="home.heroLabelAngle"
              fetchpriority="high"
              decoding="async"
            />
            <div class="hero-client-chip"><span>SIGNATURE STUDY / 01</span><strong id="hero-view-name">AMBER · ANGLE</strong></div>
            <div class="hero-view-switch" role="group" aria-label="Product view">
              <button type="button" class="is-active" data-hero-view="angle"><i>01</i><span data-i18n="home.heroViewAngle"></span></button>
              <button type="button" data-hero-view="front"><i>02</i><span data-i18n="home.heroViewFront"></span></button>
              <button type="button" data-hero-view="back"><i>03</i><span data-i18n="home.heroViewBack"></span></button>
            </div>
            <div class="hero-spec-card"><span>CLIENT SERIES</span><strong>ALLEZ / KOM</strong><small>RAGLAN · MICRO-MESH · 3-POCKET</small></div>
            <div class="hero-wordmark">VELOCE / 01</div>
          </div>
        </section>

        <section class="marquee-strip" aria-hidden="true">
          <div><span>MADE TO MOVE</span><i>✦</i><span>RIDER-LED DESIGN</span><i>✦</i><span>SMALL BATCH</span><i>✦</i><span>MADE TO MOVE</span></div>
        </section>

        <section class="manifesto-section">
          <div class="page-shell manifesto-inner">
            <div class="manifesto-intro reveal">
              <p class="eyebrow" data-i18n="home.standardKicker"></p>
              <h2 class="display-title"><span data-i18n="home.standardTitle1"></span><br><em data-i18n="home.standardTitle2"></em></h2>
            </div>
            <div class="manifesto-list">
              <article class="manifesto-item reveal">
                <span class="manifesto-number">01</span>
                <div><h3 data-i18n="home.feature1Title"></h3><p data-i18n="home.feature1Body"></p></div>
                <i aria-hidden="true">↗</i>
              </article>
              <article class="manifesto-item reveal">
                <span class="manifesto-number">02</span>
                <div><h3 data-i18n="home.feature2Title"></h3><p data-i18n="home.feature2Body"></p></div>
                <i aria-hidden="true">◉</i>
              </article>
              <article class="manifesto-item reveal">
                <span class="manifesto-number">03</span>
                <div><h3 data-i18n="home.feature3Title"></h3><p data-i18n="home.feature3Body"></p></div>
                <i aria-hidden="true">⌁</i>
              </article>
            </div>
          </div>
        </section>

        <section class="page-shell products-section">
          <div class="section-head reveal">
            <div>
              <p class="eyebrow">THE FOUNDATION SERIES / 03</p>
              <h2 class="display-title" data-i18n="home.bestTitle"></h2>
            </div>
            <p data-i18n="home.bestSubtitle"></p>
          </div>
          <div class="product-grid">${data.products.map(productCard).join("")}</div>
        </section>

        <section class="studio-promo">
          <div class="studio-promo-art reveal">
            <div class="studio-promo-grid"></div>
            <div class="studio-promo-jersey">
              <img
                class="studio-promo-render"
                src="assets/images/products/atelier-studio.webp?v=20261280"
                alt=""
                loading="lazy"
                decoding="async"
              />
              <canvas
                class="studio-promo-canvas"
                id="home-atelier-canvas"
                role="img"
                aria-label="Live 3D cycling jersey sample, drag to rotate"
                data-i18n-aria="home.atelierCanvasAlt"
              ></canvas>
            </div>
            <span class="studio-promo-spec">ATELIER / DUNE STONE</span>
            <span class="studio-promo-tag">LIVE 3D · DRAG TO ROTATE</span>
          </div>
          <div class="studio-promo-copy reveal">
            <p class="eyebrow" data-i18n="home.studioKicker"></p>
            <h2 class="display-title" data-i18n="home.studioTitle"></h2>
            <p class="lede" data-i18n="home.studioBody"></p>
            <ul class="check-list">
              <li>${icon("check")}<span data-i18n="home.studioBullet1"></span></li>
              <li>${icon("check")}<span data-i18n="home.studioBullet2"></span></li>
              <li>${icon("check")}<span data-i18n="home.studioBullet3"></span></li>
            </ul>
            <a href="#/studio" class="button button--dark"><span data-i18n="common.customize"></span>${icon("arrow")}</a>
          </div>
        </section>

        <section class="page-shell process-section">
          <div class="section-head reveal">
            <div>
              <p class="eyebrow">DESIGN PROTOCOL / 04 STEPS</p>
              <h2 class="display-title" data-i18n="home.processTitle"></h2>
            </div>
            <p data-i18n="home.studioBullet3"></p>
          </div>
          <div class="process-grid">
            ${[
              ["01", "home.step1", "home.step1Body"],
              ["02", "home.step2", "home.step2Body"],
              ["03", "home.step3", "home.step3Body"],
              ["04", "home.step4", "home.step4Body"],
            ]
              .map(
                (step) => `
                  <article class="process-card reveal">
                    <span>${step[0]}</span>
                    <h3 data-i18n="${step[1]}"></h3>
                    <p data-i18n="${step[2]}"></p>
                  </article>`,
              )
              .join("")}
          </div>
        </section>

        <section class="construction-section" id="construction-file">
          <div class="page-shell construction-intro reveal">
            <div>
              <p class="eyebrow" data-i18n="home.constructionKicker"></p>
              <h2 class="display-title" data-i18n="home.constructionTitle"></h2>
            </div>
            <p class="lede" data-i18n="home.constructionBody"></p>
          </div>
          <div class="page-shell construction-layout">
            <div class="construction-stage reveal">
              <div class="construction-image-stack">
                <img class="construction-image is-active" data-construction-image="collar" src="assets/images/details/collar-zip.webp?v=20261280" alt="" data-i18n-alt="home.constructionAltCollar" loading="lazy" decoding="async" />
                <img class="construction-image" data-construction-image="raglan" src="assets/images/details/raglan-mesh.webp?v=20261280" alt="" data-i18n-alt="home.constructionAltRaglan" loading="lazy" decoding="async" />
                <img class="construction-image" data-construction-image="pocket" src="assets/images/details/pocket-system.webp?v=20261280" alt="" data-i18n-alt="home.constructionAltPocket" loading="lazy" decoding="async" />
                <img class="construction-image" data-construction-image="hem" src="assets/images/details/hem-gripper.webp?v=20261280" alt="" data-i18n-alt="home.constructionAltHem" loading="lazy" decoding="async" />
              </div>
              <div class="construction-stage-top">
                <span data-i18n="home.detailStageLabel"></span>
                <b><i id="construction-index">01</i> / 04</b>
              </div>
              <div class="construction-stage-bottom">
                <div>
                  <small>FOCUSED DETAIL</small>
                  <strong id="construction-stage-title" data-i18n="home.detailCollarTitle"></strong>
                </div>
                <span>AMBER / ALLEZ · KOM</span>
              </div>
            </div>
            <div class="construction-copy reveal">
              <p class="construction-caption"><span>THE CONSTRUCTION FILE</span><span>4 FOCUS POINTS</span></p>
              <div class="detail-list" role="tablist" aria-label="Construction details">
                <button type="button" class="is-active" role="tab" aria-selected="true" data-detail="collar" data-title-key="home.detailCollarTitle" data-body-key="home.detailCollarBody">
                  <span>01</span><span><strong data-i18n="home.detailCollarTitle"></strong><small>COLLAR / ZIP</small></span><i>↗</i>
                </button>
                <button type="button" role="tab" aria-selected="false" data-detail="raglan" data-title-key="home.detailRaglanTitle" data-body-key="home.detailRaglanBody">
                  <span>02</span><span><strong data-i18n="home.detailRaglanTitle"></strong><small>RAGLAN / MESH</small></span><i>↗</i>
                </button>
                <button type="button" role="tab" aria-selected="false" data-detail="pocket" data-title-key="home.detailPocketTitle" data-body-key="home.detailPocketBody">
                  <span>03</span><span><strong data-i18n="home.detailPocketTitle"></strong><small>REAR / 3-POCKET</small></span><i>↗</i>
                </button>
                <button type="button" role="tab" aria-selected="false" data-detail="hem" data-title-key="home.detailHemTitle" data-body-key="home.detailHemBody">
                  <span>04</span><span><strong data-i18n="home.detailHemTitle"></strong><small>HEM / BINDING</small></span><i>↗</i>
                </button>
              </div>
              <div class="detail-readout" aria-live="polite">
                <span>DETAIL READOUT / <b id="detail-readout-index">01</b></span>
                <p id="construction-description" data-i18n="home.detailCollarBody"></p>
              </div>
              <div class="construction-foot">
                <p data-i18n="home.detailNote"></p>
                <a href="#/studio" class="button button--dark"><span data-i18n="home.detailCta"></span>${icon("arrow")}</a>
              </div>
            </div>
          </div>
        </section>

        <section class="page-shell client-board-section">
          <div class="client-board-copy reveal">
            <p class="eyebrow" data-i18n="home.clientKicker"></p>
            <h2 class="display-title" data-i18n="home.clientTitle"></h2>
            <p class="lede" data-i18n="home.clientBody"></p>
            <div class="palette-console" role="group" aria-label="Client colorways" data-i18n-aria="home.clientGroupAria">
              <button type="button" class="is-active" data-board-view="all"><i class="palette-all">✦</i><span data-i18n="home.paletteFull"></span></button>
              <button type="button" data-board-view="amber"><i style="--swatch:#ffb000"></i><span>AMBER</span></button>
              <button type="button" data-board-view="dune"><i style="--swatch:#a8987b"></i><span>DUNE</span></button>
              <button type="button" data-board-view="ivory"><i style="--swatch:#e8e7de"></i><span>IVORY</span></button>
              <button type="button" data-board-view="sage"><i style="--swatch:#b8c8b8"></i><span>SAGE</span></button>
            </div>
            <p class="palette-hint" id="palette-hint" data-i18n="home.paletteHint"></p>
            <a href="#/studio" class="button button--dark"><span data-i18n="home.clientCta"></span>${icon("arrow")}</a>
          </div>
          <figure class="client-board-art reveal">
            <img
              id="client-board-image"
              src="assets/images/client/colorway-pattern-board.webp?v=20261280"
              alt=""
              data-i18n-alt="home.clientBoardAlt"
              loading="lazy"
              decoding="async"
            />
            <figcaption><span data-i18n="home.clientSourceLabel"></span><span id="client-board-caption"></span></figcaption>
          </figure>
        </section>

        <section class="quote-section">
          <div class="page-shell quote-inner reveal">
            <div class="quote-topline">
              <span data-i18n="home.quoteLabel"></span>
              <span data-i18n="home.quoteSeries"></span>
            </div>
            <div class="quote-body">
              <div class="quote-mark" aria-hidden="true">“</div>
              <blockquote data-i18n="home.quote"></blockquote>
            </div>
            <div class="quote-footer">
              <div class="quote-rider">
                <span aria-hidden="true">MT</span>
                <p data-i18n="home.quoteBy"></p>
              </div>
              <div class="quote-specs" aria-label="Product specifications">
                <span data-i18n="home.quoteSpecFit"></span>
                <span data-i18n="home.quoteSpecPockets"></span>
                <span data-i18n="home.quoteSpecKnit"></span>
              </div>
            </div>
          </div>
        </section>

        <section class="page-shell newsletter-section reveal">
          <div>
            <p class="eyebrow">VELOCE DISPATCH / 01</p>
            <h2 class="display-title" data-i18n="home.newsletterTitle"></h2>
            <p data-i18n="home.newsletterBody"></p>
          </div>
          <form class="newsletter-form" id="newsletter-form">
            <label class="sr-only" for="newsletter-email" data-i18n="home.emailPlaceholder"></label>
            <input id="newsletter-email" type="email" required data-i18n-placeholder="home.emailPlaceholder" />
            <button type="submit" class="button button--dark" data-i18n="home.subscribe"></button>
          </form>
        </section>
      </div>`;
  }

  /*
   * VELOCE — Edition 027.
   * A separate art direction for the homepage: campaign cover, staggered
   * catalogue, full-frame live lab, horizontal method rail and a dark
   * construction spread. Commerce and studio hooks stay unchanged.
   */
  function homeTemplateEdition027() {
    const productAssets = {
      "apex-race": "assets/images/client/amber-angle.webp?v=20261280",
      "ridge-gravel": "assets/images/products/ridge-studio.webp?v=20261280",
      "night-tempo": "assets/images/products/tempo-studio.webp?v=20261280",
    };
    const productLooks = data.products
      .map((product, index) => {
        const localized = localizeProduct(product);
        const swatches = ["base", "panel", "sleeve", "collar", "accent"]
          .map((key) => `<i style="--swatch:${product.design[key]}"></i>`)
          .join("");
        return `
          <article class="v3-look v3-look--${index + 1}">
            <a class="v3-look-media" href="#/product/${esc(product.id)}" aria-label="${esc(localized.name)}">
              <img src="${productAssets[product.id]}" alt="" loading="${index === 0 ? "eager" : "lazy"}" decoding="async" />
              <span class="v3-look-number">${String(index + 1).padStart(2, "0")}</span>
              <span class="v3-look-badge">${esc(localized.badge)}</span>
              <span class="v3-look-action">VIEW 360° <i>${icon("arrow")}</i></span>
            </a>
            <div class="v3-look-info">
              <p class="v3-look-meta">${esc(localized.collection)} <span>/</span> ${esc(localized.fit)}</p>
              <h3><a href="#/product/${esc(product.id)}">${esc(localized.name)}</a></h3>
              <p class="v3-look-summary">${esc(localized.summary)}</p>
              <div class="v3-look-foot">
                <div class="v3-look-palette" aria-label="${esc(t("product.colorBuild"))}">${swatches}</div>
                <strong>${money(product.price)}</strong>
              </div>
            </div>
          </article>`;
      })
      .join("");
    const protocolSteps = [
      ["01", "home.step1", "home.step1Body"],
      ["02", "home.step2", "home.step2Body"],
      ["03", "home.step3", "home.step3Body"],
      ["04", "home.step4", "home.step4Body"],
    ]
      .map(
        (step) => `
          <article class="v3-protocol-step">
            <span>${step[0]}</span>
            <div>
              <h3 data-i18n="${step[1]}"></h3>
              <p data-i18n="${step[2]}"></p>
            </div>
          </article>`,
      )
      .join("");
    return `
      <div class="home-page home-v3">
        <section class="v3-hero" aria-labelledby="v3-hero-title">
          <div class="v3-hero-rule">
            <span>VELOCE / CUSTOM CYCLING SYSTEMS</span>
            <span>ISSUE N° 027</span>
            <span>SS — 2027</span>
          </div>

          <div class="v3-hero-copy">
            <p class="v3-eyebrow"><i aria-hidden="true"></i><span data-i18n="home.kicker"></span></p>
            <h1 class="v3-hero-title" id="v3-hero-title">
              <span data-i18n="home.title1"></span>
              <em data-i18n="home.title2"></em>
            </h1>
            <p class="v3-hero-lede" data-i18n="home.subtitle"></p>
            <div class="v3-hero-actions">
              <a href="#/studio" class="v3-cta"><span data-i18n="common.customize"></span>${icon("arrow")}</a>
              <a href="#/shop" class="v3-link" data-i18n="common.shopNow"></a>
            </div>
          </div>

          <div class="v3-hero-figure">
            <span class="v3-figure-id"><b>FIG. 01</b><span id="hero-view-name">AMBER · ANGLE</span></span>
            <img
              id="hero-look-image"
              class="hero-client-image v3-hero-image"
              src="assets/images/client/amber-angle.webp?v=20261280"
              alt=""
              data-i18n-alt="home.heroLabelAngle"
              fetchpriority="high"
              decoding="async"
            />
            <div class="hero-view-switch v3-view-switch" role="group" aria-label="Product view">
              <button type="button" class="is-active" data-hero-view="angle"><i>01</i><span data-i18n="home.heroViewAngle"></span></button>
              <button type="button" data-hero-view="front"><i>02</i><span data-i18n="home.heroViewFront"></span></button>
              <button type="button" data-hero-view="back"><i>03</i><span data-i18n="home.heroViewBack"></span></button>
            </div>
          </div>

          <div class="v3-hero-stats" aria-label="Product capabilities">
            <div><strong>05</strong><span data-i18n="home.proof1Label"></span></div>
            <div><strong>360°</strong><span data-i18n="home.proof2Label"></span></div>
            <div><strong>01</strong><span data-i18n="home.proof3Label"></span></div>
            <p><i class="pulse-dot"></i><span data-i18n="home.heroNote"></span></p>
          </div>

          <div class="v3-hero-ghost" aria-hidden="true">VELOCE</div>
        </section>

        <div class="v3-ticker" aria-hidden="true">
          <div class="v3-ticker-track">
            <span>MADE TO MOVE</span><i>✦</i><span>RIDER-LED DESIGN</span><i>✦</i><span>SMALL-BATCH PRODUCTION</span><i>✦</i><span>LIVE 3D</span><i>✦</i>
            <span>MADE TO MOVE</span><i>✦</i><span>RIDER-LED DESIGN</span><i>✦</i><span>SMALL-BATCH PRODUCTION</span><i>✦</i><span>LIVE 3D</span><i>✦</i>
          </div>
        </div>

        <section class="v3-catalogue">
          <header class="v3-catalogue-head">
            <div>
              <p class="v3-section-code"><span>02</span> THE STARTING GRID / 03 LOOKS</p>
              <h2 class="v3-catalogue-title" data-i18n="home.bestTitle"></h2>
            </div>
            <p data-i18n="home.bestSubtitle"></p>
          </header>
          <div class="v3-look-grid">${productLooks}</div>
          <div class="v3-catalogue-foot">
            <span>ROAD / GRAVEL / AFTER DARK</span>
            <a href="#/shop" class="v3-link v3-link--light"><span data-i18n="common.shopNow"></span>${icon("arrow")}</a>
          </div>
        </section>

        <section class="v3-lab">
          <header class="v3-lab-head">
            <div>
              <p class="v3-section-code v3-section-code--ink"><span>03</span> <span data-i18n="home.studioKicker"></span></p>
            </div>
            <h2 class="v3-lab-title" data-i18n="home.studioTitle"></h2>
          </header>

          <div class="v3-lab-stage">
            <div class="v3-lab-rail v3-lab-rail--left">DRAG / ROTATE / INSPECT / 360°
              <b>LIVE MODEL / ATELIER 01</b>
            </div>
            <div class="v3-lab-disc" aria-hidden="true"></div>
            <div class="studio-promo-jersey v3-lab-model">
              <img class="studio-promo-render" src="assets/images/products/atelier-studio.webp?v=20261280" alt="" loading="lazy" decoding="async" />
              <canvas class="studio-promo-canvas" id="home-atelier-canvas" role="img" aria-label="Live 3D cycling jersey sample, drag to rotate" data-i18n-aria="home.atelierCanvasAlt"></canvas>
            </div>
            <div class="v3-lab-rail v3-lab-rail--right">
              <b>05 PANELS / 3 POCKETS</b> / RAGLAN / MICRO-MESH
            </div>
            <span class="studio-promo-tag v3-lab-tag">LIVE 3D · DRAG TO ROTATE</span>
          </div>

          <div class="v3-lab-foot">
            <div class="v3-lab-facts">
              <article><span>01</span><p data-i18n="home.feature1Title"></p><small data-i18n="home.feature1Body"></small></article>
              <article><span>02</span><p data-i18n="home.feature2Title"></p><small data-i18n="home.feature2Body"></small></article>
              <article><span>03</span><p data-i18n="home.feature3Title"></p><small data-i18n="home.feature3Body"></small></article>
            </div>
            <div class="v3-lab-cta-wrap">
              <p data-i18n="home.studioBody"></p>
              <a href="#/studio" class="v3-cta v3-cta--ink"><span data-i18n="common.customize"></span>${icon("arrow")}</a>
              <span class="v3-lab-note">${icon("check")} <span data-i18n="home.studioBullet1"></span> · <span data-i18n="home.studioBullet3"></span></span>
            </div>
          </div>
        </section>

        <section class="v3-protocol">
          <header class="v3-protocol-head">
            <div>
              <p class="v3-section-code"><span>04</span> WORKFLOW / 04 STEPS</p>
              <h2 class="v3-protocol-title" data-i18n="home.processTitle"></h2>
            </div>
            <p data-i18n="home.studioBullet3"></p>
          </header>
          <div class="v3-protocol-track">${protocolSteps}</div>
        </section>

        <section class="v3-details construction-section" id="construction-file">
          <div class="v3-details-intro">
            <div>
              <p class="v3-section-code v3-section-code--dark"><span>05</span> <span data-i18n="home.constructionKicker"></span></p>
              <h2 class="v3-details-title" data-i18n="home.constructionTitle"></h2>
            </div>
            <p data-i18n="home.constructionBody"></p>
          </div>

          <div class="v3-details-grid">
            <div class="construction-stage v3-details-stage">
              <div class="construction-image-stack">
                <img class="construction-image is-active" data-construction-image="collar" src="assets/images/details/collar-zip.webp?v=20261280" alt="" data-i18n-alt="home.constructionAltCollar" loading="lazy" decoding="async" />
                <img class="construction-image" data-construction-image="raglan" src="assets/images/details/raglan-mesh.webp?v=20261280" alt="" data-i18n-alt="home.constructionAltRaglan" loading="lazy" decoding="async" />
                <img class="construction-image" data-construction-image="pocket" src="assets/images/details/pocket-system.webp?v=20261280" alt="" data-i18n-alt="home.constructionAltPocket" loading="lazy" decoding="async" />
                <img class="construction-image" data-construction-image="hem" src="assets/images/details/hem-gripper.webp?v=20261280" alt="" data-i18n-alt="home.constructionAltHem" loading="lazy" decoding="async" />
              </div>
              <div class="construction-stage-top">
                <span data-i18n="home.detailStageLabel"></span>
                <b><i id="construction-index">01</i> / 04</b>
              </div>
              <div class="construction-stage-bottom">
                <div>
                  <small>FOCUSED DETAIL</small>
                  <strong id="construction-stage-title" data-i18n="home.detailCollarTitle"></strong>
                </div>
                <span>AMBER / ALLEZ · KOM</span>
              </div>
            </div>

            <div class="v3-details-panel">
              <p class="v3-details-caption"><span>THE CONSTRUCTION FILE</span><span>4 FOCUS POINTS</span></p>
              <div class="detail-list v3-detail-list" role="tablist" aria-label="Construction details">
                <button type="button" class="is-active" role="tab" aria-selected="true" data-detail="collar" data-title-key="home.detailCollarTitle" data-body-key="home.detailCollarBody">
                  <span>01</span><span><strong data-i18n="home.detailCollarTitle"></strong><small>COLLAR / ZIP</small></span><i>↗</i>
                </button>
                <button type="button" role="tab" aria-selected="false" data-detail="raglan" data-title-key="home.detailRaglanTitle" data-body-key="home.detailRaglanBody">
                  <span>02</span><span><strong data-i18n="home.detailRaglanTitle"></strong><small>RAGLAN / MESH</small></span><i>↗</i>
                </button>
                <button type="button" role="tab" aria-selected="false" data-detail="pocket" data-title-key="home.detailPocketTitle" data-body-key="home.detailPocketBody">
                  <span>03</span><span><strong data-i18n="home.detailPocketTitle"></strong><small>REAR / 3-POCKET</small></span><i>↗</i>
                </button>
                <button type="button" role="tab" aria-selected="false" data-detail="hem" data-title-key="home.detailHemTitle" data-body-key="home.detailHemBody">
                  <span>04</span><span><strong data-i18n="home.detailHemTitle"></strong><small>HEM / BINDING</small></span><i>↗</i>
                </button>
              </div>
              <div class="detail-readout v3-detail-readout" aria-live="polite">
                <span>DETAIL READOUT / <b id="detail-readout-index">01</b></span>
                <p id="construction-description" data-i18n="home.detailCollarBody"></p>
              </div>
              <div class="construction-foot v3-detail-foot">
                <p data-i18n="home.detailNote"></p>
                <a href="#/studio" class="v3-cta v3-cta--acid"><span data-i18n="home.detailCta"></span>${icon("arrow")}</a>
              </div>
            </div>
          </div>
        </section>

        <section class="v3-archive">
          <header class="v3-archive-head">
            <div>
              <p class="v3-section-code"><span>06</span> <span data-i18n="home.clientKicker"></span></p>
              <h2 class="v3-archive-title" data-i18n="home.clientTitle"></h2>
            </div>
            <p data-i18n="home.clientBody"></p>
          </header>
          <div class="v3-archive-body">
            <figure class="client-board-art v3-archive-art">
              <img
                id="client-board-image"
                src="assets/images/client/colorway-pattern-board.webp?v=20261280"
                alt=""
                data-i18n-alt="home.clientBoardAlt"
                loading="lazy"
                decoding="async"
              />
              <figcaption><span data-i18n="home.clientSourceLabel"></span><span id="client-board-caption"></span></figcaption>
            </figure>
            <div class="v3-archive-console">
              <p class="v3-archive-console-label">SELECT COLORWAY / 04</p>
              <div class="palette-console v3-palette-console" role="group" aria-label="Client colorways" data-i18n-aria="home.clientGroupAria">
                <button type="button" class="is-active" data-board-view="all"><i class="palette-all">✦</i><span data-i18n="home.paletteFull"></span><b>00</b></button>
                <button type="button" data-board-view="amber"><i style="--swatch:#ffb000"></i><span>AMBER</span><b>01</b></button>
                <button type="button" data-board-view="dune"><i style="--swatch:#a8987b"></i><span>DUNE</span><b>02</b></button>
                <button type="button" data-board-view="ivory"><i style="--swatch:#e8e7de"></i><span>IVORY</span><b>03</b></button>
                <button type="button" data-board-view="sage"><i style="--swatch:#b8c8b8"></i><span>SAGE</span><b>04</b></button>
              </div>
              <p class="palette-hint v3-palette-hint" id="palette-hint" data-i18n="home.paletteHint"></p>
              <a href="#/studio" class="v3-cta"><span data-i18n="home.clientCta"></span>${icon("arrow")}</a>
            </div>
          </div>
        </section>

        <section class="v3-quote">
          <p class="v3-section-code"><span>07</span> <span data-i18n="home.quoteLabel"></span> / <span data-i18n="home.quoteSeries"></span></p>
          <blockquote><span aria-hidden="true">“</span><span data-i18n="home.quote"></span></blockquote>
          <div class="v3-quote-foot">
            <div class="v3-quote-rider"><i aria-hidden="true">MT</i><p data-i18n="home.quoteBy"></p></div>
            <div class="v3-quote-specs">
              <span data-i18n="home.quoteSpecFit"></span>
              <span data-i18n="home.quoteSpecPockets"></span>
              <span data-i18n="home.quoteSpecKnit"></span>
            </div>
          </div>
        </section>

        <section class="v3-dispatch">
          <div class="v3-dispatch-copy">
            <p class="v3-section-code v3-section-code--dark"><span>08</span> VELOCE DISPATCH / 01</p>
            <h2 data-i18n="home.newsletterTitle"></h2>
          </div>
          <div class="v3-dispatch-form">
            <p data-i18n="home.newsletterBody"></p>
            <form class="newsletter-form v3-newsletter-form" id="newsletter-form">
              <label class="sr-only" for="newsletter-email" data-i18n="home.emailPlaceholder"></label>
              <input id="newsletter-email" type="email" required data-i18n-placeholder="home.emailPlaceholder" />
              <button type="submit" class="v3-cta v3-cta--acid"><span data-i18n="home.subscribe"></span>${icon("arrow")}</button>
            </form>
          </div>
        </section>
      </div>`;
  }

  /*
   * Reference-led storefront study: Pas Normal Studios.
   * The page uses the calm, product-first rhythm of a modern European cycling
   * label: compact chrome, restrained type, quiet product rails and generous
   * editorial spacing. All brand names, copy, imagery and interactive widgets
   * are VELOCE's own.
   */
  function homeTemplateV2() {
    const productAssets = {
      "apex-race": "assets/images/products/apex-studio.webp?v=20261280",
      "ridge-gravel": "assets/images/products/ridge-studio.webp?v=20261280",
      "night-tempo": "assets/images/products/tempo-studio.webp?v=20261280",
    };
    const railItems = [
      {
        label: "home.railApex",
        note: "home.railApexNote",
        href: "#/product/apex-race",
        image: productAssets["apex-race"],
        tone: "sand",
        contain: true,
      },
      {
        label: "home.railRidge",
        note: "home.railRidgeNote",
        href: "#/product/ridge-gravel",
        image: productAssets["ridge-gravel"],
        tone: "sage",
        contain: true,
      },
      {
        label: "home.railTempo",
        note: "home.railTempoNote",
        href: "#/product/night-tempo",
        image: productAssets["night-tempo"],
        tone: "ink",
        contain: true,
      },
      {
        label: "home.railAtelier",
        note: "home.railAtelierNote",
        href: "#/studio",
        image: "assets/images/products/atelier-studio.webp?v=20261280",
        tone: "violet",
        contain: true,
      },
      {
        label: "home.railAmber",
        note: "home.railAmberNote",
        href: "#/product/apex-race",
        image: productAssets["apex-race"],
        tone: "amber",
        contain: true,
      },
      {
        label: "home.railMesh",
        note: "home.railMeshNote",
        href: "#/about",
        image: "assets/images/details/raglan-mesh.webp?v=20261280",
        tone: "stone",
        contain: false,
      },
      {
        label: "home.railCollar",
        note: "home.railCollarNote",
        href: "#/about",
        image: "assets/images/details/collar-zip.webp?v=20261280",
        tone: "clay",
        contain: false,
      },
      {
        label: "home.railPocket",
        note: "home.railPocketNote",
        href: "#/about",
        image: "assets/images/details/pocket-system.webp?v=20261280",
        tone: "moss",
        contain: false,
      },
      {
        label: "home.railArtwork",
        note: "home.railArtworkNote",
        href: "#/product/apex-race",
        image: "assets/images/client/artwork-allez-kom.webp?v=20261280",
        tone: "acid",
        contain: true,
      },
    ]
      .map(
        (item) => `
          <a class="ref-rail-card" href="${item.href}">
            <span class="ref-rail-image ref-tone--${item.tone} ${item.contain ? "is-contain" : "is-cover"}">
              <img src="${item.image}" alt="" loading="lazy" decoding="async" />
            </span>
            <span class="ref-rail-label"><b data-i18n="${item.label}"></b><i>${icon("arrow")}</i></span>
            <small data-i18n="${item.note}"></small>
          </a>`,
      )
      .join("");
    const productCards = data.products
      .map((product, index) => {
        const localized = localizeProduct(product);
        const swatches = ["base", "panel", "sleeve", "collar", "accent"]
          .map((key) => `<i style="--swatch:${product.design[key]}"></i>`)
          .join("");
        return `
          <article class="ref-product-card ref-product-card--${index + 1}">
            <a class="ref-product-media" href="#/product/${esc(product.id)}" aria-label="${esc(localized.name)}">
              <span class="ref-product-index">0${index + 1}</span>
              <img src="${productAssets[product.id]}" alt="" loading="lazy" decoding="async" />
              <span class="ref-product-cta">${icon("arrow")} VIEW</span>
            </a>
            <div class="ref-product-copy">
              <p>${esc(localized.collection)} / ${esc(localized.fit)}</p>
              <h3><a href="#/product/${esc(product.id)}">${esc(localized.name)}</a></h3>
              <div class="ref-product-swatches" aria-label="${esc(t("product.colorBuild"))}">${swatches}</div>
              <div><span>${esc(localized.summary)}</span><strong>${money(product.price)}</strong></div>
            </div>
          </article>`;
      })
      .join("");
    return `
      <div class="home-maap">
        <section class="ref-hero" aria-labelledby="ref-hero-title">
          <div class="ref-hero-grid" aria-hidden="true"></div>
          <div class="ref-hero-orbit ref-hero-orbit--one" aria-hidden="true"></div>
          <div class="ref-hero-orbit ref-hero-orbit--two" aria-hidden="true"></div>
          <figure class="ref-hero-figure" aria-hidden="true">
            <img src="assets/images/products/about-studio.webp?v=20261280" alt="" fetchpriority="high" decoding="async" />
          </figure>
          <div class="ref-hero-topline">
            <span>VELOCE / CUSTOM CYCLING SYSTEMS</span>
            <span>SPRING / SUMMER 2027</span>
          </div>
          <div class="ref-hero-copy">
            <p class="ref-kicker" data-i18n="home.kicker"></p>
            <h1 id="ref-hero-title">
              <span data-i18n="home.title1"></span>
              <em data-i18n="home.title2"></em>
            </h1>
            <p class="ref-hero-lede" data-i18n="home.subtitle"></p>
            <p class="ref-hero-promise" data-i18n="home.heroNote"></p>
          </div>
          <div class="ref-hero-actions">
            <a class="ref-pill ref-pill--hero-studio" href="#/studio"><span data-i18n="common.customize"></span>${icon("arrow")}</a>
            <a class="ref-pill ref-pill--hero-shop" href="#/shop"><span data-i18n="common.shopNow"></span>${icon("arrow")}</a>
          </div>
          <div class="ref-hero-foot">
            <span>01 / LIVE CAMPAIGN</span>
            <span>SCROLL TO EXPLORE</span>
            <span>MADE TO MOVE</span>
          </div>
        </section>

        <section class="ref-value-band">
          <article>
            <span>01</span>
            <div>
              <h2 data-i18n="home.feature1Title"></h2>
              <p data-i18n="home.feature1Body"></p>
            </div>
          </article>
          <article>
            <span>02</span>
            <div>
              <h2 data-i18n="home.feature2Title"></h2>
              <p data-i18n="home.feature2Body"></p>
            </div>
          </article>
          <article>
            <span>03</span>
            <div>
              <h2 data-i18n="home.feature3Title"></h2>
              <p data-i18n="home.feature3Body"></p>
            </div>
          </article>
        </section>

        <section class="ref-rail-section" aria-labelledby="ref-rail-title">
          <header class="ref-section-head">
            <div>
              <p class="ref-overline">THE CURRENT EDIT / 09 STORIES</p>
              <h2 id="ref-rail-title" data-i18n="home.railTitle">Built for every ride.</h2>
            </div>
            <div class="ref-rail-controls" aria-label="Carousel controls">
              <button type="button" data-ref-rail-direction="-1" aria-label="Previous items">←</button>
              <button type="button" data-ref-rail-direction="1" aria-label="Next items">→</button>
            </div>
          </header>
          <div class="ref-rail" data-ref-rail>${railItems}</div>
          <div class="ref-rail-progress" aria-hidden="true"><i data-ref-rail-progress></i></div>
        </section>

        <section class="ref-statement">
          <div class="ref-statement-mark" aria-hidden="true">V</div>
          <p class="ref-overline">VELOCE STANDARD / RIDER-LED PERFORMANCE</p>
          <h2>
            <span data-i18n="home.standardTitle1"></span>
            <em data-i18n="home.standardTitle2"></em>
          </h2>
          <p data-i18n="home.studioBody"></p>
          <div class="ref-statement-actions">
            <a class="ref-pill ref-pill--dark" href="#/studio"><span data-i18n="common.customize"></span>${icon("arrow")}</a>
            <a class="ref-pill ref-pill--outline" href="#/about"><span data-i18n="nav.about"></span>${icon("arrow")}</a>
          </div>
        </section>

        <section class="ref-ticker" aria-hidden="true">
          <div class="ref-ticker-track">
            <span>VELOCE / CUSTOM 3D</span><i>✦</i>
            <span>ROAD — GRAVEL — NIGHT</span><i>✦</i>
            <span>DESIGNED BY THE RIDER</span><i>✦</i>
            <span>MADE IN SMALL BATCHES</span><i>✦</i>
            <span>VELOCE / CUSTOM 3D</span><i>✦</i>
            <span>ROAD — GRAVEL — NIGHT</span><i>✦</i>
            <span>DESIGNED BY THE RIDER</span><i>✦</i>
            <span>MADE IN SMALL BATCHES</span><i>✦</i>
          </div>
        </section>

        <section class="ref-live" id="ref-live-lab" aria-labelledby="ref-live-title">
          <div class="ref-live-glow" aria-hidden="true"></div>
          <div class="ref-live-word" aria-hidden="true">ATELIER</div>
          <header class="ref-live-topline">
            <span data-i18n="home.studioKicker"></span>
            <span>LIVE 3D / DRAG TO ROTATE</span>
          </header>
          <div class="ref-live-stage">
            <div class="studio-promo-jersey ref-live-jersey">
              <img class="studio-promo-render" src="assets/images/products/atelier-studio.webp?v=20261280" alt="" loading="lazy" decoding="async" />
              <canvas class="studio-promo-canvas" id="home-atelier-canvas" role="img" aria-label="Live 3D cycling jersey sample, drag to rotate" data-i18n-aria="home.atelierCanvasAlt"></canvas>
            </div>
            <span class="studio-promo-tag ref-live-tag">LIVE 3D · DRAG TO ROTATE</span>
          </div>
          <div class="ref-live-copy">
            <div>
              <p class="ref-overline">VELOCE ATELIER / LIVE MODEL</p>
              <h2 id="ref-live-title" data-i18n="home.studioTitle"></h2>
              <p data-i18n="home.studioBody"></p>
            </div>
            <div class="ref-live-actions">
              <a class="ref-pill ref-pill--white" href="#/studio"><span data-i18n="common.customize"></span>${icon("arrow")}</a>
              <a class="ref-text-link" href="#/studio"><span data-i18n="home.detailCta"></span>${icon("arrow")}</a>
            </div>
          </div>
          <div class="ref-live-notes">
            <span><b>01</b> <span data-i18n="home.studioBullet1"></span></span>
            <span><b>02</b> <span data-i18n="home.studioBullet2"></span></span>
            <span><b>03</b> <span data-i18n="home.studioBullet3"></span></span>
          </div>
        </section>

        <section class="ref-products" aria-labelledby="ref-products-title">
          <header class="ref-section-head ref-section-head--wide">
            <div>
              <p class="ref-overline" data-i18n="home.bestKicker"></p>
              <h2 id="ref-products-title" data-i18n="home.bestTitle"></h2>
            </div>
            <p data-i18n="home.bestSubtitle"></p>
          </header>
          <p class="ref-products-swipe-hint" data-i18n="home.scrollHint"></p>
          <div class="ref-product-grid">${productCards}</div>
          <footer class="ref-products-foot">
            <span>ROAD / GRAVEL / AFTER DARK</span>
            <a href="#/shop"><span data-i18n="common.shopNow"></span>${icon("arrow")}</a>
          </footer>
        </section>

        <section class="ref-craft" aria-labelledby="ref-craft-title">
          <div class="ref-craft-gallery" aria-hidden="true">
            <figure class="ref-craft-shot ref-craft-shot--main">
              <img src="assets/images/details/raglan-mesh.webp?v=20261280" alt="" loading="lazy" decoding="async" />
            </figure>
            <figure class="ref-craft-shot">
              <img src="assets/images/details/collar-zip.webp?v=20261280" alt="" loading="lazy" decoding="async" />
            </figure>
            <figure class="ref-craft-shot">
              <img src="assets/images/details/pocket-system.webp?v=20261280" alt="" loading="lazy" decoding="async" />
            </figure>
          </div>
          <div class="ref-craft-copy">
            <p class="ref-craft-kicker" data-i18n="home.craftKicker"></p>
            <h2 id="ref-craft-title"><span data-i18n="home.craftTitle1"></span><span data-i18n="home.craftTitle2"></span></h2>
            <p class="ref-craft-body" data-i18n="home.craftBody"></p>
            <dl class="ref-craft-facts">
              <div><dt data-i18n="home.craftSpec1Label"></dt><dd data-i18n="home.craftSpec1Value"></dd></div>
              <div><dt data-i18n="home.craftSpec2Label"></dt><dd data-i18n="home.craftSpec2Value"></dd></div>
              <div><dt data-i18n="home.craftSpec3Label"></dt><dd data-i18n="home.craftSpec3Value"></dd></div>
            </dl>
            <a class="ref-craft-link" href="#/about"><span data-i18n="home.craftCta"></span>${icon("arrow")}</a>
          </div>
        </section>

        <section class="ref-campaign-story" aria-labelledby="ref-story-title">
          <div class="ref-story-mosaic" aria-hidden="true">
            <figure><img src="assets/images/details/collar-zip.webp?v=20261280" alt="" loading="lazy" /></figure>
            <figure><img src="assets/images/details/raglan-mesh.webp?v=20261280" alt="" loading="lazy" /></figure>
            <figure><img src="assets/images/details/pocket-system.webp?v=20261280" alt="" loading="lazy" /></figure>
            <figure><img src="assets/images/details/hem-gripper.webp?v=20261280" alt="" loading="lazy" /></figure>
          </div>
          <div class="ref-story-shade" aria-hidden="true"></div>
          <div class="ref-story-copy">
            <p class="ref-overline" data-i18n="home.constructionKicker"></p>
            <h2 id="ref-story-title" data-i18n="home.constructionTitle"></h2>
            <p data-i18n="home.constructionBody"></p>
          </div>
          <div class="ref-story-links">
            <a class="ref-pill ref-pill--white" href="#/about"><span data-i18n="nav.about"></span>${icon("arrow")}</a>
            <a class="ref-pill ref-pill--glass" href="#/studio"><span data-i18n="common.customize"></span>${icon("arrow")}</a>
          </div>
          <div class="ref-story-index" aria-hidden="true">04</div>
        </section>

        <section class="ref-newsletter">
          <p class="ref-overline">VELOCE DISPATCH / STAY IN ROTATION</p>
          <h2 data-i18n="home.newsletterTitle"></h2>
          <div class="ref-newsletter-row">
            <p data-i18n="home.newsletterBody"></p>
            <form class="newsletter-form ref-newsletter-form" id="newsletter-form">
              <label class="sr-only" for="newsletter-email" data-i18n="home.emailPlaceholder"></label>
              <input id="newsletter-email" type="email" required data-i18n-placeholder="home.emailPlaceholder" />
              <button type="submit" aria-label="Subscribe" data-i18n-aria="home.subscribe"><span data-i18n="home.subscribe"></span>${icon("arrow")}</button>
            </form>
          </div>
        </section>
      </div>`;
  }

  function shopTemplate() {
    return `
      <section class="page-shell shop-page">
        <div class="page-intro page-intro--split reveal">
          <div>
            <p class="eyebrow" data-i18n="shop.kicker"></p>
            <h1 class="display-title" data-i18n="shop.title"></h1>
          </div>
          <p class="lede" data-i18n="shop.subtitle"></p>
        </div>
        <div class="collection-ledger reveal">
          <article><strong>05</strong><span data-i18n="shop.ledger1Label"></span></article>
          <article><strong>360°</strong><span data-i18n="shop.ledger2Label"></span></article>
          <article><strong>01</strong><span data-i18n="shop.ledger3Label"></span></article>
          <p data-i18n="shop.editorial"></p>
        </div>
        <div class="shop-toolbar reveal">
          <div class="filter-pills" id="shop-filters">
            <button type="button" data-category="All" data-i18n="shop.all"></button>
            <button type="button" data-category="Road" data-i18n="shop.road"></button>
            <button type="button" data-category="Gravel" data-i18n="shop.gravel"></button>
            <button type="button" data-category="City" data-i18n="shop.city"></button>
          </div>
          <label class="sort-wrap">
            <span data-i18n="shop.sort"></span>
            <select id="shop-sort" class="compact-select">
              <option value="featured" data-i18n="shop.featured"></option>
              <option value="price-low" data-i18n="shop.priceLow"></option>
              <option value="price-high" data-i18n="shop.priceHigh"></option>
            </select>
          </label>
        </div>
        <div class="product-grid" id="shop-grid" aria-live="polite"></div>
      </section>`;
  }

  function renderShopGrid() {
    const grid = document.getElementById("shop-grid");
    if (!grid) return;
    let list = data.products.filter((product) => {
      const categories = Array.isArray(product.categories) ? product.categories : [product.category];
      return shopState.category === "All" || categories.includes(shopState.category);
    });
    if (shopState.sort === "price-low") list = [...list].sort((a, b) => a.price - b.price);
    if (shopState.sort === "price-high") list = [...list].sort((a, b) => b.price - a.price);
    grid.innerHTML = list.length
      ? list.map(productCard).join("")
      : `<div class="empty-state"><h2 data-i18n="shop.empty"></h2></div>`;
    i18n.apply(grid);
    attachImageStates(grid);
    document.querySelectorAll("#shop-filters button").forEach((button) => {
      const isActive = button.dataset.category === shopState.category;
      button.classList.toggle("is-active", isActive);
      button.setAttribute("aria-pressed", String(isActive));
    });
    const sort = document.getElementById("shop-sort");
    if (sort) sort.value = shopState.sort;
    observeReveals();
  }

  function productTemplate(product) {
    const localized = localizeProduct(product);
    const studioAssets = {
      "apex-race": "assets/images/products/apex-studio.webp?v=20261280",
      "ridge-gravel": "assets/images/products/ridge-studio.webp?v=20261280",
      "night-tempo": "assets/images/products/tempo-studio.webp?v=20261280",
    };
    const galleryItems =
      product.id === "apex-race"
        ? [
            {
              view: "studio",
              src: studioAssets[product.id],
              labelKey: "product.galleryStudio",
              alt: `${localized.name} studio render`,
            },
            {
              view: "client-front",
              src: "assets/images/client/amber-front.webp?v=20261280",
              labelKey: "product.galleryFront",
              alt: `${localized.name} front concept artwork`,
            },
            {
              view: "client-back",
              src: "assets/images/client/amber-back.webp?v=20261280",
              labelKey: "product.galleryBack",
              alt: `${localized.name} rear pocket concept artwork`,
            },
          ]
        : [
            {
              view: "studio",
              src: studioAssets[product.id],
              labelKey: "product.galleryStudio",
              alt: localized.name,
            },
          ];
    const detailVisual = `<img id="product-gallery-image" class="product-detail-photo product-detail-photo--studio" src="${galleryItems[0].src}" alt="${esc(galleryItems[0].alt)}" decoding="async" />`;
    const galleryThumbs =
      galleryItems.length > 1
        ? `<div class="product-gallery-thumbs" role="group" aria-label="Product views">
            ${galleryItems
              .map(
                (item, index) => `
                  <button type="button" class="${index === 0 ? "is-active" : ""}" data-gallery-index="${index}" aria-pressed="${index === 0}">
                    <span>0${index + 1}</span>
                    <i><img src="${item.src}" alt="" loading="lazy" decoding="async" /></i>
                    <strong data-i18n="${item.labelKey}"></strong>
                  </button>`,
              )
              .join("")}
          </div>`
        : "";
    return `
      <section class="page-shell product-page product-page--${esc(product.id)}">
        <div class="breadcrumb reveal">
          <a href="#/shop">${esc(t("nav.shop"))}</a><span>/</span><span>${esc(localized.collection)}</span>
        </div>
        <div class="product-detail-grid">
          <div class="product-detail-art reveal">
            <span class="product-badge">${esc(localized.badge)}</span>
            <div class="product-detail-stage">${detailVisual}</div>
            ${galleryThumbs}
            <div class="product-detail-art-meta"><span id="product-view-label">FRONT / ${esc(t(galleryItems[0].labelKey).toUpperCase())}</span><span>${esc(localized.fit.toUpperCase())}</span></div>
          </div>
          <div class="product-detail-copy reveal">
            <p class="eyebrow" data-i18n="product.kicker"></p>
            <h1>${esc(localized.name)}</h1>
            <div class="product-detail-price-row">
              <strong>${money(product.price)}</strong>
              <span>★★★★★ ${product.rating} · ${product.reviews} reviews</span>
            </div>
            <div class="product-spec-strip">
              <div><small data-i18n="product.specFitLabel"></small><strong>${esc(localized.fit)}</strong></div>
              <div><small data-i18n="product.specPanelLabel"></small><strong data-i18n="product.specPanelValue"></strong></div>
              <div><small data-i18n="product.specPocketLabel"></small><strong data-i18n="product.specPocketValue"></strong></div>
              <div><small data-i18n="product.specMoqLabel"></small><strong data-i18n="product.specMoqValue"></strong></div>
            </div>
            <p class="product-detail-summary">${esc(localized.summary)}</p>
            <p class="product-detail-description">${esc(localized.description)}</p>
            <div class="size-picker">
              <span class="mini-label" data-i18n="common.size"></span>
              <div class="size-buttons" id="product-sizes">${product.sizes.map((size, index) => `<button type="button" class="${index === 2 ? "is-active" : ""}" data-size="${size}">${size}</button>`).join("")}</div>
            </div>
            <div class="product-buy-row">
              <div class="qty-stepper" aria-label="Quantity" data-i18n-aria="common.quantity">
                <button type="button" id="product-minus">−</button>
                <span id="product-qty">1</span>
                <button type="button" id="product-plus">+</button>
              </div>
              <button type="button" class="button button--primary button--grow" id="add-standard"><span data-i18n="common.addToCart"></span><span>${money(product.price)}</span></button>
            </div>
            <div class="product-info-tabs">
              <details open>
                <summary data-i18n="product.details"></summary>
                <ul>${localized.features.map((feature) => `<li>${icon("check")}<span>${esc(feature)}</span></li>`).join("")}</ul>
              </details>
              <details>
                <summary data-i18n="product.delivery"></summary>
                <p data-i18n="product.deliveryBody"></p>
              </details>
            </div>
            <div class="customize-callout">
              <div><h3 data-i18n="product.customizeTitle"></h3><p data-i18n="product.customizeBody"></p></div>
              <a href="#/studio?product=${esc(product.id)}" class="button button--acid button--small" data-i18n="common.customize"></a>
            </div>
          </div>
        </div>
      </section>`;
  }

  function studioRouteTemplate() {
    return `
      <div id="studio-root">
        <section class="studio-boot page-shell" role="status" aria-live="polite">
          <span class="studio-boot__mark" aria-hidden="true"></span>
          <p data-i18n="studio.loading"></p>
        </section>
      </div>`;
  }

  function cartTemplate() {
    const cart = store.getCart();
    if (!cart.length) {
      return `
        <section class="page-shell cart-page">
          <div class="page-intro reveal"><p class="eyebrow" data-i18n="cart.kicker"></p><h1 class="display-title" data-i18n="cart.title"></h1></div>
          <div class="empty-state empty-state--panel reveal">
            <span class="empty-state-icon">${icon("bag")}</span>
            <h2 data-i18n="cart.emptyTitle"></h2>
            <p data-i18n="cart.emptyBody"></p>
            <a href="#/shop" class="button button--primary" data-i18n="common.continue"></a>
          </div>
        </section>`;
    }
    const totals = store.cartTotals();
    return `
      <section class="page-shell cart-page">
        <div class="page-intro reveal"><p class="eyebrow" data-i18n="cart.kicker"></p><h1 class="display-title" data-i18n="cart.title"></h1></div>
        <div class="cart-layout">
          <section class="cart-items reveal">
            ${cart
              .map((item) => {
                const product = data.products.find((entry) => entry.id === item.productId);
                const design = item.design || product?.design;
                return `
                  <article class="cart-line">
                    <div class="cart-line-art">${design ? data.jerseySvg(design, { shadow: false }) : ""}</div>
                    <div class="cart-line-main">
                      <div><p class="product-collection">${esc(item.type === "custom" ? t("cart.custom") : localizeProduct(product)?.collection || "")}</p><h3>${esc(cartItemLabel(item))}</h3></div>
                      <p class="muted">${esc(t("common.size"))} ${esc(item.size || "M")} · ${esc(item.type === "custom" ? `${t("studio.text")}: ${item.design?.text || "—"}` : localizeProduct(product)?.fit || "")}</p>
                      <div class="cart-line-controls">
                        <div class="qty-stepper qty-stepper--small">
                          <button type="button" data-qty="${esc(item.key)}" data-delta="-1">−</button>
                          <span>${item.qty}</span>
                          <button type="button" data-qty="${esc(item.key)}" data-delta="1">+</button>
                        </div>
                        <button type="button" class="text-button" data-cart-remove="${esc(item.key)}">${esc(t("common.remove"))}</button>
                      </div>
                    </div>
                    <strong class="cart-line-price">${money(item.price * item.qty)}</strong>
                  </article>`;
              })
              .join("")}
          </section>

          <aside class="checkout-card reveal">
            <div class="summary-block">
              <h2 data-i18n="cart.summary"></h2>
              <p><span data-i18n="common.subtotal"></span><strong>${money(totals.subtotal)}</strong></p>
              <p><span data-i18n="common.shipping"></span><strong>${totals.shipping ? money(totals.shipping) : esc(t("common.free"))}</strong></p>
              <p class="summary-total"><span data-i18n="common.total"></span><strong>${money(totals.total)}</strong></p>
            </div>
            <form id="checkout-form" class="checkout-form">
              <h2 data-i18n="cart.checkoutTitle"></h2>
              <div class="form-grid">
                <label class="field field--wide"><span data-i18n="cart.name"></span><input name="name" required autocomplete="name" /></label>
                <label class="field field--wide"><span data-i18n="cart.email"></span><input name="email" type="email" required autocomplete="email" /></label>
                <label class="field field--wide"><span data-i18n="cart.address"></span><input name="address" required autocomplete="street-address" /></label>
                <label class="field"><span data-i18n="cart.city"></span><input name="city" required autocomplete="address-level2" /></label>
                <label class="field"><span data-i18n="cart.postal"></span><input name="postal" required autocomplete="postal-code" /></label>
                <label class="field field--wide"><span data-i18n="cart.country"></span><input name="country" required autocomplete="country-name" /></label>
              </div>
              <fieldset class="payment-options">
                <legend data-i18n="cart.payment"></legend>
                <label><input type="radio" name="payment" value="Xianyu escrow" checked /><span>${esc(t("cart.card"))}</span><b>Xianyu</b></label>
              </fieldset>
              <button type="submit" class="button button--primary button--full"><span data-i18n="cart.place"></span>${icon("arrow")}</button>
              <p class="form-note" data-i18n="cart.demoNotice"></p>
            </form>
          </aside>
        </div>
      </section>`;
  }

  function orderConfirmedTemplate() {
    let id = lastOrderId;
    if (!id) {
      try {
        id = sessionStorage.getItem("veloce_last_order");
      } catch (_error) {
        id = null;
      }
    }
    const order = id ? store.getOrders().find((entry) => entry.id === id) : null;
    return `
      <section class="page-shell confirmation-page">
        <div class="confirmation-card reveal">
          <div class="confirmation-check">${icon("check")}</div>
          <p class="eyebrow">ORDER / ${esc(order?.id || "REQUEST")}</p>
          <h1 class="display-title" data-i18n="cart.successTitle"></h1>
          <p class="lede" data-i18n="cart.successBody"></p>
          ${
            order
              ? `<div class="confirmation-summary">
                  <div><span data-i18n="admin.customer"></span><strong>${esc(order.customer.name)}</strong></div>
                  <div><span data-i18n="admin.items"></span><strong>${order.items.reduce((sum, item) => sum + item.qty, 0)}</strong></div>
                  <div><span data-i18n="common.total"></span><strong>${money(order.totals.total)}</strong></div>
                </div>`
              : ""
          }
          <div class="button-row">
            <a href="#/shop" class="button button--primary" data-i18n="common.continue"></a>
            <a href="#/support" class="button button--ghost" data-i18n="legal.support"></a>
          </div>
        </div>
      </section>`;
  }

  function aboutTemplate() {
    return `
      <section class="about-page">
        <div class="about-hero page-shell">
          <div class="about-copy reveal">
            <p class="eyebrow" data-i18n="about.kicker"></p>
            <h1 class="display-title" data-i18n="about.title"></h1>
            <p class="lede" data-i18n="about.body1"></p>
            <p class="about-body" data-i18n="about.body2"></p>
            <a href="#/studio" class="button button--primary"><span data-i18n="about.cta"></span>${icon("arrow")}</a>
          </div>
          <div class="about-art reveal" aria-hidden="true">
            <div class="about-art-card">
              <img
                class="about-art-render"
                src="assets/images/products/about-studio.webp?v=20261280"
                alt=""
                loading="eager"
                fetchpriority="high"
                decoding="async"
              />
            </div>
            <span class="about-stamp">RIDER<br>BUILT<br>2026</span>
          </div>
        </div>
        <div class="page-shell about-stats">
          <article class="reveal"><strong data-i18n="about.stat1"></strong><span data-i18n="about.stat1Label"></span></article>
          <article class="reveal"><strong data-i18n="about.stat2"></strong><span data-i18n="about.stat2Label"></span></article>
          <article class="reveal"><strong data-i18n="about.stat3"></strong><span data-i18n="about.stat3Label"></span></article>
        </div>
        <section class="about-story">
          <div class="page-shell about-story-intro reveal">
            <p class="eyebrow" data-i18n="about.storyKicker"></p>
            <div>
              <h2 class="display-title" data-i18n="about.storyTitle"></h2>
              <p class="lede" data-i18n="about.storyLead"></p>
            </div>
          </div>
          <div class="page-shell about-story-grid">
            <figure class="about-story-visual reveal">
              <div class="about-story-image about-colorway-grid" role="group" aria-label="VELOCE jersey colorways: Amber, Dune, Ivory and Sage">
                <div class="about-colorway-card">
                  <img src="assets/images/client/amber-front.webp?v=20261280" alt="" loading="lazy" decoding="async" />
                  <span class="about-colorway-label"><b>01</b><span>AMBER</span></span>
                </div>
                <div class="about-colorway-card">
                  <img src="assets/images/client/dune-front.webp?v=20261280" alt="" loading="lazy" decoding="async" />
                  <span class="about-colorway-label"><b>02</b><span>DUNE</span></span>
                </div>
                <div class="about-colorway-card">
                  <img src="assets/images/client/ivory-front.webp?v=20261280" alt="" loading="lazy" decoding="async" />
                  <span class="about-colorway-label"><b>03</b><span>IVORY</span></span>
                </div>
                <div class="about-colorway-card">
                  <img src="assets/images/client/sage-front.webp?v=20261280" alt="" loading="lazy" decoding="async" />
                  <span class="about-colorway-label"><b>04</b><span>SAGE</span></span>
                </div>
              </div>
              <figcaption><span>VELOCE / DEVELOPMENT NOTE 01</span><span>RIDER-LED · SMALL BATCH · DIGITAL FIRST</span></figcaption>
            </figure>
            <div class="about-chapters">
              <article class="reveal">
                <p class="eyebrow" data-i18n="about.chapter1Kicker"></p>
                <h3 data-i18n="about.chapter1Title"></h3>
                <p data-i18n="about.chapter1Body"></p>
              </article>
              <article class="reveal">
                <p class="eyebrow" data-i18n="about.chapter2Kicker"></p>
                <h3 data-i18n="about.chapter2Title"></h3>
                <p data-i18n="about.chapter2Body"></p>
              </article>
              <article class="reveal">
                <p class="eyebrow" data-i18n="about.chapter3Kicker"></p>
                <h3 data-i18n="about.chapter3Title"></h3>
                <p data-i18n="about.chapter3Body"></p>
              </article>
            </div>
          </div>
          <div class="page-shell about-source">
            <div class="about-source-copy reveal">
              <p class="eyebrow" data-i18n="home.clientKicker"></p>
              <h2 data-i18n="home.clientTitle"></h2>
              <p data-i18n="home.clientBody"></p>
            </div>
            <figure class="about-source-board reveal">
              <img
                src="assets/images/client/colorway-pattern-board.webp?v=20261280"
                alt=""
                data-i18n-alt="home.clientBoardAlt"
                loading="lazy"
                decoding="async"
              />
              <figcaption>
                <span data-i18n="home.clientSourceLabel"></span>
                <span data-i18n="home.paletteCaptionAll"></span>
              </figcaption>
            </figure>
          </div>
        </section>
      </section>`;
  }

  function supportTemplate() {
    return `
      <section class="page-shell support-page">
        <div class="page-intro page-intro--split reveal">
          <div><p class="eyebrow" data-i18n="support.kicker"></p><h1 class="display-title" data-i18n="support.title"></h1></div>
          <p class="lede" data-i18n="support.subtitle"></p>
        </div>
        <div class="support-layout">
          <form class="support-form reveal" id="support-form">
            <div class="form-grid">
              <label class="field"><span data-i18n="support.name"></span><input name="name" required /></label>
              <label class="field"><span data-i18n="support.email"></span><input name="email" type="email" required /></label>
              <label class="field field--wide"><span data-i18n="support.subject"></span><input name="subject" required data-i18n-placeholder="support.subjectPlaceholder" /></label>
              <label class="field field--wide"><span data-i18n="support.message"></span><textarea name="message" rows="6" required></textarea></label>
            </div>
            <button type="submit" class="button button--primary"><span data-i18n="support.send"></span>${icon("arrow")}</button>
          </form>
          <aside class="support-side reveal">
            <div class="support-contact-card support-contact-card--acid">
              <span data-i18n="support.channelLabel"></span>
              <strong data-i18n="support.channelValue"></strong>
            </div>
            <div class="support-contact-card">
              <span data-i18n="support.hoursLabel"></span>
              <strong data-i18n="support.hours"></strong>
            </div>
            <div class="faq-list">
              <h2 data-i18n="support.faq"></h2>
              <details open><summary data-i18n="support.q1"></summary><p data-i18n="support.a1"></p></details>
              <details><summary data-i18n="support.q2"></summary><p data-i18n="support.a2"></p></details>
              <details><summary data-i18n="support.q3"></summary><p data-i18n="support.a3"></p></details>
            </div>
          </aside>
        </div>
      </section>`;
  }

  function legalTemplate(pageId) {
    const page = legal.getPage(pageId, i18n.getLanguage());
    if (!page) return notFoundTemplate();
    const sections = page.sections
      .map(
        (section) => `
          <section class="legal-section">
            <h2>${esc(section.heading)}</h2>
            ${section.body.map((paragraph) => `<p>${esc(paragraph)}</p>`).join("")}
          </section>`,
      )
      .join("");
    return `
      <section class="page-shell legal-page">
        <header class="legal-hero reveal">
          <p class="eyebrow">VELOCE / TRUST &amp; POLICIES</p>
          <h1 class="display-title">${esc(page.title)}</h1>
          <p class="lede">${esc(page.summary)}</p>
          <p class="legal-updated">
            <span data-i18n="legal.updated"></span>
            <time datetime="2026-12-18">${esc(legal.getUpdated(i18n.getLanguage()))}</time>
          </p>
        </header>
        <div class="legal-layout">
          <article class="legal-document reveal">${sections}</article>
          <aside class="legal-aside reveal">
            <div class="legal-help-card">
              <span>VELOCE / SUPPORT</span>
              <h2 data-i18n="legal.needHelp"></h2>
              <a href="#/support" class="button button--primary button--small">
                <span data-i18n="legal.support"></span>${icon("arrow")}
              </a>
              <a href="#/shop" class="button button--line button--small" data-i18n="legal.backShop"></a>
            </div>
          </aside>
        </div>
      </section>`;
  }

  function adminRouteTemplate() {
    return `<div id="admin-root"></div>`;
  }

  function notFoundTemplate() {
    return `<section class="page-shell"><div class="empty-state empty-state--panel"><h1 class="display-title">404</h1><a href="#/" class="button button--primary">VELOCE</a></div></section>`;
  }

  function parseRoute() {
    const raw = location.hash.replace(/^#/, "") || "/";
    const [pathPart, queryPart = ""] = raw.split("?");
    return {
      path: pathPart.startsWith("/") ? pathPart : `/${pathPart}`,
      query: new URLSearchParams(queryPart),
    };
  }

  function setMeta(selector, attribute, value) {
    const element = document.head.querySelector(selector);
    if (element) element.setAttribute(attribute, value);
  }

  function updatePageMeta(path, product, legalPage) {
    const genericTitle = `${t("meta.homeTitle")}`;
    const metaByPath = {
      "/": ["meta.homeTitle", "meta.homeDesc"],
      "/shop": ["meta.shopTitle", "meta.shopDesc"],
      "/studio": ["meta.studioTitle", "meta.studioDesc"],
      "/cart": ["meta.cartTitle", "meta.cartDesc"],
      "/order-confirmed": ["meta.orderTitle", "meta.orderDesc"],
      "/about": ["meta.aboutTitle", "meta.aboutDesc"],
      "/support": ["meta.supportTitle", "meta.supportDesc"],
      "/admin": ["meta.adminTitle", "meta.adminDesc"],
    };
    let title = genericTitle;
    let description = t("meta.homeDesc");

    if (product) {
      const localized = localizeProduct(product);
      title = `${localized.name} | VELOCE`;
      description = localized.summary;
    } else if (legalPage) {
      title = `${legalPage.title} | VELOCE`;
      description = legalPage.summary;
    } else if (metaByPath[path]) {
      title = t(metaByPath[path][0]);
      description = t(metaByPath[path][1]);
    } else if (path !== "/") {
      title = `404 | VELOCE`;
      description = t("meta.homeDesc");
    }

    document.title = title;
    setMeta('meta[name="description"]', "content", description);
    setMeta('meta[property="og:title"]', "content", title);
    setMeta('meta[property="og:description"]', "content", description);
    setMeta('meta[name="twitter:title"]', "content", title);
    setMeta('meta[name="twitter:description"]', "content", description);
    setMeta(
      'meta[property="og:locale"]',
      "content",
      { en: "en_US", zh: "zh_CN", de: "de_DE" }[i18n.getLanguage()] || "en_US",
    );
  }

  function renderRoute(preservedState) {
    destroyHomeAtelier();
    window.VeloceStudio?.unmount();
    const route = parseRoute();
    const path = route.path.replace(/\/+$/, "") || "/";
    if (refRailResizeHandler) {
      window.removeEventListener("resize", refRailResizeHandler);
      refRailResizeHandler = null;
    }
    // Keep the same quiet storefront chrome on every route. The home-only
    // campaign layout is scoped separately by .home-maap.
    document.body.classList.add("is-reference-home");
    document.body.classList.toggle("is-home-route", path === "/");
    const localState = preservedState && preservedState.path === path ? preservedState : null;
    let html = "";
    let product = null;
    let legalPage = null;
    const legalRoutes = {
      "/privacy": "privacy",
      "/terms": "terms",
      "/shipping-returns": "shipping",
      "/cookie-notice": "cookies",
    };

    if (path === "/") html = homeTemplateV2();
    else if (path === "/shop") html = shopTemplate();
    else if (path.startsWith("/product/")) {
      product = data.products.find((item) => item.id === path.split("/")[2]);
      html = product ? productTemplate(product) : notFoundTemplate();
    } else if (path === "/studio") html = studioRouteTemplate();
    else if (path === "/cart") html = cartTemplate();
    else if (path === "/order-confirmed") html = orderConfirmedTemplate();
    else if (path === "/about") html = aboutTemplate();
    else if (path === "/support") html = supportTemplate();
    else if (path === "/admin") html = adminRouteTemplate();
    else if (legalRoutes[path]) {
      legalPage = legal.getPage(legalRoutes[path], i18n.getLanguage());
      html = legalTemplate(legalRoutes[path]);
    }
    else html = notFoundTemplate();

    app.onclick = null;
    app.innerHTML = html;
    i18n.apply(app);
    attachImageStates(app);
    updateActiveNavigation(path);
    document.body.dataset.route = path === "/" ? "home" : path.slice(1).split("/")[0];
    if (localState) restoreFormState(app, localState.forms);
    updatePageMeta(path, product, legalPage);
    closeMenu();
    window.scrollTo({ top: 0, behavior: "auto" });
    syncBackToTop();
    if (path === "/studio" && !window.VeloceStudio) {
      ensureStudioAssets()
        .then(() => {
          if (normalizedPath() === "/studio") renderRoute();
        })
        .catch(() => {
          const boot = app.querySelector(".studio-boot");
          if (boot) boot.innerHTML = `<p>${esc(t("studio.loadError"))}</p>`;
        });
    } else {
      attachRoute(path, route, app, localState);
    }
    observeReveals();
  }

  function attachRoute(path, route, root, localState) {
    if (path === "/") attachHome(root);
    else if (path === "/shop") attachShop(root);
    else if (path.startsWith("/product/")) {
      const product = data.products.find((item) => item.id === path.split("/")[2]);
      if (product) attachProduct(root, product, localState?.productState);
    } else if (path === "/studio") {
      const studioRoot = root.querySelector("#studio-root");
      window.VeloceStudio.mount(studioRoot, {
        productId: route.query.get("product"),
        draft: localState?.studioDraft || null,
      });
    } else if (path === "/cart") attachCart(root);
    else if (path === "/support") attachSupport(root);
    else if (path === "/admin") window.VeloceAdmin.mount(root.querySelector("#admin-root"));
  }

  function attachHome(root) {
    attachHomeAtelier(root);
    attachHeroShowcase(root);
    attachConstructionFile(root);
    attachPaletteBoard(root);
    const form = root.querySelector("#newsletter-form");
    if (form) {
      form.addEventListener("submit", (event) => {
        event.preventDefault();
        form.reset();
        toast(t("toast.subscribed"));
      });
    }
    const rail = root.querySelector("[data-ref-rail]");
    const railProgress = root.querySelector("[data-ref-rail-progress]");
    if (rail) {
      const updateProgress = () => {
        if (!railProgress) return;
        const max = Math.max(1, rail.scrollWidth - rail.clientWidth);
        const ratio = Math.min(1, Math.max(0.08, rail.scrollLeft / max));
        railProgress.style.transform = `scaleX(${ratio})`;
      };
      root.querySelectorAll("[data-ref-rail-direction]").forEach((button) => {
        button.addEventListener("click", () => {
          const direction = Number(button.dataset.refRailDirection) || 1;
          rail.scrollBy({
            left: direction * Math.max(320, rail.clientWidth * 0.58),
            behavior: "smooth",
          });
        });
      });
      rail.addEventListener("scroll", updateProgress, { passive: true });
      refRailResizeHandler = updateProgress;
      window.addEventListener("resize", refRailResizeHandler, { passive: true });
      updateProgress();
    }
  }

  function attachHeroShowcase(root) {
    const switcher = root.querySelector(".hero-view-switch");
    const image = root.querySelector("#hero-look-image");
    const viewName = root.querySelector("#hero-view-name");
    if (!switcher || !image) return;
    const views = {
      angle: {
        src: "assets/images/client/amber-angle.webp?v=20261280",
        labelKey: "home.heroLabelAngle",
        name: "AMBER · ANGLE",
      },
      front: {
        src: "assets/images/client/amber-front.webp?v=20261280",
        labelKey: "home.heroLabelFront",
        name: "AMBER · FRONT",
      },
      back: {
        src: "assets/images/client/amber-back.webp?v=20261280",
        labelKey: "home.heroLabelBack",
        name: "AMBER · BACK",
      },
    };
    const buttons = [...switcher.querySelectorAll("[data-hero-view]")];
    buttons.forEach((button) => {
      button.setAttribute("aria-pressed", String(button.classList.contains("is-active")));
      button.addEventListener("click", () => {
        const view = views[button.dataset.heroView];
        if (!view || button.classList.contains("is-active")) return;
        buttons.forEach((item) => {
          const active = item === button;
          item.classList.toggle("is-active", active);
          item.setAttribute("aria-pressed", String(active));
        });
        if (viewName) viewName.textContent = view.name;
        image.classList.add("is-switching");
        const preload = new Image();
        const reveal = () => {
          if (!image.isConnected) return;
          image.src = view.src;
          image.alt = t(view.labelKey);
          window.requestAnimationFrame(() => image.classList.remove("is-switching"));
        };
        preload.addEventListener("load", reveal);
        preload.addEventListener("error", reveal);
        preload.src = view.src;
      });
    });
  }

  function attachConstructionFile(root) {
    const buttons = [...root.querySelectorAll(".detail-list [data-detail]")];
    const images = [...root.querySelectorAll("[data-construction-image]")];
    const title = root.querySelector("#construction-stage-title");
    const description = root.querySelector("#construction-description");
    const index = root.querySelector("#construction-index");
    const readoutIndex = root.querySelector("#detail-readout-index");
    if (!buttons.length || !images.length) return;
    function selectDetail(button, moveFocus) {
      const detail = button.dataset.detail;
      buttons.forEach((item) => {
        const active = item === button;
        item.classList.toggle("is-active", active);
        item.setAttribute("aria-selected", String(active));
      });
      images.forEach((image) => {
        image.classList.toggle("is-active", image.dataset.constructionImage === detail);
      });
      if (title) title.textContent = t(button.dataset.titleKey);
      if (description) description.textContent = t(button.dataset.bodyKey);
      const number = String(buttons.indexOf(button) + 1).padStart(2, "0");
      if (index) index.textContent = number;
      if (readoutIndex) readoutIndex.textContent = number;
      if (moveFocus) button.focus();
    }
    buttons.forEach((button, buttonIndex) => {
      button.addEventListener("click", () => selectDetail(button, false));
      button.addEventListener("keydown", (event) => {
        if (!["ArrowDown", "ArrowRight", "ArrowUp", "ArrowLeft"].includes(event.key)) return;
        event.preventDefault();
        const direction = ["ArrowDown", "ArrowRight"].includes(event.key) ? 1 : -1;
        const nextIndex = (buttonIndex + direction + buttons.length) % buttons.length;
        selectDetail(buttons[nextIndex], true);
      });
    });
  }

  function attachPaletteBoard(root) {
    const consoleEl = root.querySelector(".palette-console");
    const image = root.querySelector("#client-board-image");
    const hint = root.querySelector("#palette-hint");
    const caption = root.querySelector("#client-board-caption");
    if (!consoleEl || !image) return;
    const views = {
      all: { origin: "50% 50%", zoom: false, hintKey: "home.paletteHintAll", captionKey: "home.paletteCaptionAll" },
      amber: { origin: "0% 0%", zoom: true, hintKey: "home.paletteHintAmber", captionKey: "home.paletteCaptionAmber" },
      dune: { origin: "100% 0%", zoom: true, hintKey: "home.paletteHintDune", captionKey: "home.paletteCaptionDune" },
      ivory: { origin: "0% 100%", zoom: true, hintKey: "home.paletteHintIvory", captionKey: "home.paletteCaptionIvory" },
      sage: { origin: "100% 100%", zoom: true, hintKey: "home.paletteHintSage", captionKey: "home.paletteCaptionSage" },
    };
    const buttons = [...consoleEl.querySelectorAll("[data-board-view]")];
    if (caption) caption.textContent = t(views.all.captionKey);
    buttons.forEach((button) => {
      button.setAttribute("aria-pressed", String(button.classList.contains("is-active")));
      button.addEventListener("click", () => {
        const view = views[button.dataset.boardView];
        if (!view) return;
        buttons.forEach((item) => {
          const active = item === button;
          item.classList.toggle("is-active", active);
          item.setAttribute("aria-pressed", String(active));
        });
        image.style.transformOrigin = view.origin;
        image.classList.toggle("is-focused", view.zoom);
        if (hint) hint.textContent = t(view.hintKey);
        if (caption) caption.textContent = t(view.captionKey);
      });
    });
  }

  function destroyHomeAtelier() {
    if (!homeAtelier) return;
    const session = homeAtelier;
    homeAtelier = null;
    session.active = false;
    if (session.frame) window.cancelAnimationFrame(session.frame);
    if (session.observer) session.observer.disconnect();
    if (session.renderer) session.renderer.destroy();
  }

  function attachHomeAtelier(root) {
    destroyHomeAtelier();
    const canvas = root.querySelector("#home-atelier-canvas");
    const stage = root.querySelector(".studio-promo-jersey");
    const tag = root.querySelector(".studio-promo-tag");
    if (!canvas || !stage) return;
    const supported =
      window.VeloceJersey3D &&
      typeof window.VeloceJersey3D.create === "function" &&
      typeof window.VeloceJersey3D.isSupported === "function" &&
      window.VeloceJersey3D.isSupported();
    if (!supported) {
      if (tag) tag.textContent = "ATELIER RENDER · OPEN STUDIO";
      return;
    }
    const renderer = window.VeloceJersey3D.create(canvas);
    if (!renderer) {
      if (tag) tag.textContent = "ATELIER RENDER · OPEN STUDIO";
      return;
    }
    const design = Object.assign({}, data.products[0].design, data.palettes[1], {
      text: "VELOCE",
      number: "07",
      logo: "",
      clientArtwork: false,
    });
    renderer.setDesign(design);
    if (typeof renderer.setStaging === "function") renderer.setStaging(false);
    let yaw = 24;
    let pitch = -3;
    const zoom = 1.08;
    let dragging = false;
    let drag = null;
    let visible = true;
    let lastInteraction = 0;
    const reduceMotion =
      window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const session = { renderer, frame: 0, observer: null, active: true };
    homeAtelier = session;
    renderer.setPose(yaw, pitch, zoom);
    stage.classList.add("is-live");
    if (tag) tag.textContent = "LIVE 3D · DRAG TO ROTATE";

    function applyPose() {
      renderer.setPose(yaw, pitch, zoom);
    }

    function onPointerDown(event) {
      if (event.button !== undefined && event.button !== 0) return;
      dragging = true;
      drag = { x: event.clientX, y: event.clientY, yaw, pitch };
      lastInteraction = performance.now();
      stage.classList.add("is-dragging");
      try {
        canvas.setPointerCapture(event.pointerId);
      } catch (_error) {
        // Pointer capture is an enhancement; drag still works without it.
      }
      event.preventDefault();
    }

    function onPointerMove(event) {
      if (!dragging || !drag) return;
      const dx = event.clientX - drag.x;
      const dy = event.clientY - drag.y;
      yaw = drag.yaw + dx * 0.55;
      pitch = Math.max(-18, Math.min(18, drag.pitch + dy * 0.22));
      lastInteraction = performance.now();
      applyPose();
    }

    function onPointerUp(event) {
      if (!dragging) return;
      dragging = false;
      drag = null;
      lastInteraction = performance.now();
      stage.classList.remove("is-dragging");
      try {
        canvas.releasePointerCapture(event.pointerId);
      } catch (_error) {
        // Ignore browsers that release capture automatically.
      }
    }

    canvas.addEventListener("pointerdown", onPointerDown);
    canvas.addEventListener("pointermove", onPointerMove);
    canvas.addEventListener("pointerup", onPointerUp);
    canvas.addEventListener("pointercancel", onPointerUp);

    if (window.IntersectionObserver) {
      session.observer = new IntersectionObserver(
        (entries) => {
          visible = entries.some((entry) => entry.isIntersecting);
        },
        { threshold: 0.04 },
      );
      session.observer.observe(stage);
    }

    let last = performance.now();
    function tick(now) {
      if (!session.active) return;
      const elapsed = Math.min(48, Math.max(0, now - last));
      last = now;
      if (
        !dragging &&
        visible &&
        !document.hidden &&
        !reduceMotion &&
        now - lastInteraction > 2200
      ) {
        yaw = (yaw + elapsed * 0.0072) % 360;
        applyPose();
      }
      session.frame = window.requestAnimationFrame(tick);
    }
    session.frame = window.requestAnimationFrame(tick);
  }

  function attachShop(root) {
    renderShopGrid();
    root.querySelector("#shop-filters").addEventListener("click", (event) => {
      const button = event.target.closest("[data-category]");
      if (!button) return;
      shopState.category = button.dataset.category;
      renderShopGrid();
    });
    root.querySelector("#shop-sort").addEventListener("change", (event) => {
      shopState.sort = event.target.value;
      renderShopGrid();
    });
  }

  function attachProduct(root, product, preservedState) {
    let size =
      preservedState && product.sizes.includes(preservedState.size)
        ? preservedState.size
        : product.sizes[2] || "M";
    const preservedQty = Number(preservedState?.qty);
    let qty = Number.isFinite(preservedQty)
      ? Math.min(20, Math.max(1, Math.floor(preservedQty)))
      : 1;
    const qtyEl = root.querySelector("#product-qty");
    qtyEl.textContent = String(qty);
    const gallery = root.querySelector(".product-gallery-thumbs");
    if (gallery) {
      const mainImage = root.querySelector("#product-gallery-image");
      const stage = mainImage?.closest(".product-detail-stage");
      const viewLabel = root.querySelector("#product-view-label");
      const productName = root.querySelector(".product-detail-copy h1")?.textContent || "";
      const buttons = [...gallery.querySelectorAll("[data-gallery-index]")];
      buttons.forEach((button) => {
        button.addEventListener("click", () => {
          if (button.classList.contains("is-active")) return;
          buttons.forEach((item) => {
            const active = item === button;
            item.classList.toggle("is-active", active);
            item.setAttribute("aria-pressed", String(active));
          });
          const thumbnail = button.querySelector("img");
          const label = button.querySelector("strong")?.textContent || "";
          if (!mainImage || !thumbnail) return;
          mainImage.classList.add("is-switching");
          mainImage.src = thumbnail.getAttribute("src");
          mainImage.alt = `${productName} ${label}`;
          stage?.classList.toggle("is-draft", button.dataset.galleryIndex !== "0");
          if (viewLabel) {
            viewLabel.textContent = `${button.dataset.galleryIndex === "0" ? "FRONT" : "VIEW"} / ${label.toUpperCase()}`;
          }
          window.requestAnimationFrame(() => mainImage.classList.remove("is-switching"));
        });
      });
    }
    root.querySelectorAll("#product-sizes button").forEach((item) => {
      item.classList.toggle("is-active", item.dataset.size === size);
    });
    root.querySelector("#product-sizes").addEventListener("click", (event) => {
      const button = event.target.closest("[data-size]");
      if (!button) return;
      size = button.dataset.size;
      root.querySelectorAll("#product-sizes button").forEach((item) => {
        item.classList.toggle("is-active", item === button);
      });
    });
    root.querySelector("#product-minus").addEventListener("click", () => {
      qty = Math.max(1, qty - 1);
      qtyEl.textContent = String(qty);
    });
    root.querySelector("#product-plus").addEventListener("click", () => {
      qty = Math.min(20, qty + 1);
      qtyEl.textContent = String(qty);
    });
    root.querySelector("#add-standard").addEventListener("click", () => {
      try {
        store.addCartItem({
          type: "standard",
          productId: product.id,
          name: product.name,
          price: product.price,
          size,
          qty,
        });
      } catch (_error) {
        toast(t("toast.storageFull"));
        return;
      }
      toast(t("toast.added"));
      openCart();
    });
  }

  function attachCart(root) {
    const form = root.querySelector("#checkout-form");
    if (!form) return;
    root.onclick = (event) => {
      const qtyButton = event.target.closest("[data-qty]");
      if (qtyButton) {
        const interactiveState = captureInteractiveState();
        try {
          store.updateCartQty(qtyButton.dataset.qty, Number(qtyButton.dataset.delta));
        } catch (_error) {
          toast(t("toast.storageFull"));
          return;
        }
        renderDrawer();
        renderRoute(interactiveState);
        return;
      }
      const remove = event.target.closest("[data-cart-remove]");
      if (remove) {
        const interactiveState = captureInteractiveState();
        try {
          store.removeCartItem(remove.dataset.cartRemove);
        } catch (_error) {
          toast(t("toast.storageFull"));
          return;
        }
        toast(t("toast.removed"));
        renderDrawer();
        renderRoute(interactiveState);
      }
    };
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const formData = new FormData(form);
      const customer = {
        name: formData.get("name"),
        email: formData.get("email"),
        address: formData.get("address"),
        city: formData.get("city"),
        postal: formData.get("postal"),
        country: formData.get("country"),
      };
      let order;
      try {
        order = store.createOrder(customer, formData.get("payment"));
      } catch (_error) {
        toast(t("toast.storageFull"));
        return;
      }
      lastOrderId = order.id;
      if (window.VeloceAi) {
        window.VeloceAi.syncOrder(order).then((result) => {
          if (!result.ok && !result.offline) console.warn("VELOCE order sync failed", result.error);
        });
      }
      try {
        sessionStorage.setItem("veloce_last_order", order.id);
      } catch (_error) {
        // The in-memory order id still allows confirmation in this tab.
      }
      renderChrome();
      location.hash = "#/order-confirmed";
    });
  }

  function attachSupport(root) {
    const form = root.querySelector("#support-form");
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const formData = new FormData(form);
      const message = {
        name: formData.get("name"),
        email: formData.get("email"),
        subject: formData.get("subject"),
        message: formData.get("message"),
      };
      try {
        store.saveMessage(message);
        if (window.VeloceAi) {
          window.VeloceAi.syncMessage(message).then((result) => {
            if (!result.ok && !result.offline) console.warn("VELOCE message sync failed", result.error);
          });
        }
      } catch (_error) {
        toast(t("toast.storageFull"));
        return;
      }
      form.reset();
      toast(t("support.sent"));
    });
  }

  function observeReveals() {
    if (revealObserver) revealObserver.disconnect();
    const nodes = document.querySelectorAll(".reveal");
    if (!("IntersectionObserver" in window)) {
      nodes.forEach((node) => node.classList.add("is-visible"));
      return;
    }
    revealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            revealObserver.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08 },
    );
    nodes.forEach((node) => revealObserver.observe(node));
  }

  backdrop.addEventListener("click", closeCart);
  drawer.addEventListener("click", (event) => {
    if (event.target.closest("#close-cart") || event.target.closest("[data-close-cart]")) {
      closeCart();
      return;
    }
    const remove = event.target.closest("[data-remove-cart]");
    if (remove) {
      const isCartRoute = parseRoute().path === "/cart";
      const interactiveState = isCartRoute ? captureInteractiveState() : null;
      try {
        store.removeCartItem(remove.dataset.removeCart);
      } catch (_error) {
        toast(t("toast.storageFull"));
        return;
      }
      toast(t("toast.removed"));
      renderDrawer();
      if (isCartRoute && parseRoute().path === "/cart") renderRoute(interactiveState);
    }
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      closeCart();
      closeMenu();
    }
  });
  document.addEventListener("veloce:store", () => {
    updateCartCount();
    renderDrawer();
  });
  window.addEventListener("hashchange", () => {
    hideToast();
    closeCart();
    renderRoute();
  });
  window.addEventListener("resize", () => {
    closeMenu();
    syncBackToTop();
  });
  window.addEventListener("scroll", syncBackToTop, { passive: true });
  backToTop?.addEventListener("click", () => {
    const reduceMotion =
      window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
    app.focus({ preventScroll: true });
  });

  if (
    "serviceWorker" in navigator &&
    (location.protocol === "https:" || ["localhost", "127.0.0.1"].includes(location.hostname))
  ) {
    window.addEventListener("load", () => {
      const hadController = Boolean(navigator.serviceWorker.controller);
      navigator.serviceWorker.addEventListener("controllerchange", () => {
        if (hadController) window.location.reload();
      });
      navigator.serviceWorker
        .register(`./service-worker.js?v=${studioAssetVersion}`, {
          updateViaCache: "none",
        })
        .then((registration) => registration.update())
        .catch(() => {});
    });
  }

  window.VeloceApp = {
    toast,
    openCart,
    closeCart,
    renderRoute,
  };

  renderChrome();
  renderRoute();
})();
