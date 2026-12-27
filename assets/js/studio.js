(function () {
  const panelColors = {
    base: ["#e89a14", "#a8987b", "#e8e7de", "#b8c8b8", "#0d1726", "#32414a", "#142f2b"],
    panel: ["#f3a620", "#b8a88a", "#f1f0e8", "#c5d3c5", "#d9ff43", "#3a67ff", "#c94735"],
    sleeve: ["#e69612", "#a39478", "#e5e4da", "#b3c4b4", "#192a36", "#404f42", "#111111"],
    collar: ["#eda01a", "#b1a184", "#efeee6", "#c1d0c2", "#f5f1e8", "#111111", "#3a67ff"],
    accent: ["#c94735", "#d5483e", "#d45042", "#d24b41", "#d9ff43", "#3a67ff", "#f1d5a6"],
  };
  const clientColorways = {
    amber: {
      name: "Amber",
      colors: {
        base: "#e89a14",
        panel: "#f3a620",
        sleeve: "#e69612",
        collar: "#eda01a",
        accent: "#c94735",
        pattern: "solid",
        text: "ALLEZ",
        textColor: "#fffaf0",
        number: "",
      },
    },
    dune: {
      name: "Dune",
      colors: {
        base: "#a8987b",
        panel: "#b8a88a",
        sleeve: "#a39478",
        collar: "#b1a184",
        accent: "#d5483e",
        pattern: "solid",
        text: "ALLEZ",
        textColor: "#fffaf0",
        number: "",
      },
    },
    ivory: {
      name: "Ivory",
      colors: {
        base: "#e8e7de",
        panel: "#f1f0e8",
        sleeve: "#e5e4da",
        collar: "#efeee6",
        accent: "#d45042",
        pattern: "solid",
        text: "ALLEZ",
        textColor: "#20242a",
        number: "",
      },
    },
    sage: {
      name: "Sage",
      colors: {
        base: "#b8c8b8",
        panel: "#c5d3c5",
        sleeve: "#b3c4b4",
        collar: "#c1d0c2",
        accent: "#d24b41",
        pattern: "solid",
        text: "ALLEZ",
        textColor: "#fffdf6",
        number: "",
      },
    },
  };
  const designKeys = [
    "base",
    "panel",
    "sleeve",
    "collar",
    "accent",
    "pattern",
    "text",
    "textColor",
    "logo",
    "clientArtwork",
    "view",
    "number",
    "logoView",
    "logoX",
    "logoY",
    "logoScale",
    "logoRotation",
    "textView",
    "textX",
    "textY",
    "textScale",
    "textRotation",
    "fit",
    "fabric",
  ];

  let active = null;
  const MAX_LOGO_SOURCE = 4 * 1024 * 1024;
  const MAX_LOGO_DATA_URL = 320 * 1024;

  function t(key) {
    return window.VeloceI18n.t(key);
  }

  function esc(value) {
    return window.VeloceData.escapeXml(value || "");
  }

  function readFileAsDataUrl(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(new Error("logo_invalid"));
      reader.readAsDataURL(file);
    });
  }

  function loadImage(source) {
    return new Promise((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error("logo_invalid"));
      image.src = source;
    });
  }

  async function prepareLogo(file) {
    const allowed = ["image/png", "image/jpeg", "image/webp", "image/svg+xml"];
    if (!allowed.includes(file.type)) throw new Error("logo_invalid");
    if (file.size > MAX_LOGO_SOURCE) throw new Error("logo_too_large");

    if (file.type === "image/svg+xml") {
      if (file.size > MAX_LOGO_DATA_URL) throw new Error("logo_too_large");
      const source = await readFileAsDataUrl(file);
      await loadImage(source);
      return source;
    }

    const original = await readFileAsDataUrl(file);
    const image = await loadImage(original);
    const sourceWidth = image.naturalWidth || image.width;
    const sourceHeight = image.naturalHeight || image.height;
    if (!sourceWidth || !sourceHeight) throw new Error("logo_invalid");

    for (const maxEdge of [1000, 700, 480]) {
      const scale = Math.min(1, maxEdge / Math.max(sourceWidth, sourceHeight));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(sourceWidth * scale));
      canvas.height = Math.max(1, Math.round(sourceHeight * scale));
      const context = canvas.getContext("2d");
      if (!context) throw new Error("logo_invalid");
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      const compressed = canvas.toDataURL("image/webp", 0.82);
      if (compressed.length <= MAX_LOGO_DATA_URL) return compressed;
    }
    throw new Error("logo_too_large");
  }

  async function prepareClientArtwork() {
    const image = await loadImage("assets/images/client/artwork-apex-bike-clean.webp?v=20261326");
    const maxEdge = 560;
    const scale = Math.min(1, maxEdge / Math.max(image.naturalWidth, image.naturalHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
    const context = canvas.getContext("2d");
    if (!context) throw new Error("logo_invalid");
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    const pixels = context.getImageData(0, 0, canvas.width, canvas.height);
    const data = pixels.data;
    for (let index = 0; index < data.length; index += 4) {
      const r = data[index];
      const g = data[index + 1];
      const b = data[index + 2];
      const min = Math.min(r, g, b);
      const max = Math.max(r, g, b);
      const chroma = max - min;
      if (min > 214 && chroma < 34) {
        const softness = Math.max(0, Math.min(1, (min - 214) / 41));
        data[index + 3] = Math.round(data[index + 3] * (1 - softness));
      }
    }
    context.putImageData(pixels, 0, 0);
    for (const quality of [0.82, 0.72, 0.6]) {
      const compressed = canvas.toDataURL("image/webp", quality);
      if (compressed.length <= MAX_LOGO_DATA_URL) return compressed;
    }
    throw new Error("logo_too_large");
  }

  function studioTemplate() {
    const data = window.VeloceData;
    const productOptions = data.products
      .map((product) => {
        const localized = data.localizeProduct(product, window.VeloceI18n.getLanguage());
        return `<option value="${product.id}">${esc(localized.name)}</option>`;
      })
      .join("");
    const patternButtons = Object.keys(data.patternLabels)
      .map(
        (pattern) =>
          `<button type="button" class="pattern-option" data-pattern="${pattern}">
            <span class="pattern-swatch pattern-swatch--${pattern}"></span>
            <span>${esc(window.VeloceI18n.patternLabel(pattern))}</span>
          </button>`,
      )
      .join("");
    return `
      <section class="page-shell studio-page">
        <div class="page-intro page-intro--split reveal">
          <div>
            <p class="eyebrow" data-i18n="studio.kicker"></p>
            <h1 class="display-title" data-i18n="studio.title"></h1>
          </div>
          <p class="lede" data-i18n="studio.subtitle"></p>
        </div>

        <div class="studio-layout">
          <section class="studio-stage-card reveal" aria-labelledby="studio-preview-title">
            <div class="studio-stage-top">
              <div class="studio-stage-title">
                <span class="studio-atelier-mark"><i></i> VELOCE ATELIER</span>
                <span class="studio-stage-sub" data-i18n="studio.realtime"></span>
              </div>
              <div class="segmented segmented--compact segmented--stage" role="group" aria-label="View presets" data-i18n-aria="studio.viewPresets">
                <button type="button" data-view="front" data-i18n="studio.front"></button>
                <button type="button" data-view="angle">3/4</button>
                <button type="button" data-view="side" data-i18n="studio.side"></button>
                <button type="button" data-view="back" data-i18n="studio.back"></button>
              </div>
              <span class="drag-hint" data-i18n="studio.rotate"></span>
            </div>
            <div class="studio-canvas" id="studio-canvas">
              <div class="studio-grid-lines" aria-hidden="true"></div>
              <div class="studio-live-cue" aria-hidden="true"><i></i><strong>LIVE 3D</strong><span data-i18n="studio.rotate"></span></div>
              <canvas
                class="studio-webgl"
                id="studio-webgl"
                role="img"
                aria-label="Interactive 3D cycling jersey. Drag to rotate through 360 degrees."
                data-i18n-aria="studio.canvasAlt"
              ></canvas>
              <div class="jersey-fallback" id="jersey-fallback" hidden>
                <div class="jersey-fallback__art" id="jersey-fallback-art"></div>
              </div>
              <div class="studio-webgl-error" id="studio-webgl-error" role="status" hidden></div>
              <div class="studio-stage-meta" aria-hidden="true">
                <span>360° INSPECTION</span>
                <span>4-WAY STRETCH</span>
                <span>RACE FIT / M</span>
              </div>
              <div class="studio-orientation" aria-hidden="true">
                <span class="studio-orientation-dial"><i></i></span>
                <span class="studio-orientation-copy">
                  <small>ATELIER 360 / LIVE</small>
                  <strong><span id="studio-view-readout">3/4</span><b id="studio-angle-readout">026°</b></strong>
                </span>
              </div>
              <div class="studio-float-tools" aria-label="3D view controls" data-i18n-aria="studio.viewControls">
                <button type="button" class="icon-button" data-rotate="-35" data-i18n-aria="studio.rotateLeft">↶</button>
                <button type="button" class="icon-button" data-rotate="35" data-i18n-aria="studio.rotateRight">↷</button>
                <button type="button" class="icon-button" data-zoom="-0.1" data-i18n-aria="studio.zoomOut">−</button>
                <button type="button" class="icon-button" data-zoom="0.1" data-i18n-aria="studio.zoomIn">+</button>
                <button type="button" class="icon-button" data-reset-view data-i18n-aria="studio.resetView">1:1</button>
              </div>
              <div class="studio-stage-badge" id="studio-renderer-badge"><i></i> LIVE 3D · TAILORED KNIT</div>
            </div>
            <div class="studio-stage-bottom">
              <label class="range-wrap">
                <span class="sr-only" data-i18n="studio.rotation">Rotation</span>
                <input type="range" id="rotation-range" min="0" max="360" value="0" step="1" />
              </label>
              <div class="studio-size-wrap">
                <label for="studio-size" data-i18n="common.size"></label>
                <select id="studio-size" class="compact-select">
                  <option>XS</option><option>S</option><option selected>M</option><option>L</option><option>XL</option><option>XXL</option>
                </select>
              </div>
            </div>
          </section>

          <nav class="studio-mobile-nav" aria-label="Customization sections" data-i18n-aria="studio.mobileNavAria">
            <button type="button" class="is-active" data-studio-jump="design"><span>01</span><b data-i18n="studio.panels"></b></button>
            <button type="button" data-studio-jump="pattern"><span>02</span><b data-i18n="studio.pattern"></b></button>
            <button type="button" data-studio-jump="branding"><span>03</span><b data-i18n="studio.branding"></b></button>
            <button type="button" data-studio-jump="saved"><span>04</span><b data-i18n="studio.savedDesigns"></b></button>
            <button type="button" data-studio-jump="ai"><span>05</span><b data-i18n="studio.ai"></b></button>
            <button type="button" data-studio-jump="team"><span>06</span><b data-i18n="team.title"></b></button>
          </nav>

          <aside class="studio-controls reveal" aria-label="Customization controls" data-i18n-aria="studio.controlsAria">
            <div class="studio-controls-scroll">
            <section class="control-block" data-studio-block="design">
              <div class="control-heading">
                <span class="step-dot">01</span>
                <label for="studio-base-product" data-i18n="studio.panels"></label>
              </div>
              <select id="studio-base-product" class="select-control">${productOptions}</select>
              <div class="studio-option-row">
                <div class="studio-option-field">
                  <span data-i18n="studio.fitLabel"></span>
                  <div class="option-segment" data-option-group="fit">
                    <button type="button" data-fit-option="race" data-i18n="studio.fitRace"></button>
                    <button type="button" data-fit-option="club" data-i18n="studio.fitClub"></button>
                    <button type="button" data-fit-option="relaxed" data-i18n="studio.fitRelaxed"></button>
                  </div>
                </div>
                <div class="studio-option-field">
                  <span data-i18n="studio.fabricLabel"></span>
                  <div class="option-segment option-segment--fabric" data-option-group="fabric">
                    <button type="button" data-fabric-option="aero_mesh" data-i18n="studio.fabricAero"></button>
                    <button type="button" data-fabric-option="matte_knit" data-i18n="studio.fabricMatte"></button>
                    <button type="button" data-fabric-option="soft_rib" data-i18n="studio.fabricRib"></button>
                  </div>
                </div>
              </div>
              <div class="colorway-heading">
                <span data-i18n="studio.colorwaysKicker"></span>
                <small data-i18n="studio.colorwayHint"></small>
              </div>
              <div class="colorway-grid" id="colorway-grid">
                <button type="button" data-colorway="amber" style="--chip:#e89a14">
                  <i></i><span data-i18n="studio.colorwayAmber"></span>
                </button>
                <button type="button" data-colorway="dune" style="--chip:#a8987b">
                  <i></i><span data-i18n="studio.colorwayDune"></span>
                </button>
                <button type="button" data-colorway="ivory" style="--chip:#e8e7de">
                  <i></i><span data-i18n="studio.colorwayIvory"></span>
                </button>
                <button type="button" data-colorway="sage" style="--chip:#b8c8b8">
                  <i></i><span data-i18n="studio.colorwaySage"></span>
                </button>
              </div>
              <div class="panel-tabs" id="panel-tabs">
                <button type="button" class="is-active" data-panel="base" data-i18n="studio.base"></button>
                <button type="button" data-panel="panel" data-i18n="studio.panel"></button>
                <button type="button" data-panel="sleeve" data-i18n="studio.sleeve"></button>
                <button type="button" data-panel="collar" data-i18n="studio.collar"></button>
                <button type="button" data-panel="accent" data-i18n="studio.accent"></button>
              </div>
              <div class="color-control-row">
                <div class="swatches" id="color-swatches"></div>
                <input type="color" id="panel-color" class="color-picker" aria-label="Custom color" data-i18n-aria="studio.customColor" />
              </div>
            </section>

            <section class="control-block" data-studio-block="pattern">
              <div class="control-heading">
                <span class="step-dot">02</span>
                <span data-i18n="studio.pattern"></span>
              </div>
              <div class="pattern-grid" id="pattern-grid">${patternButtons}</div>
            </section>

            <section class="control-block" data-studio-block="branding">
              <div class="control-heading">
                <span class="step-dot">03</span>
                <span data-i18n="studio.branding"></span>
              </div>
              <div class="field-grid">
                <label class="field">
                  <span data-i18n="studio.text"></span>
                  <input id="studio-text" type="text" maxlength="12" value="VELOCE" />
                </label>
                <label class="field field--color">
                  <span data-i18n="studio.textColor"></span>
                  <input id="studio-text-color" type="color" value="#ffffff" />
                </label>
                <label class="field">
                  <span data-i18n="studio.number"></span>
                  <input id="studio-number" type="text" maxlength="3" value="07" />
                </label>
                <label class="field field--file">
                  <span data-i18n="studio.logo"></span>
                  <input id="studio-logo" type="file" accept="image/png,image/svg+xml,image/jpeg,image/webp" />
                </label>
              </div>
              <button type="button" class="artwork-preset" id="apply-client-artwork">
                <span class="artwork-preset__thumb" aria-hidden="true"></span>
                <span><strong data-i18n="studio.applyArtworkTitle"></strong><small data-i18n="studio.applyArtworkBody"></small></span>
                <b data-i18n="studio.applyArtworkAction">APPLY</b>
              </button>
              <p class="field-hint" data-i18n="studio.logoHint"></p>
              <button type="button" class="text-button" id="clear-logo" data-i18n="studio.removeLogo" hidden></button>
              <div class="layout-editor" id="layout-editor">
                <div class="layout-heading">
                  <strong data-i18n="studio.layoutTitle"></strong>
                  <small data-i18n="studio.layoutHint"></small>
                </div>
                <div class="layout-switch" role="group" aria-label="Artwork placement" data-i18n-aria="studio.layoutTitle">
                  <button type="button" class="is-active" data-layout-target="logo" data-i18n="studio.layoutLogo"></button>
                  <button type="button" data-layout-target="text" data-i18n="studio.layoutText"></button>
                </div>
                <div class="layout-view-row">
                  <span data-i18n="studio.layoutView"></span>
                  <div class="layout-views">
                    <button type="button" class="is-active" data-layout-view="front" data-i18n="studio.front"></button>
                    <button type="button" data-layout-view="back" data-i18n="studio.back"></button>
                    <button type="button" data-layout-view="both" data-i18n="studio.layoutBoth"></button>
                  </div>
                </div>
                <button type="button" class="layout-drag-toggle" id="layout-drag-toggle" aria-pressed="false">
                  <span aria-hidden="true">✥</span>
                  <span data-i18n="studio.layoutDrag"></span>
                </button>
                <label class="layout-range">
                  <span data-i18n="studio.layoutX"></span>
                  <input id="layout-x" type="range" min="-100" max="100" step="5" value="0" />
                  <output id="layout-x-output">0</output>
                </label>
                <label class="layout-range">
                  <span data-i18n="studio.layoutY"></span>
                  <input id="layout-y" type="range" min="-100" max="100" step="5" value="0" />
                  <output id="layout-y-output">0</output>
                </label>
                <label class="layout-range">
                  <span data-i18n="studio.layoutScale"></span>
                  <input id="layout-scale" type="range" min="60" max="140" step="1" value="100" />
                  <output id="layout-scale-output">100%</output>
                </label>
                <label class="layout-range">
                  <span data-i18n="studio.layoutRotation"></span>
                  <input id="layout-rotation" type="range" min="-30" max="30" step="1" value="0" />
                  <output id="layout-rotation-output">0°</output>
                </label>
                <button type="button" class="text-button layout-reset" id="reset-layout" data-i18n="studio.layoutReset"></button>
              </div>
            </section>

            <section class="control-block" data-studio-block="saved">
              <div class="control-heading">
                <span class="step-dot">04</span>
                <label for="saved-design-select" data-i18n="studio.savedDesigns"></label>
              </div>
              <div class="saved-design-row">
                <select id="saved-design-select" class="select-control" aria-label="Saved designs" data-i18n-aria="studio.savedDesigns"></select>
                <button type="button" id="load-design" class="button button--line button--small" data-i18n="studio.loadDesign"></button>
                <button type="button" id="delete-design" class="button button--line button--small" data-i18n="studio.deleteDesign"></button>
              </div>
            </section>

            <section class="control-block control-block--ai" data-studio-block="ai">
              <div>
                <span class="ai-kicker">VELOCE LAB / AI</span>
                <h3 data-i18n="studio.ai"></h3>
                <p data-i18n="studio.aiHint"></p>
              </div>
              <label class="ai-prompt-field" for="ai-prompt">
                <span data-i18n="studio.aiPromptLabel"></span>
                <textarea id="ai-prompt" maxlength="500" rows="3" data-i18n-placeholder="studio.aiPromptPlaceholder"></textarea>
              </label>
              <button type="button" class="button button--dark button--small" id="generate-concept" data-i18n="studio.generate"></button>
              <p class="ai-service-status" id="ai-service-status" role="status"></p>
              <div class="ai-concepts" id="ai-concepts" hidden></div>
            </section>

            <section class="control-block control-block--team" id="team-builder" data-studio-block="team">
              <div class="team-heading">
                <span class="ai-kicker">VELOCE TEAM / BATCH</span>
                <h3 data-i18n="team.title"></h3>
                <p data-i18n="team.hint"></p>
              </div>
              <label class="field team-name-field">
                <span data-i18n="team.nameLabel"></span>
                <input id="team-name" type="text" maxlength="60" data-i18n-placeholder="team.namePlaceholder" />
              </label>
              <div class="team-entry-grid">
                <input id="team-player" type="text" maxlength="40" aria-label="Rider name" data-i18n-placeholder="team.playerPlaceholder" data-i18n-aria="team.playerAria" />
                <input id="team-number" type="text" maxlength="3" aria-label="Rider number" data-i18n-placeholder="team.numberPlaceholder" data-i18n-aria="team.numberAria" />
                <select id="team-size" class="compact-select" aria-label="Rider size" data-i18n-aria="common.size">
                  <option>XS</option><option>S</option><option selected>M</option><option>L</option><option>XL</option><option>XXL</option>
                </select>
                <input id="team-qty" type="number" min="1" max="99" value="1" inputmode="numeric" aria-label="Quantity" data-i18n-aria="common.quantity" />
                <button type="button" class="button button--dark button--small" id="team-add" data-i18n="team.addPlayer"></button>
              </div>
              <details class="team-bulk">
                <summary data-i18n="team.bulkTitle"></summary>
                <textarea id="team-bulk-text" rows="4" aria-label="Roster list" data-i18n-placeholder="team.bulkPlaceholder" data-i18n-aria="team.bulkAria"></textarea>
                <button type="button" class="button button--line button--small" id="team-import" data-i18n="team.import"></button>
              </details>
              <p class="team-feedback" id="team-feedback" role="status"></p>
              <div class="team-roster" id="team-roster"></div>
              <div class="team-quote" id="team-quote"></div>
              <label class="team-rush">
                <input id="team-rush" type="checkbox" />
                <span data-i18n="team.rushLabel"></span>
              </label>
              <button type="button" class="button button--primary button--full team-add-order" id="team-add-cart" disabled>
                <span data-i18n="team.addOrder"></span>
                <strong id="team-total"></strong>
              </button>
              <p class="team-provisional" data-i18n="team.provisional"></p>
            </section>
            </div>

            <div class="studio-controls-footer">
              <div class="studio-size-footer">
                <span class="studio-size-footer__label" data-i18n="common.size"></span>
                <div class="studio-size-footer__chips" id="studio-size-footer-chips" role="group" aria-label="Size" data-i18n-aria="common.size">
                  <button type="button" data-studio-size="XS">XS</button>
                  <button type="button" data-studio-size="S">S</button>
                  <button type="button" class="is-active" data-studio-size="M">M</button>
                  <button type="button" data-studio-size="L">L</button>
                  <button type="button" data-studio-size="XL">XL</button>
                  <button type="button" data-studio-size="XXL">XXL</button>
                </div>
              </div>
              <div class="studio-actions">
                <button type="button" class="button button--primary" id="add-custom" data-i18n="studio.add"></button>
                <div class="studio-secondary-actions">
                  <button type="button" class="button button--line" id="save-design" data-i18n="studio.save"></button>
                  <button type="button" class="button button--line" id="export-svg" data-i18n="studio.exportSvg"></button>
                  <button type="button" class="button button--line" id="production-sheet" data-i18n="studio.exportSheet"></button>
                </div>
              </div>
              <p class="studio-disclaimer" data-i18n="studio.disclaimer"></p>
            </div>
          </aside>
        </div>
      </section>`;
  }

  function setupStudioNavigator(root) {
    const nav = root.querySelector(".studio-mobile-nav");
    if (!nav) return () => {};
    const buttons = [...nav.querySelectorAll("[data-studio-jump]")];
    const targets = new Map(
      [...root.querySelectorAll("[data-studio-block]")].map((target) => [
        target.dataset.studioBlock,
        target,
      ]),
    );
    let frame = 0;
    let activeKey = "";

    function setActive(key) {
      if (!key || key === activeKey) return;
      activeKey = key;
      buttons.forEach((button) => {
        const active = button.dataset.studioJump === key;
        button.classList.toggle("is-active", active);
        if (active) button.setAttribute("aria-current", "true");
        else button.removeAttribute("aria-current");
      });
      const activeButton = nav.querySelector(".is-active");
      if (activeButton && nav.scrollWidth > nav.clientWidth) {
        const left = activeButton.offsetLeft - (nav.clientWidth - activeButton.offsetWidth) / 2;
        nav.scrollTo({ left: Math.max(0, left), behavior: "smooth" });
      }
    }

    function syncActive() {
      frame = 0;
      const threshold = nav.getBoundingClientRect().bottom + 64;
      let nextKey = "design";
      targets.forEach((target, key) => {
        if (target.getBoundingClientRect().top <= threshold) nextKey = key;
      });
      setActive(nextKey);
    }

    function onScroll() {
      if (frame) return;
      frame = window.requestAnimationFrame(syncActive);
    }

    buttons.forEach((button) => {
      button.addEventListener("click", () => {
        const key = button.dataset.studioJump;
        const target = targets.get(key);
        if (!target) return;
        setActive(key);
        const reduceMotion =
          window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        const stage = root.querySelector(".studio-stage-card");
        const header = document.querySelector(".site-header");
        const stickyNavTop = Number.parseFloat(window.getComputedStyle(nav).top);
        const isCompactNav =
          window.matchMedia && window.matchMedia("(max-width: 860px)").matches;
        const offset =
          isCompactNav && Number.isFinite(stickyNavTop)
            ? stickyNavTop + nav.getBoundingClientRect().height + 10
            : (header?.getBoundingClientRect().height || 0) +
              (stage?.getBoundingClientRect().height || 0) +
              nav.getBoundingClientRect().height +
              12;
        const top = window.scrollY + target.getBoundingClientRect().top - offset;
        window.scrollTo({
          top: Math.max(0, top),
          behavior: reduceMotion ? "auto" : "smooth",
        });
      });
    });

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    setActive("design");

    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }

  function mount(root, options) {
    unmount();
    const data = window.VeloceData;
    const store = window.VeloceStore;
    const draft =
      options && options.draft && typeof options.draft === "object" ? options.draft : null;
    const requestedProductId = draft?.productId || options?.productId;
    const product =
      data.products.find((item) => item.id === requestedProductId) || data.products[0];
    let disposed = false;
    const state = {
      productId: product.id,
      design: Object.assign({}, product.design),
      activePanel: "base",
      rotationY: 26,
      rotationX: -3,
      zoom: 1.06,
      drag: null,
      inertiaFrame: 0,
      velocityX: 0,
      velocityY: 0,
      renderer: null,
      rendererDesignDirty: true,
      previewMode: "3d",
      introFrame: 0,
      introPlayed: false,
      autoRotateFrame: 0,
      autoRotateLast: 0,
    };
    let draftSize = "";
    let draftLayoutTarget = "logo";
    let destroyStudioNavigator = () => {};
    if (draft) {
      const sourceDesign =
        draft.design && typeof draft.design === "object" ? draft.design : {};
      const colorPattern = /^#[0-9a-f]{6}$/i;
      ["base", "panel", "sleeve", "collar", "accent", "textColor"].forEach((key) => {
        if (typeof sourceDesign[key] === "string" && colorPattern.test(sourceDesign[key])) {
          state.design[key] = sourceDesign[key];
        }
      });
      if (
        typeof sourceDesign.pattern === "string" &&
        Object.prototype.hasOwnProperty.call(data.patternLabels, sourceDesign.pattern)
      ) {
        state.design.pattern = sourceDesign.pattern;
      }
      if (typeof sourceDesign.text === "string") state.design.text = sourceDesign.text.slice(0, 12);
      if (typeof sourceDesign.number === "string") {
        state.design.number = sourceDesign.number.slice(0, 3);
      }
      if (
        typeof sourceDesign.logo === "string" &&
        (!sourceDesign.logo ||
          /^data:image\/(?:png|jpe?g|webp|gif|svg\+xml);base64,[a-z0-9+/=]+$/i.test(
            sourceDesign.logo,
          ))
      ) {
        state.design.logo = sourceDesign.logo;
      }
      if (typeof sourceDesign.clientArtwork === "boolean") {
        state.design.clientArtwork = sourceDesign.clientArtwork;
      }
      if (["race", "club", "relaxed"].includes(sourceDesign.fit)) {
        state.design.fit = sourceDesign.fit;
      }
      if (["aero_mesh", "matte_knit", "soft_rib"].includes(sourceDesign.fabric)) {
        state.design.fabric = sourceDesign.fabric;
      }
      if (["front", "back"].includes(sourceDesign.view)) {
        state.design.view = sourceDesign.view;
      }
      const normalizePlacement = (key, min, max) => {
        const value = Number(sourceDesign[key]);
        if (Number.isFinite(value)) {
          state.design[key] = Math.max(min, Math.min(max, value));
        }
      };
      ["logoView", "textView"].forEach((key) => {
        if (["front", "back", "both"].includes(sourceDesign[key])) {
          state.design[key] = sourceDesign[key];
        }
      });
      ["logoX", "logoY", "textX", "textY"].forEach((key) => normalizePlacement(key, -1, 1));
      ["logoScale", "textScale"].forEach((key) => normalizePlacement(key, 0.6, 1.4));
      ["logoRotation", "textRotation"].forEach((key) => normalizePlacement(key, -30, 30));
      if (Object.prototype.hasOwnProperty.call(panelColors, draft.activePanel)) {
        state.activePanel = draft.activePanel;
      }
      if (draft.activeLayoutTarget === "text") draftLayoutTarget = "text";
      if (Number.isFinite(Number(draft.rotationY))) state.rotationY = Number(draft.rotationY);
      if (Number.isFinite(Number(draft.rotationX))) {
        state.rotationX = Math.max(-24, Math.min(24, Number(draft.rotationX)));
      }
      if (Number.isFinite(Number(draft.zoom))) {
        state.zoom = Math.max(0.72, Math.min(1.32, Number(draft.zoom)));
      }
      if (["string", "number"].includes(typeof draft.designId) && String(draft.designId).trim()) {
        state.designId = String(draft.designId).trim().slice(0, 128);
      }
      if (typeof draft.size === "string") draftSize = draft.size;
    }

    root.innerHTML = studioTemplate();
    window.VeloceI18n.apply(root);

    const $ = (selector) => root.querySelector(selector);
    const webglCanvas = $("#studio-webgl");
    const fallback = $("#jersey-fallback");
    const fallbackArt = $("#jersey-fallback-art");
    const webglError = $("#studio-webgl-error");
    const rendererBadge = $("#studio-renderer-badge");
    const stageSub = $(".studio-stage-sub");
    const lookbook = $("#studio-lookbook");
    const lookbookViews = [...root.querySelectorAll("[data-lookbook-view]")];
    const previewModeButtons = [...root.querySelectorAll("[data-preview-mode]")];
    const range = $("#rotation-range");
    const baseSelect = $("#studio-base-product");
    const panelColor = $("#panel-color");
    const swatches = $("#color-swatches");
    const textInput = $("#studio-text");
    const textColor = $("#studio-text-color");
    const numberInput = $("#studio-number");
    const logoInput = $("#studio-logo");
    const clearLogo = $("#clear-logo");
    const canvas = $("#studio-canvas");
    const sizeSelect = $("#studio-size");
    const savedDesignSelect = $("#saved-design-select");
    const loadDesignButton = $("#load-design");
    const deleteDesignButton = $("#delete-design");
    const stageCard = $(".studio-stage-card");
    const orientation = $(".studio-orientation");
    const viewReadout = $("#studio-view-readout");
    const angleReadout = $("#studio-angle-readout");
    const generateButton = $("#generate-concept");
    const aiPrompt = $("#ai-prompt");
    const aiStatus = $("#ai-service-status");
    const aiConcepts = $("#ai-concepts");
    let aiConceptResults = [];
    const layoutInputs = {
      x: $("#layout-x"),
      y: $("#layout-y"),
      scale: $("#layout-scale"),
      rotation: $("#layout-rotation"),
    };
    const layoutOutputs = {
      x: $("#layout-x-output"),
      y: $("#layout-y-output"),
      scale: $("#layout-scale-output"),
      rotation: $("#layout-rotation-output"),
    };
    let activeLayoutTarget = draftLayoutTarget;
    const layoutDragToggle = $("#layout-drag-toggle");
    let layoutDragMode = false;
    const teamNameInput = $("#team-name");
    const teamPlayerInput = $("#team-player");
    const teamNumberInput = $("#team-number");
    const teamSizeSelect = $("#team-size");
    const teamQtyInput = $("#team-qty");
    const teamBulkText = $("#team-bulk-text");
    const teamFeedback = $("#team-feedback");
    const teamRosterEl = $("#team-roster");
    const teamQuoteEl = $("#team-quote");
    const teamRushInput = $("#team-rush");
    const teamAddCartButton = $("#team-add-cart");
    const teamTotalEl = $("#team-total");
    let teamRoster = [];
    if (Array.isArray(draft?.teamRoster) && window.VeloceTeamQuote) {
      teamRoster = draft.teamRoster
        .map((entry) => window.VeloceTeamQuote.normalizeEntry(entry))
        .filter(Boolean);
    }
    if (typeof draft?.teamName === "string") teamNameInput.value = draft.teamName.slice(0, 60);
    if (draft?.teamRush === true) teamRushInput.checked = true;
    if (typeof draft?.aiPrompt === "string") aiPrompt.value = draft.aiPrompt.slice(0, 500);
    state.design.fit = state.design.fit || defaultFitForProduct(state.productId);
    state.design.fabric = state.design.fabric || defaultFabricForProduct(state.productId);

    state.renderer =
      window.VeloceJersey3D && window.VeloceJersey3D.isSupported()
        ? window.VeloceJersey3D.create(webglCanvas)
        : null;
    if (state.renderer) {
      webglCanvas._onVeloceContextLost = () => {
        state.renderer = null;
        state.rendererDesignDirty = true;
        webglCanvas.hidden = true;
        fallback.hidden = false;
        webglError.hidden = false;
        webglError.textContent = t("studio.webglLost");
        rendererBadge.textContent = "2D FALLBACK · RELOAD REQUIRED";
        stageCard.classList.add("is-fallback");
        range.disabled = true;
        syncPreview();
      };
    } else {
      state.rendererDesignDirty = true;
      webglCanvas.hidden = true;
      fallback.hidden = false;
      webglError.hidden = false;
      webglError.textContent = t("studio.webglUnavailable");
      rendererBadge.textContent = "2D FALLBACK · WEBGL UNAVAILABLE";
      stageCard.classList.add("is-fallback");
      range.disabled = true;
      root.querySelectorAll("[data-rotate], [data-zoom], [data-reset-view]").forEach(
        (button) => {
          button.disabled = true;
        },
      );
    }

    baseSelect.value = product.id;
    if (draftSize && Array.from(sizeSelect.options).some((option) => option.value === draftSize)) {
      sizeSelect.value = draftSize;
    }

    function normalizedRotation() {
      return ((state.rotationY % 360) + 360) % 360;
    }

    function syncStageState() {
      const hasRenderer = Boolean(state.renderer);
      const photoMode = state.previewMode === "photo";
      const canNavigate = hasRenderer || photoMode;
      stageCard.classList.toggle("is-lookbook", photoMode);
      root.querySelectorAll("[data-view]").forEach((button) => {
        button.disabled = !canNavigate;
      });
      root.querySelectorAll("[data-rotate], [data-zoom], [data-reset-view]").forEach((button) => {
        button.disabled = !canNavigate;
      });
      range.disabled = !canNavigate;
      previewModeButtons.forEach((button) => {
        const active = button.dataset.previewMode === state.previewMode;
        button.classList.toggle("is-active", active);
        button.setAttribute("aria-pressed", String(active));
      });
      if (photoMode) {
        rendererBadge.innerHTML = "<i></i> PHOTOREAL · APEX / AMBER";
        stageSub.textContent = "商品照片参考 · 点击 LIVE 3D 查看可旋转模型";
      } else if (hasRenderer) {
        rendererBadge.innerHTML = "<i></i> LIVE 3D · TAILORED KNIT";
        stageSub.textContent = t("studio.realtime");
      } else {
        stageSub.textContent = "2D FALLBACK · WEBGL UNAVAILABLE";
      }
    }

    function syncLookbook() {
      if (!lookbook) return;
      const normalized = normalizedRotation();
      let activeView = "angle";
      if (normalized < 14 || normalized > 346) activeView = "front";
      else if (normalized > 138 && normalized < 222) activeView = "back";
      lookbookViews.forEach((image) => {
        image.classList.toggle("is-active", image.dataset.lookbookView === activeView);
      });
      const shortest = normalized > 180 ? normalized - 360 : normalized;
      lookbook.style.setProperty("--look-shift", `${Math.max(-16, Math.min(16, shortest * 0.16))}px`);
      lookbook.style.setProperty("--look-tilt", `${Math.max(-6, Math.min(6, -shortest * 0.035))}deg`);
      lookbook.style.setProperty("--look-zoom", String(0.94 + state.zoom * 0.14));
    }

    function syncViewButtons() {
      const normalized = normalizedRotation();
      const distance = (a, b) => Math.min(Math.abs(a - b), 360 - Math.abs(a - b));
      let nearestButton = null;
      let nearestDistance = Infinity;
      root.querySelectorAll("[data-view]").forEach((button) => {
        let active = false;
        let currentDistance = 0;
        if (button.dataset.view === "front") {
          currentDistance = distance(normalized, 0);
          active = currentDistance < 22;
        }
        if (button.dataset.view === "angle") {
          currentDistance = distance(normalized, 26);
          active = currentDistance < 16;
        }
        if (button.dataset.view === "side") {
          currentDistance = Math.min(distance(normalized, 90), distance(normalized, 270));
          active = currentDistance < 27;
        }
        if (button.dataset.view === "back") {
          currentDistance = distance(normalized, 180);
          active = currentDistance < 22;
        }
        button.classList.toggle("is-active", active);
        if (currentDistance < nearestDistance) {
          nearestDistance = currentDistance;
          nearestButton = button;
        }
      });
      if (orientation) orientation.style.setProperty("--studio-bearing", `${normalized}deg`);
      if (angleReadout) {
        angleReadout.textContent = `${String(Math.round(normalized) % 360).padStart(3, "0")}°`;
      }
      if (viewReadout) {
        viewReadout.textContent = nearestButton ? nearestButton.textContent.trim() : "LIVE";
      }
    }

    function defaultFitForProduct(productId) {
      return productId === "ridge-gravel" ? "relaxed" : productId === "night-tempo" ? "club" : "race";
    }

    function defaultFabricForProduct(productId) {
      return productId === "ridge-gravel" ? "matte_knit" : productId === "night-tempo" ? "soft_rib" : "aero_mesh";
    }

    function currentFit() {
      return ["race", "club", "relaxed"].includes(state.design.fit)
        ? state.design.fit
        : defaultFitForProduct(state.productId);
    }

    function currentFabric() {
      return ["aero_mesh", "matte_knit", "soft_rib"].includes(state.design.fabric)
        ? state.design.fabric
        : defaultFabricForProduct(state.productId);
    }

    function layoutDefaults(target) {
      return {
        view: target === "logo" ? (state.design.clientArtwork ? "both" : "front") : "both",
        x: 0,
        y: 0,
        scale: 1,
        rotation: 0,
      };
    }

    function currentLayout(target = activeLayoutTarget) {
      const defaults = layoutDefaults(target);
      const prefix = target === "logo" ? "logo" : "text";
      const number = (key, fallback) => {
        const value = Number(state.design[`${prefix}${key}`]);
        return Number.isFinite(value) ? value : fallback;
      };
      return {
        view: ["front", "back", "both"].includes(state.design[`${prefix}View`])
          ? state.design[`${prefix}View`]
          : defaults.view,
        x: number("X", defaults.x),
        y: number("Y", defaults.y),
        scale: number("Scale", defaults.scale),
        rotation: number("Rotation", defaults.rotation),
      };
    }

    function syncLayoutControls() {
      const values = currentLayout();
      layoutInputs.x.value = String(Math.round(values.x * 100));
      layoutInputs.y.value = String(Math.round(values.y * 100));
      layoutInputs.scale.value = String(Math.round(values.scale * 100));
      layoutInputs.rotation.value = String(Math.round(values.rotation));
      layoutOutputs.x.textContent = `${values.x > 0 ? "+" : ""}${Math.round(values.x * 100)}`;
      layoutOutputs.y.textContent = `${values.y > 0 ? "+" : ""}${Math.round(values.y * 100)}`;
      layoutOutputs.scale.textContent = `${Math.round(values.scale * 100)}%`;
      layoutOutputs.rotation.textContent = `${values.rotation > 0 ? "+" : ""}${Math.round(values.rotation)}°`;
      root.querySelectorAll("[data-layout-target]").forEach((button) => {
        button.classList.toggle("is-active", button.dataset.layoutTarget === activeLayoutTarget);
      });
      root.querySelectorAll("[data-layout-view]").forEach((button) => {
        button.classList.toggle("is-active", button.dataset.layoutView === values.view);
      });
      root.querySelectorAll("[data-fit-option]").forEach((button) => {
        button.classList.toggle("is-active", button.dataset.fitOption === currentFit());
      });
      root.querySelectorAll("[data-fabric-option]").forEach((button) => {
        button.classList.toggle("is-active", button.dataset.fabricOption === currentFabric());
      });
      const hasLayoutTarget = activeLayoutTarget === "logo" ? Boolean(state.design.logo) : Boolean(state.design.text);
      if (!hasLayoutTarget && layoutDragMode) {
        layoutDragMode = false;
        canvas.classList.remove("is-layout-dragging");
      }
      if (layoutDragToggle) {
        layoutDragToggle.disabled = !hasLayoutTarget;
        layoutDragToggle.classList.toggle("is-active", layoutDragMode);
        layoutDragToggle.setAttribute("aria-pressed", String(layoutDragMode));
      }
    }

    function setLayoutValue(key, rawValue) {
      const prefix = activeLayoutTarget === "logo" ? "logo" : "text";
      const value = Number(rawValue);
      if (key === "view") {
        if (!["front", "back", "both"].includes(rawValue)) return;
        state.design[`${prefix}View`] = rawValue;
      } else {
        const field = key === "x" ? "X" : key === "y" ? "Y" : key === "scale" ? "Scale" : "Rotation";
        const normalized = key === "x" || key === "y" ? value / 100 : key === "scale" ? value / 100 : value;
        state.design[`${prefix}${field}`] = normalized;
      }
      state.rendererDesignDirty = true;
      syncPreview();
    }

    function resetActiveLayout() {
      const prefix = activeLayoutTarget === "logo" ? "logo" : "text";
      const defaults = layoutDefaults(activeLayoutTarget);
      state.design[`${prefix}View`] = defaults.view;
      state.design[`${prefix}X`] = defaults.x;
      state.design[`${prefix}Y`] = defaults.y;
      state.design[`${prefix}Scale`] = defaults.scale;
      state.design[`${prefix}Rotation`] = defaults.rotation;
      state.rendererDesignDirty = true;
      syncPreview();
    }

    function teamMoney(value, quote) {
      const locale = quote?.locale || "en-US";
      const currency = quote?.currency || "USD";
      try {
        return new Intl.NumberFormat(locale, { style: "currency", currency }).format(Number(value) || 0);
      } catch (_error) {
        return `$${(Number(value) || 0).toFixed(2)}`;
      }
    }

    function currentTeamQuote() {
      return window.VeloceTeamQuote.quote(teamRoster, {
        fit: currentFit(),
        fabric: currentFabric(),
        rush: Boolean(teamRushInput?.checked),
      });
    }

    function setTeamFeedback(message, stateName = "") {
      if (!teamFeedback) return;
      teamFeedback.textContent = message;
      teamFeedback.dataset.state = stateName;
    }

    function renderTeamBuilder() {
      if (!window.VeloceTeamQuote || !teamRosterEl || !teamQuoteEl) return;
      const result = currentTeamQuote();
      teamRosterEl.innerHTML = result.entries.length
        ? `
          <div class="team-roster-summary"><span>${esc(t("team.rosterCount").replace("{count}", String(result.entries.length)))}</span><strong>${result.totalQty} ${esc(t("team.pieces"))}</strong></div>
          <div class="team-roster-list">
            ${result.entries
              .map(
                (entry, index) => `
                  <div class="team-rider">
                    <span class="team-rider-number">${esc(entry.number ? `#${entry.number}` : "—")}</span>
                    <strong>${esc(entry.name)}</strong>
                    <span class="team-rider-size">${esc(entry.size)} × ${entry.qty}</span>
                    <button type="button" data-team-remove="${index}" aria-label="${esc(t("common.remove"))}">×</button>
                  </div>`,
              )
              .join("")}
          </div>`
        : `<p class="team-empty">${esc(t("team.empty"))}</p>`;
      const countChips = Object.entries(result.counts)
        .filter(([, count]) => count > 0)
        .map(([size, count]) => `<span><b>${esc(size)}</b>${count}</span>`)
        .join("");
      teamQuoteEl.innerHTML = `
        ${countChips ? `<div class="team-size-counts">${countChips}</div>` : ""}
        <div class="team-quote-row"><span>${esc(t("team.subtotal"))}</span><strong>${teamMoney(result.subtotal, result)}</strong></div>
        ${
          result.discountAmount > 0
            ? `<div class="team-quote-row team-quote-row--saving"><span>${esc(t("team.discount").replace("{rate}", String(Math.round(result.discountRate * 100))))}</span><strong>−${teamMoney(result.discountAmount, result)}</strong></div>`
            : ""
        }
        ${
          result.rushAmount > 0
            ? `<div class="team-quote-row"><span>${esc(t("team.rushLine"))}</span><strong>+${teamMoney(result.rushAmount, result)}</strong></div>`
            : ""
        }
        <div class="team-quote-row team-quote-total"><span>${esc(t("team.estimatedTotal"))}</span><strong>${teamMoney(result.total, result)}</strong></div>
        ${
          result.nextTier
            ? `<p class="team-next-tier">${esc(t("team.nextTier").replace("{count}", String(Number(result.nextTier.minQuantity) - result.totalQty)).replace("{rate}", String(Math.round(Number(result.nextTier.discount) * 100))))}</p>`
            : ""
        }`;
      if (teamAddCartButton) teamAddCartButton.disabled = result.totalQty === 0;
      if (teamTotalEl) teamTotalEl.textContent = result.totalQty ? teamMoney(result.total, result) : "";
    }

    function addTeamPlayer() {
      if (!window.VeloceTeamQuote || !teamPlayerInput) return;
      const entry = window.VeloceTeamQuote.normalizeEntry({
        name: teamPlayerInput.value,
        number: teamNumberInput.value,
        size: teamSizeSelect.value,
        qty: teamQtyInput.value,
      });
      if (!entry) {
        setTeamFeedback(t("team.invalidEntry"), "error");
        return;
      }
      if (teamRoster.length >= currentTeamQuote().maxEntries) {
        setTeamFeedback(t("team.rosterFull"), "error");
        return;
      }
      teamRoster.push(entry);
      teamPlayerInput.value = "";
      teamNumberInput.value = "";
      teamQtyInput.value = "1";
      setTeamFeedback(t("team.playerAdded").replace("{name}", entry.name), "success");
      renderTeamBuilder();
    }

    function importTeamRoster() {
      if (!window.VeloceTeamQuote || !teamBulkText) return;
      const parsed = window.VeloceTeamQuote.parseRoster(teamBulkText.value);
      const capacity = Math.max(0, currentTeamQuote().maxEntries - teamRoster.length);
      const accepted = parsed.items.slice(0, capacity);
      teamRoster.push(...accepted);
      if (accepted.length) teamBulkText.value = "";
      const skipped = parsed.errors.length + Math.max(0, parsed.items.length - accepted.length);
      setTeamFeedback(
        t("team.imported").replace("{count}", String(accepted.length)).replace("{skipped}", String(skipped)),
        accepted.length ? "success" : "error",
      );
      renderTeamBuilder();
    }

    function addTeamToCart() {
      const result = currentTeamQuote();
      if (!result.totalQty) {
        setTeamFeedback(t("team.empty"), "error");
        return;
      }
      try {
        const saved = saveDesign();
        const product = data.products.find((item) => item.id === state.productId) || data.products[0];
        const localized = data.localizeProduct(product, window.VeloceI18n.getLanguage());
        const teamLabel = teamNameInput.value.trim().slice(0, 60) || t("team.defaultName");
        store.addCartItem({
          type: "custom",
          productId: state.productId,
          designId: saved.id,
          name: `${localized.name} — ${teamLabel}`,
          price: result.total / result.totalQty,
          size: "TEAM",
          design: Object.assign({}, state.design),
          qty: result.totalQty,
          team: {
            name: teamLabel,
            roster: result.entries,
            quote: {
              totalQty: result.totalQty,
              counts: result.counts,
              fit: result.fit,
              fabric: result.fabric,
              rush: result.rush,
              subtotal: result.subtotal,
              discountRate: result.discountRate,
              discountAmount: result.discountAmount,
              rushAmount: result.rushAmount,
              total: result.total,
              provisional: result.provisional,
            },
          },
        });
      } catch (_error) {
        setTeamFeedback(t("toast.storageFull"), "error");
        return;
      }
      window.VeloceApp.toast(t("team.added"));
      window.VeloceApp.openCart();
    }

    function syncPreview() {
      if (state.rendererDesignDirty) {
        if (state.renderer) {
          state.renderer.setDesign({
            ...state.design,
            size: sizeSelect.value || "M",
            fit: currentFit(),
            fabric: currentFabric(),
          });
        } else {
          fallbackArt.innerHTML = data.jerseySvg(state.design, {
            view: "front",
            shadow: true,
          });
        }
        state.rendererDesignDirty = false;
      }
      if (state.renderer) {
        state.renderer.setPose(state.rotationY, state.rotationX, state.zoom);
      }
      range.value = String(normalizedRotation());
      syncViewButtons();
      syncStageState();
      syncLookbook();
      textInput.value = state.design.text || "";
      textColor.value = state.design.textColor || "#ffffff";
      numberInput.value = state.design.number || "";
      clearLogo.hidden = !state.design.logo;
      syncSwatches();
      syncLayoutControls();
      root.querySelectorAll("[data-studio-size]").forEach((button) => {
        const isActive = button.dataset.studioSize === sizeSelect.value;
        button.classList.toggle("is-active", isActive);
        button.setAttribute("aria-pressed", String(isActive));
      });
    }

    function syncSwatches() {
      const key = state.activePanel;
      panelColor.value = state.design[key] || "#000000";
      swatches.innerHTML = panelColors[key]
        .map(
          (color) =>
            `<button type="button" class="swatch ${state.design[key].toLowerCase() === color.toLowerCase() ? "is-active" : ""}" style="--swatch:${color}" data-color="${color}" aria-label="${color}"></button>`,
        )
        .join("");
      root.querySelectorAll("#panel-tabs button").forEach((button) => {
        button.classList.toggle("is-active", button.dataset.panel === key);
      });
      root.querySelectorAll("#pattern-grid button").forEach((button) => {
        button.classList.toggle("is-active", button.dataset.pattern === state.design.pattern);
      });
      root.querySelectorAll("[data-colorway]").forEach((button) => {
        const colorway = clientColorways[button.dataset.colorway];
        const isActive = Boolean(
          colorway &&
            colorway.colors.base.toLowerCase() === String(state.design.base || "").toLowerCase() &&
            colorway.colors.panel.toLowerCase() === String(state.design.panel || "").toLowerCase(),
        );
        button.classList.toggle("is-active", isActive);
      });
    }

    function setActivePanel(panel) {
      state.activePanel = panel;
      syncSwatches();
    }

    function setColor(color) {
      state.design[state.activePanel] = color;
      state.rendererDesignDirty = true;
      syncPreview();
    }

    function updateRotation(value) {
      stopInertia();
      state.rotationY = value;
      syncPreview();
    }

    function setView(view) {
      const presets = { front: 0, angle: 26, side: 68, back: 180 };
      updateRotation(Object.prototype.hasOwnProperty.call(presets, view) ? presets[view] : 0);
    }

    function savedDesignLabel(saved) {
      const savedProduct = data.products.find((item) => item.id === saved.productId);
      const localizedProduct = savedProduct
        ? data.localizeProduct(savedProduct, window.VeloceI18n.getLanguage())
        : null;
      const productName = localizedProduct ? localizedProduct.name : "VELOCE";
      const savedDate = saved.savedAt ? new Date(saved.savedAt) : null;
      const dateLabel =
        savedDate && !Number.isNaN(savedDate.getTime())
          ? savedDate.toLocaleDateString(window.VeloceI18n.getLanguage())
          : "";
      return [productName, saved.text || t("studio.untitledDesign"), dateLabel]
        .filter(Boolean)
        .join(" · ");
    }

    function renderSavedDesigns(selectedId = "") {
      const designs = store.getDesigns();
      savedDesignSelect.innerHTML = designs.length
        ? designs
            .map((saved) => `<option value="${esc(saved.id)}">${esc(savedDesignLabel(saved))}</option>`)
            .join("")
        : `<option value="">${esc(t("studio.noSavedDesigns"))}</option>`;
      savedDesignSelect.disabled = !designs.length;
      loadDesignButton.disabled = !designs.length;
      deleteDesignButton.disabled = !designs.length;
      if (selectedId && designs.some((saved) => saved.id === selectedId)) {
        savedDesignSelect.value = selectedId;
      }
    }

    function deleteSavedDesign() {
      const selectedId = savedDesignSelect.value;
      if (!selectedId || typeof store.removeDesign !== "function") return;
      if (!store.removeDesign(selectedId)) return;
      if (state.designId === selectedId) state.designId = "";
      renderSavedDesigns();
      window.VeloceApp.toast(t("studio.deleted"));
    }

    function loadSavedDesign() {
      const saved = store.getDesigns().find((entry) => entry.id === savedDesignSelect.value);
      if (!saved) return;
      const savedProduct =
        data.products.find((item) => item.id === saved.productId) || data.products[0];
      state.productId = savedProduct.id;
      state.design = Object.assign({}, savedProduct.design);
      designKeys.forEach((key) => {
        if (saved[key] !== undefined) state.design[key] = saved[key];
      });
      state.designId = saved.id;
      state.rendererDesignDirty = true;
      state.previewMode = "3d";
      state.rotationY = 0;
      state.rotationX = -2;
      state.zoom = 1.06;
      baseSelect.value = savedProduct.id;
      if (saved.size && Array.from(sizeSelect.options).some((option) => option.value === saved.size)) {
        sizeSelect.value = saved.size;
      }
      syncPreview();
      renderTeamBuilder();
      window.VeloceApp.toast(t("studio.loaded"));
    }

    function saveDesign() {
      const saved = store.saveDesign({
        id: state.designId || undefined,
        productId: state.productId,
        size: sizeSelect.value,
        ...state.design,
      });
      state.designId = saved.id;
      renderSavedDesigns(saved.id);
      window.VeloceApp.toast(t("studio.saved"));
      return saved;
    }

    function onRootClick(event) {
      if (event.target.closest(".studio-layout, .studio-stage-card")) {
        stopIntro();
        stopAutoRotate();
      }
      const studioSize = event.target.closest("[data-studio-size]");
      if (studioSize) {
        sizeSelect.value = studioSize.dataset.studioSize;
        state.rendererDesignDirty = true;
        syncPreview();
        return;
      }
      const removeTeamRider = event.target.closest("[data-team-remove]");
      if (removeTeamRider) {
        const index = Number(removeTeamRider.dataset.teamRemove);
        if (Number.isInteger(index) && index >= 0 && index < teamRoster.length) {
          teamRoster.splice(index, 1);
          setTeamFeedback("", "");
          renderTeamBuilder();
        }
        return;
      }
      const applyConcept = event.target.closest("[data-ai-concept]");
      if (applyConcept) {
        const concept = aiConceptResults[Number(applyConcept.dataset.aiConcept)];
        if (!concept || !concept.design) return;
        designKeys.forEach((key) => {
          if (concept.design[key] !== undefined) state.design[key] = concept.design[key];
        });
        state.designId = "";
        state.rendererDesignDirty = true;
        syncPreview();
        renderTeamBuilder();
        window.VeloceApp.toast(`${concept.name} · ${t("studio.generated")}`);
        return;
      }
      const layoutTarget = event.target.closest("[data-layout-target]");
      if (layoutTarget) {
        activeLayoutTarget = layoutTarget.dataset.layoutTarget === "text" ? "text" : "logo";
        syncLayoutControls();
        return;
      }
      const layoutView = event.target.closest("[data-layout-view]");
      if (layoutView) {
        setLayoutValue("view", layoutView.dataset.layoutView);
        return;
      }
      if (event.target.closest("#reset-layout")) {
        resetActiveLayout();
        return;
      }
      if (event.target.closest("#layout-drag-toggle")) {
        if (!layoutDragToggle.disabled) {
          layoutDragMode = !layoutDragMode;
          canvas.classList.toggle("is-layout-dragging", layoutDragMode);
          syncLayoutControls();
          if (layoutDragMode) window.VeloceApp.toast(t("studio.layoutDragOn"));
        }
        return;
      }
      const fitOption = event.target.closest("[data-fit-option]");
      if (fitOption) {
        state.design.fit = fitOption.dataset.fitOption;
        state.rendererDesignDirty = true;
        syncPreview();
        renderTeamBuilder();
        return;
      }
      const fabricOption = event.target.closest("[data-fabric-option]");
      if (fabricOption) {
        state.design.fabric = fabricOption.dataset.fabricOption;
        state.rendererDesignDirty = true;
        syncPreview();
        renderTeamBuilder();
        return;
      }
      const colorwayButton = event.target.closest("[data-colorway]");
      if (colorwayButton) {
        const colorway = clientColorways[colorwayButton.dataset.colorway];
        if (!colorway) return;
        state.design = Object.assign({}, state.design, {
          base: colorway.colors.base,
          panel: colorway.colors.panel,
          sleeve: colorway.colors.sleeve,
          collar: colorway.colors.collar,
          accent: colorway.colors.accent,
        });
        state.rendererDesignDirty = true;
        syncPreview();
        renderTeamBuilder();
        const colorwayName = colorwayButton.dataset.colorway;
        const labelKey = `studio.colorway${colorwayName[0].toUpperCase()}${colorwayName.slice(1)}`;
        window.VeloceApp.toast(t("studio.colorwayApplied").replace("{name}", t(labelKey)));
        return;
      }
      const panelButton = event.target.closest("[data-panel]");
      if (panelButton) {
        setActivePanel(panelButton.dataset.panel);
        return;
      }
      const swatch = event.target.closest("[data-color]");
      if (swatch) {
        setColor(swatch.dataset.color);
        return;
      }
      const pattern = event.target.closest("[data-pattern]");
      if (pattern) {
        state.design.pattern = pattern.dataset.pattern;
        state.rendererDesignDirty = true;
        syncPreview();
        return;
      }
      const viewButton = event.target.closest("[data-view]");
      if (viewButton) {
        setView(viewButton.dataset.view);
        return;
      }
      const rotateButton = event.target.closest("[data-rotate]");
      if (rotateButton) {
        updateRotation(state.rotationY + Number(rotateButton.dataset.rotate));
        return;
      }
      const zoomButton = event.target.closest("[data-zoom]");
      if (zoomButton) {
        state.zoom = Math.min(1.32, Math.max(0.72, state.zoom + Number(zoomButton.dataset.zoom)));
        syncPreview();
        return;
      }
      if (event.target.closest("[data-reset-view]")) {
        state.rotationY = 0;
        state.rotationX = -2;
        state.zoom = 1.06;
        setView("front");
      }
    }

    function onBaseChange() {
      const selected = data.products.find((item) => item.id === baseSelect.value);
      if (!selected) return;
      state.productId = selected.id;
      state.design = Object.assign({}, selected.design, {
        fit: defaultFitForProduct(selected.id),
        fabric: defaultFabricForProduct(selected.id),
      });
      state.designId = "";
      state.rendererDesignDirty = true;
      state.rotationY = 26;
      state.rotationX = -3;
      state.zoom = 1.06;
      syncPreview();
      renderTeamBuilder();
    }

    function onColorInput() {
      setColor(panelColor.value);
    }

    function onTextInput() {
      state.design.text = textInput.value.slice(0, 12);
      state.rendererDesignDirty = true;
      syncPreview();
    }

    function onTextColorInput() {
      state.design.textColor = textColor.value;
      state.rendererDesignDirty = true;
      syncPreview();
    }

    function onNumberInput() {
      state.design.number = numberInput.value.slice(0, 3);
      state.rendererDesignDirty = true;
      syncPreview();
    }

    async function onLogoChange() {
      const file = logoInput.files && logoInput.files[0];
      if (!file) return;
      window.VeloceApp.toast(t("studio.logoProcessing"));
      logoInput.disabled = true;
      try {
        state.design.logo = await prepareLogo(file);
        state.design.clientArtwork = false;
        state.design.logoView = "front";
        state.design.logoX = 0;
        state.design.logoY = 0;
        state.design.logoScale = 1;
        state.design.logoRotation = 0;
        state.rendererDesignDirty = true;
        syncPreview();
        window.VeloceApp.toast(t("studio.logoReady"));
      } catch (error) {
        window.VeloceApp.toast(
          error.message === "logo_too_large" ? t("studio.logoTooLarge") : t("studio.logoInvalid"),
        );
        logoInput.value = "";
      } finally {
        logoInput.disabled = false;
      }
    }

    async function applyClientArtwork(showToast) {
      const button = $("#apply-client-artwork");
      if (!button || button.disabled) return;
      button.disabled = true;
      try {
        const artwork = await prepareClientArtwork();
        if (disposed) return;
        state.design.logo = artwork;
        state.design.clientArtwork = true;
        state.design.logoView = "both";
        state.design.logoX = 0;
        state.design.logoY = 0;
        state.design.logoScale = 1;
        state.design.logoRotation = 0;
        state.design.text = "";
        state.design.number = "";
        state.designId = "";
        state.rotationY = showToast ? 0 : 26;
        state.rotationX = -3;
        state.zoom = 1.06;
        state.rendererDesignDirty = true;
        syncPreview();
        if (showToast) window.VeloceApp.toast(t("studio.artworkApplied"));
      } catch (error) {
        if (!disposed) {
          window.VeloceApp.toast(
            error.message === "logo_too_large" ? t("studio.logoTooLarge") : t("studio.logoInvalid"),
          );
        }
      } finally {
        if (!disposed) button.disabled = false;
      }
    }

    function onClearLogo() {
      state.design.logo = "";
      state.design.clientArtwork = false;
      logoInput.value = "";
      state.rendererDesignDirty = true;
      syncPreview();
    }

    function setAiStatus(message, stateName = "") {
      if (!aiStatus) return;
      aiStatus.textContent = message;
      aiStatus.dataset.state = stateName;
    }

    function withoutClientArtwork(design) {
      return Object.assign({}, design && typeof design === "object" ? design : {}, {
        logo: "",
        clientArtwork: false,
        logoView: "front",
        logoX: 0,
        logoY: 0,
        logoScale: 1,
        logoRotation: 0,
      });
    }

    function renderAiConcepts(concepts, simulated) {
      aiConceptResults = (Array.isArray(concepts) ? concepts : []).map((concept) => {
        if (!concept || typeof concept !== "object") return concept;
        return Object.assign({}, concept, { design: withoutClientArtwork(concept.design) });
      });
      if (!aiConcepts) return;
      if (!aiConceptResults.length) {
        aiConcepts.hidden = true;
        aiConcepts.innerHTML = "";
        return;
      }
      aiConcepts.hidden = false;
      aiConcepts.innerHTML = aiConceptResults
        .map(
          (concept, index) => `
            <article class="ai-concept">
              <div class="ai-concept-preview">${data.jerseySvg(concept.design, { view: "front", shadow: false })}</div>
              <div class="ai-concept-copy">
                <span>${esc(simulated ? t("studio.aiSimulatedTag") : t("studio.aiModelTag"))}</span>
                <strong>${esc(concept.name || t("studio.aiUntitled"))}</strong>
                <small>${esc(concept.rationale || "")}</small>
              </div>
              <button type="button" class="button button--line button--small" data-ai-concept="${index}">${esc(t("studio.aiApply"))}</button>
            </article>`,
        )
        .join("");
    }

    function localConcepts(prompt) {
      const count = 3;
      const normalizedPrompt = String(prompt || "").toLowerCase();
      const wantsWhite = /(纯白|全白|白色|雪白|白底|\bwhite\b|weiß|weiss)/i.test(normalizedPrompt);
      const wantsMinimal = /(不要.{0,6}(图案|花纹|纹理)|无图案|纯色|素色|简单|简约|极简|干净|清爽|花里胡哨|不要花哨|no pattern|patternless|plain|simple|minimal|clean|solid|understated|schlicht|einfach|kein muster)/i.test(
        normalizedPrompt,
      );
      const concepts = [];

      if (wantsWhite) {
        const whiteConcepts = [
          {
            name: t("studio.aiPureWhite"),
            base: "#f7f7f3",
            panel: "#ffffff",
            sleeve: "#f1f1ec",
            collar: "#ffffff",
            accent: "#e3e3dc",
          },
          {
            name: t("studio.aiCloudWhite"),
            base: "#eeeeea",
            panel: "#f9f9f6",
            sleeve: "#e9e9e4",
            collar: "#f6f6f2",
            accent: "#d8d8d1",
          },
          {
            name: t("studio.aiPearlGrey"),
            base: "#e2e2dc",
            panel: "#f4f4ef",
            sleeve: "#d8d8d2",
            collar: "#f8f8f4",
            accent: "#c9c9c2",
          },
        ];
        whiteConcepts.forEach((palette) => {
          concepts.push({
            name: palette.name,
            rationale: t("studio.aiWhiteFallbackBody"),
            design: {
              ...withoutClientArtwork(state.design),
              base: palette.base,
              panel: palette.panel,
              sleeve: palette.sleeve,
              collar: palette.collar,
              accent: palette.accent,
              pattern: "solid",
              text: "",
              number: "",
              textColor: "#222522",
            },
          });
        });
        return concepts;
      }

      const hash = [...(prompt || state.design.base)].reduce(
        (sum, char) => (sum * 31 + char.codePointAt(0)) >>> 0,
        7,
      );
      for (let index = 0; index < count; index += 1) {
        const palette = data.palettes[(hash + index * 2) % data.palettes.length];
        concepts.push({
          name: palette.name,
          rationale: wantsMinimal
            ? t("studio.aiMinimalFallbackBody")
            : prompt
              ? t("studio.aiFallbackBody")
              : t("studio.aiFallbackBodyEmpty"),
          design: {
            ...withoutClientArtwork(state.design),
            base: palette.base,
            panel: palette.panel,
            sleeve: palette.sleeve,
            collar: palette.collar,
            accent: palette.accent,
            pattern: wantsMinimal ? "solid" : palette.pattern,
            text: wantsMinimal ? "" : state.design.text,
            number: wantsMinimal ? "" : state.design.number,
            textColor: palette.textColor,
          },
        });
      }
      return concepts;
    }

    async function refreshAiHealth() {
      if (!window.VeloceAi) {
        setAiStatus(t("studio.aiOffline"), "offline");
        return;
      }
      setAiStatus(t("studio.aiChecking"), "checking");
      const result = await window.VeloceAi.health(true);
      if (result.ok && result.ai?.live) {
        setAiStatus(`${t("studio.aiReady")} · ${result.ai.provider} · ${result.references} refs`, "ready");
      } else if (result.ok && result.ai?.provider === "mock") {
        setAiStatus(`${t("studio.aiMock")} · ${result.references} refs`, "mock");
      } else {
        setAiStatus(t("studio.aiOffline"), "offline");
      }
    }

    async function onGenerate() {
      if (!generateButton || generateButton.disabled) return;
      const prompt = aiPrompt ? aiPrompt.value.trim() : "";
      generateButton.disabled = true;
      setAiStatus(t("studio.aiGenerating"), "working");
      let result = { ok: false, offline: true };
      if (window.VeloceAi) {
        result = await window.VeloceAi.generateConcepts({
          prompt,
          count: 3,
          productId: state.productId,
          size: sizeSelect.value,
          currentDesign: withoutClientArtwork(state.design),
          excludeClientArtwork: true,
        });
      }
      if (result.ok && result.job?.concepts?.length) {
        const simulated = Boolean(result.job.simulated);
        renderAiConcepts(result.job.concepts, simulated);
        setAiStatus(
          simulated ? `${t("studio.aiMock")} · ${t("studio.aiGenerated")}` : `${t("studio.aiReady")} · ${t("studio.aiGenerated")}`,
          simulated ? "mock" : "ready",
        );
        window.VeloceApp.toast(t("studio.aiReadyToast"));
      } else {
        const fallback = localConcepts(prompt);
        renderAiConcepts(fallback, true);
        setAiStatus(t("studio.aiOfflineFallback"), "offline");
        window.VeloceApp.toast(t("studio.aiFallbackToast"));
      }
      generateButton.disabled = false;
    }

    function onSave() {
      try {
        saveDesign();
      } catch (_error) {
        window.VeloceApp.toast(t("toast.storageFull"));
      }
    }

    function onAddCustom() {
      try {
        const saved = saveDesign();
        const size = $("#studio-size").value;
        const product = data.products.find((item) => item.id === state.productId) || data.products[0];
        store.addCartItem({
          type: "custom",
          productId: state.productId,
          designId: saved.id,
          name: `${product.name} — Custom`,
          price: 148,
          size,
          design: Object.assign({}, state.design),
          qty: 1,
        });
      } catch (_error) {
        window.VeloceApp.toast(t("toast.storageFull"));
        return;
      }
      window.VeloceApp.toast(t("studio.added"));
      window.VeloceApp.openCart();
    }

    function downloadSvg() {
      const rotation = normalizedRotation();
      const source = data.jerseySvg(state.design, {
        view: rotation >= 90 && rotation <= 270 ? "back" : "front",
        shadow: true,
      }).trim();
      const blob = new Blob([source], { type: "image/svg+xml;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `veloce-custom-${state.productId}.svg`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    }

    function openSheet() {
      const selectedProduct = data.products.find((item) => item.id === state.productId);
      const localizedProduct = selectedProduct
        ? data.localizeProduct(selectedProduct, window.VeloceI18n.getLanguage())
        : null;
      openProductionSheet(state.design, {
        title: t("studio.sheetTitle"),
        product: localizedProduct?.name || t("sheet.customJersey"),
        size: $("#studio-size").value,
        specs: t("studio.specs"),
        previewLabel: t("studio.clientPreview"),
        disclaimer: t("studio.disclaimer"),
      });
    }

    function stopIntro() {
      if (state.introFrame) {
        window.cancelAnimationFrame(state.introFrame);
        state.introFrame = 0;
      }
    }

    function stopAutoRotate() {
      if (state.autoRotateFrame) {
        window.cancelAnimationFrame(state.autoRotateFrame);
        state.autoRotateFrame = 0;
      }
      state.autoRotateLast = 0;
    }

    function startAutoRotate() {
      if (state.autoRotateFrame || !state.renderer || state.previewMode !== "3d") return;
      state.autoRotateLast = performance.now();
      const tick = (now) => {
        if (state.previewMode !== "3d") {
          state.autoRotateFrame = 0;
          return;
        }
        const elapsed = Math.min(80, Math.max(0, now - state.autoRotateLast));
        if (elapsed >= 34) {
          state.rotationY += elapsed * 0.006;
          state.autoRotateLast = now;
          syncPreview();
        }
        state.autoRotateFrame = window.requestAnimationFrame(tick);
      };
      state.autoRotateFrame = window.requestAnimationFrame(tick);
    }

    function playIntro() {
      if (
        !state.renderer ||
        state.introPlayed ||
        state.previewMode !== "3d" ||
        window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
      ) {
        startAutoRotate();
        return;
      }
      state.introPlayed = true;
      const startRotation = state.rotationY;
      const duration = 3600;
      let startedAt = 0;
      const tick = (now) => {
        if (!startedAt) startedAt = now;
        const progress = Math.min(1, (now - startedAt) / duration);
        state.rotationY = startRotation + Math.sin(progress * Math.PI) * 72;
        syncPreview();
        if (progress < 1) {
          state.introFrame = window.requestAnimationFrame(tick);
          return;
        }
        state.introFrame = 0;
        state.rotationY = startRotation;
        syncPreview();
        startAutoRotate();
      };
      state.introFrame = window.requestAnimationFrame(tick);
    }

    function stopInertia() {
      if (state.inertiaFrame) {
        window.cancelAnimationFrame(state.inertiaFrame);
        state.inertiaFrame = 0;
      }
      state.velocityX = 0;
      state.velocityY = 0;
    }

    function startInertia() {
      if (state.inertiaFrame || !state.renderer) return;
      if (Math.abs(state.velocityX) < 0.008 && Math.abs(state.velocityY) < 0.008) return;
      let previous = performance.now();
      const tick = (now) => {
        const elapsed = Math.min(34, Math.max(1, now - previous));
        previous = now;
        state.rotationY += state.velocityX * elapsed;
        state.rotationX = Math.max(
          -24,
          Math.min(24, state.rotationX + state.velocityY * elapsed),
        );
        const drag = Math.pow(0.925, elapsed / 16.67);
        state.velocityX *= drag;
        state.velocityY *= drag;
        syncPreview();
        if (Math.abs(state.velocityX) > 0.008 || Math.abs(state.velocityY) > 0.008) {
          state.inertiaFrame = window.requestAnimationFrame(tick);
        } else {
          state.inertiaFrame = 0;
          state.velocityX = 0;
          state.velocityY = 0;
        }
      };
      state.inertiaFrame = window.requestAnimationFrame(tick);
    }

    function onPointerDown(event) {
      if (!state.renderer || event.target.closest(".studio-float-tools")) return;
      stopIntro();
      stopAutoRotate();
      stopInertia();
      if (layoutDragMode) {
        const prefix = activeLayoutTarget === "logo" ? "logo" : "text";
        state.drag = {
          mode: "layout",
          prefix,
          startX: event.clientX,
          startY: event.clientY,
          originX: Number(state.design[`${prefix}X`]) || 0,
          originY: Number(state.design[`${prefix}Y`]) || 0,
        };
        canvas.setPointerCapture?.(event.pointerId);
        canvas.classList.add("is-dragging");
        event.preventDefault();
        return;
      }
      const now = performance.now();
      state.drag = {
        x: event.clientX,
        y: event.clientY,
        rotationY: state.rotationY,
        rotationX: state.rotationX,
        lastX: event.clientX,
        lastY: event.clientY,
        lastTime: now,
      };
      canvas.setPointerCapture?.(event.pointerId);
      canvas.classList.add("is-dragging");
    }

    function onPointerMove(event) {
      if (!state.drag) return;
      if (state.drag.mode === "layout") {
        const width = Math.max(180, canvas.clientWidth || 320);
        const height = Math.max(180, canvas.clientHeight || width);
        const prefix = state.drag.prefix;
        const nextX = state.drag.originX + ((event.clientX - state.drag.startX) / width) * 2;
        const nextY = state.drag.originY + ((event.clientY - state.drag.startY) / height) * 2;
        state.design[`${prefix}X`] = Math.max(-1, Math.min(1, nextX));
        state.design[`${prefix}Y`] = Math.max(-1, Math.min(1, nextY));
        state.rendererDesignDirty = true;
        event.preventDefault();
        syncPreview();
        return;
      }
      const deltaX = event.clientX - state.drag.x;
      const deltaY = event.clientY - state.drag.y;
      const now = performance.now();
      const elapsed = Math.max(6, now - state.drag.lastTime);
      const stepX = event.clientX - state.drag.lastX;
      const stepY = event.clientY - state.drag.lastY;
      const nextVelocityX = (stepX * 0.7) / elapsed;
      const nextVelocityY = (-stepY * 0.2) / elapsed;
      state.velocityX = state.velocityX * 0.35 + nextVelocityX * 0.65;
      state.velocityY = state.velocityY * 0.35 + nextVelocityY * 0.65;
      state.drag.lastX = event.clientX;
      state.drag.lastY = event.clientY;
      state.drag.lastTime = now;
      state.rotationY = state.drag.rotationY + deltaX * 0.7;
      state.rotationX = Math.max(-24, Math.min(24, state.drag.rotationX - deltaY * 0.2));
      syncPreview();
    }

    function onPointerUp(event) {
      const wasDragging = Boolean(state.drag);
      const wasLayoutDrag = state.drag?.mode === "layout";
      const recentlyMoving =
        state.drag && performance.now() - state.drag.lastTime < 90;
      state.drag = null;
      canvas.classList.remove("is-dragging");
      if (wasLayoutDrag) return;
      if (wasDragging && recentlyMoving && event.type !== "pointercancel") startInertia();
    }

    function onRange() {
      stopIntro();
      stopAutoRotate();
      stopInertia();
      updateRotation(Number(range.value));
    }

    root.addEventListener("click", onRootClick);
    previewModeButtons.forEach((button) => {
      button.addEventListener("click", () => {
        stopIntro();
        stopAutoRotate();
        state.previewMode = button.dataset.previewMode === "3d" ? "3d" : "photo";
        syncPreview();
      });
    });
    const editPreviewTargets = [
      "#studio-base-product",
      "#colorway-grid",
      "#panel-tabs",
      "#color-swatches",
      "#panel-color",
      "#pattern-grid",
      "#studio-text",
      "#studio-text-color",
      "#studio-number",
      "#studio-logo",
      "#apply-client-artwork",
      "#clear-logo",
      "[data-fit-option]",
      "[data-fabric-option]",
      "[data-studio-size]",
      "#ai-concepts",
      ".layout-editor",
    ].join(",");
    ["pointerdown", "input", "change", "click"].forEach((eventName) => {
      $(".studio-controls").addEventListener(
        eventName,
        (event) => {
          if (state.previewMode !== "photo" || !event.target.closest(editPreviewTargets)) return;
          state.previewMode = "3d";
          syncPreview();
        },
        { passive: eventName === "pointerdown" },
      );
    });
    baseSelect.addEventListener("change", onBaseChange);
    panelColor.addEventListener("input", onColorInput);
    textInput.addEventListener("input", onTextInput);
    textColor.addEventListener("input", onTextColorInput);
    numberInput.addEventListener("input", onNumberInput);
    logoInput.addEventListener("change", onLogoChange);
    $("#apply-client-artwork").addEventListener("click", () => applyClientArtwork(true));
    clearLogo.addEventListener("click", onClearLogo);
    $("#generate-concept").addEventListener("click", onGenerate);
    $("#save-design").addEventListener("click", onSave);
    loadDesignButton.addEventListener("click", loadSavedDesign);
    deleteDesignButton.addEventListener("click", deleteSavedDesign);
    $("#add-custom").addEventListener("click", onAddCustom);
    $("#export-svg").addEventListener("click", downloadSvg);
    $("#production-sheet").addEventListener("click", openSheet);
    canvas.addEventListener("pointerdown", onPointerDown, { passive: false });
    lookbook?.addEventListener("pointerdown", (event) => {
      if (state.previewMode !== "photo" || event.target.closest(".studio-float-tools")) return;
      onPointerDown(event);
    }, { passive: false });
    window.addEventListener("pointermove", onPointerMove, { passive: false });
    window.addEventListener("pointerup", onPointerUp);
    window.addEventListener("pointercancel", onPointerUp);
    range.addEventListener("input", onRange);
    sizeSelect.addEventListener("change", () => {
      state.rendererDesignDirty = true;
      syncPreview();
    });
    $("#team-add").addEventListener("click", addTeamPlayer);
    $("#team-import").addEventListener("click", importTeamRoster);
    teamRushInput.addEventListener("change", renderTeamBuilder);
    teamAddCartButton.addEventListener("click", addTeamToCart);
    [teamPlayerInput, teamNumberInput, teamQtyInput].forEach((input) => {
      input.addEventListener("keydown", (event) => {
        if (event.key === "Enter") {
          event.preventDefault();
          addTeamPlayer();
        }
      });
    });
    Object.entries(layoutInputs).forEach(([key, input]) => {
      input.addEventListener("input", () => setLayoutValue(key, input.value));
    });

    active = {
      snapshot() {
        return {
          productId: state.productId,
          design: JSON.parse(JSON.stringify(state.design)),
          designId: state.designId || "",
          activePanel: state.activePanel,
          activeLayoutTarget,
          rotationY: state.rotationY,
          rotationX: state.rotationX,
          zoom: state.zoom,
          size: sizeSelect.value,
          teamName: teamNameInput.value,
          teamRoster: teamRoster.map((entry) => Object.assign({}, entry)),
          teamRush: teamRushInput.checked,
          aiPrompt: aiPrompt.value,
        };
      },
      destroy() {
        disposed = true;
        stopIntro();
        stopAutoRotate();
        stopInertia();
        if (state.renderer) {
          state.renderer.destroy();
          state.renderer = null;
        }
        root.removeEventListener("click", onRootClick);
        destroyStudioNavigator();
        window.removeEventListener("pointermove", onPointerMove);
        window.removeEventListener("pointerup", onPointerUp);
        window.removeEventListener("pointercancel", onPointerUp);
      },
    };

    syncPreview();
    playIntro();
    renderTeamBuilder();
    renderSavedDesigns(state.designId || "");
    refreshAiHealth();
    destroyStudioNavigator = setupStudioNavigator(root);
  }

  function unmount() {
    if (active) {
      active.destroy();
      active = null;
    }
  }

  function exportDraft() {
    return active && typeof active.snapshot === "function" ? active.snapshot() : null;
  }

  function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function openProductionSheet(input, meta = {}) {
    const data = window.VeloceData;
    const entries = Array.isArray(input) ? input : [{ design: input, meta }];
    const firstMeta = entries[0]?.meta || meta;
    const title = meta.title || firstMeta.title || "Production request";
    const specs = meta.specs || firstMeta.specs || "Specification";
    const disclaimer = meta.disclaimer || firstMeta.disclaimer || "";
      const layoutSummary = (design, prefix, defaultView) => {
        const view = ["front", "back", "both"].includes(design[`${prefix}View`])
          ? design[`${prefix}View`]
          : defaultView;
        const viewLabel = view === "both" ? t("studio.layoutBoth") : view === "back" ? t("studio.back") : t("studio.front");
        const signed = (value) => `${Number(value) > 0 ? "+" : ""}${Math.round(Number(value) || 0)}`;
        const scale = Math.round((Number(design[`${prefix}Scale`]) || 1) * 100);
        const rotation = signed(design[`${prefix}Rotation`]);
        return `${viewLabel} · X ${signed((Number(design[`${prefix}X`]) || 0) * 100)} · Y ${signed((Number(design[`${prefix}Y`]) || 0) * 100)} · ${scale}% · ${rotation}°`;
      };
    const sheets = entries
      .map((entry) => {
        const design = entry.design || {};
        const itemMeta = entry.meta || {};
        const front = data.jerseySvg(design, { view: "front", shadow: true });
        const back = data.jerseySvg(design, { view: "back", shadow: true });
        const rows = [
          [t("sheet.product"), itemMeta.product || t("sheet.customJersey")],
          [t("sheet.size"), itemMeta.size || "M"],
          [
            t("studio.fitLabel"),
            t(
              design.fit === "relaxed"
                ? "studio.fitRelaxed"
                : design.fit === "club"
                  ? "studio.fitClub"
                  : "studio.fitRace",
            ),
          ],
          [
            t("studio.fabricLabel"),
            t(
              design.fabric === "matte_knit"
                ? "studio.fabricMatte"
                : design.fabric === "soft_rib"
                  ? "studio.fabricRib"
                  : "studio.fabricAero",
            ),
          ],
          [t("sheet.pattern"), design.pattern],
          [t("sheet.base"), design.base],
          [t("sheet.panel"), design.panel],
          [t("sheet.sleeves"), design.sleeve],
          [t("sheet.collar"), design.collar],
          [t("sheet.accent"), design.accent],
          [t("sheet.text"), design.text || "—"],
          [t("sheet.number"), design.number || "—"],
          [t("sheet.logo"), design.logo ? t("sheet.logoSupplied") : t("sheet.noLogo")],
          [t("sheet.logoLayout"), layoutSummary(design, "logo", design.clientArtwork && design.logo ? "both" : "front")],
          [t("sheet.textLayout"), layoutSummary(design, "text", "both")],
        ];
        return `
          <section class="sheet">
            <div class="kicker">VELOCE · CUSTOM PRODUCTION</div>
            <h1>${esc(title)}</h1>
            ${
              itemMeta.product
                ? `<p class="item-name">${esc(itemMeta.product)} · ${esc(itemMeta.size || "M")}</p>`
                : ""
            }
            <div class="grid">
              <div class="previews">${front}${back}</div>
              <div><div class="kicker">${esc(specs)}</div><table>${rows
                .map((row) => `<tr><td>${esc(row[0])}</td><td>${esc(row[1])}</td></tr>`)
                .join("")}</table></div>
            </div>
            <div class="note">${esc(disclaimer)}</div>
          </section>`;
      })
      .join("");
    const html = `<!doctype html>
      <html lang="${esc(window.VeloceI18n.getLanguage())}"><head><meta charset="utf-8"><title>${esc(title)}</title>
      <style>
        @page { size: A4; margin: 16mm; }
        * { box-sizing: border-box; }
        body { font-family: -apple-system, BlinkMacSystemFont, "Helvetica Neue", Arial, sans-serif; color:#111820; margin:0; padding:32px; }
        h1 { font-size:28px; margin:0 0 6px; letter-spacing:-.03em; }
        .item-name { margin:0; color:#5d6a76; font-size:14px; font-weight:700; }
        .kicker { color:#5d6a76; text-transform:uppercase; letter-spacing:.15em; font-size:11px; font-weight:700; }
        .grid { display:grid; grid-template-columns:1.3fr .7fr; gap:28px; margin-top:28px; }
        .previews { display:grid; grid-template-columns:1fr 1fr; gap:10px; background:#f3f1ec; border-radius:22px; padding:20px; }
        .previews svg { width:100%; height:auto; }
        table { width:100%; border-collapse:collapse; margin-top:18px; }
        td { padding:10px 8px; border-bottom:1px solid #dbe0e5; font-size:13px; }
        td:first-child { color:#65727e; width:44%; }
        td:last-child { font-weight:650; word-break:break-word; }
        .note { background:#d9ff43; padding:14px 16px; border-radius:10px; font-size:12px; margin-top:22px; }
        .sheet { break-after:page; }
        .sheet:last-child { break-after:auto; }
        @media print { body { padding:0; } button { display:none; } }
      </style></head><body>
      ${sheets}
      </body></html>`;
    const popup = window.open("", "_blank", "width=1080,height=900");
    if (popup) {
      popup.document.open();
      popup.document.write(html);
      popup.document.close();
      popup.focus();
      setTimeout(() => popup.print(), 500);
    } else {
      const blob = new Blob([html], { type: "text/html;charset=utf-8" });
      downloadBlob(blob, "veloce-production-sheet.html");
    }
  }

  function previewMarkup(design) {
    return window.VeloceData.jerseySvg(design, { view: "front", shadow: true });
  }

  window.VeloceStudio = {
    mount,
    unmount,
    exportDraft,
    previewMarkup,
    openProductionSheet,
  };
})();
