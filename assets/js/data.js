(function () {
  let svgCounter = 0;

  const products = [
    {
      id: "apex-race",
      name: "Apex Race Jersey",
      category: "Road",
      collection: "Race Series",
      price: 128,
      badge: "Best seller",
      rating: 4.9,
      reviews: 86,
      summary: "A close-cut, breathable jersey engineered for fast days and long efforts.",
      description:
        "The Apex Race Jersey pairs featherweight Italian fabric with laser-cut sleeves and a race-position cut. Three rear pockets keep essentials secure without drag.",
      features: [
        "Lightweight recycled performance knit",
        "Laser-cut sleeve hems",
        "Three-pocket race layout",
        "UPF 40+ protection",
      ],
      sizes: ["XS", "S", "M", "L", "XL", "XXL"],
      fit: "Race fit",
      design: {
        base: "#e89a14",
        panel: "#f3a620",
        sleeve: "#e69612",
        collar: "#eda01a",
        accent: "#c94735",
        pattern: "solid",
        text: "ALLEZ",
        textColor: "#fffaf0",
        logo: "",
        view: "front",
        number: "",
      },
      translations: {
        zh: {
          name: "Apex 竞赛骑行服",
          collection: "竞赛系列",
          badge: "畅销款",
          summary: "贴合剪裁、透气升级，专为高速骑行与长距离全力以赴而设计。",
          description:
            "Apex 竞赛骑行服采用轻量意大利面料、激光切割袖口和竞赛姿态剪裁。后置三口袋稳固收纳补给，同时保持低风阻。",
          fit: "竞赛版型",
          features: [
            "轻量再生性能针织面料",
            "激光切割无痕袖口",
            "后置三口袋竞赛布局",
            "UPF 40+ 防晒保护",
          ],
        },
        de: {
          name: "Apex Race Trikot",
          collection: "Race-Serie",
          badge: "Bestseller",
          summary:
            "Eng anliegend, atmungsaktiv und für schnelle Fahrten sowie lange Belastungen entwickelt.",
          description:
            "Das Apex Race Trikot kombiniert leichtes italienisches Material mit lasergeschnittenen Ärmeln und einer Rennhaltungs-Passform. Drei Rückentaschen halten Proviant sicher und aerodynamisch.",
          fit: "Race-Passform",
          features: [
            "Leichtes Performance-Gestrick aus Recyclingfasern",
            "Lasergeschnittene Ärmelsäume",
            "Drei Rückentaschen für Rennen",
            "UPF-40+-Schutz",
          ],
        },
      },
    },
    {
      id: "ridge-gravel",
      name: "Ridge Gravel Jersey",
      category: "Gravel",
      collection: "All Terrain",
      price: 138,
      badge: "New",
      rating: 4.8,
      reviews: 42,
      summary: "Relaxed protection and durable texture for mixed-surface adventures.",
      description:
        "Built for gravel days, the Ridge Jersey uses a soft matte knit, deeper pockets and a slightly relaxed fit that moves naturally over rough terrain.",
      features: [
        "Abrasion-resistant matte knit",
        "Deep reinforced rear pockets",
        "Relaxed all-day fit",
        "UV protection for long days outside",
      ],
      sizes: ["XS", "S", "M", "L", "XL", "XXL"],
      fit: "Relaxed fit",
      design: {
        base: "#2c3a31",
        panel: "#e9d7a7",
        sleeve: "#404f42",
        collar: "#e9d7a7",
        accent: "#f4a361",
        pattern: "contour",
        text: "RIDGE",
        textColor: "#f8f4e8",
        logo: "",
        view: "front",
        number: "26",
      },
      translations: {
        zh: {
          name: "Ridge 砾石骑行服",
          collection: "全地形系列",
          badge: "新品",
          summary: "为混合路面探险提供更放松的版型、耐磨质感和全天候防护。",
          description:
            "Ridge 砾石骑行服采用柔软哑光面料、更深的后口袋和略宽松版型，在崎岖路面骑行时也能自然贴合身体动作。",
          fit: "宽松版型",
          features: [
            "耐磨哑光针织面料",
            "加深加固后口袋",
            "全天舒适宽松版型",
            "长时间户外骑行防晒保护",
          ],
        },
        de: {
          name: "Ridge Gravel Trikot",
          collection: "All Terrain",
          badge: "Neu",
          summary:
            "Lockere Passform, strapazierfähige Struktur und Schutz für Abenteuer auf unterschiedlichstem Untergrund.",
          description:
            "Das Ridge Gravel Trikot nutzt weiches, mattes Gestrick, tiefere Taschen und eine leicht lockere Passform für natürliche Bewegungsfreiheit auf rauen Strecken.",
          fit: "Lockere Passform",
          features: [
            "Abriebfestes mattes Gestrick",
            "Tiefe, verstärkte Rückentaschen",
            "Lockere Passform für lange Tage",
            "UV-Schutz für ausgedehnte Fahrten",
          ],
        },
      },
    },
    {
      id: "night-tempo",
      name: "Night Tempo Jersey",
      category: "Road",
      collection: "City After Dark",
      price: 132,
      badge: "Limited color",
      rating: 4.7,
      reviews: 31,
      summary: "A sharp evening jersey with reflective details and a tailored club fit.",
      description:
        "Designed for late laps and warm evenings, Night Tempo combines a tailored club fit with reflective rear piping and a breathable micro-mesh back panel.",
      features: [
        "Breathable micro-mesh back panel",
        "Reflective rear piping",
        "Tailored club fit",
        "Silicone gripper hem",
      ],
      sizes: ["XS", "S", "M", "L", "XL", "XXL"],
      fit: "Club fit",
      design: {
        base: "#161428",
        panel: "#5a45ff",
        sleeve: "#24213f",
        collar: "#ff5b35",
        accent: "#ff5b35",
        pattern: "dots",
        text: "TEMPO",
        textColor: "#ffffff",
        logo: "",
        view: "front",
        number: "88",
      },
      translations: {
        zh: {
          name: "Night Tempo 骑行服",
          collection: "城市夜骑系列",
          badge: "限量配色",
          summary: "利落的夜间骑行服，配有反光细节和贴合俱乐部骑行姿态的剪裁。",
          description:
            "Night Tempo 专为夜骑和温暖傍晚设计，将俱乐部剪裁与反光后滚边、透气微网后片结合在一起。",
          fit: "俱乐部版型",
          features: [
            "透气微网后片",
            "后侧反光滚边",
            "硅胶防滑下摆",
            "贴合俱乐部骑行剪裁",
          ],
        },
        de: {
          name: "Night Tempo Trikot",
          collection: "Stadt bei Nacht",
          badge: "Limitierte Farbe",
          summary:
            "Ein präzises Abendtrikot mit reflektierenden Details und einer Passform für Clubfahrten.",
          description:
            "Night Tempo wurde für späte Runden und warme Abende entwickelt und verbindet Club-Passform mit reflektierter Rückenpaspel und atmungsaktivem Micro-Mesh am Rücken.",
          fit: "Club-Passform",
          features: [
            "Atmungsaktives Micro-Mesh am Rücken",
            "Reflektierte Rückenpaspel",
            "Silikon-Gripper am Saum",
            "Zugeschnittene Club-Passform",
          ],
        },
      },
    },
  ];

  const patternLabels = {
    solid: { en: "Clean solid", zh: "纯色", de: "Vollton" },
    slash: { en: "Diagonal speed", zh: "斜向速度", de: "Diagonale" },
    contour: { en: "Contour bands", zh: "等高线", de: "Konturlinien" },
    dots: { en: "Micro dots", zh: "微点阵", de: "Mikropunkte" },
    checker: { en: "Race checker", zh: "竞速棋盘", de: "Rennkaro" },
    grid: { en: "Grid", zh: "网格", de: "Raster" },
  };

  const palettes = [
    {
      name: "Amber Atelier",
      base: "#e89a14",
      panel: "#f3a620",
      sleeve: "#e69612",
      collar: "#eda01a",
      accent: "#c94735",
      pattern: "solid",
      textColor: "#fffaf0",
    },
    {
      name: "Dune Stone",
      base: "#a8987b",
      panel: "#b8a88a",
      sleeve: "#a39478",
      collar: "#b1a184",
      accent: "#d5483e",
      pattern: "solid",
      textColor: "#fffaf0",
    },
    {
      name: "Ivory Alpine",
      base: "#e8e7de",
      panel: "#f1f0e8",
      sleeve: "#e5e4da",
      collar: "#efeee6",
      accent: "#d45042",
      pattern: "solid",
      textColor: "#20242a",
    },
    {
      name: "Sage Mist",
      base: "#b8c8b8",
      panel: "#c5d3c5",
      sleeve: "#b3c4b4",
      collar: "#c1d0c2",
      accent: "#d24b41",
      pattern: "solid",
      textColor: "#fffdf6",
    },
    {
      name: "Acid Monsoon",
      base: "#142f2b",
      panel: "#d9ff43",
      sleeve: "#1f4941",
      collar: "#f5f1e8",
      accent: "#d9ff43",
      pattern: "contour",
      textColor: "#0d1117",
    },
    {
      name: "Ultra Cobalt",
      base: "#181c54",
      panel: "#3a67ff",
      sleeve: "#243186",
      collar: "#ff784f",
      accent: "#ff784f",
      pattern: "checker",
      textColor: "#ffffff",
    },
    {
      name: "Desert Break",
      base: "#382a23",
      panel: "#f1d5a6",
      sleeve: "#594438",
      collar: "#ff6b3d",
      accent: "#ff6b3d",
      pattern: "contour",
      textColor: "#fff8eb",
    },
  ];

  function nextUid() {
    svgCounter += 1;
    return `j${svgCounter}`;
  }

  function makePattern(pattern, accent, uid) {
    if (!pattern || pattern === "solid") return "";
    if (pattern === "slash") {
      return `
        <pattern id="p-${uid}" width="28" height="28" patternUnits="userSpaceOnUse" patternTransform="rotate(-24)">
          <rect width="28" height="28" fill="#000" fill-opacity="0"/>
          <rect x="0" y="0" width="8" height="28" fill="${accent}" fill-opacity=".92"/>
        </pattern>`;
    }
    if (pattern === "dots") {
      return `
        <pattern id="p-${uid}" width="18" height="18" patternUnits="userSpaceOnUse">
          <circle cx="4" cy="4" r="2.3" fill="${accent}" fill-opacity=".82"/>
          <circle cx="13" cy="13" r="1.4" fill="${accent}" fill-opacity=".6"/>
        </pattern>`;
    }
    if (pattern === "checker") {
      return `
        <pattern id="p-${uid}" width="28" height="28" patternUnits="userSpaceOnUse">
          <rect width="14" height="14" fill="${accent}" fill-opacity=".9"/>
          <rect x="14" y="14" width="14" height="14" fill="${accent}" fill-opacity=".9"/>
        </pattern>`;
    }
    if (pattern === "grid") {
      return `
        <pattern id="p-${uid}" width="22" height="22" patternUnits="userSpaceOnUse">
          <path d="M22 0H0V22" fill="none" stroke="${accent}" stroke-width="1.6" stroke-opacity=".8"/>
        </pattern>`;
    }
    return "";
  }

  function makeContours(accent) {
    return `
      <g fill="none" stroke="${accent}" stroke-width="5" opacity=".82">
        <path d="M130 314 C225 270 370 362 476 302"/>
        <path d="M125 346 C230 298 365 392 482 334"/>
        <path d="M120 380 C235 326 368 422 486 366"/>
        <path d="M115 416 C238 358 374 446 490 400"/>
      </g>`;
  }

  function safeColor(value, fallback) {
    return typeof value === "string" && /^#[0-9a-f]{6}$/i.test(value) ? value : fallback;
  }

  function safeLogo(value) {
    return typeof value === "string" &&
      /^data:image\/(?:png|jpe?g|webp|gif|svg\+xml);base64,[a-z0-9+/=]+$/i.test(value)
      ? value
      : "";
  }

  function jerseySvg(design = {}, options = {}) {
    const uid = options.uid || nextUid();
    const source = design && typeof design === "object" ? design : {};
    const d = Object.assign(
      {
        base: "#0d1726",
        panel: "#b8a27e",
        sleeve: "#192a36",
        collar: "#cbb792",
        accent: "#b7795c",
        pattern: "slash",
        text: "VELOCE",
        textColor: "#fffaf0",
        logo: "",
        view: "front",
        number: "07",
      },
      source,
    );
    ["base", "panel", "sleeve", "collar", "accent", "textColor"].forEach((key) => {
      d[key] = safeColor(d[key], key === "textColor" ? "#ffffff" : "#0d1726");
    });
    if (!Object.prototype.hasOwnProperty.call(patternLabels, d.pattern)) d.pattern = "contour";
    d.text = typeof d.text === "string" ? d.text.slice(0, 12) : "";
    d.number = typeof d.number === "string" ? d.number.slice(0, 3) : "";
    d.logo = safeLogo(d.logo);
    d.view = d.view === "back" ? "back" : "front";
    const view = options.view || d.view || "front";
    const showShadow = options.shadow !== false;
    const bodyPath =
      "M220 88 C252 72 348 72 380 88 L450 119 L565 171 L512 306 L447 281 L447 459 C447 480 426 493 391 498 C337 506 263 506 209 498 C174 493 153 480 153 459 L153 281 L88 306 L35 171 L150 119 Z";
    const patternDef = makePattern(d.pattern, d.accent, uid);
    const safeText = escapeXml(d.text || "");
    const safeNumber = escapeXml(d.number || "");
    const isClientArtwork = Boolean(d.clientArtwork) && Boolean(d.logo);
    const logo =
      options.logoOverride !== undefined
        ? safeLogo(options.logoOverride)
        : d.logo
          ? isClientArtwork
            ? `<image href="${d.logo}" x="176" y="148" width="116" height="116" preserveAspectRatio="xMidYMid meet" opacity=".96"/>`
            : `<image href="${d.logo}" x="225" y="152" width="150" height="92" preserveAspectRatio="xMidYMid meet" opacity=".96"/>`
          : "";
    const backLogo = isClientArtwork
      ? `<image href="${d.logo}" x="205" y="140" width="190" height="190" preserveAspectRatio="xMidYMid meet" opacity=".96"/>`
      : "";
    const patternLayer =
      d.pattern === "contour"
        ? makeContours(d.accent)
        : patternDef
          ? `<rect x="120" y="80" width="360" height="440" fill="url(#p-${uid})" clip-path="url(#clip-${uid})"/>`
          : "";
    const frontContent = `
      <g clip-path="url(#clip-${uid})">
        ${patternLayer}
        <path d="M153 267 C222 294 378 294 447 267 L447 459 C447 480 426 493 391 498 C337 506 263 506 209 498 C174 493 153 480 153 459 Z" fill="url(#grad-${uid})" opacity=".46"/>
        <path d="M153 280 C186 312 190 400 181 495 M447 280 C414 312 410 400 419 495" fill="none" stroke="#ffffff" stroke-opacity=".16" stroke-width="3"/>
        ${logo}
        ${
          safeText
            ? `<text x="300" y="${logo ? 266 : 210}" text-anchor="middle" font-family="Arial Black, Arial, sans-serif" font-size="${logo ? 25 : 35}" font-weight="900" letter-spacing="4" fill="${d.textColor}">${safeText}</text>`
            : ""
        }
        <path d="M207 448 H393" stroke="${d.textColor}" stroke-opacity=".3" stroke-width="2"/>
      </g>
      <path d="M250 82 Q300 124 350 82 L368 98 Q300 158 232 98 Z" fill="${d.collar}"/>
      <path d="M300 127 L300 474" stroke="#000000" stroke-opacity=".2" stroke-width="3"/>
      <path d="M280 91 Q300 111 320 91" fill="none" stroke="${d.textColor}" stroke-opacity=".42" stroke-width="2"/>
    `;
    const backContent = `
      <g clip-path="url(#clip-${uid})">
        ${patternLayer}
        <path d="M153 267 C222 294 378 294 447 267 L447 459 C447 480 426 493 391 498 C337 506 263 506 209 498 C174 493 153 480 153 459 Z" fill="url(#grad-${uid})" opacity=".46"/>
        <path d="M153 280 C186 312 190 400 181 495 M447 280 C414 312 410 400 419 495" fill="none" stroke="#ffffff" stroke-opacity=".16" stroke-width="3"/>
        ${backLogo}
        ${safeText ? `<text x="300" y="${isClientArtwork ? 470 : 220}" text-anchor="middle" font-family="Arial Black, Arial, sans-serif" font-size="36" font-weight="900" letter-spacing="3" fill="${d.textColor}">${safeText}</text>` : ""}
        ${safeNumber ? `<text x="300" y="${isClientArtwork ? 470 : 360}" text-anchor="middle" font-family="Arial Black, Arial, sans-serif" font-size="${isClientArtwork ? 44 : 112}" font-weight="900" letter-spacing="-5" fill="${d.textColor}" opacity=".92">${safeNumber}</text>` : ""}
        <path d="M189 458 Q300 442 411 458 L404 493 Q300 509 196 493 Z" fill="#000" fill-opacity=".18"/>
        <path d="M258 448 V490 M342 448 V490" stroke="#ffffff" stroke-opacity=".23" stroke-width="2"/>
      </g>
      <path d="M250 82 Q300 116 350 82 L368 98 Q300 145 232 98 Z" fill="${d.collar}"/>
      <path d="M300 130 V474" stroke="#000000" stroke-opacity=".2" stroke-width="3"/>
    `;

    return `
      <svg class="jersey-svg" viewBox="0 0 600 600" role="img" aria-label="Custom cycling jersey ${view}" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <clipPath id="clip-${uid}">
            <path d="${bodyPath}"/>
          </clipPath>
          <linearGradient id="grad-${uid}" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stop-color="${d.panel}" stop-opacity=".85"/>
            <stop offset=".58" stop-color="${d.panel}" stop-opacity=".15"/>
            <stop offset="1" stop-color="${d.accent}" stop-opacity=".26"/>
          </linearGradient>
          ${patternDef}
          <filter id="shadow-${uid}" x="-25%" y="-25%" width="150%" height="160%">
            <feDropShadow dx="0" dy="22" stdDeviation="20" flood-color="#000000" flood-opacity=".26"/>
          </filter>
        </defs>
        ${
          showShadow
            ? `<ellipse cx="300" cy="528" rx="180" ry="18" fill="#000" opacity=".12"/>`
            : ""
        }
        <g filter="url(#shadow-${uid})">
          <path d="${bodyPath}" fill="${d.base}" stroke="#000000" stroke-opacity=".16" stroke-width="3"/>
          <path d="M150 119 L35 171 L88 306 L153 281 Z" fill="${d.sleeve}"/>
          <path d="M450 119 L565 171 L512 306 L447 281 Z" fill="${d.sleeve}"/>
          <path d="M40 170 L145 211 M560 170 L455 211" stroke="${d.accent}" stroke-width="9" stroke-opacity=".88"/>
          <path d="M88 306 L153 281 L153 259 L71 286 Z" fill="#000" fill-opacity=".16"/>
          <path d="M512 306 L447 281 L447 259 L529 286 Z" fill="#000" fill-opacity=".16"/>
          ${view === "back" ? backContent : frontContent}
        </g>
      </svg>`;
  }

  function escapeXml(value) {
    return String(value)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&apos;");
  }

  function localizeProduct(product, language = "en") {
    if (!product) return product;
    const translation = product.translations && product.translations[language];
    return translation ? Object.assign({}, product, translation) : product;
  }

  window.VeloceData = {
    brand: {
      name: "VELOCE",
      descriptor: "CUSTOM CYCLING APPAREL",
      demoEmail: "hello@veloce.example",
    },
    products,
    patternLabels,
    palettes,
    jerseySvg,
    nextUid,
    escapeXml,
    localizeProduct,
  };
})();
