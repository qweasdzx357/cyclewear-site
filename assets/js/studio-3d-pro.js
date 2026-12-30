(function () {
  "use strict";

  const TAU = Math.PI * 2;
  const DEG = Math.PI / 180;
  const FACE_TEXTURE_SIZE = 1024;
  const TOP_Y = 0.975;
  const BOTTOM_Y = -0.985;
  const TORSO_HEIGHT = TOP_Y - BOTTOM_Y;
  const SLEEVE_END_T = 0.962;
  const RAGLAN_END_T = 0.345;
  // Match the supplied race-fit product photography more closely. Keep the
  // tailored chest and depth, but use the photograph's shorter vertical
  // proportion so the jersey does not read as a stretched, bottle-shaped top.
  const MODEL_SCALE_X = 0.88;
  const MODEL_SCALE_Y = 0.82;
  const MODEL_SCALE_Z = 0.84;
  const SIZE_GRADES = {
    XS: { x: 0.935, y: 0.955, z: 0.94 },
    S: { x: 0.968, y: 0.98, z: 0.97 },
    M: { x: 1, y: 1, z: 1 },
    L: { x: 1.035, y: 1.02, z: 1.03 },
    XL: { x: 1.072, y: 1.04, z: 1.062 },
    "2XL": { x: 1.15, y: 1.02, z: 1.10 },
    "3XL": { x: 1.19, y: 1.035, z: 1.14 },
    "4XL": { x: 1.23, y: 1.05, z: 1.18 },
    "5XL": { x: 1.27, y: 1.065, z: 1.22 },
    "6XL": { x: 1.31, y: 1.08, z: 1.26 },
  };
  const FIT_GRADES = {
    race: { x: 1, y: 1, z: 1 },
    club: { x: 1.025, y: 1.005, z: 1.018 },
    relaxed: { x: 1.06, y: 1.012, z: 1.042 },
  };
  const FABRIC_FINISHES = {
    aero_mesh: { roughness: 0.70, sheen: 0.32, bodyBump: 0.072, sleeveBump: 0.078, sideBump: 0.052 },
    matte_knit: { roughness: 0.91, sheen: 0.12, bodyBump: 0.038, sleeveBump: 0.044, sideBump: 0.028 },
    soft_rib: { roughness: 0.82, sheen: 0.22, bodyBump: 0.050, sleeveBump: 0.058, sideBump: 0.040 },
  };

  function gradeScale(design) {
    const size = SIZE_GRADES[design.size] || SIZE_GRADES.M;
    const fit = FIT_GRADES[design.fit] || FIT_GRADES.race;
    return { x: size.x * fit.x, y: size.y * fit.y, z: size.z * fit.z };
  }

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  function smoothstep(edge0, edge1, value) {
    const t = clamp((value - edge0) / (edge1 - edge0), 0, 1);
    return t * t * (3 - 2 * t);
  }

  function mix(a, b, t) {
    return a + (b - a) * t;
  }

  function profile(value, keys) {
    if (value <= keys[0][0]) return keys[0][1];
    for (let index = 1; index < keys.length; index += 1) {
      if (value > keys[index][0]) continue;
      const a = keys[index - 1];
      const b = keys[index];
      const before = keys[Math.max(0, index - 2)];
      const after = keys[Math.min(keys.length - 1, index + 1)];
      const span = b[0] - a[0] || 1;
      const t = clamp((value - a[0]) / span, 0, 1);
      // Cubic Hermite with Catmull-Rom tangents. The former per-segment
      // smoothstep flattened the slope at every key, leaving horizontal
      // shoulder terraces and sleeve ripples visible in grazing light.
      const m1 =
        index === 1
          ? (b[1] - a[1]) / span
          : (b[1] - before[1]) / (b[0] - before[0] || 1);
      const m2 =
        index === keys.length - 1
          ? (b[1] - a[1]) / span
          : (after[1] - a[1]) / (after[0] - a[0] || 1);
      const t2 = t * t;
      const t3 = t2 * t;
      return (
        (2 * t3 - 3 * t2 + 1) * a[1] +
        (t3 - 2 * t2 + t) * span * m1 +
        (-2 * t3 + 3 * t2) * b[1] +
        (t3 - t2) * span * m2
      );
    }
    return keys[keys.length - 1][1];
  }

  function safeColor(value, fallback) {
    return typeof value === "string" && /^#[0-9a-f]{6}$/i.test(value) ? value : fallback;
  }

  function safeLogo(value) {
    if (typeof value !== "string") return "";
    const bundled = /^assets\/images\/(?:client|ema)\/[a-z0-9._/-]+\.(?:png|jpe?g|webp|gif|svg)$/i.test(value);
    const uploaded = /^data:image\/(?:png|jpe?g|webp|gif|svg\+xml);base64,[a-z0-9+/=]+$/i.test(value);
    return bundled || uploaded ? value : "";
  }

  function safeNumber(value, min, max, fallback) {
    const number = Number(value);
    return Number.isFinite(number) ? Math.min(max, Math.max(min, number)) : fallback;
  }

  function placeWithinBounds(base, normalized, min, max) {
    const value = safeNumber(normalized, -1, 1, 0);
    if (value < 0) return base + value * (base - min);
    return base + value * (max - base);
  }

  function sanitizeDesign(source) {
    const input = source && typeof source === "object" ? source : {};
    const patterns = ["solid", "slash", "contour", "dots", "checker", "grid"];
    const placementViews = ["front", "back", "both"];
    const clientArtwork = Boolean(input.clientArtwork);
    return {
      base: safeColor(input.base, "#e89a14"),
      panel: safeColor(input.panel, "#f3a620"),
      sleeve: safeColor(input.sleeve, "#e69612"),
      collar: safeColor(input.collar, "#eda01a"),
      accent: safeColor(input.accent, "#c94735"),
      pattern: patterns.includes(input.pattern) ? input.pattern : "solid",
      text: typeof input.text === "string" ? input.text.slice(0, 12) : "",
      textColor: safeColor(input.textColor, "#fffaf0"),
      number: typeof input.number === "string" ? input.number.slice(0, 3) : "",
      logo: safeLogo(input.logo),
      clientArtwork,
      logoView: placementViews.includes(input.logoView) ? input.logoView : clientArtwork ? "both" : "front",
      logoX: safeNumber(input.logoX, -1, 1, 0),
      logoY: safeNumber(input.logoY, -1, 1, 0),
      logoScale: safeNumber(input.logoScale, 0.35, 1.8, 1),
      logoScaleX: safeNumber(input.logoScaleX, 0.35, 1.8, safeNumber(input.logoScale, 0.35, 1.8, 1)),
      logoScaleY: safeNumber(input.logoScaleY, 0.35, 1.8, safeNumber(input.logoScale, 0.35, 1.8, 1)),
      logoRotation: safeNumber(input.logoRotation, -180, 180, 0),
      textView: placementViews.includes(input.textView) ? input.textView : "both",
      textX: safeNumber(input.textX, -1, 1, 0),
      textY: safeNumber(input.textY, -1, 1, 0),
      textScale: safeNumber(input.textScale, 0.6, 1.4, 1),
      textRotation: safeNumber(input.textRotation, -30, 30, 0),
      size: Object.prototype.hasOwnProperty.call(SIZE_GRADES, input.size) ? input.size : "M",
      fit: Object.prototype.hasOwnProperty.call(FIT_GRADES, input.fit) ? input.fit : "race",
      fabric: Object.prototype.hasOwnProperty.call(FABRIC_FINISHES, input.fabric) ? input.fabric : "aero_mesh",
      sleeveLength: input.sleeveLength === "long" ? "long" : "short",
      modelId: typeof input.modelId === "string" ? input.modelId.slice(0, 24) : "",
    };
  }

  // A race-cut jersey is not a straight cylinder. The upper chest carries the
  // shoulder blades, the lower ribcage draws inward, and the hem returns
  // slightly over the hips. These calibrated sections produce that tailored
  // hourglass in silhouette while keeping the garment roomy enough to wear.
  const torsoWidth = [
    [0, 0.160],
    [0.008, 0.170],
    [0.018, 0.198],
    [0.032, 0.310],
    [0.050, 0.390],
    [0.072, 0.450],
    [0.097, 0.480],
    [0.128, 0.490],
    [0.165, 0.498],
    [0.205, 0.505],
    [0.252, 0.508],
    [0.315, 0.500],
    [0.390, 0.470],
    [0.470, 0.445],
    [0.560, 0.430],
    [0.660, 0.430],
    [0.760, 0.452],
    [0.850, 0.466],
    [0.930, 0.515],
    [1, 0.540],
  ];

  const torsoDepth = [
    [0, 0.118],
    [0.015, 0.150],
    [0.045, 0.205],
    [0.090, 0.232],
    [0.150, 0.261],
    [0.235, 0.280],
    [0.330, 0.274],
    [0.450, 0.249],
    [0.580, 0.226],
    [0.710, 0.211],
    [0.820, 0.207],
    [0.920, 0.219],
    [1, 0.232],
  ];

  function torsoSurface(t, phi) {
    const width = profile(t, torsoWidth);
    const depth = profile(t, torsoDepth);
    const sinPhi = Math.sin(phi);
    const cosPhi = Math.cos(phi);
    // Exact super-ellipse parameterisation of the same section used by the
    // baked jersey field. Zipper, pockets and hem now sit on the visible cloth
    // rather than floating above an older, slightly different torso.
    const exponent = 2 / 2.28;
    let x = width * Math.sign(sinPhi) * Math.pow(Math.abs(sinPhi), exponent);
    let z = depth * Math.sign(cosPhi) * Math.pow(Math.abs(cosPhi), exponent);
    // Low-amplitude tension folds give the knit real drape under grazing light.
    // They are concentrated along the flanks and released before the bonded
    // hem so the outline stays tailored rather than rippled.
    const flank = Math.exp(-Math.pow((Math.abs(sinPhi) - 0.94) / 0.34, 2));
    const bodyFold = Math.sin(t * 21.5 + Math.sin(phi * 2.0) * 2.1);
    const bodyFoldFine = Math.sin(t * 38.0 + phi * 3.4);
    const foldFade =
      smoothstep(0.34, 0.56, t) * (1 - smoothstep(0.895, 0.975, t));
    const dr = (bodyFold * 0.0032 + bodyFoldFine * 0.0013) * flank * foldFade;
    x += sinPhi * dr;
    z += cosPhi * dr;
    // A real crew neck sits lower at the front and higher at the nape. Blend
    // that tilt into the first rows so the shoulder flows into the neckline
    // instead of ending in a flat, bottle-cap-like top.
    const neckBlend = 1 - Math.min(1, t / 0.16);
    const neckTilt = -0.026 * cosPhi * neckBlend * neckBlend;
    // The rear hem drops a little below the front like a proper race jersey.
    // A smooth blend keeps the side seam and pocket UVs continuous.
    const hemBlend = smoothstep(0.76, 1, t);
    const hemDrop = -0.045 * hemBlend * (0.5 - 0.5 * cosPhi);
    const y = TOP_Y - TORSO_HEIGHT * t + neckTilt + hemDrop;
    const outward = normalizeVector([sinPhi, 0, cosPhi]);
    return {
      position: [x, y, z],
      outward,
    };
  }

  function normalizeVector(vector) {
    const length = Math.hypot(vector[0], vector[1], vector[2]) || 1;
    return [vector[0] / length, vector[1] / length, vector[2] / length];
  }

  function quadratic(a, b, c, t) {
    const inv = 1 - t;
    return [
      inv * inv * a[0] + 2 * inv * t * b[0] + t * t * c[0],
      inv * inv * a[1] + 2 * inv * t * b[1] + t * t * c[1],
      inv * inv * a[2] + 2 * inv * t * b[2] + t * t * c[2],
    ];
  }

  function quadraticDerivative(a, b, c, t) {
    return [
      2 * (1 - t) * (b[0] - a[0]) + 2 * t * (c[0] - b[0]),
      2 * (1 - t) * (b[1] - a[1]) + 2 * t * (c[1] - b[1]),
      2 * (1 - t) * (b[2] - a[2]) + 2 * t * (c[2] - b[2]),
    ];
  }

  function cubic(a, b, c, d, t) {
    const inv = 1 - t;
    return [
      inv * inv * inv * a[0] + 3 * inv * inv * t * b[0] + 3 * inv * t * t * c[0] + t * t * t * d[0],
      inv * inv * inv * a[1] + 3 * inv * inv * t * b[1] + 3 * inv * t * t * c[1] + t * t * t * d[1],
      inv * inv * inv * a[2] + 3 * inv * inv * t * b[2] + 3 * inv * t * t * c[2] + t * t * t * d[2],
    ];
  }

  function cubicDerivative(a, b, c, d, t) {
    const inv = 1 - t;
    return [
      3 * inv * inv * (b[0] - a[0]) + 6 * inv * t * (c[0] - b[0]) + 3 * t * t * (d[0] - c[0]),
      3 * inv * inv * (b[1] - a[1]) + 6 * inv * t * (c[1] - b[1]) + 3 * t * t * (d[1] - c[1]),
      3 * inv * inv * (b[2] - a[2]) + 6 * inv * t * (c[2] - b[2]) + 3 * t * t * (d[2] - c[2]),
    ];
  }

  function sleeveFrame(side, t) {
    // The client's short-sleeve construction has a rounded, voluminous cap
    // that holds its shape over the upper arm before dropping to a clean cuff.
    // Use a cubic arm path instead of a straight diagonal so the puff remains
    // visible from the front and three-quarter views.
    const p0 = [side * 0.355, 0.735, -0.006];
    const p1 = [side * 0.590, 0.650, -0.016];
    const p2 = [side * 0.758, 0.355, -0.027];
    const p3 = [side * 0.735, 0.070, -0.034];
    const center = cubic(p0, p1, p2, p3, t);
    const tangent = normalizeVector(cubicDerivative(p0, p1, p2, p3, t));
    const across = normalizeVector([side * -tangent[1], side * tangent[0], 0]);
    const depth = normalizeVector([
      tangent[1] * across[2] - tangent[2] * across[1],
      tangent[2] * across[0] - tangent[0] * across[2],
      tangent[0] * across[1] - tangent[1] * across[0],
    ]);
    return { center, tangent, across, depth };
  }

  function sleeveRadius(t) {
    // A soft balloon through the upper arm, tightening into the bonded cuff.
    // The start stays inside the torso so the cap joins without a visible rim.
    return profile(t, [
      [-0.14, 0.102],
      [-0.04, 0.128],
      [0.03, 0.150],
      [0.12, 0.159],
      [0.24, 0.157],
      [0.40, 0.148],
      [0.58, 0.137],
      [0.74, 0.124],
      [0.88, 0.114],
      [1, 0.106],
    ]);
  }

  function sleeveSurface(side, t, u, extraRadius) {
    const angle = u * TAU;
    const frame = sleeveFrame(side, t);
    const radiusW = sleeveRadius(t) + (extraRadius || 0);
    const radiusD = radiusW * 0.86;
    const cosU = Math.cos(angle);
    const sinU = Math.sin(angle);
    const foldFade =
      smoothstep(0.22, 0.52, t) * (1 - smoothstep(0.92, 0.995, t));
    const compression =
      (Math.sin(t * 24 + cosU * 2.1 + sinU * 1.2) * 0.0019 +
        Math.sin(t * 37 - cosU * 3.0) * 0.0007) *
      foldFade;
    // Slight radial gathers preserve the sewn puff-sleeve volume rather than
    // reading as a smooth plastic tube.
    const capGather = Math.exp(-Math.pow((t - 0.22) / 0.17, 2));
    const cuffGather = Math.exp(-Math.pow((t - 0.91) / 0.065, 2));
    const gathering =
      Math.sin(angle * 7 + t * 3.2) * capGather * 0.0024 +
      Math.sin(angle * 9 - t * 2.4) * cuffGather * 0.00135;
    const point = [
      frame.center[0] +
        frame.across[0] * (radiusW + compression + gathering) * cosU +
        frame.depth[0] * (radiusD + compression + gathering) * sinU,
      frame.center[1] +
        frame.across[1] * (radiusW + compression + gathering) * cosU +
        frame.depth[1] * (radiusD + compression + gathering) * sinU,
      frame.center[2] +
        frame.across[2] * (radiusW + compression + gathering) * cosU +
        frame.depth[2] * (radiusD + compression + gathering) * sinU,
    ];
    return {
      position: point,
      outward: [
        frame.across[0] * cosU + frame.depth[0] * sinU,
        frame.across[1] * cosU + frame.depth[1] * sinU,
        frame.across[2] * cosU + frame.depth[2] * sinU,
      ],
      tangent: frame.tangent,
      center: frame.center,
      radiusW,
      radiusD,
    };
  }

  function longSleeveFrame(side, t) {
    // A quiet, slightly bent arm path keeps the long-sleeve preview close to
    // the supplied EMA mockups without pretending to be a fitted avatar.
    const p0 = [side * 0.365, 0.720, -0.008];
    const p1 = [side * 0.595, 0.390, -0.016];
    const p2 = [side * 0.510, -0.475, -0.028];
    const center = quadratic(p0, p1, p2, t);
    const tangent = normalizeVector(quadraticDerivative(p0, p1, p2, t));
    const across = normalizeVector([side * -tangent[1], side * tangent[0], 0]);
    const depth = normalizeVector([
      tangent[1] * across[2] - tangent[2] * across[1],
      tangent[2] * across[0] - tangent[0] * across[2],
      tangent[0] * across[1] - tangent[1] * across[0],
    ]);
    return { center, tangent, across, depth };
  }

  function longSleeveRadius(t) {
    return profile(t, [
      [-0.14, 0.102],
      [-0.04, 0.128],
      [0.04, 0.140],
      [0.18, 0.132],
      [0.40, 0.118],
      [0.62, 0.101],
      [0.80, 0.087],
      [0.94, 0.077],
      [1, 0.074],
    ]);
  }

  function longSleeveSurface(side, t, u, extraRadius) {
    const angle = u * TAU;
    const frame = longSleeveFrame(side, t);
    const radiusW = longSleeveRadius(t) + (extraRadius || 0);
    const radiusD = radiusW * 0.84;
    const cosU = Math.cos(angle);
    const sinU = Math.sin(angle);
    const foldFade = smoothstep(0.20, 0.45, t) * (1 - smoothstep(0.94, 0.995, t));
    const compression =
      (Math.sin(t * 22 + cosU * 1.9 + sinU * 1.1) * 0.0015 +
        Math.sin(t * 41 - cosU * 2.7) * 0.0005) *
      foldFade;
    return {
      position: [
        frame.center[0] + frame.across[0] * (radiusW + compression) * cosU + frame.depth[0] * (radiusD + compression) * sinU,
        frame.center[1] + frame.across[1] * (radiusW + compression) * cosU + frame.depth[1] * (radiusD + compression) * sinU,
        frame.center[2] + frame.across[2] * (radiusW + compression) * cosU + frame.depth[2] * (radiusD + compression) * sinU,
      ],
      outward: [
        frame.across[0] * cosU + frame.depth[0] * sinU,
        frame.across[1] * cosU + frame.depth[1] * sinU,
        frame.across[2] * cosU + frame.depth[2] * sinU,
      ],
      tangent: frame.tangent,
      center: frame.center,
      radiusW,
      radiusD,
    };
  }

  function buildLongSleeveGeometry(side, tStart, tEnd, extraRadius, radialOffset) {
    const start = tStart === undefined ? -0.12 : tStart;
    const end = tEnd === undefined ? 1 : tEnd;
    return buildGridGeometry(
      92,
      96,
      (v, u) => {
        const t = mix(start, end, v);
        const surface = longSleeveSurface(side, t, u, extraRadius || 0);
        if (!radialOffset) return surface.position;
        return [
          surface.position[0] + surface.outward[0] * radialOffset,
          surface.position[1] + surface.outward[1] * radialOffset,
          surface.position[2] + surface.outward[2] * radialOffset,
        ];
      },
      (v, u) => [u * 2, mix(start, end, v)],
    );
  }

  function buildLongSleeveInteriorGeometry(side) {
    return buildGridGeometry(
      10,
      64,
      (v, u) => {
        const angle = u * TAU;
        const frame = longSleeveFrame(side, 1);
        const cosU = Math.cos(angle);
        const sinU = Math.sin(angle);
        const radiusW = longSleeveRadius(1) * mix(0.96, 0.80, v);
        const radiusD = radiusW * 0.84;
        const depth = 0.007 + v * 0.050;
        return [
          frame.center[0] - frame.tangent[0] * depth + frame.across[0] * radiusW * cosU + frame.depth[0] * radiusD * sinU,
          frame.center[1] - frame.tangent[1] * depth + frame.across[1] * radiusW * cosU + frame.depth[1] * radiusD * sinU,
          frame.center[2] - frame.tangent[2] * depth + frame.across[2] * radiusW * cosU + frame.depth[2] * radiusD * sinU,
        ];
      },
      (v, u) => [u * 3, v],
    );
  }

  function torsoImplicit(x, y, z) {
    const t = clamp((TOP_Y - y) / TORSO_HEIGHT, 0, 1);
    const width = profile(t, torsoWidth);
    const depth = profile(t, torsoDepth);
    return (
      Math.pow(Math.abs(x / width), 2.28) +
      Math.pow(Math.abs(z / depth), 2.28)
    );
  }

  function buildArmholeTrimPoints(side) {
    // Trace the sleeve/torso intersection and cover its sampling stair-steps
    // with a bonded armhole seam. This turns the raw union of two clean lofts
    // into a deliberate set-in construction detail.
    const points = [];
    const a = new THREE.Vector3();
    const b = new THREE.Vector3();
    for (let index = 0; index < 72; index += 1) {
      const u = index / 72;
      let low = 0;
      let high = 0.72;
      for (let step = 1; step <= 36; step += 1) {
        const t = (step / 36) * 0.72;
        a.set(...sleeveSurface(side, t, u).position);
        if (torsoImplicit(a.x, a.y, a.z) < 1) low = t;
        else {
          high = t;
          break;
        }
      }
      if (high <= low) continue;
      for (let iteration = 0; iteration < 10; iteration += 1) {
        const mid = (low + high) * 0.5;
        a.set(...sleeveSurface(side, mid, u).position);
        if (torsoImplicit(a.x, a.y, a.z) < 1) low = mid;
        else high = mid;
      }
      b.set(...sleeveSurface(side, (low + high) * 0.5, u).position);
      points.push(b.clone());
    }
    return points;
  }

  function buildGridGeometry(rows, cols, sample, uvSample) {
    const positions = new Float32Array((rows + 1) * (cols + 1) * 3);
    const uvs = new Float32Array((rows + 1) * (cols + 1) * 2);
    const indices = [];
    let offset3 = 0;
    let offset2 = 0;
    for (let row = 0; row <= rows; row += 1) {
      const v = row / rows;
      for (let col = 0; col <= cols; col += 1) {
        const u = col / cols;
        const position = sample(v, u);
        positions[offset3] = position[0];
        positions[offset3 + 1] = position[1];
        positions[offset3 + 2] = position[2];
        const uv = uvSample ? uvSample(v, u) : [u, 1 - v];
        uvs[offset2] = uv[0];
        uvs[offset2 + 1] = uv[1];
        offset3 += 3;
        offset2 += 2;
      }
    }
    for (let row = 0; row < rows; row += 1) {
      for (let col = 0; col < cols; col += 1) {
        const a = row * (cols + 1) + col;
        const b = (row + 1) * (cols + 1) + col;
        const c = row * (cols + 1) + col + 1;
        const d = (row + 1) * (cols + 1) + col + 1;
        indices.push(a, b, c, c, b, d);
      }
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    return geometry;
  }

  function buildTorsoGeometry() {
    const rows = 152;
    const cols = 184;
    const geometry = buildGridGeometry(
      rows,
      cols,
      (t, u) => {
        const phi = -Math.PI + u * TAU;
        return torsoSurface(t, phi).position;
      },
      (t, u) => {
        const phi = -Math.PI + u * TAU;
        const front = Math.cos(phi) >= 0;
        const sideCoord = front ? 0.5 + 0.5 * Math.sin(phi) : 0.5 - 0.5 * Math.sin(phi);
        return [front ? 0.012 + sideCoord * 0.476 : 0.512 + sideCoord * 0.476, 1 - t];
      },
    );
    // Raglan yokes are encoded as a smooth vertex mask and blended in the
    // shader. A geometric overlay showed stair-stepped colour edges; the mask
    // colours the actual continuous torso surface and meets the sleeves
    // without gaps, z-fighting or pasted-on shoulder patches.
    const raglan = new Float32Array((rows + 1) * (cols + 1));
    const tEnd = RAGLAN_END_T;
    for (let row = 0; row <= rows; row += 1) {
      const t = row / rows;
      const tFade = 1 - smoothstep(tEnd - 0.026, tEnd + 0.018, t);
      for (let col = 0; col <= cols; col += 1) {
        const phi = -Math.PI + (col / cols) * TAU;
        const side = Math.sin(phi) >= 0 ? 1 : -1;
        const distanceFromSide = Math.abs(phi - side * Math.PI * 0.5);
        const v = clamp(t / tEnd, 0, 1);
        const delta = mix(1.05, 0.014, Math.pow(v, 2.5));
        const feather = mix(0.035, 0.06, v);
        const inside = 1 - smoothstep(delta - feather, delta + feather, distanceFromSide);
        raglan[row * (cols + 1) + col] = inside * tFade;
      }
    }
    geometry.setAttribute("aRaglan", new THREE.BufferAttribute(raglan, 1));
    return geometry;
  }

  function buildUnifiedJerseyGeometry() {
    const metadata = window.VeloceJerseyUnifiedMesh;
    if (!metadata || typeof window.atob !== "function") return null;
    try {
      const binary = window.atob(metadata.payload);
      const bytes = new Uint8Array(binary.length);
      for (let index = 0; index < binary.length; index += 1) {
        bytes[index] = binary.charCodeAt(index);
      }
      const totalBytes =
        metadata.vertexBytes +
        metadata.normalBytes +
        metadata.uvBytes +
        metadata.maskBytes +
        metadata.indexBytes;
      const buffer = new ArrayBuffer(totalBytes);
      const target = new Uint8Array(buffer);
      target.set(bytes.subarray(0, totalBytes));
      const positions = new Float32Array(buffer, 0, metadata.vertexCount * 3);
      const normals = new Float32Array(
        buffer,
        metadata.vertexBytes,
        metadata.vertexCount * 3,
      );
      const uvOffset = metadata.vertexBytes + metadata.normalBytes;
      const uvs = new Float32Array(buffer, uvOffset, metadata.vertexCount * 2);
      const maskOffset = uvOffset + metadata.uvBytes;
      const masks = new Float32Array(buffer, maskOffset, metadata.vertexCount * 4);
      const indices = new Uint32Array(
        buffer,
        maskOffset + metadata.maskBytes,
        metadata.indexCount,
      );
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
      geometry.setAttribute("normal", new THREE.BufferAttribute(normals, 3));
      geometry.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
      geometry.setAttribute(
        "aSleeve",
        new THREE.BufferAttribute(masks.subarray(0, metadata.vertexCount * 4), 4),
      );
      geometry.setIndex(new THREE.BufferAttribute(indices, 1));
      geometry.computeBoundingBox();
      geometry.computeBoundingSphere();
      return geometry;
    } catch (_error) {
      return null;
    }
  }

  function buildSleeveGeometry(side, tStart, tEnd, extraRadius, radialOffset) {
    // Start the loft inside the torso volume. The open sleeve-head boundary
    // stays buried under the continuous raglan yoke, so no cuff-like flap can
    // appear when the garment is viewed square-on.
    const start = tStart === undefined ? -0.12 : tStart;
    const end = tEnd === undefined ? 1 : tEnd;
    return buildGridGeometry(
      76,
      96,
      (v, u) => {
        const t = mix(start, end, v);
        const surface = sleeveSurface(side, t, u, extraRadius || 0);
        if (!radialOffset) return surface.position;
        return [
          surface.position[0] + surface.outward[0] * radialOffset,
          surface.position[1] + surface.outward[1] * radialOffset,
          surface.position[2] + surface.outward[2] * radialOffset,
        ];
      },
      (v, u) => [u * 2, mix(start, end, v)],
    );
  }

  function buildSleeveCapGeometry(side) {
    const segments = 56;
    const t = SLEEVE_END_T;
    const frame = sleeveFrame(side, t);
    const center = frame.center;
    const positions = new Float32Array((segments + 2) * 3);
    const uvs = new Float32Array((segments + 2) * 2);
    const indices = [];
    const radiusW = sleeveRadius(t) * 0.985;
    const radiusD = radiusW * 0.86;
    const lift = 0.0018;
    const centerX = center[0] + frame.tangent[0] * lift;
    const centerY = center[1] + frame.tangent[1] * lift;
    const centerZ = center[2] + frame.tangent[2] * lift;
    positions[0] = centerX;
    positions[1] = centerY;
    positions[2] = centerZ;
    uvs[0] = 0.5;
    uvs[1] = 0.5;
    for (let index = 0; index <= segments; index += 1) {
      const angle = (index / segments) * TAU;
      const cosU = Math.cos(angle);
      const sinU = Math.sin(angle);
      const offset = 3 + index * 3;
      positions[offset] =
        centerX +
        frame.across[0] * radiusW * cosU +
        frame.depth[0] * radiusD * sinU;
      positions[offset + 1] =
        centerY +
        frame.across[1] * radiusW * cosU +
        frame.depth[1] * radiusD * sinU;
      positions[offset + 2] =
        centerZ +
        frame.across[2] * radiusW * cosU +
        frame.depth[2] * radiusD * sinU;
      const uvOffset = 2 + index * 2;
      uvs[uvOffset] = 0.5 + cosU * 0.5;
      uvs[uvOffset + 1] = 0.5 + sinU * 0.5;
      if (index < segments) indices.push(0, index + 2, index + 1);
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    return geometry;
  }

  function buildSleeveInteriorGeometry(side) {
    // A real turned-in lining: begin just below the outer cuff rim and travel
    // back up the sleeve. It gives the opening genuine depth from every angle
    // instead of reading as a painted dark band.
    return buildGridGeometry(
      8,
      64,
      (v, u) => {
        const angle = u * TAU;
        const frame = sleeveFrame(side, 1);
        const cosU = Math.cos(angle);
        const sinU = Math.sin(angle);
        const radiusW = sleeveRadius(1) * mix(0.965, 0.88, v);
        const radiusD = radiusW * 0.86;
        const depth = 0.007 + v * 0.052;
        return [
          frame.center[0] -
            frame.tangent[0] * depth +
            frame.across[0] * radiusW * cosU +
            frame.depth[0] * radiusD * sinU,
          frame.center[1] -
            frame.tangent[1] * depth +
            frame.across[1] * radiusW * cosU +
            frame.depth[1] * radiusD * sinU,
          frame.center[2] -
            frame.tangent[2] * depth +
            frame.across[2] * radiusW * cosU +
            frame.depth[2] * radiusD * sinU,
        ];
      },
      (v, u) => [u * 3, v],
    );
  }

  const COLLAR_GAP = 0.085;

  function collarBase(phi) {
    const cosine = Math.cos(phi);
    const frontDip = Math.pow(Math.max(0, cosine), 6);
    return {
      y: 0.973 - 0.028 * cosine,
      // Match the structured zip collar in the product photography while
      // keeping the centre-front notch open for the slider.
      height: 0.106 + 0.004 * cosine - 0.016 * frontDip,
    };
  }

  function buildCollarGeometry() {
    // A structured stand collar: broad at the neckline, gently gathered inward
    // at the top, with a softly rolled edge rather than a flat pipe.
    return buildGridGeometry(
      22,
      104,
      (v, u) => {
        // Leave a clean centre-front opening for the zip to pass through.
        const phi = mix(COLLAR_GAP, TAU - COLLAR_GAP, u);
        const base = collarBase(phi);
        const roll = Math.sin(v * Math.PI);
        const rx = mix(0.1760, 0.1590, v) + roll * 0.0018;
        const rz = mix(0.1190, 0.1060, v) + roll * 0.0013;
        return [
          rx * Math.sin(phi),
          base.y + base.height * v - roll * 0.0007,
          rz * Math.cos(phi),
        ];
      },
      (v, u) => [u * 3.2, v],
    );
  }

  function buildCollarRollGeometry() {
    const points = [];
    for (let index = 0; index <= 64; index += 1) {
      const phi = mix(COLLAR_GAP, TAU - COLLAR_GAP, index / 64);
      const base = collarBase(phi);
      points.push(
        new THREE.Vector3(
          0.1590 * Math.sin(phi),
          base.y + base.height + 0.0007,
          0.1060 * Math.cos(phi),
        ),
      );
    }
    const curve = new THREE.CatmullRomCurve3(points, false, "centripetal");
    return new THREE.TubeGeometry(curve, 144, 0.0026, 10, false);
  }

  function buildCollarInnerGeometry() {
    // A short, shaded inner wall gives the opening real depth and prevents the
    // bright outer band from reading as a flat strip.
    return buildGridGeometry(
      10,
      104,
      (v, u) => {
        const phi = mix(COLLAR_GAP, TAU - COLLAR_GAP, u);
        const base = collarBase(phi);
        const rx = mix(0.1590, 0.1720, v);
        const rz = mix(0.1060, 0.1160, v);
        return [
          rx * Math.sin(phi),
          base.y + base.height - v * (base.height + 0.015),
          rz * Math.cos(phi),
        ];
      },
      (v, u) => [u * 3.2, v * 0.4],
    );
  }

  function buildHemBandGeometry() {
    return buildGridGeometry(
      8,
      112,
      (v, u) => {
        const t = mix(0.981, 0.998, v);
        const phi = -Math.PI + u * TAU;
        const surface = torsoSurface(t, phi);
        const lift = 0.0022;
        return [
          surface.position[0] + surface.outward[0] * lift,
          surface.position[1],
          surface.position[2] + surface.outward[2] * lift,
        ];
      },
      (v, u) => [u * 7, v * 0.7],
    );
  }

  function buildHemWellGeometry() {
    // Close the open hem with a fan that follows the actual dropped rear
    // pattern instead of a flat ellipse. The old independent ellipse became
    // visible as two little tabs once the torso was given a fitted hem.
    const segments = 128;
    const positions = new Float32Array((segments + 2) * 3);
    positions[0] = 0;
    positions[1] = BOTTOM_Y - 0.014;
    positions[2] = 0;
    for (let index = 0; index <= segments; index += 1) {
      const phi = -Math.PI + (index / segments) * TAU;
      const boundary = torsoSurface(1, phi).position;
      const offset = 3 + index * 3;
      positions[offset] = boundary[0] * 0.996;
      positions[offset + 1] = boundary[1] + 0.001;
      positions[offset + 2] = boundary[2] * 0.996;
    }
    const indices = [];
    for (let index = 0; index < segments; index += 1) {
      indices.push(0, index + 2, index + 1);
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    return geometry;
  }

  function buildSidePanelGeometry(side) {
    return buildGridGeometry(
      72,
      36,
      (v, u) => {
        const t = mix(0.285, 0.962, v);
        const phi = side * (Math.PI * 0.5 + mix(-0.252, 0.252, u));
        const surface = torsoSurface(t, phi);
        const edge = Math.sin(Math.PI * u);
        const waistBulge = Math.exp(-Math.pow((v - 0.58) / 0.29, 2)) * edge;
        const bubbleA = Math.pow(0.5 + 0.5 * Math.cos((u * 11 + v * 5.5) * TAU), 1.7);
        const bubbleB = Math.pow(0.5 + 0.5 * Math.cos((v * 29 - u * 4.2) * TAU), 1.45);
        const bubbleMesh = bubbleA * bubbleB * edge * 0.0034;
        const lift = 0.0024 + waistBulge * 0.0048 + bubbleMesh;
        return [
          surface.position[0] + surface.outward[0] * lift,
          surface.position[1],
          surface.position[2] + surface.outward[2] * lift,
        ];
      },
      (v, u) => [u * 1.2, 1 - v],
    );
  }

  function raglanSeamPoint(side, edge, t, lift) {
    const tEnd = RAGLAN_END_T;
    const taper = Math.pow(clamp(t / tEnd, 0, 1), 2.5);
    const delta = mix(1.05, 0.014, taper);
    const phi = side * Math.PI * 0.5 + edge * delta;
    const surface = torsoSurface(t, phi);
    return surfaceLift(surface.position, surface.outward, lift);
  }

  function buildRaglanPanelGeometry(side) {
    // Sleeve-coloured shoulder yoke. It starts around the side of the neck and
    // tapers to the underarm as a real raglan cut, joining the sleeve colour
    // continuously across the old hard loft intersection.
    const tEnd = 0.325;
    return buildGridGeometry(
      64,
      48,
      (v, u) => {
        const t = v * tEnd;
        const taper = Math.pow(v, 2.2);
        const delta = mix(0.82, 0.014, taper);
        const phi = side * Math.PI * 0.5 + mix(-delta, delta, u);
        const surface = torsoSurface(t, phi);
        const lift = 0.0062;
        return [
          surface.position[0] + surface.outward[0] * lift,
          surface.position[1] + surface.outward[1] * lift,
          surface.position[2] + surface.outward[2] * lift,
        ];
      },
      (v, u) => [u * 2.4, v * 1.1],
    );
  }

  function buildPocketGeometry(phiCenter, phiHalf, tStart, tEnd) {
    return buildGridGeometry(
      18,
      24,
      (v, u) => {
        const t = mix(tStart, tEnd, v);
        const phi = phiCenter + mix(-phiHalf, phiHalf, u);
        const surface = torsoSurface(t, phi);
        const lift = 0.0055 + 0.0022 * Math.sin(v * Math.PI);
        return [
          surface.position[0] + surface.outward[0] * lift,
          surface.position[1],
          surface.position[2] + surface.outward[2] * lift,
        ];
      },
      (v, u) => {
        const t = mix(tStart, tEnd, v);
        const phi = phiCenter + mix(-phiHalf, phiHalf, u);
        const relative = 0.5 - 0.5 * Math.sin(phi);
        return [(1024 + relative * 1024) / 2048, 1 - t];
      },
    );
  }

  function buildZipperTapeGeometry() {
    return buildGridGeometry(
      72,
      2,
      (v, u) => {
        const t = mix(0.010, 0.948, v);
        const center = torsoSurface(t, 0).position;
        const x = mix(-0.0082, 0.0082, u);
        const edgeLift = Math.abs(x) * 0.12;
        return [x, center[1], center[2] + 0.011 + edgeLift];
      },
      (v, u) => [u, v],
    );
  }

  function makeCurveTube(points, radius, material, closed) {
    const curve = new THREE.CatmullRomCurve3(points, Boolean(closed), "centripetal");
    const geometry = new THREE.TubeGeometry(curve, Math.max(24, points.length * 5), radius, 6, false);
    const mesh = new THREE.Mesh(geometry, material);
    mesh.castShadow = false;
    mesh.receiveShadow = true;
    return mesh;
  }

  function surfaceLift(position, outward, lift) {
    return new THREE.Vector3(
      position[0] + outward[0] * lift,
      position[1] + outward[1] * lift,
      position[2] + outward[2] * lift,
    );
  }

  function createWovenCanvas() {
    const canvas = document.createElement("canvas");
    canvas.width = 256;
    canvas.height = 256;
    const context = canvas.getContext("2d");
    const image = context.createImageData(256, 256);
    for (let y = 0; y < 256; y += 1) {
      for (let x = 0; x < 256; x += 1) {
        const index = (y * 256 + x) * 4;
        // Warp-knit twill: two diagonal yarn systems interlock into a fine
        // matte grain. A single controlled twill avoids the broad moire bands
        // that several competing sine waves produced at render resolution.
        // Keep the yarn pitch readable after texture filtering. The former
        // sub-pixel grid averaged to a flat, plastic-like grey in WebGL.
        const twill = Math.sin((x + y * 0.62) * 0.225 + Math.sin(y * 0.07) * 0.38);
        const cross = Math.sin((x - y * 0.84) * 0.172);
        const hash = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
        const noise = hash - Math.floor(hash) - 0.5;
        const value = clamp(128 + twill * 29 + cross * 10 + noise * 16, 0, 255);
        image.data[index] = value;
        image.data[index + 1] = value;
        image.data[index + 2] = value;
        image.data[index + 3] = 255;
      }
    }
    context.putImageData(image, 0, 0);
    return canvas;
  }

  function createRibCanvas() {
    const canvas = document.createElement("canvas");
    canvas.width = 256;
    canvas.height = 256;
    const context = canvas.getContext("2d");
    context.fillStyle = "#808080";
    context.fillRect(0, 0, 256, 256);
    for (let x = 0; x < 256; x += 1) {
      const ridge = 0.5 + 0.5 * Math.sin((x / 256) * TAU * 32);
      const value = Math.round(92 + ridge * 92);
      context.fillStyle = `rgb(${value},${value},${value})`;
      context.fillRect(x, 0, 1, 256);
    }
    return canvas;
  }

  function createKnitColorCanvas() {
    const canvas = document.createElement("canvas");
    canvas.width = 256;
    canvas.height = 256;
    const context = canvas.getContext("2d");
    context.fillStyle = "#f6f6f6";
    context.fillRect(0, 0, 256, 256);
    // A small raised rhombus mesh echoes the textured sleeve panel of the
    // client's reference. It is kept tonal so colour changes remain clean.
    for (let row = 0; row < 32; row += 1) {
      for (let col = 0; col < 32; col += 1) {
        const cx = col * 8 + (row % 2) * 4;
        const cy = row * 8;
        context.beginPath();
        context.moveTo(cx, cy - 2.6);
        context.lineTo(cx + 2.6, cy);
        context.lineTo(cx, cy + 2.6);
        context.lineTo(cx - 2.6, cy);
        context.closePath();
        context.fillStyle = "rgba(90,78,62,.20)";
        context.fill();
        context.beginPath();
        context.arc(cx - 0.5, cy - 0.8, 0.8, 0, TAU);
        context.fillStyle = "rgba(255,255,255,.42)";
        context.fill();
      }
    }
    return canvas;
  }

  function createMeshCanvas() {
    const canvas = document.createElement("canvas");
    canvas.width = 256;
    canvas.height = 256;
    const context = canvas.getContext("2d");
    context.fillStyle = "#f6f4ef";
    context.fillRect(0, 0, 256, 256);
    context.strokeStyle = "rgba(71,65,58,.16)";
    context.lineWidth = 1.3;
    for (let offset = -256; offset < 512; offset += 10) {
      context.beginPath();
      context.moveTo(offset, 0);
      context.lineTo(offset + 256, 256);
      context.moveTo(offset + 256, 0);
      context.lineTo(offset, 256);
      context.stroke();
    }
    context.fillStyle = "rgba(55,49,43,.23)";
    for (let y = 5; y < 256; y += 10) {
      for (let x = 5 + (Math.floor(y / 10) % 2) * 5; x < 256; x += 10) {
        context.beginPath();
        context.arc(x, y, 1.5, 0, TAU);
        context.fill();
      }
    }
    context.fillStyle = "rgba(255,255,255,.24)";
    for (let y = 0; y < 256; y += 10) {
      context.fillRect(0, y, 256, 1);
    }
    return canvas;
  }

  function createHaloCanvas() {
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 512;
    const context = canvas.getContext("2d");
    const gradient = context.createRadialGradient(256, 245, 12, 256, 245, 246);
    gradient.addColorStop(0, "rgba(255,255,255,0.22)");
    gradient.addColorStop(0.34, "rgba(200,218,224,0.11)");
    gradient.addColorStop(0.68, "rgba(78,104,116,0.045)");
    gradient.addColorStop(1, "rgba(0,0,0,0)");
    context.fillStyle = gradient;
    context.fillRect(0, 0, 512, 512);
    return canvas;
  }

  function drawPattern(context, design, view) {
    if (design.pattern === "solid") return;
    const W = 1024;
    const H = 1024;
    const accent = design.accent;
    const direction = view === "front" ? 1 : -1;
    context.save();
    context.strokeStyle = accent;
    context.fillStyle = accent;
    context.lineCap = "round";
    if (design.pattern === "slash") {
      context.globalAlpha = 0.34;
      context.lineWidth = 16;
      for (let x = -430; x < W + 330; x += 150) {
        context.beginPath();
        context.moveTo(x, H + 24);
        context.lineTo(x + direction * 510, -24);
        context.stroke();
      }
    } else if (design.pattern === "contour") {
      context.globalAlpha = 0.29;
      context.lineWidth = 9;
      for (let level = 0; level < 15; level += 1) {
        const y = 36 + level * 76;
        context.beginPath();
        context.moveTo(-40, y + 62);
        context.bezierCurveTo(W * 0.22, y - 86, W * 0.38, y + 118, W * 0.57, y + 15);
        context.bezierCurveTo(W * 0.73, y - 86, W * 0.86, y + 64, W + 50, y - 42);
        context.stroke();
      }
    } else if (design.pattern === "dots") {
      context.globalAlpha = 0.27;
      for (let y = 38; y < H + 24; y += 54) {
        for (let x = 47 + ((Math.floor(y / 54) % 2) * 27); x < W + 20; x += 54) {
          context.beginPath();
          context.arc(x, y, 7.2, 0, TAU);
          context.fill();
        }
      }
    } else if (design.pattern === "checker") {
      const cell = 84;
      for (let row = 0; row < 14; row += 1) {
        for (let col = 0; col < 14; col += 1) {
          if ((row + col) % 2 === 0) {
            context.globalAlpha = 0.36 - Math.min(0.2, Math.abs(col - 6.5) * 0.02);
            context.fillRect(col * cell - 80, row * cell - 80, cell, cell);
          }
        }
      }
    } else if (design.pattern === "grid") {
      context.globalAlpha = 0.25;
      context.lineWidth = 6;
      for (let x = 32; x < W + 40; x += 76) {
        context.beginPath();
        context.moveTo(x, -20);
        context.lineTo(x, H + 20);
        context.stroke();
      }
      for (let y = 28; y < H + 40; y += 76) {
        context.beginPath();
        context.moveTo(-30, y);
        context.lineTo(W + 30, y);
        context.stroke();
      }
    }
    context.restore();
  }

  function drawContainedImage(context, image, x, y, width, height) {
    if (!image || !image.naturalWidth || !image.naturalHeight) return;
    const scale = Math.min(width / image.naturalWidth, height / image.naturalHeight);
    const drawWidth = image.naturalWidth * scale;
    const drawHeight = image.naturalHeight * scale;
    context.save();
    context.shadowColor = "rgba(0,0,0,.20)";
    context.shadowBlur = 9;
    context.shadowOffsetY = 4;
    context.drawImage(
      image,
      x + (width - drawWidth) / 2,
      y + (height - drawHeight) / 2,
      drawWidth,
      drawHeight,
    );
    context.restore();
  }

  function drawPlacedImage(context, image, x, y, width, height, design) {
    const scaleX = safeNumber(design.logoScaleX, 0.35, 1.8, safeNumber(design.logoScale, 0.35, 1.8, 1));
    const scaleY = safeNumber(design.logoScaleY, 0.35, 1.8, safeNumber(design.logoScale, 0.35, 1.8, 1));
    const centerX = placeWithinBounds(
      x + width / 2,
      design.logoX,
      96,
      FACE_TEXTURE_SIZE - 96,
    );
    const centerY = placeWithinBounds(
      y + height / 2,
      design.logoY,
      96,
      FACE_TEXTURE_SIZE - 96,
    );
    context.save();
    context.translate(centerX, centerY);
    context.rotate((design.logoRotation * Math.PI) / 180);
    context.scale(scaleX, scaleY);
    drawContainedImage(context, image, -width / 2, -height / 2, width, height);
    context.restore();
  }

  function drawPlacedText(context, text, design, x, y, size, family, maxWidth, withShadow) {
    const scale = safeNumber(design.textScale, 0.6, 1.4, 1);
    const font = `900 ${size}px ${family}`;
    context.font = font;
    const textWidth = Math.min(maxWidth, context.measureText(text).width) * scale;
    const textHeight = size * scale;
    const margin = 20;
    const centerX = placeWithinBounds(
      x,
      design.textX,
      textWidth / 2 + margin,
      FACE_TEXTURE_SIZE - textWidth / 2 - margin,
    );
    const centerY = placeWithinBounds(
      y,
      design.textY,
      textHeight / 2 + margin,
      FACE_TEXTURE_SIZE - textHeight / 2 - margin,
    );
    context.save();
    context.translate(centerX, centerY);
    context.rotate((design.textRotation * Math.PI) / 180);
    context.scale(scale, scale);
    if (withShadow) {
      context.shadowColor = "rgba(0,0,0,.22)";
      context.shadowBlur = 12;
      context.shadowOffsetY = 6;
    }
    context.fillStyle = design.textColor;
    context.font = font;
    context.fillText(text, 0, 0, maxWidth);
    context.restore();
  }

  function fitFont(context, text, maxWidth, maxHeight, family) {
    let size = maxHeight;
    context.font = `900 ${size}px ${family}`;
    while (size > 28 && context.measureText(text).width > maxWidth) {
      size -= 3;
      context.font = `900 ${size}px ${family}`;
    }
    return size;
  }

  function drawFace(context, offset, view, design, logoImage) {
    const W = 1024;
    const H = 1024;
    context.save();
    context.translate(offset, 0);
    context.beginPath();
    context.rect(0, 0, W, H);
    context.clip();

    context.fillStyle = design.base;
    context.fillRect(0, 0, W, H);
    const clothGradient = context.createLinearGradient(0, 0, W, H);
    clothGradient.addColorStop(0, "rgba(255,255,255,.060)");
    clothGradient.addColorStop(0.44, "rgba(255,255,255,0)");
    clothGradient.addColorStop(0.78, "rgba(0,0,0,.022)");
    clothGradient.addColorStop(1, "rgba(0,0,0,.10)");
    context.fillStyle = clothGradient;
    context.fillRect(0, 0, W, H);

    // Fine performance-knit grain in the diffuse pass keeps the mesh visible
    // on high-density and standard displays without turning it into noise.
    context.fillStyle = "rgba(38,26,13,.060)";
    for (let y = 7; y < H; y += 9) {
      for (let x = (Math.floor(y / 9) % 2) * 4.5; x < W; x += 9) {
        context.beginPath();
        context.arc(x, y, 1.08, 0, TAU);
        context.fill();
      }
    }
    context.fillStyle = "rgba(255,255,255,.052)";
    for (let y = 4.5; y < H; y += 9) {
      for (let x = 4.5 + (Math.floor(y / 9) % 2) * 4.5; x < W; x += 9) {
        context.fillRect(x - 0.75, y - 0.75, 1.5, 1.5);
      }
    }

    const sideShade = context.createLinearGradient(0, 0, W, 0);
    sideShade.addColorStop(0, "rgba(0,0,0,.16)");
    sideShade.addColorStop(0.10, "rgba(0,0,0,.018)");
    sideShade.addColorStop(0.90, "rgba(0,0,0,.018)");
    sideShade.addColorStop(1, "rgba(0,0,0,.16)");
    context.fillStyle = sideShade;
    context.fillRect(0, 0, W, H);

    const panelGlow = context.createRadialGradient(512, 390, 40, 512, 390, 500);
    panelGlow.addColorStop(0, /^#/.test(design.panel) ? `${design.panel}2c` : "rgba(255,255,255,.02)");
    panelGlow.addColorStop(1, "rgba(0,0,0,0)");
    context.fillStyle = panelGlow;
    context.fillRect(80, 40, 864, 780);
    drawPattern(context, design, view);

    // Printed mesh-panel boundary; intentionally subtle so it reads as fabric,
    // not as a graphic sticker.
    context.strokeStyle = "rgba(0,0,0,.11)";
    context.lineWidth = 3;
    context.beginPath();
    context.moveTo(82, 172);
    context.bezierCurveTo(96, 390, 106, 700, 140, 930);
    context.moveTo(942, 172);
    context.bezierCurveTo(926, 410, 916, 700, 884, 930);
    context.stroke();
    context.strokeStyle = "rgba(255,255,255,.045)";
    context.lineWidth = 1.5;
    context.beginPath();
    context.moveTo(91, 177);
    context.bezierCurveTo(105, 390, 115, 696, 148, 925);
    context.moveTo(933, 177);
    context.bezierCurveTo(917, 410, 907, 696, 876, 925);
    context.stroke();

    context.textAlign = "center";
    context.textBaseline = "middle";
    const logoOnFront = design.logoView === "both" || design.logoView === "front";
    const logoOnBack = design.logoView === "both" || design.logoView === "back";
    const textOnFront = design.textView === "both" || design.textView === "front";
    const textOnBack = design.textView === "both" || design.textView === "back";
    if (view === "front") {
      if (logoImage && logoOnFront) {
        if (design.clientArtwork) drawPlacedImage(context, logoImage, 126, 142, 320, 320, design);
        else drawPlacedImage(context, logoImage, 296, 128, 432, 174, design);
      }
      if (design.text && textOnFront) {
        const family = '"Arial Black", "Helvetica Neue", Arial, sans-serif';
        const y = logoImage && logoOnFront ? 430 : 390;
        const size = fitFont(context, design.text, 690, logoImage && logoOnFront ? 96 : 104, family);
        drawPlacedText(context, design.text, design, 512, y, size, family, 720, true);
      }
    } else {
      if (logoImage && logoOnBack) {
        if (design.clientArtwork) drawPlacedImage(context, logoImage, 232, 96, 560, 560, design);
        else drawPlacedImage(context, logoImage, 292, 112, 440, 180, design);
      }
      if (design.text && textOnBack) {
        const family = '"Arial Black", "Helvetica Neue", Arial, sans-serif';
        const size = fitFont(context, design.text, 600, 76, family);
        const y = design.clientArtwork && logoOnBack ? 710 : logoImage && logoOnBack ? 330 : 228;
        drawPlacedText(context, design.text, design, 512, y, size, family, 670, false);
      }
      if (design.number) {
        const family = '"Arial Black", Arial, sans-serif';
        const size = fitFont(context, design.number, 590, 208, family);
        context.font = `900 ${size}px ${family}`;
        context.strokeStyle = `${design.accent}8f`;
        context.lineWidth = 8;
        context.strokeText(design.number, 512, 462, 610);
        context.fillStyle = design.textColor;
        context.fillText(design.number, 512, 462, 610);
      }
    }

    // Fine horizontal knit glint across the print area.
    const glint = context.createLinearGradient(160, 0, 860, 0);
    glint.addColorStop(0, "rgba(255,255,255,0)");
    glint.addColorStop(0.46, "rgba(255,255,255,.055)");
    glint.addColorStop(0.62, "rgba(255,255,255,.012)");
    glint.addColorStop(1, "rgba(255,255,255,0)");
    context.fillStyle = glint;
    context.fillRect(120, 0, 784, H);

    // Reserve a narrow atlas strip for the unified sleeve surface. Keeping the
    // color inside the same woven texture makes the body-to-sleeve transition
    // continuous instead of relying on a second plastic-looking material.
    if (offset === 0) {
      const sleeveGradient = context.createLinearGradient(0, 0, 86, 0);
      sleeveGradient.addColorStop(0, design.sleeve);
      sleeveGradient.addColorStop(0.72, design.sleeve);
      sleeveGradient.addColorStop(1, design.sleeve || design.panel);
      context.fillStyle = sleeveGradient;
      context.fillRect(0, 0, 86, H);
      context.fillStyle = "rgba(26,18,10,.07)";
      for (let y = 7; y < H; y += 9) {
        for (let x = 4.5; x < 86; x += 9) {
          context.beginPath();
          context.arc(x, y, 1.08, 0, TAU);
          context.fill();
        }
      }
      context.fillStyle = "rgba(255,255,255,.06)";
      for (let y = 4.5; y < H; y += 9) {
        for (let x = 4.5 + (Math.floor(y / 9) % 2) * 4.5; x < 86; x += 9) {
          context.fillRect(x - 0.75, y - 0.75, 1.5, 1.5);
        }
      }
    }
    context.restore();
  }

  function createStudioEnvironment(renderer) {
    const pmrem = new THREE.PMREMGenerator(renderer);
    pmrem.compileCubemapShader();
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x090a0c);

    const room = new THREE.Mesh(
      new THREE.BoxGeometry(24, 18, 24),
      new THREE.MeshBasicMaterial({ color: 0x0d0e10, side: THREE.BackSide }),
    );
    scene.add(room);

    function addPanel(width, height, position, color, power) {
      const material = new THREE.MeshBasicMaterial({
        color: new THREE.Color(color).multiplyScalar(power),
        side: THREE.DoubleSide,
      });
      const panel = new THREE.Mesh(new THREE.PlaneGeometry(width, height), material);
      panel.position.set(position[0], position[1], position[2]);
      panel.lookAt(0, 0, 0);
      scene.add(panel);
    }

    addPanel(8.5, 6.5, [-1.5, 5.5, 7.0], 0xffffff, 1.70);
    addPanel(4.2, 7.5, [7.0, 0.6, 4.2], 0xe4efff, 1.08);
    addPanel(4.0, 7.0, [-7.0, 0.6, 3.0], 0xfff7ed, 0.94);
    addPanel(1.2, 7.0, [4.4, 2.6, -6.2], 0xffffff, 1.85);
    addPanel(7.0, 0.75, [0, 7.2, -2.5], 0xffffff, 1.50);

    const target = pmrem.fromScene(scene, 0.055, 0.1, 100);
    scene.traverse((object) => {
      if (object.geometry) object.geometry.dispose();
      if (object.material) object.material.dispose();
    });
    pmrem.dispose();
    return target.texture;
  }

  function createRenderer(canvas) {
    if (!canvas || !window.THREE) return null;
    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: true,
        alpha: true,
        premultipliedAlpha: false,
        powerPreference: "high-performance",
      });
    } catch (_error) {
      return null;
    }

    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.NeutralToneMapping;
    renderer.toneMappingExposure = 1.16;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(29.5, 1, 0.1, 40);
    const environment = createStudioEnvironment(renderer);
    scene.environment = environment;

    const modeled = new THREE.Group();
    modeled.rotation.order = "YXZ";
    scene.add(modeled);

    const maxAnisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    const weaveCanvas = createWovenCanvas();
    const ribCanvas = createRibCanvas();
    const knitColorCanvas = createKnitColorCanvas();
    const meshCanvas = createMeshCanvas();

    function makeBumpTexture(source, repeatX, repeatY) {
      const texture = new THREE.CanvasTexture(source);
      texture.wrapS = THREE.RepeatWrapping;
      texture.wrapT = THREE.RepeatWrapping;
      texture.repeat.set(repeatX, repeatY);
      texture.anisotropy = maxAnisotropy;
      return texture;
    }

    function makeClothMaterial(color, bumpMap, options) {
      const opts = options || {};
      const material = new THREE.MeshPhysicalMaterial({
        color: new THREE.Color(color),
        roughness: opts.roughness === undefined ? 0.87 : opts.roughness,
        metalness: opts.metalness === undefined ? 0.0 : opts.metalness,
        clearcoat: opts.clearcoat === undefined ? 0.0 : opts.clearcoat,
        clearcoatRoughness: 0.96,
        specularIntensity: opts.specularIntensity === undefined ? 0.34 : opts.specularIntensity,
        sheen: opts.sheen === undefined ? 0.16 : opts.sheen,
        sheenRoughness: 0.84,
        sheenColor: new THREE.Color(opts.sheenColor || color).lerp(new THREE.Color(0xffffff), 0.07),
        bumpMap,
        bumpScale: opts.bumpScale === undefined ? 0.008 : opts.bumpScale,
        envMapIntensity: opts.envMapIntensity === undefined ? 0.32 : opts.envMapIntensity,
        side: THREE.DoubleSide,
      });
      return material;
    }

    const faceCanvas = document.createElement("canvas");
    faceCanvas.width = 2048;
    faceCanvas.height = 1024;
    const faceContext = faceCanvas.getContext("2d");
    const faceTexture = new THREE.CanvasTexture(faceCanvas);
    faceTexture.colorSpace = THREE.SRGBColorSpace;
    faceTexture.anisotropy = maxAnisotropy;
    faceTexture.wrapS = THREE.ClampToEdgeWrapping;
    faceTexture.wrapT = THREE.ClampToEdgeWrapping;

    const bodyBump = makeBumpTexture(weaveCanvas, 7.0, 7.6);
    const sleeveBump = makeBumpTexture(weaveCanvas, 2.1, 4.3);
    const collarBump = makeBumpTexture(ribCanvas, 1.0, 1.4);
    const sleeveColorMap = makeBumpTexture(knitColorCanvas, 0.72, 1.25);
    sleeveColorMap.colorSpace = THREE.SRGBColorSpace;
    const sideBump = makeBumpTexture(meshCanvas, 1.0, 3.8);
    const sideColorMap = makeBumpTexture(meshCanvas, 1.0, 3.8);
    sideColorMap.colorSpace = THREE.SRGBColorSpace;

    const torsoMaterial = makeClothMaterial("#ffffff", bodyBump, {
      roughness: 0.79,
      sheen: 0.23,
      bumpScale: 0.055,
      envMapIntensity: 0.33,
    });
    torsoMaterial.map = faceTexture;
    torsoMaterial.userData.sleeveColor = { value: new THREE.Color("#e69612") };
    torsoMaterial.customProgramCacheKey = () => "veloce-tailored-raglan-v1";
    torsoMaterial.onBeforeCompile = (shader) => {
      shader.uniforms.uSleeveColor = torsoMaterial.userData.sleeveColor;
      shader.vertexShader = shader.vertexShader
        .replace(
          "#include <common>",
          "#include <common>\nattribute float aRaglan;\nvarying float vRaglan;",
        )
        .replace(
          "#include <begin_vertex>",
          "#include <begin_vertex>\nvRaglan = aRaglan;",
        );
      shader.fragmentShader = shader.fragmentShader
        .replace(
          "#include <common>",
          "#include <common>\nuniform vec3 uSleeveColor;\nvarying float vRaglan;",
        )
        .replace(
          "#include <map_fragment>",
          "#include <map_fragment>\ndiffuseColor.rgb = mix(diffuseColor.rgb, uSleeveColor, clamp(vRaglan, 0.0, 1.0));",
        );
    };
    const sleeveMaterial = makeClothMaterial("#e69612", sleeveBump, {
      roughness: 0.76,
      sheen: 0.28,
      bumpScale: 0.062,
      envMapIntensity: 0.36,
    });
    sleeveMaterial.map = sleeveColorMap;
    const sidePanelMaterial = makeClothMaterial("#e89a14", sideBump, {
      roughness: 0.86,
      sheen: 0.19,
      bumpScale: 0.035,
      envMapIntensity: 0.24,
    });
    sidePanelMaterial.map = sideColorMap;
    const cuffMaterial = makeClothMaterial("#d9890f", collarBump, {
      roughness: 0.87,
      sheen: 0.25,
      bumpScale: 0.007,
      envMapIntensity: 0.25,
    });
    const collarMaterial = makeClothMaterial("#eda01a", collarBump, {
      roughness: 0.84,
      sheen: 0.24,
      bumpScale: 0.030,
      envMapIntensity: 0.26,
    });
    const collarInnerMaterial = makeClothMaterial("#c87b0b", collarBump, {
      roughness: 0.92,
      sheen: 0.08,
      bumpScale: 0.004,
      envMapIntensity: 0.20,
    });
    const collarRollMaterial = makeClothMaterial("#e09315", collarBump, {
      roughness: 0.83,
      sheen: 0.24,
      bumpScale: 0.026,
      envMapIntensity: 0.26,
    });
    const hemMaterial = makeClothMaterial("#d9890f", bodyBump, {
      roughness: 0.82,
      sheen: 0.28,
      bumpScale: 0.040,
      envMapIntensity: 0.27,
    });
    const pocketMaterial = makeClothMaterial("#d9d5ce", bodyBump, {
      roughness: 0.88,
      sheen: 0.18,
      bumpScale: 0.009,
      envMapIntensity: 0.23,
    });
    // Pockets reuse the printed fabric map so stripes and knit texture flow
    // across the rear panel instead of ending at a pasted-on rectangle.
    pocketMaterial.map = faceTexture;
    const openingMaterial = new THREE.MeshStandardMaterial({
      color: 0x0a0b0c,
      roughness: 0.94,
      metalness: 0,
      side: THREE.DoubleSide,
    });
    const tapeMaterial = new THREE.MeshStandardMaterial({
      color: 0x5d3b18,
      roughness: 0.88,
      metalness: 0.0,
    });
    const toothMaterial = new THREE.MeshStandardMaterial({
      color: 0x45433c,
      roughness: 0.48,
      metalness: 0.56,
      envMapIntensity: 0.72,
    });
    const seamMaterial = new THREE.MeshStandardMaterial({
      color: 0xd8a64a,
      roughness: 0.94,
      metalness: 0,
    });

    function addClothMesh(geometry, material, options) {
      const mesh = new THREE.Mesh(geometry, material);
      mesh.castShadow = !options || options.castShadow !== false;
      mesh.receiveShadow = true;
      modeled.add(mesh);
      return mesh;
    }

    // The tailored loft keeps clean, anatomical shoulder curvature and exact
    // open neck/hem boundaries. It supersedes the isosurface preview that
    // produced lumpy shoulder and sleeve transitions.
    const unifiedGeometry = null;
    const shortSleeveMeshes = [];
    const longSleeveMeshes = [];
    const shortSleeveDetails = [];
    const sidePanelMeshes = [];
    if (unifiedGeometry) {
      addClothMesh(unifiedGeometry, torsoMaterial);
    } else {
      addClothMesh(buildTorsoGeometry(), torsoMaterial);
      shortSleeveMeshes.push(addClothMesh(buildSleeveGeometry(1), sleeveMaterial));
      shortSleeveMeshes.push(addClothMesh(buildSleeveGeometry(-1), sleeveMaterial));
      longSleeveMeshes.push(addClothMesh(buildLongSleeveGeometry(1), sleeveMaterial));
      longSleeveMeshes.push(addClothMesh(buildLongSleeveGeometry(-1), sleeveMaterial));
      sidePanelMeshes.push(addClothMesh(buildSidePanelGeometry(1), sidePanelMaterial, { castShadow: false }));
      sidePanelMeshes.push(addClothMesh(buildSidePanelGeometry(-1), sidePanelMaterial, { castShadow: false }));
      addClothMesh(buildHemBandGeometry(), hemMaterial);
      shortSleeveMeshes.push(addClothMesh(buildSleeveGeometry(1, 0.905, 1, 0.0045), cuffMaterial));
      shortSleeveMeshes.push(addClothMesh(buildSleeveGeometry(-1, 0.905, 1, 0.0045), cuffMaterial));
      longSleeveMeshes.push(addClothMesh(buildLongSleeveGeometry(1, 0.93, 1, 0.0042), cuffMaterial));
      longSleeveMeshes.push(addClothMesh(buildLongSleeveGeometry(-1, 0.93, 1, 0.0042), cuffMaterial));
      shortSleeveMeshes.push(addClothMesh(buildSleeveInteriorGeometry(1), openingMaterial, { castShadow: false }));
      shortSleeveMeshes.push(addClothMesh(buildSleeveInteriorGeometry(-1), openingMaterial, { castShadow: false }));
      longSleeveMeshes.push(addClothMesh(buildLongSleeveInteriorGeometry(1), openingMaterial, { castShadow: false }));
      longSleeveMeshes.push(addClothMesh(buildLongSleeveInteriorGeometry(-1), openingMaterial, { castShadow: false }));
      [-1, 1].forEach((side) => {
        [false, true].forEach((isLong) => {
          const frame = isLong ? longSleeveFrame(side, 1) : sleeveFrame(side, 1);
          const radius = isLong ? longSleeveRadius(1) : sleeveRadius(1);
          const endPlate = new THREE.Mesh(
            new THREE.CircleGeometry(radius * (isLong ? 0.82 : 0.84), 48),
            openingMaterial,
          );
          endPlate.position.set(
            frame.center[0] - frame.tangent[0] * 0.059,
            frame.center[1] - frame.tangent[1] * 0.059,
            frame.center[2] - frame.tangent[2] * 0.059,
          );
          endPlate.quaternion.setFromUnitVectors(
            new THREE.Vector3(0, 0, 1),
            new THREE.Vector3(frame.tangent[0], frame.tangent[1], frame.tangent[2]),
          );
          endPlate.castShadow = false;
          modeled.add(endPlate);
          (isLong ? longSleeveMeshes : shortSleeveMeshes).push(endPlate);
        });
      });
    }
    addClothMesh(buildCollarGeometry(), collarMaterial);
    addClothMesh(buildCollarRollGeometry(), collarRollMaterial);
    addClothMesh(buildCollarInnerGeometry(), collarInnerMaterial);

    addClothMesh(buildPocketGeometry(Math.PI - 0.31, 0.205, 0.735, 0.925), pocketMaterial);
    addClothMesh(buildPocketGeometry(Math.PI, 0.235, 0.735, 0.925), pocketMaterial);
    addClothMesh(buildPocketGeometry(Math.PI + 0.31, 0.205, 0.735, 0.925), pocketMaterial);
    modeled.children.slice(-3).forEach((mesh) => {
      mesh.castShadow = false;
      mesh.receiveShadow = false;
    });

    // Bonded pocket mouths and divider seams catch the key light while staying
    // tonal, matching the understated construction of a race jersey.
    [
      [Math.PI - 0.31, 0.205],
      [Math.PI, 0.235],
      [Math.PI + 0.31, 0.205],
    ].forEach(([phiCenter, phiHalf], pocketIndex) => {
      const topSeam = [];
      for (let index = 0; index <= 8; index += 1) {
        const phi = phiCenter + mix(-phiHalf * 0.96, phiHalf * 0.96, index / 8);
        const surface = torsoSurface(0.748, phi);
        topSeam.push(surfaceLift(surface.position, surface.outward, 0.012));
      }
      modeled.add(makeCurveTube(topSeam, 0.0019, seamMaterial));
      if (pocketIndex < 2) {
        const divider = [];
        const phi = pocketIndex === 0 ? Math.PI - 0.078 : Math.PI + 0.078;
        for (let index = 0; index <= 8; index += 1) {
          const surface = torsoSurface(mix(0.748, 0.920, index / 8), phi);
          divider.push(surfaceLift(surface.position, surface.outward, 0.0125));
        }
        modeled.add(makeCurveTube(divider, 0.00175, seamMaterial));
      }
    });

    // Inset dark planes give the collar and open hem the depth of a true
    // ghost-mannequin garment without placing a visible torso form inside.
    const neckWell = new THREE.Mesh(new THREE.CircleGeometry(0.176, 64), openingMaterial);
    neckWell.rotation.x = -Math.PI / 2;
    neckWell.scale.y = 0.76;
    neckWell.position.set(0, TOP_Y - 0.045, 0);
    neckWell.receiveShadow = true;
    modeled.add(neckWell);

    const hemWell = new THREE.Mesh(buildHemWellGeometry(), openingMaterial);
    hemWell.receiveShadow = true;
    modeled.add(hemWell);

    // Physical zipper tape, individual alternating teeth and puller.
    const zipTape = new THREE.Mesh(buildZipperTapeGeometry(), tapeMaterial);
    zipTape.castShadow = false;
    zipTape.receiveShadow = true;
    modeled.add(zipTape);
    const toothGeometry = new THREE.BoxGeometry(0.0048, 0.0018, 0.0026);
    const toothCount = 150;
    const teeth = new THREE.InstancedMesh(toothGeometry, toothMaterial, toothCount);
    const dummy = new THREE.Object3D();
    for (let index = 0; index < toothCount; index += 1) {
      const t = mix(0.018, 0.942, index / (toothCount - 1));
      const center = torsoSurface(t, 0).position;
      dummy.position.set(index % 2 ? 0.0018 : -0.0018, center[1], center[2] + 0.0115);
      dummy.rotation.z = index % 2 ? 0.06 : -0.06;
      dummy.updateMatrix();
      teeth.setMatrixAt(index, dummy.matrix);
    }
    teeth.instanceMatrix.needsUpdate = true;
    teeth.castShadow = true;
    modeled.add(teeth);

    const puller = new THREE.Mesh(
      new THREE.BoxGeometry(0.014, 0.023, 0.0045),
      toothMaterial,
    );
    const pullerCenter = torsoSurface(0.067, 0).position;
    puller.position.set(0, pullerCenter[1], pullerCenter[2] + 0.0165);
    puller.castShadow = true;
    modeled.add(puller);
    const pullerHole = new THREE.Mesh(
      new THREE.TorusGeometry(0.011, 0.0024, 6, 18),
      toothMaterial,
    );
    pullerHole.scale.setScalar(0.72);
    pullerHole.position.set(0, pullerCenter[1] - 0.006, pullerCenter[2] + 0.021);
    pullerHole.castShadow = true;
    modeled.add(pullerHole);

    // A single tailored side seam anchors the silhouette. The raglan armhole
    // is expressed by the continuous finish mask, avoiding printed-on piping.
    [-1, 1].forEach((side) => {
      const sideSeam = [];
      for (let index = 0; index <= 12; index += 1) {
        const t = mix(0.292, 0.985, index / 12);
        const phi = side * Math.PI * 0.5;
        const surface = torsoSurface(t, phi);
        sideSeam.push(surfaceLift(surface.position, surface.outward, 0.0055));
      }
      modeled.add(makeCurveTube(sideSeam, 0.00105, seamMaterial));
      [-0.235, 0.235].forEach((offset) => {
        const panelSeam = [];
        for (let index = 0; index <= 14; index += 1) {
          const t = mix(0.318, 0.948, index / 14);
          const surface = torsoSurface(t, side * (Math.PI * 0.5 + offset));
          panelSeam.push(surfaceLift(surface.position, surface.outward, 0.0042));
        }
        modeled.add(makeCurveTube(panelSeam, 0.00085, seamMaterial));
      });
      [-1, 1].forEach((edge) => {
        const raglanSeam = [];
        for (let index = 0; index <= 28; index += 1) {
          const t = mix(0.012, 0.382, index / 28);
          raglanSeam.push(raglanSeamPoint(side, edge, t, 0.0065));
        }
        modeled.add(makeCurveTube(raglanSeam, 0.00115, seamMaterial));
      });
    });

    // Bonded sleeve-cuff and collar-base seams give the garment the finished
    // edge construction expected on a performance jersey. They are intentionally
    // narrow and tonal so they read as tailoring, not decorative piping.
    [-1, 1].forEach((side) => {
      const cuffJoin = [];
      for (let index = 0; index < 56; index += 1) {
        const surface = sleeveSurface(side, 0.905, index / 56, 0.0045);
        cuffJoin.push(surfaceLift(surface.position, surface.outward, 0.0012));
      }
      const cuffJoinMesh = makeCurveTube(cuffJoin, 0.00135, seamMaterial, true);
      modeled.add(cuffJoinMesh);
      shortSleeveDetails.push(cuffJoinMesh);
    });
    const collarJoin = [];
    for (let index = 0; index <= 64; index += 1) {
      const phi = mix(COLLAR_GAP, TAU - COLLAR_GAP, index / 64);
      const base = collarBase(phi);
      collarJoin.push(
        surfaceLift(
          [0.1760 * Math.sin(phi), base.y + 0.004, 0.1190 * Math.cos(phi)],
          [Math.sin(phi), 0, Math.cos(phi)],
          0.0012,
        ),
      );
    }
    modeled.add(makeCurveTube(collarJoin, 0.00135, seamMaterial, false));

    // Studio lighting: warm key, cool fill, hard rim and a generated HDR-style
    // softbox environment for natural cloth highlights.
    const hemi = new THREE.HemisphereLight(0xf3f6ff, 0x29231c, 0.72);
    scene.add(hemi);
    const key = new THREE.DirectionalLight(0xfff7e8, 1.72);
    key.position.set(-4.8, 4.4, 3.1);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    key.shadow.camera.left = -2.5;
    key.shadow.camera.right = 2.5;
    key.shadow.camera.top = 2.8;
    key.shadow.camera.bottom = -2.5;
    key.shadow.camera.near = 0.5;
    key.shadow.camera.far = 12;
    key.shadow.bias = -0.00035;
    key.shadow.normalBias = 0.018;
    scene.add(key);
    const fill = new THREE.DirectionalLight(0xd7e6ff, 0.42);
    fill.position.set(3.8, 1.1, 2.5);
    scene.add(fill);
    const rim = new THREE.SpotLight(0xfff4e4, 20, 13, Math.PI * 0.23, 0.72, 1.4);
    rim.position.set(-2.6, 1.8, -3.4);
    rim.target.position.set(0, 0.1, 0);
    scene.add(rim);
    scene.add(rim.target);
    const top = new THREE.SpotLight(0xffffff, 3.4, 12, Math.PI * 0.24, 0.78, 1.5);
    top.position.set(0.5, 4.4, 0.7);
    top.target.position.set(0, 0.2, 0);
    scene.add(top);
    scene.add(top.target);

    // Photography stage and grounding shadow.
    const staging = new THREE.Group();
    scene.add(staging);
    const haloTexture = new THREE.CanvasTexture(createHaloCanvas());
    const halo = new THREE.Mesh(
      new THREE.PlaneGeometry(4.15, 4.15),
      new THREE.MeshBasicMaterial({
        map: haloTexture,
        transparent: true,
        opacity: 0.78,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    halo.position.set(0, 0.12, -1.55);
    halo.renderOrder = -3;
    staging.add(halo);

    const stageMaterial = new THREE.MeshPhysicalMaterial({
      color: 0x0b0e11,
      roughness: 0.86,
      metalness: 0.04,
      clearcoat: 0.0,
      clearcoatRoughness: 0.96,
      envMapIntensity: 0.24,
    });
    const plinth = new THREE.Mesh(
      new THREE.CylinderGeometry(0.838, 0.854, 0.018, 128, 1),
      stageMaterial,
    );
    plinth.position.y = -0.900;
    plinth.receiveShadow = true;
    plinth.castShadow = false;
    staging.add(plinth);

    const shadowFloor = new THREE.Mesh(
      new THREE.CircleGeometry(0.828, 96),
      new THREE.ShadowMaterial({ color: 0x000000, opacity: 0.42, transparent: true }),
    );
    shadowFloor.rotation.x = -Math.PI / 2;
    shadowFloor.position.y = -0.888;
    shadowFloor.receiveShadow = true;
    staging.add(shadowFloor);

    const bezel = new THREE.Mesh(
      new THREE.TorusGeometry(0.850, 0.0024, 8, 128),
      new THREE.MeshStandardMaterial({
        color: 0x8f8065,
        metalness: 0.72,
        roughness: 0.46,
        envMapIntensity: 0.74,
      }),
    );
    bezel.rotation.x = Math.PI / 2;
    bezel.position.y = -0.891;
    staging.add(bezel);

    let design = sanitizeDesign({});
    let logoSource = "";
    let logoImage = null;
    let logoToken = 0;
    let rotationY = 0;
    let rotationX = -2;
    let zoom = 1.06;
    let raf = 0;
    let destroyed = false;
    let contextLost = false;

    function updateMaterials() {
      const sleeve = new THREE.Color(design.sleeve);
      const collar = new THREE.Color(design.collar);
      const base = new THREE.Color(design.base);
      const accent = new THREE.Color(design.accent);
      const sleeveColor = sleeve.clone();
      const cuffColor = sleeve.clone().multiplyScalar(0.88).lerp(accent, 0.014);
      const hemColor = base.clone().lerp(sleeve, 0.18).multiplyScalar(0.95);
      sleeveMaterial.color.copy(sleeve);
      sleeveMaterial.sheenColor.copy(sleeve).lerp(new THREE.Color(0xffffff), 0.08);
      sidePanelMaterial.color.copy(base).lerp(sleeve, 0.16).multiplyScalar(0.86);
      sidePanelMaterial.sheenColor.copy(base).lerp(new THREE.Color(0xffffff), 0.06);
      cuffMaterial.color.copy(cuffColor);
      cuffMaterial.sheenColor.copy(sleeve).lerp(new THREE.Color(0xffffff), 0.06);
      collarMaterial.color.copy(collar).multiplyScalar(0.84);
      collarMaterial.sheenColor.copy(collar).lerp(new THREE.Color(0xffffff), 0.08);
      collarRollMaterial.color.copy(collar).multiplyScalar(0.68);
      collarRollMaterial.sheenColor.copy(collar).lerp(new THREE.Color(0xffffff), 0.06);
      collarInnerMaterial.color.copy(collar).multiplyScalar(0.54);
      collarInnerMaterial.sheenColor.copy(collar).lerp(new THREE.Color(0xffffff), 0.04);
      hemMaterial.color.copy(hemColor);
      hemMaterial.sheenColor.copy(base).lerp(new THREE.Color(0xffffff), 0.07);
      openingMaterial.color.copy(base).multiplyScalar(0.16);
      // Rear pockets sample the already-coloured back fabric atlas. Tinting
      // the material again multiplied the pigment twice and made them dark
      // blocks; a white factor preserves stripes and knit colour through UVs.
      pocketMaterial.color.set(0xffffff);
      pocketMaterial.sheenColor.set(0xffffff);
      seamMaterial.color.copy(base).lerp(sleeve, 0.12).multiplyScalar(0.70);
      tapeMaterial.color
        .copy(base)
        .lerp(sleeve, 0.20)
        .multiplyScalar(0.52)
        .lerp(accent, 0.01);
      const toothColor = new THREE.Color(0x8a8172).lerp(accent, 0.025);
      toothMaterial.color.copy(toothColor).multiplyScalar(0.72);
      torsoMaterial.color.set(0xffffff);
      if (torsoMaterial.userData.sleeveColor) {
        torsoMaterial.userData.sleeveColor.value.copy(sleeve);
      }
      const fabric = FABRIC_FINISHES[design.fabric] || FABRIC_FINISHES.aero_mesh;
      torsoMaterial.roughness = fabric.roughness;
      torsoMaterial.sheen = fabric.sheen;
      torsoMaterial.bumpScale = fabric.bodyBump;
      sleeveMaterial.roughness = fabric.roughness - 0.02;
      sleeveMaterial.sheen = fabric.sheen + 0.04;
      sleeveMaterial.bumpScale = fabric.sleeveBump;
      sidePanelMaterial.roughness = fabric.roughness + 0.03;
      sidePanelMaterial.bumpScale = fabric.sideBump;
      collarMaterial.roughness = Math.min(0.94, fabric.roughness + 0.02);
      hemMaterial.roughness = fabric.roughness + 0.01;
      hemMaterial.bumpScale = fabric.bodyBump * 0.74;
      const longSleeves = design.sleeveLength === "long";
      shortSleeveMeshes.forEach((mesh) => {
        mesh.visible = !longSleeves;
      });
      longSleeveMeshes.forEach((mesh) => {
        mesh.visible = longSleeves;
      });
      sidePanelMeshes.forEach((mesh) => {
        mesh.visible = design.modelId !== "M26009";
      });
      shortSleeveDetails.forEach((mesh) => {
        mesh.visible = !longSleeves;
      });
    }

    function redrawTexture() {
      if (!faceContext) return;
      faceContext.clearRect(0, 0, faceCanvas.width, faceCanvas.height);
      drawFace(faceContext, 0, "front", design, logoImage);
      drawFace(faceContext, 1024, "back", design, logoImage);
      faceTexture.needsUpdate = true;
      updateMaterials();
    }

    function setDesign(nextDesign) {
      const safe = sanitizeDesign(nextDesign);
      const nextLogo = safe.logo;
      design = safe;
      if (nextLogo !== logoSource) {
        logoSource = nextLogo;
        logoImage = null;
        logoToken += 1;
        const token = logoToken;
        if (nextLogo) {
          const image = new Image();
          image.onload = () => {
            if (destroyed || token !== logoToken || nextLogo !== logoSource) return;
            logoImage = image;
            redrawTexture();
            requestRender();
          };
          image.onerror = () => {
            if (token !== logoToken) return;
            logoImage = null;
            redrawTexture();
            requestRender();
          };
          image.src = nextLogo;
        }
      }
      redrawTexture();
      requestRender();
    }

    function setPose(nextRotationY, nextRotationX, nextZoom) {
      rotationY = Number(nextRotationY) || 0;
      rotationX = clamp(Number(nextRotationX) || 0, -24, 24);
      zoom = clamp(Number(nextZoom) || 1, 0.72, 1.32);
      requestRender();
    }

    function setStaging(visible) {
      staging.visible = visible !== false;
      requestRender();
    }

    function resize(pixelRatioOverride) {
      const width = Math.max(1, canvas.clientWidth || 640);
      const height = Math.max(1, canvas.clientHeight || 520);
      renderer.setPixelRatio(
        Number.isFinite(Number(pixelRatioOverride))
          ? clamp(Number(pixelRatioOverride), 1, 2)
          : Math.min(window.devicePixelRatio || 1, 2),
      );
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      const baseDistance = camera.aspect < 0.82 ? 5.02 : camera.aspect < 1.25 ? 4.68 : 4.38;
      const grade = gradeScale(design);
      const sizeLift = 1 + Math.max(0, grade.x - 1) * 0.45;
      const distance = baseDistance * sizeLift;
      camera.position.set(0, 0.56, distance);
      camera.lookAt(0, -0.030, 0);
      camera.updateProjectionMatrix();
      return camera.aspect;
    }

    function draw() {
      raf = 0;
      if (destroyed || contextLost || renderer.getContext().isContextLost()) return;
      resize();
      modeled.rotation.y = rotationY * DEG;
      modeled.rotation.x = rotationX * DEG;
      const grade = gradeScale(design);
      modeled.scale.set(
        MODEL_SCALE_X * zoom * grade.x,
        MODEL_SCALE_Y * zoom * grade.y,
        MODEL_SCALE_Z * zoom * grade.z,
      );
      renderer.render(scene, camera);
    }

    function requestRender() {
      if (destroyed || contextLost || raf) return;
      raf = window.requestAnimationFrame(draw);
    }

    function capture(options) {
      if (destroyed || contextLost) return "";
      const input = options || {};
      const savedY = rotationY;
      const savedX = rotationX;
      const savedZoom = zoom;
      const stageWasVisible = staging.visible;
      const clearAlpha = renderer.getClearAlpha();
      rotationY = Number.isFinite(Number(input.rotationY)) ? Number(input.rotationY) : 26;
      rotationX = Number.isFinite(Number(input.rotationX)) ? Number(input.rotationX) : -3;
      zoom = Number.isFinite(Number(input.zoom)) ? Number(input.zoom) : 1.03;
      staging.visible = input.staging === true;
      renderer.setClearColor(0x000000, input.transparent === false ? 1 : 0);
      resize(input.pixelRatio);
      modeled.rotation.y = rotationY * DEG;
      modeled.rotation.x = rotationX * DEG;
      const grade = gradeScale(design);
      modeled.scale.set(
        MODEL_SCALE_X * zoom * grade.x,
        MODEL_SCALE_Y * zoom * grade.y,
        MODEL_SCALE_Z * zoom * grade.z,
      );
      renderer.render(scene, camera);
      const output = canvas.toDataURL("image/png");
      staging.visible = stageWasVisible;
      renderer.setClearColor(0x000000, clearAlpha);
      rotationY = savedY;
      rotationX = savedX;
      zoom = savedZoom;
      requestRender();
      return output;
    }

    function onContextLost(event) {
      event.preventDefault();
      contextLost = true;
      if (raf) window.cancelAnimationFrame(raf);
      raf = 0;
      if (typeof canvas._onVeloceContextLost === "function") canvas._onVeloceContextLost();
    }

    function onContextRestored() {
      contextLost = false;
      window.location.reload();
    }

    let resizeObserver = null;
    canvas.addEventListener("webglcontextlost", onContextLost, false);
    canvas.addEventListener("webglcontextrestored", onContextRestored, false);
    if (window.ResizeObserver) {
      resizeObserver = new ResizeObserver(requestRender);
      resizeObserver.observe(canvas);
    } else {
      window.addEventListener("resize", requestRender);
    }

    function destroy() {
      destroyed = true;
      logoToken += 1;
      if (raf) window.cancelAnimationFrame(raf);
      raf = 0;
      canvas.removeEventListener("webglcontextlost", onContextLost, false);
      canvas.removeEventListener("webglcontextrestored", onContextRestored, false);
      if (resizeObserver) resizeObserver.disconnect();
      else window.removeEventListener("resize", requestRender);
      scene.traverse((object) => {
        if (object.geometry) object.geometry.dispose();
        if (object.material) {
          const materials = Array.isArray(object.material) ? object.material : [object.material];
          materials.forEach((material) => {
            Object.values(material).forEach((value) => {
              if (value && value.isTexture) value.dispose();
            });
            material.dispose();
          });
        }
      });
      environment.dispose();
      renderer.dispose();
      const loseContext = renderer.getContext().getExtension("WEBGL_lose_context");
      if (loseContext) loseContext.loseContext();
    }

    redrawTexture();
    resize();
    requestRender();
    return {
      setDesign,
      setPose,
      setStaging,
      capture,
      render: requestRender,
      resize: () => {
        resize();
        requestRender();
      },
      destroy,
    };
  }

  function isSupported() {
    if (!window.THREE) return false;
    try {
      const canvas = document.createElement("canvas");
      return Boolean(canvas.getContext("webgl2"));
    } catch (_error) {
      return false;
    }
  }

  window.VeloceJersey3DPro = {
    create: createRenderer,
    isSupported,
  };
  window.VeloceJersey3D = window.VeloceJersey3DPro;
})();
