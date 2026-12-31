(function () {
  const MAX_LOGO_SOURCE = 4 * 1024 * 1024;
  const MAX_LOGO_DATA_URL = 420 * 1024;
  const MAX_ASSETS = 6;
  const ALLOWED_IMAGE_TYPES = ["image/png", "image/jpeg", "image/webp", "image/svg+xml"];

  const MODELS = [
    {
      id: "M26005",
      sleeve: "short",
      name: { en: "Puff-sleeve base", zh: "泡泡袖基础结构", de: "Puffärmel-Basis" },
      preset: { en: "Short sleeve", zh: "短袖", de: "Kurzarm" },
      note: {
        en: "Milk-silk body · puff sleeves and side-waist bubble mesh",
        zh: "牛奶丝主身 · 泡泡袖与侧腰泡泡网布",
        de: "Milk-Silk-Körper · Puffärmel und seitliches Bubble-Mesh",
      },
      fabric: "aero_mesh",
    },
    {
      id: "M26007",
      sleeve: "long",
      name: { en: "Long sleeve base", zh: "长袖基础结构", de: "Langarm-Basis" },
      preset: { en: "Long sleeve", zh: "长袖", de: "Langarm" },
      note: {
        en: "Milk-silk body and sleeves · mesh side panels",
        zh: "牛奶丝主身与袖子 · 泡泡网侧片",
        de: "Milk-Silk-Körper und Ärmel · Mesh-Seitenteile",
      },
      fabric: "matte_knit",
    },
    {
      id: "M52002",
      sleeve: "long",
      name: { en: "Long sleeve mesh", zh: "长袖网眼结构", de: "Langarm-Mesh" },
      preset: { en: "Mesh", zh: "网眼", de: "Mesh" },
      note: {
        en: "Milk-silk body · mesh sleeves and side panels",
        zh: "牛奶丝主身 · 泡泡网袖与侧片",
        de: "Milk-Silk-Körper · Mesh-Ärmel und Seitenteile",
      },
      fabric: "aero_mesh",
    },
    {
      id: "M26008",
      sleeve: "long",
      name: { en: "Thermal long sleeve", zh: "长袖暖绒结构", de: "Thermo-Langarm" },
      preset: { en: "Thermal", zh: "暖绒", de: "Thermo" },
      note: {
        en: "Milk-silk shell · brushed thermal lining",
        zh: "牛奶丝外层 · 暖绒内里",
        de: "Milk-Silk-Außenstoff · angerautes Thermo-Futter",
      },
      fabric: "soft_rib",
    },
    {
      id: "M26009",
      sleeve: "long",
      name: { en: "Seamless side long sleeve", zh: "长袖一体侧片结构", de: "Langarm mit durchgehendem Seitenteil" },
      preset: { en: "Seamless side", zh: "一体侧片", de: "Durchgehend" },
      note: {
        en: "Milk-silk body and sleeves · integrated side panels",
        zh: "牛奶丝主身与袖子 · 侧片与主身一体",
        de: "Milk-Silk-Körper und Ärmel · integrierte Seitenteile",
      },
      fabric: "matte_knit",
    },
  ];

  const SIZES = ["XS", "S", "M", "L", "XL", "2XL", "3XL", "4XL", "5XL", "6XL"];
  // Reference garment measurements shown with the live 3D model. These are
  // intentionally marked as provisional until the factory confirms its final
  // pre-production size chart.
  const SIZE_SPECS = {
    XS: { chest: 88, bodyLength: 50, shortSleeve: 22, longSleeve: 72 },
    S: { chest: 92, bodyLength: 52, shortSleeve: 23, longSleeve: 74 },
    M: { chest: 96, bodyLength: 54, shortSleeve: 24, longSleeve: 76 },
    L: { chest: 100, bodyLength: 56, shortSleeve: 25, longSleeve: 77 },
    XL: { chest: 104, bodyLength: 58, shortSleeve: 26, longSleeve: 78 },
    "2XL": { chest: 110, bodyLength: 60, shortSleeve: 27, longSleeve: 80 },
    "3XL": { chest: 116, bodyLength: 62, shortSleeve: 28, longSleeve: 81 },
    "4XL": { chest: 122, bodyLength: 64, shortSleeve: 29, longSleeve: 83 },
    "5XL": { chest: 128, bodyLength: 66, shortSleeve: 30, longSleeve: 84 },
    "6XL": { chest: 134, bodyLength: 68, shortSleeve: 31, longSleeve: 86 },
  };
  const ZONES = ["base", "panel", "sleeve", "collar", "accent"];
  const SWATCHES = {
    base: ["#ffffff", "#f4f2eb", "#d9d7cf", "#bab8b1", "#111713", "#26332b", "#1b2a4b", "#6d1723", "#cdd8c4", "#d6b45d"],
    panel: ["#ffffff", "#f4f2eb", "#e6e5de", "#c8c6bf", "#111713", "#34443a", "#22315b", "#861e2d", "#b7c8ad", "#e7ca7d"],
    sleeve: ["#ffffff", "#f4f2eb", "#e6e5de", "#c8c6bf", "#111713", "#26332b", "#1b2a4b", "#6d1723", "#cdd8c4", "#d6b45d"],
    collar: ["#ffffff", "#f4f2eb", "#d9d7cf", "#bab8b1", "#111713", "#26332b", "#1b2a4b", "#6d1723", "#cdd8c4", "#d6b45d"],
    accent: ["#111713", "#ffffff", "#f1efe8", "#b9b8b1", "#68736a", "#c8a64d", "#a63a31", "#335f7b", "#92a267", "#e2d6c3"],
  };
  const PALETTES = [
    { id: "blank", l: { en: "Blank white", zh: "空白白", de: "Leerweiß" }, c: ["#ffffff", "#f6f5f0", "#ffffff", "#ffffff", "#161b17"] },
    { id: "ink", l: { en: "Ink", zh: "墨黑", de: "Tinte" }, c: ["#111713", "#202620", "#111713", "#202620", "#d8ff45"] },
    { id: "signal", l: { en: "Signal", zh: "信号绿", de: "Signal" }, c: ["#eff2e7", "#d8ff45", "#eff2e7", "#d8ff45", "#141914"] },
    { id: "sand", l: { en: "Sand", zh: "暖沙", de: "Sand" }, c: ["#dfd0b8", "#f1e7d7", "#cbbda7", "#efe5d4", "#443a2c"] },
    { id: "navy", l: { en: "Deep navy", zh: "深海蓝", de: "Marine" }, c: ["#17233a", "#253654", "#17233a", "#2c3c58", "#e4e6db"] },
    { id: "wine", l: { en: "Oxblood", zh: "酒红", de: "Weinrot" }, c: ["#631a22", "#7d2831", "#631a22", "#7d2831", "#eadbd2"] },
  ];

  const COPY = {
    en: {
      kicker: "CUSTOM SYSTEM / 01",
      titlePrefix: "Customize your",
      shortTitle: "short sleeve.",
      longTitle: "long sleeve.",
      intro: "No preset products. Choose a construction base, add your artwork, place it on the flat pattern and check the result in 3D.",
      library: "Asset library",
      upload: "Upload artwork",
      uploadHint: "Drop PNG, JPG, WebP or SVG here. Processing stays in your browser.",
      uploadNote: "Your artwork is not uploaded to a server.",
      sample: "EMA sample",
      emptyLibrary: "Your uploaded artwork will appear here.",
      workbench: "Pattern editor",
      structure: "Construction base",
      presets: "Base patterns / 05",
      presetHint: "Choose a base, then customise colour and artwork.",
      size: "Size",
      sizeSpec: "Reference garment fit",
      sizeSpecNote: "Final measurements confirmed with the factory pre-production sample",
      chest: "Chest",
      bodyLength: "Body length",
      sleeveLength: "Sleeve length",
      front: "Front",
      back: "Back",
      dragHint: "Drag artwork directly on the pattern",
      noArtwork: "Upload or choose an artwork to place it here",
      colors: "Colour zones",
      palette: "Quick palettes",
      preview: "Live 3D",
      previewHint: "Drag the 3D garment to inspect every angle.",
      frontView: "Front",
      angleView: "3/4",
      backView: "Back",
      resetView: "Reset",
      placement: "Artwork placement",
      placementView: "Show on",
      both: "Front & back",
      width: "Width",
      height: "Height",
      horizontal: "X",
      vertical: "Y",
      rotation: "Rotation",
      resetPlacement: "Reset placement",
      removeArtwork: "Remove artwork",
      details: "Optional personalisation",
      text: "Chest / back text",
      number: "Back number",
      textColour: "Text colour",
      ai: "AI colour assistant",
      aiHint: "Generates colour directions only. Uploaded artwork is excluded from the request.",
      aiPrompt: "Describe the colour direction",
      aiPromptPlaceholder: "Example: clean white with a very small lime accent",
      aiGenerate: "Generate directions",
      aiEmpty: "AI service status will appear here.",
      saved: "Saved designs",
      noSaved: "No saved designs yet.",
      load: "Load",
      delete: "Delete",
      save: "Save design",
      export: "Production sheet",
      submit: "Submit custom request",
      submitShort: "Quote after construction and artwork review.",
      requestTitle: "Custom request",
      requestIntro: "Send this design to EMA. We will confirm construction, fabric, size breakdown and production quote.",
      name: "Name",
      email: "Email",
      quantity: "Estimated quantity",
      note: "Project notes",
      cancel: "Cancel",
      send: "Send request",
      requestDone: "Request saved",
      requestDoneBody: "Your design and contact details have been saved in this browser. EMA can now review the specification.",
      close: "Close",
      savedToast: "Design saved in this browser.",
      loadedToast: "Saved design loaded.",
      deletedToast: "Saved design deleted.",
      artworkReady: "Artwork prepared and added.",
      artworkInvalid: "This file could not be processed. Use PNG, JPG, WebP or SVG.",
      artworkLarge: "This file is too large. Use SVG or a smaller image.",
      building: "Preparing artwork locally…",
      requestSaved: "Custom request saved. EMA will confirm the quote after review.",
      noDesign: "Add artwork, text or a colour direction before submitting.",
      previewFallback: "3D is unavailable in this browser. The flat pattern remains fully editable.",
      localAI: "Local colour preview · not a live AI model",
      aiReady: "AI model connected",
      aiOffline: "Local preview mode · live AI model not configured",
      aiWorking: "Generating colour directions…",
      aiApply: "Apply colours",
      modelNote: "Base fabric & construction",
      canvasAria: "Interactive 3D custom cycling jersey. Drag to rotate.",
    },
    zh: {
      kicker: "定制系统 / 01",
      titlePrefix: "定制您的",
      shortTitle: "短袖。",
      longTitle: "长袖。",
      intro: "不选现成款换颜色。先定服装结构，再上传品牌素材，在平面裁片上定位，并同步检查 3D 上身效果。",
      library: "我的素材",
      upload: "上传素材",
      uploadHint: "拖入 PNG、JPG、WebP 或 SVG，图片只在浏览器本地处理。",
      uploadNote: "素材不会上传到服务器。",
      sample: "EMA 示例",
      emptyLibrary: "上传的 Logo 和设计图会显示在这里。",
      workbench: "裁片编辑器",
      structure: "服装结构",
      presets: "基础版型预设 / 05",
      presetHint: "先选基础结构，再调整配色与图稿。",
      size: "尺码",
      sizeSpec: "参考成衣尺寸",
      sizeSpecNote: "最终尺寸以工厂产前样确认",
      chest: "胸围",
      bodyLength: "衣长",
      sleeveLength: "袖长",
      front: "正面",
      back: "背面",
      dragHint: "直接在裁片上拖动素材",
      noArtwork: "上传或选择素材后，可在这里拖动定位",
      colors: "颜色分区",
      palette: "快捷配色",
      preview: "实时 3D",
      previewHint: "拖动骑行服，检查各个角度。",
      frontView: "正面",
      angleView: "3/4",
      backView: "背面",
      resetView: "复位",
      placement: "素材位置",
      placementView: "显示位置",
      both: "正背两面",
      width: "宽",
      height: "高",
      horizontal: "横向 X",
      vertical: "纵向 Y",
      rotation: "旋转",
      resetPlacement: "恢复位置",
      removeArtwork: "移除素材",
      details: "可选个性化",
      text: "胸前 / 背后文字",
      number: "背号",
      textColour: "文字颜色",
      ai: "AI 配色助手",
      aiHint: "仅生成配色方向，客户上传的图案不会进入 AI 请求。",
      aiPrompt: "描述想要的配色方向",
      aiPromptPlaceholder: "例如：纯白为主，只保留很小的荧光绿点缀",
      aiGenerate: "生成配色方向",
      aiEmpty: "这里会显示 AI 服务状态。",
      saved: "已保存设计",
      noSaved: "还没有保存的设计",
      load: "载入",
      delete: "删除",
      save: "保存设计",
      export: "生产需求单",
      submit: "提交定制需求",
      submitShort: "结构与图稿确认后报价。",
      requestTitle: "提交定制需求",
      requestIntro: "将当前设计发给 EMA，我们会确认结构、面料、尺码配比与生产报价。",
      name: "称呼",
      email: "邮箱",
      quantity: "预计数量",
      note: "项目说明",
      cancel: "取消",
      send: "发送需求",
      requestDone: "需求已保存",
      requestDoneBody: "当前设计与联系方式已保存在此浏览器中，EMA 可据此审核规格。",
      close: "关闭",
      savedToast: "设计已保存在此浏览器中。",
      loadedToast: "已载入保存的设计。",
      deletedToast: "已删除保存的设计。",
      artworkReady: "素材已处理并加入设计。",
      artworkInvalid: "无法读取该文件，请使用 PNG、JPG、WebP 或 SVG。",
      artworkLarge: "文件过大，请改用 SVG 或更小的图片。",
      building: "正在本地处理素材…",
      requestSaved: "定制需求已保存，EMA 审核后会确认报价。",
      noDesign: "请先添加素材、文字或配色，再提交需求。",
      previewFallback: "当前浏览器无法启动 3D，平面裁片仍可完整编辑。",
      localAI: "本地配色预览 · 非真实 AI 模型",
      aiReady: "AI 模型已连接",
      aiOffline: "本地预览模式 · 尚未配置真实 AI 模型",
      aiWorking: "正在生成配色方向…",
      aiApply: "应用配色",
      modelNote: "基础面料与结构",
      canvasAria: "可交互的 3D 定制骑行服，拖动可旋转。",
    },
    de: {
      kicker: "CUSTOM SYSTEM / 01",
      titlePrefix: "Gestalte dein",
      shortTitle: "Kurzarmtrikot.",
      longTitle: "Langarmtrikot.",
      intro: "Keine festen Produkte: Konstruktion wählen, Artwork hinzufügen, auf dem Schnitt platzieren und in 3D prüfen.",
      library: "Medienbibliothek",
      upload: "Artwork hochladen",
      uploadHint: "PNG, JPG, WebP oder SVG hier ablegen. Die Verarbeitung bleibt im Browser.",
      uploadNote: "Dein Artwork wird nicht auf einen Server geladen.",
      sample: "EMA Beispiel",
      emptyLibrary: "Hochgeladene Artworks erscheinen hier.",
      workbench: "Schnitt-Editor",
      structure: "Konstruktionsbasis",
      presets: "Basis-Schnitte / 05",
      presetHint: "Basis wählen, dann Farbe und Artwork anpassen.",
      size: "Größe",
      sizeSpec: "Referenz-Konfektionsmaße",
      sizeSpecNote: "Finale Maße werden mit dem Produktionsmuster bestätigt",
      chest: "Brustumfang",
      bodyLength: "Rumpflänge",
      sleeveLength: "Ärmellänge",
      front: "Vorne",
      back: "Hinten",
      dragHint: "Artwork direkt auf dem Schnitt verschieben",
      noArtwork: "Artwork hochladen oder auswählen",
      colors: "Farbzonen",
      palette: "Schnellpaletten",
      preview: "Live 3D",
      previewHint: "Trikot ziehen, um alle Ansichten zu prüfen.",
      frontView: "Vorne",
      angleView: "3/4",
      backView: "Hinten",
      resetView: "Reset",
      placement: "Artwork-Position",
      placementView: "Sichtbar auf",
      both: "Vorne & hinten",
      width: "Breite",
      height: "Höhe",
      horizontal: "X",
      vertical: "Y",
      rotation: "Drehung",
      resetPlacement: "Position zurücksetzen",
      removeArtwork: "Artwork entfernen",
      details: "Optionale Individualisierung",
      text: "Text vorne / hinten",
      number: "Rückennummer",
      textColour: "Textfarbe",
      ai: "KI-Farbassistent",
      aiHint: "Erzeugt nur Farbrichtungen. Hochgeladenes Artwork wird nicht an die Anfrage angehängt.",
      aiPrompt: "Gewünschte Farbrichtung beschreiben",
      aiPromptPlaceholder: "Zum Beispiel: sauberes Weiß mit kleinem Limettakzent",
      aiGenerate: "Farbrichtungen erzeugen",
      aiEmpty: "Der KI-Status erscheint hier.",
      saved: "Gespeicherte Designs",
      noSaved: "Noch keine gespeicherten Designs",
      load: "Laden",
      delete: "Löschen",
      save: "Design speichern",
      export: "Produktionsblatt",
      submit: "Custom-Anfrage senden",
      submitShort: "Angebot nach Prüfung von Konstruktion und Artwork.",
      requestTitle: "Custom-Anfrage",
      requestIntro: "Sende dieses Design an EMA. Wir bestätigen Konstruktion, Stoff, Größen und Produktionspreis.",
      name: "Name",
      email: "E-Mail",
      quantity: "Geschätzte Menge",
      note: "Projektnotizen",
      cancel: "Abbrechen",
      send: "Anfrage senden",
      requestDone: "Anfrage gespeichert",
      requestDoneBody: "Design und Kontaktdaten wurden in diesem Browser gespeichert.",
      close: "Schließen",
      savedToast: "Design in diesem Browser gespeichert.",
      loadedToast: "Gespeichertes Design geladen.",
      deletedToast: "Gespeichertes Design gelöscht.",
      artworkReady: "Artwork vorbereitet und hinzugefügt.",
      artworkInvalid: "Die Datei konnte nicht verarbeitet werden.",
      artworkLarge: "Die Datei ist zu groß. Bitte SVG oder ein kleineres Bild verwenden.",
      building: "Artwork wird lokal vorbereitet…",
      requestSaved: "Custom-Anfrage gespeichert. EMA prüft die Angaben.",
      noDesign: "Bitte zuerst Artwork, Text oder Farben hinzufügen.",
      previewFallback: "3D ist in diesem Browser nicht verfügbar. Der Schnitt bleibt editierbar.",
      localAI: "Lokale Farbvorschau · kein live KI-Modell",
      aiReady: "KI-Modell verbunden",
      aiOffline: "Lokaler Vorschaumodus · kein live KI-Modell konfiguriert",
      aiWorking: "Farbrichtungen werden erzeugt…",
      aiApply: "Farben anwenden",
      modelNote: "Basisstoff & Konstruktion",
      canvasAria: "Interaktives 3D-Trikot. Zum Drehen ziehen.",
    },
  };

  const state = {
    modelId: "M26005",
    size: "M",
    view: "front",
    activeZone: "base",
    design: null,
    assets: [],
    activeAssetId: "",
    rotationY: 24,
    rotationX: -3,
    zoom: 1.06,
    renderer: null,
    rendererDirty: true,
    disposed: false,
    drag3D: null,
    dragArtwork: null,
    autoFrame: 0,
    autoLast: 0,
    savedId: "",
    aiResults: [],
  };

  let rootEl = null;
  let cleanupFns = [];

  function language() {
    return window.VeloceI18n?.getLanguage?.() || "en";
  }

  function tr(key) {
    const lang = language();
    return COPY[lang]?.[key] || COPY.en[key] || key;
  }

  function localized(value) {
    if (!value) return "";
    const lang = language();
    return value[lang] || value.en || value.zh || "";
  }

  function esc(value) {
    return window.VeloceData.escapeXml(String(value ?? ""));
  }

  function clamp(value, min, max) {
    return Math.min(max, Math.max(min, Number(value)));
  }

  function defaultDesign() {
    return {
      base: "#ffffff",
      panel: "#f4f4ef",
      sleeve: "#ffffff",
      collar: "#ffffff",
      accent: "#141a16",
      pattern: "solid",
      text: "",
      textColor: "#141a16",
      number: "",
      logo: "",
      clientArtwork: false,
      logoView: "front",
      logoX: 0,
      logoY: 0,
      logoScaleX: 1,
      logoScaleY: 1,
      logoRotation: 0,
      textView: "front",
      textX: 0,
      textY: 0.25,
      textScale: 1,
      textRotation: 0,
      fit: "race",
      fabric: "aero_mesh",
      sleeveLength: "short",
      modelId: "M26005",
    };
  }

  function currentModel() {
    return MODELS.find((entry) => entry.id === state.modelId) || MODELS[0];
  }

  function studioTitleParts() {
    const long = currentModel().sleeve === "long";
    return {
      prefix: tr("titlePrefix"),
      sleeve: tr(long ? "longTitle" : "shortTitle"),
    };
  }

  function currentMeasurements(size = state.size, model = currentModel()) {
    const spec = SIZE_SPECS[size] || SIZE_SPECS.M;
    return {
      size: SIZE_SPECS[size] ? size : "M",
      chest: spec.chest,
      bodyLength: spec.bodyLength,
      sleeveLength: model.sleeve === "long" ? spec.longSleeve : spec.shortSleeve,
      sleeveType: model.sleeve,
    };
  }

  function sizeSpecMarkup() {
    const measurements = currentMeasurements();
    return `
      <div class="ema-size-spec" id="ema-size-spec" aria-live="polite">
        <div class="ema-size-spec-head">
          <span><b id="ema-size-spec-size">${esc(measurements.size)}</b>${esc(tr("sizeSpec"))}</span>
          <small>${esc(tr("sizeSpecNote"))}</small>
        </div>
        <dl>
          <div><dt>${esc(tr("chest"))}</dt><dd data-size-spec="chest">${measurements.chest} cm</dd></div>
          <div><dt>${esc(tr("bodyLength"))}</dt><dd data-size-spec="bodyLength">${measurements.bodyLength} cm</dd></div>
          <div><dt>${esc(tr("sleeveLength"))}</dt><dd data-size-spec="sleeveLength">${measurements.sleeveLength} cm</dd></div>
        </dl>
      </div>`;
  }

  function applyDraft(draft) {
    if (!draft || typeof draft !== "object") return;
    const design = draft.design && typeof draft.design === "object" ? draft.design : draft;
    const candidateModel = MODELS.find(
      (entry) => entry.id === (draft.modelId || design.modelId || draft.productId),
    );
    if (candidateModel) state.modelId = candidateModel.id;
    if (SIZES.includes(draft.size)) state.size = draft.size;
    if (["front", "back"].includes(draft.view)) state.view = draft.view;
    if (["front", "back"].includes(design.view)) state.view = design.view;
    ZONES.forEach((key) => {
      if (typeof design[key] === "string" && /^#[0-9a-f]{6}$/i.test(design[key])) {
        state.design[key] = design[key];
      }
    });
    if (typeof design.text === "string") state.design.text = design.text.slice(0, 18);
    if (typeof design.number === "string") state.design.number = design.number.slice(0, 3);
    if (typeof design.textColor === "string" && /^#[0-9a-f]{6}$/i.test(design.textColor)) {
      state.design.textColor = design.textColor;
    }
    if (typeof design.logo === "string" && (!design.logo || /^(assets\/images\/|data:image\/)/i.test(design.logo))) {
      state.design.logo = design.logo;
    }
    if (["front", "back", "both"].includes(design.logoView)) state.design.logoView = design.logoView;
    ["logoX", "logoY", "textX", "textY"].forEach((key) => {
      if (Number.isFinite(Number(design[key]))) state.design[key] = clamp(design[key], -1, 1);
    });
    ["logoScaleX", "logoScaleY", "logoScale", "textScale"].forEach((key) => {
      if (Number.isFinite(Number(design[key]))) state.design[key] = clamp(design[key], 0.35, 1.8);
    });
    state.design.logoScaleX = state.design.logoScaleX || state.design.logoScale || 1;
    state.design.logoScaleY = state.design.logoScaleY || state.design.logoScale || 1;
    if (Number.isFinite(Number(design.logoRotation))) state.design.logoRotation = clamp(design.logoRotation, -180, 180);
    if (Number.isFinite(Number(design.textRotation))) state.design.textRotation = clamp(design.textRotation, -45, 45);
    if (typeof design.id === "string") state.savedId = design.id;
    if (draft.size && SIZES.includes(draft.size)) state.size = draft.size;
    if (state.design.logo) {
      state.assets = [{ id: "restored", name: tr("sample"), src: state.design.logo, builtin: false }];
      state.activeAssetId = "restored";
    }
  }

  function modelOptions() {
    return MODELS.map(
      (model) =>
        `<option value="${model.id}"${model.id === state.modelId ? " selected" : ""}>${esc(localized(model.name))} · ${model.id}</option>`,
    ).join("");
  }

  function modelPresetButtons() {
    return MODELS.map((model, index) => {
      const image = model.sleeve === "short" ? "assets/images/ema/m26005-front.webp" : "assets/images/ema/m26007-front.webp";
      return `
        <button type="button" class="ema-preset-card${model.id === state.modelId ? " is-active" : ""}" data-model-preset="${model.id}" aria-pressed="${model.id === state.modelId}">
          <span class="ema-preset-thumb"><img src="${image}" alt="" loading="lazy" decoding="async" /></span>
          <span class="ema-preset-copy"><strong>${esc(localized(model.preset))}</strong><small>0${index + 1} / ${model.id}</small></span>
        </button>`;
    }).join("");
  }

  function sizeButtons() {
    return SIZES.map(
      (size) =>
        `<button type="button" data-size="${size}" class="${size === state.size ? "is-active" : ""}" aria-pressed="${size === state.size}">${size}</button>`,
    ).join("");
  }

  function zoneButtons() {
    const labels = {
      base: { en: "Body", zh: "主身", de: "Körper" },
      panel: { en: "Front panel", zh: "前片", de: "Frontteil" },
      sleeve: { en: "Sleeves", zh: "袖子", de: "Ärmel" },
      collar: { en: "Collar", zh: "领口", de: "Kragen" },
      accent: { en: "Line", zh: "线条", de: "Linie" },
    };
    return ZONES.map(
      (zone) =>
        `<button type="button" data-zone="${zone}" class="${zone === state.activeZone ? "is-active" : ""}" style="--zone:${state.design[zone]}"><i></i>${esc(localized(labels[zone]))}</button>`,
    ).join("");
  }

  function swatchButtons() {
    const active = String(state.design[state.activeZone]).toLowerCase();
    const colors = SWATCHES[state.activeZone] || SWATCHES.base;
    return colors
      .map(
        (color) =>
          `<button type="button" data-color="${color}" class="ema-swatch ${active === color.toLowerCase() ? "is-active" : ""}" style="--swatch:${color}" aria-label="${color}"></button>`,
      )
      .join("");
  }

  function paletteButtons() {
    return PALETTES.map(
      (palette) => `
        <button type="button" class="ema-palette" data-palette="${palette.id}" aria-label="${esc(localized(palette.l))}">
          <span>${palette.c.slice(0, 4).map((color) => `<i style="--c:${color}"></i>`).join("")}</span>
          <b>${esc(localized(palette.l))}</b>
        </button>`,
    ).join("");
  }

  function assetCards() {
    if (!state.assets.length) {
      return `<p class="ema-assets-empty">${esc(tr("emptyLibrary"))}</p>`;
    }
    return state.assets
      .map(
        (asset) => `
          <article class="ema-asset-card ${asset.id === state.activeAssetId ? "is-active" : ""}" data-asset="${esc(asset.id)}">
            <button type="button" class="ema-asset-select" data-select-asset="${esc(asset.id)}" aria-label="${esc(asset.name)}">
              <span class="ema-asset-image"><img src="${esc(asset.src)}" alt="" /></span>
              <span class="ema-asset-copy"><strong>${esc(asset.name)}</strong><small>${asset.builtin ? "EMA" : "PNG / SVG"}</small></span>
            </button>
            ${asset.builtin ? "" : `<button type="button" class="ema-asset-remove" data-remove-asset="${esc(asset.id)}" aria-label="Remove">×</button>`}
          </article>`,
      )
      .join("");
  }

  function studioMarkup() {
    const heroTitle = studioTitleParts();
    return `
      <section class="ema-studio page-shell">
        <header class="ema-studio-hero">
          <div class="ema-studio-hero-copy">
            <p class="ema-studio-kicker"><span>EMA</span>${esc(tr("kicker").replace("EMA CUSTOM SYSTEM", ""))}</p>
            <h1><span id="ema-studio-title-prefix">${esc(heroTitle.prefix)}</span><span id="ema-studio-title-sleeve">${esc(heroTitle.sleeve)}</span></h1>
            <p>${esc(tr("intro"))}</p>
          </div>
          <div class="ema-studio-proof">
            <div><strong>XS–6XL</strong><span>${esc(tr("size"))}</span></div>
            <div><strong>2D → 3D</strong><span>${language() === "zh" ? "实时联动" : language() === "de" ? "Live synchron" : "Live sync"}</span></div>
            <div><strong>LOCAL</strong><span>${language() === "zh" ? "素材本地处理" : language() === "de" ? "Lokale Verarbeitung" : "Asset privacy"}</span></div>
          </div>
        </header>

        <nav class="ema-studio-jumps" aria-label="${esc(language() === "zh" ? "定制步骤" : language() === "de" ? "Anpassungsschritte" : "Customization steps")}">
          <button type="button" data-studio-jump="ema-studio-library"><span>01</span><b>${esc(tr("library"))}</b><i>${language() === "zh" ? "上传素材" : language() === "de" ? "Artwork" : "Artwork"}</i></button>
          <button type="button" data-studio-jump="ema-studio-workbench"><span>02</span><b>${esc(tr("workbench"))}</b><i>${language() === "zh" ? "结构与配色" : language() === "de" ? "Struktur & Farbe" : "Structure & colour"}</i></button>
          <button type="button" data-studio-jump="ema-studio-preview"><span>03</span><b>${esc(tr("preview"))}</b><i>${language() === "zh" ? "实时 3D 检查" : language() === "de" ? "Live-3D" : "Live 3D"}</i></button>
        </nav>

        <div class="ema-studio-shell">
          <aside class="ema-studio-card ema-library" id="ema-studio-library" aria-label="${esc(tr("library"))}">
            <div class="ema-card-heading">
              <div><span>01</span><h2>${esc(tr("library"))}</h2></div>
              <button type="button" class="ema-upload-button" id="ema-upload-trigger">+ ${esc(tr("upload"))}</button>
            </div>
            <input id="ema-logo-input" type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" hidden />
            <button type="button" class="ema-upload-zone" id="ema-upload-zone">
              <span class="ema-upload-icon" aria-hidden="true">↥</span>
              <strong>${esc(tr("uploadHint"))}</strong>
              <small>${esc(tr("uploadNote"))}</small>
            </button>
            <div class="ema-asset-list" id="ema-asset-list">${assetCards()}</div>

            <div class="ema-library-footer">
              <div class="ema-library-title"><span>${esc(tr("saved"))}</span><button type="button" id="ema-save-design">${esc(tr("save"))}</button></div>
              <select id="ema-saved-select" aria-label="${esc(tr("saved"))}"></select>
              <div class="ema-saved-actions">
                <button type="button" id="ema-load-design">${esc(tr("load"))}</button>
                <button type="button" id="ema-delete-design">${esc(tr("delete"))}</button>
              </div>
            </div>
          </aside>

          <section class="ema-studio-card ema-workbench" id="ema-studio-workbench" aria-label="${esc(tr("workbench"))}">
            <div class="ema-card-heading ema-workbench-heading">
              <div><span>02</span><h2>${esc(tr("workbench"))}</h2></div>
              <span class="ema-construction-code">${esc(currentModel().id)}</span>
            </div>

            <div class="ema-model-row ema-model-row--presets">
              <div class="ema-model-preset-head">
                <div class="ema-model-preset-title"><span>${esc(tr("presets"))}</span><small>${esc(tr("presetHint"))}</small></div>
                <label class="ema-field ema-model-field">
                  <span>${esc(tr("structure"))}</span>
                  <select id="ema-model-select">${modelOptions()}</select>
                </label>
              </div>
              <div class="ema-model-presets" role="group" aria-label="${esc(tr("structure"))}">${modelPresetButtons()}</div>
              <div class="ema-model-note">
                <span>${esc(tr("modelNote"))}</span>
                <strong>${esc(localized(currentModel().note))}</strong>
              </div>
            </div>

            <div class="ema-size-row">
              <span>${esc(tr("size"))}</span>
              <div class="ema-size-chips">${sizeButtons()}</div>
            </div>
            ${sizeSpecMarkup()}

            <div class="ema-pattern-toolbar">
              <div class="ema-view-tabs" role="group" aria-label="View">
                <button type="button" data-flat-view="front" class="${state.view === "front" ? "is-active" : ""}">${esc(tr("front"))}</button>
                <button type="button" data-flat-view="back" class="${state.view === "back" ? "is-active" : ""}">${esc(tr("back"))}</button>
              </div>
              <span class="ema-drag-hint"><i></i>${esc(tr("dragHint"))}</span>
            </div>

            <div class="ema-pattern-stage" id="ema-pattern-stage">
              <div class="ema-pattern-grid" aria-hidden="true"></div>
              <div class="ema-pattern-ruler ema-pattern-ruler--top" aria-hidden="true"><span>0</span><span>10</span><span>20</span><span>30</span><span>40</span></div>
              <div class="ema-pattern-ruler ema-pattern-ruler--left" aria-hidden="true"><span>0</span><span>10</span><span>20</span><span>30</span><span>40</span></div>
              <div class="ema-pattern-art" id="ema-pattern-art">${flatSvg(state.design, state.view, { interactive: true })}</div>
              <div class="ema-pattern-empty" id="ema-pattern-empty" ${state.design.logo ? "hidden" : ""}>
                <span>＋</span><p>${esc(tr("noArtwork"))}</p>
              </div>
              <div class="ema-pattern-caption"><span>FLAT PATTERN / ${esc(currentModel().id)}</span><span>${state.design.sleeveLength === "long" ? "LONG SLEEVE" : "SHORT SLEEVE"} · SIZE ${esc(state.size)}</span></div>
            </div>

            <div class="ema-colour-panel">
              <div class="ema-colour-head"><h3>${esc(tr("colors"))}</h3><span>${esc(tr("palette"))}</span></div>
              <div class="ema-zone-tabs" id="ema-zone-tabs">${zoneButtons()}</div>
              <div class="ema-colour-controls">
                <div class="ema-swatches" id="ema-swatches">${swatchButtons()}</div>
                <label class="ema-colour-picker-wrap">
                  <input type="color" id="ema-colour-picker" value="${esc(state.design[state.activeZone])}" />
                  <span>${esc(state.design[state.activeZone].toUpperCase())}</span>
                </label>
              </div>
              <div class="ema-palette-row" id="ema-palettes">${paletteButtons()}</div>
            </div>
          </section>

          <aside class="ema-studio-card ema-preview-column" id="ema-studio-preview" aria-label="${esc(tr("preview"))}">
            <div class="ema-card-heading">
              <div><span>03</span><h2>${esc(tr("preview"))}</h2></div>
              <div class="ema-view-buttons" role="group" aria-label="3D view">
                <button type="button" data-view-preset="0" class="${Math.abs(normalizedRotation()) < 24 ? "is-active" : ""}">${esc(tr("frontView"))}</button>
                <button type="button" data-view-preset="26" class="${Math.abs(normalizedRotation() - 26) < 24 ? "is-active" : ""}">${esc(tr("angleView"))}</button>
                <button type="button" data-view-preset="180" class="${Math.abs(normalizedRotation() - 180) < 24 ? "is-active" : ""}">${esc(tr("backView"))}</button>
              </div>
            </div>
            <div class="ema-3d-stage" id="ema-3d-stage">
              <div class="ema-3d-glow" aria-hidden="true"></div>
              <canvas id="ema-studio-webgl" role="img" aria-label="${esc(tr("canvasAria"))}"></canvas>
              <div class="ema-3d-fallback" id="ema-3d-fallback" hidden>${flatSvg(state.design, state.view, { interactive: false })}</div>
              <span class="ema-live-badge"><i></i>LIVE 3D</span>
              <div class="ema-3d-tools">
                <button type="button" data-rotate="-32" aria-label="Rotate left">↶</button>
                <button type="button" data-rotate="32" aria-label="Rotate right">↷</button>
                <button type="button" data-zoom="-0.08" aria-label="Zoom out">−</button>
                <button type="button" data-zoom="0.08" aria-label="Zoom in">+</button>
                <button type="button" data-reset-view aria-label="${esc(tr("resetView"))}">1:1</button>
              </div>
              <span class="ema-3d-hint">${esc(tr("previewHint"))}</span>
            </div>

            <section class="ema-placement">
              <div class="ema-placement-head">
                <h3>${esc(tr("placement"))}</h3>
                <button type="button" id="ema-reset-placement">${esc(tr("resetPlacement"))}</button>
              </div>
              <label class="ema-field">
                <span>${esc(tr("placementView"))}</span>
                <select id="ema-logo-view">
                  <option value="front"${state.design.logoView === "front" ? " selected" : ""}>${esc(tr("front"))}</option>
                  <option value="back"${state.design.logoView === "back" ? " selected" : ""}>${esc(tr("back"))}</option>
                  <option value="both"${state.design.logoView === "both" ? " selected" : ""}>${esc(tr("both"))}</option>
                </select>
              </label>
              <div class="ema-range-grid">
                <label class="ema-range"><span>${esc(tr("width"))}</span><input type="range" id="ema-width" min="35" max="180" value="${Math.round(state.design.logoScaleX * 100)}" /><output id="ema-width-output">${Math.round(state.design.logoScaleX * 100)}%</output></label>
                <label class="ema-range"><span>${esc(tr("height"))}</span><input type="range" id="ema-height" min="35" max="180" value="${Math.round(state.design.logoScaleY * 100)}" /><output id="ema-height-output">${Math.round(state.design.logoScaleY * 100)}%</output></label>
                <label class="ema-range"><span>${esc(tr("horizontal"))}</span><input type="range" id="ema-x" min="-100" max="100" value="${Math.round(state.design.logoX * 100)}" /><output id="ema-x-output">${Math.round(state.design.logoX * 100)}</output></label>
                <label class="ema-range"><span>${esc(tr("vertical"))}</span><input type="range" id="ema-y" min="-100" max="100" value="${Math.round(state.design.logoY * 100)}" /><output id="ema-y-output">${Math.round(state.design.logoY * 100)}</output></label>
                <label class="ema-range ema-range--wide"><span>${esc(tr("rotation"))}</span><input type="range" id="ema-rotation" min="-180" max="180" value="${Math.round(state.design.logoRotation)}" /><output id="ema-rotation-output">${Math.round(state.design.logoRotation)}°</output></label>
              </div>
              <button type="button" class="ema-text-button" id="ema-remove-artwork" ${state.design.logo ? "" : "disabled"}>${esc(tr("removeArtwork"))}</button>
            </section>

            <details class="ema-details">
              <summary>${esc(tr("details"))}<span>＋</span></summary>
              <div class="ema-details-body">
                <label class="ema-field"><span>${esc(tr("text"))}</span><input id="ema-text" maxlength="18" value="${esc(state.design.text)}" placeholder="EMA / TEAM NAME" /></label>
                <div class="ema-field-row">
                  <label class="ema-field"><span>${esc(tr("number"))}</span><input id="ema-number" maxlength="3" inputmode="numeric" value="${esc(state.design.number)}" placeholder="07" /></label>
                  <label class="ema-field"><span>${esc(tr("textColour"))}</span><input type="color" id="ema-text-colour" value="${esc(state.design.textColor)}" /></label>
                </div>
              </div>
            </details>

            <details class="ema-ai" id="ema-ai-panel">
              <summary><span>✦</span>${esc(tr("ai"))}<small id="ema-ai-status">${esc(tr("aiEmpty"))}</small></summary>
              <div class="ema-ai-body">
                <p>${esc(tr("aiHint"))}</p>
                <textarea id="ema-ai-prompt" rows="2" placeholder="${esc(tr("aiPromptPlaceholder"))}"></textarea>
                <button type="button" id="ema-ai-generate">${esc(tr("aiGenerate"))}</button>
                <div class="ema-ai-results" id="ema-ai-results" hidden></div>
              </div>
            </details>

            <div class="ema-actions">
              <button type="button" class="ema-primary-action" id="ema-submit-request"><span>${esc(tr("submit"))}</span><b>↗</b></button>
              <p>${esc(tr("submitShort"))}</p>
              <div class="ema-secondary-actions">
                <button type="button" id="ema-export-sheet">${esc(tr("export"))}</button>
              </div>
            </div>
          </aside>
        </div>

        <dialog class="ema-quote-dialog" id="ema-quote-dialog">
          <form method="dialog" class="ema-quote-form" id="ema-quote-form">
            <div class="ema-quote-head"><div><span>EMA / CUSTOM REQUEST</span><h2>${esc(tr("requestTitle"))}</h2></div><button type="button" id="ema-quote-close" aria-label="${esc(tr("close"))}">×</button></div>
            <p>${esc(tr("requestIntro"))}</p>
            <div class="ema-quote-grid">
              <label class="ema-field"><span>${esc(tr("name"))}</span><input name="name" required autocomplete="name" /></label>
              <label class="ema-field"><span>${esc(tr("email"))}</span><input name="email" type="email" required autocomplete="email" /></label>
              <label class="ema-field"><span>${esc(tr("quantity"))}</span><input name="quantity" type="number" min="1" value="10" required /></label>
              <label class="ema-field ema-field--wide"><span>${esc(tr("note"))}</span><textarea name="note" rows="4"></textarea></label>
            </div>
            <div class="ema-quote-summary" id="ema-quote-summary"></div>
            <div class="ema-quote-actions"><button type="button" id="ema-quote-cancel">${esc(tr("cancel"))}</button><button type="submit">${esc(tr("send"))}</button></div>
          </form>
          <div class="ema-quote-success" id="ema-quote-success" hidden><span>✓</span><h2>${esc(tr("requestDone"))}</h2><p>${esc(tr("requestDoneBody"))}</p><button type="button" id="ema-quote-done">${esc(tr("close"))}</button></div>
        </dialog>
      </section>`;
  }

  function flatSvg(design, view = "front", options = {}) {
    const model = currentModel();
    const long = model.sleeve === "long";
    const isBack = view === "back";
    const uid = `ema-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const body = isBack
      ? "M226 96 C258 82 382 82 414 96 C455 112 474 170 468 290 L462 620 C461 676 431 710 320 714 C209 710 179 676 178 620 L172 290 C166 170 185 112 226 96 Z"
      : "M226 96 C258 82 382 82 414 96 C455 112 474 170 468 290 L462 620 C461 676 431 710 320 714 C209 710 179 676 178 620 L172 290 C166 170 185 112 226 96 Z";
    const leftSleeve = long
      ? "M226 104 C184 115 158 150 134 222 L44 607 C40 632 58 650 82 654 C106 658 124 645 130 620 L216 292 Z"
      : "M226 104 C184 115 158 150 134 222 L83 358 C80 369 91 380 107 383 L152 390 L216 292 Z";
    const rightSleeve = long
      ? "M414 104 C456 115 482 150 506 222 L596 607 C600 632 582 650 558 654 C534 658 516 645 510 620 L424 292 Z"
      : "M414 104 C456 115 482 150 506 222 L557 358 C560 369 549 380 533 383 L488 390 L424 292 Z";
    const logoVisible =
      design.logo && (design.logoView === "both" || design.logoView === view);
    const textVisible = design.text && (design.textView === "both" || design.textView === view);
    const x = 320 + Number(design.logoX || 0) * 176;
    const y = (isBack ? 250 : 260) + Number(design.logoY || 0) * 205;
    const scaleX = Number(design.logoScaleX || 1);
    const scaleY = Number(design.logoScaleY || 1);
    const logoMarkup = logoVisible
      ? `<g class="ema-flat-artwork ${options.interactive ? "is-interactive" : ""}" transform="translate(${x} ${y}) rotate(${Number(design.logoRotation || 0)}) scale(${scaleX} ${scaleY})">
          <image href="${esc(design.logo)}" x="-105" y="-62" width="210" height="124" preserveAspectRatio="xMidYMid meet" />
          ${options.interactive ? `<rect class="ema-artwork-hit" x="-112" y="-69" width="224" height="138" rx="5" />` : ""}
        </g>`
      : "";
    const textMarkup = textVisible
      ? `<text class="ema-flat-text" x="320" y="${(design.logo ? 390 : 350) + Number(design.textY || 0) * 130}" text-anchor="middle" fill="${esc(design.textColor)}">${esc(design.text)}</text>`
      : "";
    const numberMarkup = isBack && design.number
      ? `<text class="ema-flat-number" x="320" y="510" text-anchor="middle" fill="${esc(design.textColor)}" stroke="${esc(design.accent)}">${esc(design.number)}</text>`
      : "";
    const pocketMarkup = isBack
      ? `<g class="ema-flat-pockets"><path d="M206 584 Q320 568 434 584 L427 658 Q320 678 213 658 Z" fill="${esc(design.panel)}"/><path d="M282 574 V666 M358 574 V666" /></g>`
      : `<path class="ema-flat-front-panel" d="M184 295 C235 320 405 320 456 295 L458 610 C450 672 413 700 320 702 C227 700 190 672 182 610 Z" fill="${esc(design.panel)}"/>`;
    return `
      <svg class="ema-flat-svg" viewBox="0 0 640 770" role="img" aria-label="${esc(tr("workbench"))}">
        <defs>
          <linearGradient id="${uid}-body" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${esc(design.base)}"/><stop offset=".58" stop-color="${esc(design.base)}"/><stop offset="1" stop-color="${esc(design.panel)}"/></linearGradient>
          <linearGradient id="${uid}-shade" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#000" stop-opacity=".07"/><stop offset=".18" stop-color="#fff" stop-opacity=".12"/><stop offset=".72" stop-color="#fff" stop-opacity=".03"/><stop offset="1" stop-color="#000" stop-opacity=".09"/></linearGradient>
          <filter id="${uid}-shadow" x="-30%" y="-20%" width="160%" height="170%"><feDropShadow dx="0" dy="18" stdDeviation="14" flood-color="#111713" flood-opacity=".16"/></filter>
          <clipPath id="${uid}-clip"><path d="${body}"/></clipPath>
        </defs>
        <path d="M163 86 H477 V726 H163 Z" class="ema-pattern-cutline"/>
        <g filter="url(#${uid}-shadow)">
          <path d="${leftSleeve}" fill="${esc(design.sleeve)}" class="ema-flat-piece"/>
          <path d="${rightSleeve}" fill="${esc(design.sleeve)}" class="ema-flat-piece"/>
          <path d="${body}" fill="url(#${uid}-body)" class="ema-flat-piece"/>
          <g clip-path="url(#${uid}-clip)">
            <path d="${body}" fill="url(#${uid}-shade)"/>
            ${pocketMarkup}
            ${textMarkup}
            ${numberMarkup}
            ${logoMarkup}
            <path d="M320 116 V700" class="ema-flat-zip"/>
            <path d="M235 116 Q320 170 405 116" fill="none" stroke="${esc(design.accent)}" stroke-width="5" opacity=".72"/>
            <path d="M186 294 C238 316 402 316 454 294 M186 608 C244 632 396 632 454 608" class="ema-flat-seam"/>
            <path d="M210 126 C198 212 188 450 188 684 M430 126 C442 212 452 450 452 684" class="ema-flat-seam ema-flat-seam--dash"/>
          </g>
          <path d="M280 88 Q320 132 360 88 L386 100 Q320 166 254 100 Z" fill="${esc(design.collar)}" class="ema-flat-collar"/>
          <path d="M320 135 V700" class="ema-flat-zip-main"/>
          <circle cx="320" cy="139" r="5" fill="${esc(design.accent)}"/>
        </g>
        <g class="ema-pattern-measures">
          <path d="M478 90 H520 V710 H478" />
          <path d="M169 730 V746 H471 V730" />
          <text x="528" y="405">${long ? "LONG" : "SHORT"}</text>
          <text x="320" y="758">SIZE ${esc(state.size)} / ${esc(currentModel().id)}</text>
        </g>
      </svg>`;
  }

  function currentProductName() {
    return `${localized(currentModel().name)} · ${currentModel().id}`;
  }

  function renderStatic() {
    rootEl.innerHTML = studioMarkup();
    bindEvents();
    setup3D();
    syncAll({ renderer: true });
    refreshSaved();
    refreshAIStatus();
  }

  function syncAll(options = {}) {
    if (!rootEl || state.disposed) return;
    const patternArt = rootEl.querySelector("#ema-pattern-art");
    if (patternArt) patternArt.innerHTML = flatSvg(state.design, state.view, { interactive: true });
    const empty = rootEl.querySelector("#ema-pattern-empty");
    if (empty) empty.hidden = Boolean(state.design.logo);
    const zoneTabs = rootEl.querySelector("#ema-zone-tabs");
    if (zoneTabs) zoneTabs.innerHTML = zoneButtons();
    const swatches = rootEl.querySelector("#ema-swatches");
    if (swatches) swatches.innerHTML = swatchButtons();
    const picker = rootEl.querySelector("#ema-colour-picker");
    if (picker) picker.value = state.design[state.activeZone];
    const pickerLabel = picker?.parentElement?.querySelector("span");
    if (pickerLabel) pickerLabel.textContent = state.design[state.activeZone].toUpperCase();
    const width = rootEl.querySelector("#ema-width");
    if (width) width.value = Math.round(state.design.logoScaleX * 100);
    const height = rootEl.querySelector("#ema-height");
    if (height) height.value = Math.round(state.design.logoScaleY * 100);
    const xInput = rootEl.querySelector("#ema-x");
    if (xInput) xInput.value = Math.round(state.design.logoX * 100);
    const yInput = rootEl.querySelector("#ema-y");
    if (yInput) yInput.value = Math.round(state.design.logoY * 100);
    const rotation = rootEl.querySelector("#ema-rotation");
    if (rotation) rotation.value = Math.round(state.design.logoRotation);
    const textInput = rootEl.querySelector("#ema-text");
    if (textInput) textInput.value = state.design.text;
    const numberInput = rootEl.querySelector("#ema-number");
    if (numberInput) numberInput.value = state.design.number;
    const textColorInput = rootEl.querySelector("#ema-text-colour");
    if (textColorInput) textColorInput.value = state.design.textColor;
    const logoViewInput = rootEl.querySelector("#ema-logo-view");
    if (logoViewInput) logoViewInput.value = state.design.logoView;
    ["width", "height", "x", "y", "rotation"].forEach((key) => {
      const output = rootEl.querySelector(`#ema-${key}-output`);
      if (output) output.textContent = key === "rotation" ? `${Math.round(state.design.logoRotation)}°` : `${rootEl.querySelector(`#ema-${key}`)?.value || 0}${key === "x" || key === "y" ? "" : "%"}`;
    });
    const remove = rootEl.querySelector("#ema-remove-artwork");
    if (remove) remove.disabled = !state.design.logo;
    const modelSelect = rootEl.querySelector("#ema-model-select");
    if (modelSelect && modelSelect.value !== state.modelId) modelSelect.value = state.modelId;
    rootEl.querySelectorAll("[data-model-preset]").forEach((button) => {
      const active = button.dataset.modelPreset === state.modelId;
      button.classList.toggle("is-active", active);
      button.setAttribute("aria-pressed", String(active));
    });
    rootEl.querySelectorAll("[data-size]").forEach((button) => {
      const active = button.dataset.size === state.size;
      button.classList.toggle("is-active", active);
      button.setAttribute("aria-pressed", String(active));
    });
    rootEl.querySelectorAll("[data-flat-view]").forEach((button) => {
      button.classList.toggle("is-active", button.dataset.flatView === state.view);
    });
    rootEl.querySelectorAll("[data-view-preset]").forEach((button) => {
      const active = Math.abs(Number(button.dataset.viewPreset) - normalizedRotation()) < 24;
      button.classList.toggle("is-active", active);
    });
    const titleParts = studioTitleParts();
    const titlePrefix = rootEl.querySelector("#ema-studio-title-prefix");
    if (titlePrefix) titlePrefix.textContent = titleParts.prefix;
    const titleSleeve = rootEl.querySelector("#ema-studio-title-sleeve");
    if (titleSleeve) titleSleeve.textContent = titleParts.sleeve;
    const code = rootEl.querySelector(".ema-construction-code");
    if (code) code.textContent = currentModel().id;
    const note = rootEl.querySelector(".ema-model-note strong");
    if (note) note.textContent = localized(currentModel().note);
    const measurements = currentMeasurements();
    const specSize = rootEl.querySelector("#ema-size-spec-size");
    if (specSize) specSize.textContent = measurements.size;
    rootEl.querySelectorAll("[data-size-spec]").forEach((item) => {
      const key = item.dataset.sizeSpec;
      if (key in measurements) item.textContent = `${measurements[key]} cm`;
    });
    const patternLabel = rootEl.querySelector(".ema-pattern-caption span:first-child");
    if (patternLabel) patternLabel.textContent = `FLAT PATTERN / ${currentModel().id}`;
    const detailLabel = rootEl.querySelector(".ema-pattern-caption span:last-child");
    if (detailLabel) {
      detailLabel.textContent = `${currentModel().sleeve === "long" ? "LONG SLEEVE" : "SHORT SLEEVE"} · SIZE ${state.size}`;
    }
    if (state.renderer && (state.rendererDirty || options.renderer)) {
      state.renderer.setDesign({
        ...state.design,
        modelId: state.modelId,
        sleeveLength: currentModel().sleeve,
        size: state.size,
        fit: "race",
        fabric: currentModel().fabric,
      });
      state.rendererDirty = false;
    }
    if (state.renderer) state.renderer.setPose(state.rotationY, state.rotationX, state.zoom);
  }

  function normalizedRotation() {
    return ((state.rotationY % 360) + 360) % 360;
  }

  function setup3D() {
    const canvas = rootEl?.querySelector("#ema-studio-webgl");
    const fallback = rootEl?.querySelector("#ema-3d-fallback");
    if (!canvas) return;
    if (window.VeloceJersey3D?.isSupported?.()) {
      state.renderer = window.VeloceJersey3D.create(canvas);
    }
    if (!state.renderer) {
      canvas.hidden = true;
      if (fallback) fallback.hidden = false;
      const stage = rootEl.querySelector("#ema-3d-stage");
      if (stage) stage.classList.add("is-fallback");
      const hint = rootEl.querySelector(".ema-3d-hint");
      if (hint) hint.textContent = tr("previewFallback");
      return;
    }
    canvas._onVeloceContextLost = () => {
      state.renderer = null;
      canvas.hidden = true;
      if (fallback) fallback.hidden = false;
      const stage = rootEl.querySelector("#ema-3d-stage");
      if (stage) stage.classList.add("is-fallback");
    };
    state.renderer.setStaging?.(true);
    state.rendererDirty = true;
    startAutoRotate();
  }

  function startAutoRotate() {
    if (state.autoFrame) return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    state.autoLast = performance.now();
    const tick = (now) => {
      if (state.disposed || !state.renderer) {
        state.autoFrame = 0;
        return;
      }
      const elapsed = Math.min(60, now - state.autoLast);
      if (elapsed > 28 && !state.drag3D) {
        state.autoLast = now;
        state.rotationY += elapsed * 0.0032;
        state.renderer.setPose(state.rotationY, state.rotationX, state.zoom);
      }
      state.autoFrame = requestAnimationFrame(tick);
    };
    state.autoFrame = requestAnimationFrame(tick);
  }

  function stopAutoRotate() {
    if (state.autoFrame) cancelAnimationFrame(state.autoFrame);
    state.autoFrame = 0;
  }

  function uploadFile(file) {
    if (!file) return;
    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      window.VeloceApp.toast(tr("artworkInvalid"));
      return;
    }
    window.VeloceApp.toast(tr("building"));
    prepareArtwork(file)
      .then((src) => {
        if (state.disposed) return;
        if (state.assets.length >= MAX_ASSETS) state.assets.shift();
        const id = `asset-${Date.now()}`;
        state.assets.push({ id, name: file.name.replace(/\.[^.]+$/, "").slice(0, 40), src, builtin: false });
        state.activeAssetId = id;
        state.design.logo = src;
        state.design.clientArtwork = false;
        state.designId = "";
        state.rendererDirty = true;
        syncAll({ renderer: true });
        const list = rootEl.querySelector("#ema-asset-list");
        if (list) list.innerHTML = assetCards();
        window.VeloceApp.toast(tr("artworkReady"));
      })
      .catch((error) => {
        window.VeloceApp.toast(error.message === "logo_too_large" ? tr("artworkLarge") : tr("artworkInvalid"));
      });
  }

  function readAsDataUrl(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(new Error("logo_invalid"));
      reader.readAsDataURL(file);
    });
  }

  function loadImage(src) {
    return new Promise((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error("logo_invalid"));
      image.src = src;
    });
  }

  async function prepareArtwork(file) {
    if (file.size > MAX_LOGO_SOURCE) throw new Error("logo_too_large");
    if (file.type === "image/svg+xml") {
      if (file.size > MAX_LOGO_DATA_URL) throw new Error("logo_too_large");
      const source = await readAsDataUrl(file);
      await loadImage(source);
      return source;
    }
    const original = await readAsDataUrl(file);
    const image = await loadImage(original);
    const sourceWidth = image.naturalWidth || image.width;
    const sourceHeight = image.naturalHeight || image.height;
    if (!sourceWidth || !sourceHeight) throw new Error("logo_invalid");
    for (const maxEdge of [1200, 850, 600]) {
      const ratio = Math.min(1, maxEdge / Math.max(sourceWidth, sourceHeight));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(sourceWidth * ratio));
      canvas.height = Math.max(1, Math.round(sourceHeight * ratio));
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("logo_invalid");
      ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
      const data = canvas.toDataURL("image/webp", 0.84);
      if (data.length <= MAX_LOGO_DATA_URL) return data;
    }
    throw new Error("logo_too_large");
  }

  function setArtwork(src, id) {
    state.design.logo = src;
    state.design.clientArtwork = false;
    state.activeAssetId = id;
    state.rendererDirty = true;
    syncAll({ renderer: true });
    rootEl.querySelectorAll("[data-asset]").forEach((card) => {
      card.classList.toggle("is-active", card.dataset.asset === id);
    });
  }

  function removeArtwork(assetId = "") {
    if (assetId) state.assets = state.assets.filter((asset) => asset.id !== assetId);
    if (!assetId || state.activeAssetId === assetId) {
      state.design.logo = "";
      state.activeAssetId = "";
      state.rendererDirty = true;
    }
    syncAll({ renderer: true });
    const list = rootEl.querySelector("#ema-asset-list");
    if (list) list.innerHTML = assetCards();
  }

  function setPalette(paletteId) {
    const palette = PALETTES.find((entry) => entry.id === paletteId);
    if (!palette) return;
    ["base", "panel", "sleeve", "collar", "accent"].forEach((key, index) => {
      state.design[key] = palette.c[index];
    });
    state.rendererDirty = true;
    syncAll({ renderer: true });
  }

  function setZone(zone) {
    if (!ZONES.includes(zone)) return;
    state.activeZone = zone;
    syncAll();
  }

  function setColor(color) {
    if (!/^#[0-9a-f]{6}$/i.test(color)) return;
    state.design[state.activeZone] = color;
    state.rendererDirty = true;
    syncAll({ renderer: true });
  }

  function resetPlacement() {
    state.design.logoX = 0;
    state.design.logoY = 0;
    state.design.logoScaleX = 1;
    state.design.logoScaleY = 1;
    state.design.logoRotation = 0;
    state.rendererDirty = true;
    syncAll({ renderer: true });
  }

  function onPatternPointerDown(event) {
    if (!state.design.logo) return;
    if (event.target.closest(".ema-pattern-ruler, .ema-pattern-caption")) return;
    stopAutoRotate();
    const stage = rootEl.querySelector("#ema-pattern-stage");
    const rect = stage.getBoundingClientRect();
    state.dragArtwork = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      originX: state.design.logoX,
      originY: state.design.logoY,
      width: rect.width,
      height: rect.height,
    };
    stage.setPointerCapture?.(event.pointerId);
    stage.classList.add("is-dragging-artwork");
    event.preventDefault();
  }

  function onPatternPointerMove(event) {
    if (!state.dragArtwork) return;
    const drag = state.dragArtwork;
    state.design.logoX = clamp(drag.originX + ((event.clientX - drag.startX) / drag.width) * 3.1, -1, 1);
    state.design.logoY = clamp(drag.originY + ((event.clientY - drag.startY) / drag.height) * 2.8, -1, 1);
    state.rendererDirty = true;
    syncAll({ renderer: true });
    event.preventDefault();
  }

  function onPatternPointerUp() {
    if (!state.dragArtwork) return;
    state.dragArtwork = null;
    const stage = rootEl?.querySelector("#ema-pattern-stage");
    stage?.classList.remove("is-dragging-artwork");
    startAutoRotate();
  }

  function on3DPointerDown(event) {
    if (!state.renderer || event.target.closest(".ema-3d-tools")) return;
    stopAutoRotate();
    state.drag3D = {
      pointerId: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      rotationY: state.rotationY,
      rotationX: state.rotationX,
    };
    event.currentTarget.setPointerCapture?.(event.pointerId);
    event.currentTarget.classList.add("is-dragging");
  }

  function on3DPointerMove(event) {
    if (!state.drag3D || !state.renderer) return;
    const drag = state.drag3D;
    state.rotationY = drag.rotationY + (event.clientX - drag.x) * 0.7;
    state.rotationX = clamp(drag.rotationX - (event.clientY - drag.y) * 0.2, -24, 24);
    state.renderer.setPose(state.rotationY, state.rotationX, state.zoom);
    event.preventDefault();
  }

  function on3DPointerUp() {
    if (!state.drag3D) return;
    const canvas = rootEl?.querySelector("#ema-studio-webgl");
    canvas?.classList.remove("is-dragging");
    state.drag3D = null;
    startAutoRotate();
  }

  function updateRange(key, value) {
    if (key === "width") state.design.logoScaleX = Number(value) / 100;
    if (key === "height") state.design.logoScaleY = Number(value) / 100;
    if (key === "x") state.design.logoX = Number(value) / 100;
    if (key === "y") state.design.logoY = Number(value) / 100;
    if (key === "rotation") state.design.logoRotation = Number(value);
    state.rendererDirty = true;
    syncAll({ renderer: true });
  }

  function setView(rotation) {
    stopAutoRotate();
    state.rotationY = rotation;
    state.rotationX = -3;
    state.zoom = 1.06;
    if (state.renderer) state.renderer.setPose(state.rotationY, state.rotationX, state.zoom);
    syncAll();
  }

  function saveDesign(showToast = true) {
    const saved = window.VeloceStore.saveDesign({
      id: state.savedId || undefined,
      productId: state.modelId,
      modelId: state.modelId,
      size: state.size,
      view: state.view,
      ...state.design,
    });
    state.savedId = saved.id;
    refreshSaved(saved.id);
    if (showToast) window.VeloceApp.toast(tr("savedToast"));
    return saved;
  }

  function refreshSaved(selected = state.savedId) {
    const select = rootEl?.querySelector("#ema-saved-select");
    if (!select) return;
    const items = window.VeloceStore.getDesigns();
    select.innerHTML = items.length
      ? items
          .map((entry) => {
            const model = MODELS.find((item) => item.id === (entry.modelId || entry.productId));
            const label = `${model?.id || "EMA"} · ${entry.text || entry.size || "Custom"} · ${entry.savedAt ? new Date(entry.savedAt).toLocaleDateString(language()) : ""}`;
            return `<option value="${esc(entry.id)}">${esc(label)}</option>`;
          })
          .join("")
      : `<option value="">${esc(tr("noSaved"))}</option>`;
    select.disabled = !items.length;
    if (selected && items.some((entry) => entry.id === selected)) select.value = selected;
    const load = rootEl.querySelector("#ema-load-design");
    const del = rootEl.querySelector("#ema-delete-design");
    if (load) load.disabled = !items.length;
    if (del) del.disabled = !items.length;
  }

  function loadSaved() {
    const select = rootEl.querySelector("#ema-saved-select");
    const saved = window.VeloceStore.getDesigns().find((entry) => entry.id === select?.value);
    if (!saved) return;
    applyDraft(saved);
    state.savedId = saved.id;
    if (saved.modelId && MODELS.some((entry) => entry.id === saved.modelId)) state.modelId = saved.modelId;
    state.design.sleeveLength = currentModel().sleeve;
    state.rendererDirty = true;
    rootEl.querySelector("#ema-model-select").value = state.modelId;
    syncAll({ renderer: true });
    window.VeloceApp.toast(tr("loadedToast"));
  }

  function deleteSaved() {
    const select = rootEl.querySelector("#ema-saved-select");
    if (!select?.value) return;
    window.VeloceStore.removeDesign(select.value);
    if (state.savedId === select.value) state.savedId = "";
    refreshSaved();
    window.VeloceApp.toast(tr("deletedToast"));
  }

  function openQuote() {
    const dialog = rootEl.querySelector("#ema-quote-dialog");
    const summary = rootEl.querySelector("#ema-quote-summary");
    const model = currentModel();
    const measurements = currentMeasurements();
    if (summary) {
      summary.innerHTML = `
        <div><span>${esc(tr("structure"))}</span><strong>${esc(localized(model.name))} · ${model.id}</strong></div>
        <div><span>${esc(tr("size"))}</span><strong>${esc(state.size)}</strong></div>
        <div><span>${esc(tr("sizeSpec"))}</span><strong>${esc(`${measurements.chest} cm / ${measurements.bodyLength} cm / ${measurements.sleeveLength} cm`)}</strong></div>
        <div><span>${esc(tr("colors"))}</span><strong><i style="--chip:${state.design.base}"></i><i style="--chip:${state.design.sleeve}"></i><i style="--chip:${state.design.accent}"></i></strong></div>
        <div><span>${esc(tr("library"))}</span><strong>${state.design.logo ? "1 artwork" : "—"}</strong></div>`;
    }
    rootEl.querySelector("#ema-quote-form").hidden = false;
    rootEl.querySelector("#ema-quote-success").hidden = true;
    if (typeof dialog.showModal === "function") dialog.showModal();
    else dialog.setAttribute("open", "");
  }

  function closeQuote() {
    const dialog = rootEl.querySelector("#ema-quote-dialog");
    if (!dialog) return;
    if (typeof dialog.close === "function") dialog.close();
    else dialog.removeAttribute("open");
    rootEl.querySelector("#ema-submit-request")?.focus({ preventScroll: true });
  }

  function submitQuote(form) {
    const fd = new FormData(form);
    if (!state.design.logo && !state.design.text && !state.design.number && state.design.base.toLowerCase() === "#ffffff") {
      window.VeloceApp.toast(tr("noDesign"));
      return;
    }
    let saved;
    try {
      saved = saveDesign(false);
    } catch (_error) {
      window.VeloceApp.toast(tr("artworkLarge"));
      return;
    }
    const request = {
      name: String(fd.get("name") || "").trim().slice(0, 80),
      email: String(fd.get("email") || "").trim().slice(0, 160),
      subject: `EMA custom request · ${currentModel().id}`,
      message: String(fd.get("note") || "").trim().slice(0, 1000),
      source: "3d-custom-studio",
      designId: saved.id,
      modelId: currentModel().id,
      size: state.size,
      measurements: currentMeasurements(),
      quantity: Number(fd.get("quantity")) || 1,
      colors: {
        base: state.design.base,
        panel: state.design.panel,
        sleeve: state.design.sleeve,
        collar: state.design.collar,
        accent: state.design.accent,
      },
      artwork: Boolean(state.design.logo),
    };
    try {
      window.VeloceStore.saveMessage(request);
    } catch (_error) {
      window.VeloceApp.toast(tr("artworkLarge"));
      return;
    }
    if (window.VeloceAi?.syncMessage) {
      window.VeloceAi.syncMessage(request).catch?.(() => {});
    }
    form.hidden = true;
    rootEl.querySelector("#ema-quote-success").hidden = false;
    window.VeloceApp.toast(tr("requestSaved"));
  }

  function renderAIResults(results, simulated) {
    state.aiResults = results || [];
    const container = rootEl?.querySelector("#ema-ai-results");
    if (!container) return;
    container.hidden = !state.aiResults.length;
    container.innerHTML = state.aiResults
      .map(
        (result, index) => `
          <article class="ema-ai-result">
            <div>${flatSvg(Object.assign({}, state.design, result.design, { logo: "", text: "", number: "" }), "front", { interactive: false })}</div>
            <span>${esc(simulated ? tr("localAI") : tr("aiReady"))}</span>
            <strong>${esc(result.name || `${tr("palette")} ${index + 1}`)}</strong>
            <p>${esc(result.rationale || "")}</p>
            <button type="button" data-ai-result="${index}">${esc(tr("aiApply"))}</button>
          </article>`,
      )
      .join("");
  }

  function localAI(prompt) {
    const normalized = String(prompt || "").toLowerCase();
    const wantsWhite = /(纯白|全白|白色|白底|\bwhite\b|weiß|weiss)/i.test(normalized);
    const wanted = wantsWhite
      ? [
          ["Blank white", ["#ffffff", "#f6f5f0", "#ffffff", "#ffffff", "#cfd3cc"]],
          ["Cloud white", ["#f4f4ef", "#ffffff", "#eeeeea", "#ffffff", "#bcc2ba"]],
          ["Pearl white", ["#ecece7", "#fbfbf8", "#e6e6e0", "#f7f7f3", "#9da49c"]],
        ]
      : [
          ["Signal neutral", ["#f3f4ec", "#d8ff45", "#f3f4ec", "#d8ff45", "#111713"]],
          ["Deep ink", ["#151a16", "#232b25", "#151a16", "#29312b", "#d8ff45"]],
          ["Warm sand", ["#dfd0b8", "#f0e5d4", "#cbbda7", "#eee3d2", "#332c22"]],
        ];
    return wanted.map(([name, colors]) => ({
      name,
      rationale: tr("localAI"),
      design: {
        ...withoutArtwork(state.design),
        base: colors[0],
        panel: colors[1],
        sleeve: colors[2],
        collar: colors[3],
        accent: colors[4],
        pattern: "solid",
        text: "",
        number: "",
      },
    }));
  }

  function withoutArtwork(design) {
    return Object.assign({}, design, {
      logo: "",
      clientArtwork: false,
      logoX: 0,
      logoY: 0,
      logoScaleX: 1,
      logoScaleY: 1,
      logoRotation: 0,
    });
  }

  async function generateAI() {
    const button = rootEl.querySelector("#ema-ai-generate");
    const prompt = rootEl.querySelector("#ema-ai-prompt")?.value.trim() || "";
    if (!button || button.disabled) return;
    button.disabled = true;
    setAIStatus(tr("aiWorking"));
    let result = { ok: false, offline: true };
    if (window.VeloceAi) {
      result = await window.VeloceAi.generateConcepts({
        prompt,
        count: 3,
        productId: state.modelId,
        size: state.size,
        currentDesign: withoutArtwork(state.design),
        excludeClientArtwork: true,
      });
    }
    if (result.ok && result.job?.concepts?.length) {
      renderAIResults(result.job.concepts, Boolean(result.job.simulated));
      setAIStatus(result.job.simulated ? tr("localAI") : tr("aiReady"));
    } else {
      renderAIResults(localAI(prompt), true);
      setAIStatus(tr("aiOffline"));
    }
    button.disabled = false;
  }

  function setAIStatus(text) {
    const status = rootEl?.querySelector("#ema-ai-status");
    if (status) status.textContent = text;
  }

  async function refreshAIStatus() {
    if (!window.VeloceAi) {
      setAIStatus(tr("aiOffline"));
      return;
    }
    try {
      const result = await window.VeloceAi.health(true);
      if (result.ok && result.ai?.live) setAIStatus(`${tr("aiReady")} · ${result.ai.provider}`);
      else setAIStatus(tr("aiOffline"));
    } catch (_error) {
      setAIStatus(tr("aiOffline"));
    }
  }

  function updateModel(modelId) {
    const model = MODELS.find((entry) => entry.id === modelId);
    if (!model) return;
    state.modelId = model.id;
    state.design.modelId = model.id;
    state.design.sleeveLength = model.sleeve;
    state.design.fabric = model.fabric;
    state.rendererDirty = true;
    syncAll({ renderer: true });
  }

  function bindEvents() {
    const uploadInput = rootEl.querySelector("#ema-logo-input");
    const triggerUpload = () => uploadInput?.click();
    rootEl.querySelector("#ema-upload-trigger")?.addEventListener("click", triggerUpload);
    rootEl.querySelector("#ema-upload-zone")?.addEventListener("click", triggerUpload);
    uploadInput?.addEventListener("change", () => uploadFile(uploadInput.files?.[0]));
    const uploadZone = rootEl.querySelector("#ema-upload-zone");
    ["dragenter", "dragover"].forEach((name) =>
      uploadZone?.addEventListener(name, (event) => {
        event.preventDefault();
        uploadZone.classList.add("is-dragover");
      }),
    );
    ["dragleave", "drop"].forEach((name) =>
      uploadZone?.addEventListener(name, (event) => {
        event.preventDefault();
        uploadZone.classList.remove("is-dragover");
      }),
    );
    uploadZone?.addEventListener("drop", (event) => uploadFile(event.dataTransfer?.files?.[0]));

    rootEl.querySelector("#ema-model-select")?.addEventListener("change", (event) => updateModel(event.target.value));
    rootEl.querySelectorAll("[data-model-preset]").forEach((button) => {
      button.addEventListener("click", () => updateModel(button.dataset.modelPreset));
    });
    rootEl.querySelector("#ema-colour-picker")?.addEventListener("input", (event) => setColor(event.target.value));
    rootEl.querySelector("#ema-logo-view")?.addEventListener("change", (event) => {
      state.design.logoView = event.target.value;
      state.rendererDirty = true;
      syncAll({ renderer: true });
    });
    ["width", "height", "x", "y", "rotation"].forEach((key) => {
      rootEl.querySelector(`#ema-${key}`)?.addEventListener("input", (event) => updateRange(key, event.target.value));
    });
    rootEl.querySelector("#ema-reset-placement")?.addEventListener("click", resetPlacement);
    rootEl.querySelector("#ema-remove-artwork")?.addEventListener("click", () => removeArtwork());
    rootEl.querySelector("#ema-text")?.addEventListener("input", (event) => {
      state.design.text = event.target.value.slice(0, 18);
      state.rendererDirty = true;
      syncAll({ renderer: true });
    });
    rootEl.querySelector("#ema-number")?.addEventListener("input", (event) => {
      state.design.number = event.target.value.slice(0, 3);
      state.rendererDirty = true;
      syncAll({ renderer: true });
    });
    rootEl.querySelector("#ema-text-colour")?.addEventListener("input", (event) => {
      state.design.textColor = event.target.value;
      state.rendererDirty = true;
      syncAll({ renderer: true });
    });
    rootEl.querySelector("#ema-save-design")?.addEventListener("click", () => saveDesign(true));
    rootEl.querySelector("#ema-load-design")?.addEventListener("click", loadSaved);
    rootEl.querySelector("#ema-delete-design")?.addEventListener("click", deleteSaved);
    rootEl.querySelectorAll("[data-studio-jump]").forEach((button) => {
      button.addEventListener("click", () => {
        document.getElementById(button.dataset.studioJump)?.scrollIntoView({
          behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
          block: "start",
        });
      });
    });
    rootEl.querySelector("#ema-submit-request")?.addEventListener("click", openQuote);
    rootEl.querySelector("#ema-quote-close")?.addEventListener("click", closeQuote);
    rootEl.querySelector("#ema-quote-cancel")?.addEventListener("click", closeQuote);
    rootEl.querySelector("#ema-quote-done")?.addEventListener("click", closeQuote);
    rootEl.querySelector("#ema-quote-form")?.addEventListener("submit", (event) => {
      event.preventDefault();
      submitQuote(event.currentTarget);
    });
    rootEl.querySelector("#ema-export-sheet")?.addEventListener("click", () => openProductionSheet(state.design, {
      product: currentProductName(),
      size: state.size,
      model: currentModel(),
    }));
    rootEl.querySelector("#ema-ai-generate")?.addEventListener("click", generateAI);

    const patternStage = rootEl.querySelector("#ema-pattern-stage");
    patternStage?.addEventListener("pointerdown", onPatternPointerDown, { passive: false });
    patternStage?.addEventListener("pointermove", onPatternPointerMove, { passive: false });
    patternStage?.addEventListener("pointerup", onPatternPointerUp);
    patternStage?.addEventListener("pointercancel", onPatternPointerUp);
    const canvas = rootEl.querySelector("#ema-studio-webgl");
    canvas?.addEventListener("pointerdown", on3DPointerDown, { passive: false });
    canvas?.addEventListener("pointermove", on3DPointerMove, { passive: false });
    canvas?.addEventListener("pointerup", on3DPointerUp);
    canvas?.addEventListener("pointercancel", on3DPointerUp);

    rootEl.addEventListener("click", (event) => {
      const size = event.target.closest("[data-size]");
      if (size) {
        state.size = size.dataset.size;
        state.rendererDirty = true;
        syncAll({ renderer: true });
        return;
      }
      const flatView = event.target.closest("[data-flat-view]");
      if (flatView) {
        state.view = flatView.dataset.flatView;
        state.design.view = state.view;
        syncAll();
        return;
      }
      const preset = event.target.closest("[data-view-preset]");
      if (preset) {
        setView(Number(preset.dataset.viewPreset));
        return;
      }
      const rotate = event.target.closest("[data-rotate]");
      if (rotate) {
        setView(state.rotationY + Number(rotate.dataset.rotate));
        return;
      }
      const zoom = event.target.closest("[data-zoom]");
      if (zoom) {
        state.zoom = clamp(state.zoom + Number(zoom.dataset.zoom), 0.72, 1.32);
        state.renderer?.setPose(state.rotationY, state.rotationX, state.zoom);
        return;
      }
      if (event.target.closest("[data-reset-view]")) {
        setView(0);
        return;
      }
      const zone = event.target.closest("[data-zone]");
      if (zone) {
        setZone(zone.dataset.zone);
        return;
      }
      const color = event.target.closest("[data-color]");
      if (color) {
        setColor(color.dataset.color);
        return;
      }
      const palette = event.target.closest("[data-palette]");
      if (palette) {
        setPalette(palette.dataset.palette);
        return;
      }
      const selectAsset = event.target.closest("[data-select-asset]");
      if (selectAsset) {
        const asset = state.assets.find((entry) => entry.id === selectAsset.dataset.selectAsset);
        if (asset) setArtwork(asset.src, asset.id);
        return;
      }
      const removeAsset = event.target.closest("[data-remove-asset]");
      if (removeAsset) {
        removeArtwork(removeAsset.dataset.removeAsset);
        return;
      }
      const aiResult = event.target.closest("[data-ai-result]");
      if (aiResult) {
        const result = state.aiResults[Number(aiResult.dataset.aiResult)];
        if (!result?.design) return;
        Object.assign(state.design, {
          base: result.design.base,
          panel: result.design.panel,
          sleeve: result.design.sleeve,
          collar: result.design.collar,
          accent: result.design.accent,
          pattern: "solid",
        });
        state.rendererDirty = true;
        syncAll({ renderer: true });
        return;
      }
    });
  }

  function mount(root, options) {
    unmount();
    rootEl = root;
    backendUnavailableCleanup();
    state.disposed = false;
    state.design = defaultDesign();
    state.assets = [
      {
        id: "ema-sample",
        name: tr("sample"),
        src: "assets/images/ema/ema-logo.webp",
        builtin: true,
      },
    ];
    state.activeAssetId = "";
    state.modelId = "M26005";
    state.size = "M";
    state.view = "front";
    state.activeZone = "base";
    state.savedId = "";
    state.rotationY = 24;
    state.rotationX = -3;
    state.zoom = 1.06;
    state.aiResults = [];
    state.design.sleeveLength = currentModel().sleeve;
    state.design.fabric = currentModel().fabric;
    applyDraft(options?.draft || options?.productId ? {
      productId: options?.productId,
      ...(options?.draft || {}),
    } : null);
    renderStatic();
    active = { destroy: unmount };
  }

  function unmount() {
    state.disposed = true;
    stopAutoRotate();
    if (state.renderer) {
      state.renderer.destroy?.();
      state.renderer = null;
    }
    cleanupFns.forEach((fn) => fn());
    cleanupFns = [];
    rootEl = null;
    active = null;
  }

  function backendUnavailableCleanup() {
    // Reserved for future integrations; keeps unmount/re-mount deterministic.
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

  function openProductionSheet(design, meta = {}) {
    const title = "EMA Custom Production Sheet";
    const front = flatSvg(design, "front", { interactive: false });
    const back = flatSvg(design, "back", { interactive: false });
    const model = meta.model || currentModel();
    const measurementSize = meta.size || state.size;
    const measurements = currentMeasurements(measurementSize, model);
    const rows = [
      ["Model / construction", `${model.id} · ${localized(model.name)}`],
      ["Sleeve", model.sleeve === "long" ? "Long sleeve" : "Short sleeve"],
      ["Fabric", model.fabric],
      ["Size", measurementSize],
      ["Chest (reference)", `${measurements.chest} cm`],
      ["Body length (reference)", `${measurements.bodyLength} cm`],
      ["Sleeve length (reference)", `${measurements.sleeveLength} cm`],
      ["Body", design.base],
      ["Front panel", design.panel],
      ["Sleeves", design.sleeve],
      ["Collar", design.collar],
      ["Line colour", design.accent],
      ["Text", design.text || "—"],
      ["Number", design.number || "—"],
      ["Artwork", design.logo ? "Client artwork supplied" : "No artwork"],
      ["Artwork view", design.logoView],
      [
        "Artwork transform",
        `W ${Math.round(Number(design.logoScaleX || 1) * 100)}% · H ${Math.round(Number(design.logoScaleY || 1) * 100)}% · X ${Math.round(Number(design.logoX || 0) * 100)} · Y ${Math.round(Number(design.logoY || 0) * 100)} · ${Math.round(Number(design.logoRotation || 0))}°`,
      ],
    ];
    const html = `<!doctype html><html><head><meta charset="utf-8"><title>${esc(title)}</title><style>
      @page{size:A4;margin:14mm}*{box-sizing:border-box}body{font:13px/1.45 -apple-system,BlinkMacSystemFont,"Helvetica Neue",Arial,sans-serif;color:#151a16;margin:0;padding:28px}h1{font-size:28px;margin:0 0 4px}.kicker{font-size:11px;letter-spacing:.18em;font-weight:800;color:#6a716c}.top{display:flex;justify-content:space-between;border-bottom:2px solid #151a16;padding-bottom:18px}.meta{text-align:right}.grid{display:grid;grid-template-columns:1.2fr .8fr;gap:28px;margin-top:26px}.previews{display:grid;grid-template-columns:1fr 1fr;gap:10px;background:#f1f0ea;padding:18px;border-radius:4px}.previews svg{width:100%;height:auto}table{width:100%;border-collapse:collapse}td{padding:9px 7px;border-bottom:1px solid #d7d8d2}td:first-child{color:#68706a;width:46%}td:last-child{font-weight:700}.note{margin-top:18px;background:#e7ff82;padding:12px 14px;font-size:11px}.sheet{page-break-after:always}.sheet:last-child{page-break-after:auto}@media print{body{padding:0}}
      </style></head><body><div class="sheet"><div class="top"><div><div class="kicker">EMA / CUSTOM PRODUCTION</div><h1>${esc(title)}</h1><div>${esc(meta.product || currentProductName())}</div></div><div class="meta"><strong>${esc(meta.size || state.size)}</strong><br>${new Date().toLocaleDateString(language())}</div></div><div class="grid"><div class="previews">${front}${back}</div><div><table>${rows.map((row)=>`<tr><td>${esc(row[0])}</td><td>${esc(row[1])}</td></tr>`).join("")}</table><div class="note">Client artwork remains the property of the customer. Confirm fabric, size breakdown, colour references and artwork scale before production.</div></div></div></div></body></html>`;
    const popup = window.open("", "_blank", "width=1080,height=900");
    if (popup) {
      popup.document.open();
      popup.document.write(html);
      popup.document.close();
      popup.focus();
      setTimeout(() => popup.print(), 500);
    } else {
      downloadBlob(new Blob([html], { type: "text/html;charset=utf-8" }), "ema-production-sheet.html");
    }
  }

  function exportDraft() {
    return {
      modelId: state.modelId,
      productId: state.modelId,
      design: JSON.parse(JSON.stringify(state.design)),
      designId: state.savedId || "",
      size: state.size,
      measurements: currentMeasurements(),
      view: state.view,
      rotationY: state.rotationY,
      rotationX: state.rotationX,
      zoom: state.zoom,
    };
  }

  let active = null;
  window.VeloceStudio = {
    mount,
    unmount,
    exportDraft,
    previewMarkup: (design) => flatSvg(design || state.design, "front", { interactive: false }),
    openProductionSheet,
  };
})();
