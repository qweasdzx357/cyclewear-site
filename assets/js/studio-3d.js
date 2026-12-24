(function () {
  "use strict";

  const TAU = Math.PI * 2;
  const DEG = Math.PI / 180;

  const vertexSource = `
    attribute vec3 aPosition;
    attribute vec3 aNormal;
    attribute vec2 aUv;

    uniform mat4 uModel;
    uniform mat4 uView;
    uniform mat4 uProjection;

    varying vec3 vNormal;
    varying vec3 vWorld;
    varying vec3 vObject;
    varying vec2 vUv;

    void main() {
      vec4 world = uModel * vec4(aPosition, 1.0);
      vWorld = world.xyz;
      vObject = aPosition;
      vNormal = mat3(uModel) * aNormal;
      vUv = aUv;
      gl_Position = uProjection * uView * world;
    }
  `;

  const fragmentSource = `
    #ifdef GL_FRAGMENT_PRECISION_HIGH
      precision highp float;
    #else
      precision mediump float;
    #endif

    uniform sampler2D uTexture;
    uniform int uMaterial;
    uniform vec3 uBase;
    uniform vec3 uPanel;
    uniform vec3 uSleeve;
    uniform vec3 uCollar;
    uniform vec3 uAccent;
    uniform vec3 uTextColor;
    uniform float uShadowOpacity;

    varying vec3 vNormal;
    varying vec3 vWorld;
    varying vec3 vObject;
    varying vec2 vUv;

    float band(float value, float from, float to, float edge) {
      return smoothstep(from, from + edge, value) *
        (1.0 - smoothstep(to - edge, to, value));
    }

    float hash21(vec2 p) {
      p = fract(p * vec2(123.34, 456.21));
      p += dot(p, p + 45.32);
      return fract(p.x * p.y);
    }

    float weave(vec2 p) {
      float warp = sin(p.x * 19.0 + sin(p.y * 3.0)) * 0.5 + 0.5;
      float weft = sin(p.y * 23.0 + sin(p.x * 2.0)) * 0.5 + 0.5;
      float twill = sin((p.x + p.y * 0.72) * 17.0 + sin(p.y * 5.0)) * 0.5 + 0.5;
      float grain = hash21(floor(p * vec2(180.0, 240.0))) - 0.5;
      float fine = hash21(floor(p * vec2(520.0, 680.0))) - 0.5;
      return (warp * weft - 0.25) * 0.028 + (twill - 0.5) * 0.012 +
        grain * 0.007 + fine * 0.003;
    }

    float meshKnit(vec2 p) {
      float a = sin((p.x * 15.0 + p.y * 23.0) * 6.2831853);
      float b = sin((p.x * 15.0 - p.y * 23.0) * 6.2831853);
      float cells = a * b * 0.5 + 0.5;
      return smoothstep(0.44, 0.94, cells);
    }

    vec3 clothLight(vec3 color, vec3 normal, float weaveValue, float sheen) {
      vec3 keyDir = normalize(vec3(-0.46, 0.76, 0.88));
      vec3 fillDir = normalize(vec3(0.88, 0.22, 0.54));
      vec3 topDir = normalize(vec3(-0.06, 0.96, 0.28));
      vec3 rimDir = normalize(vec3(0.56, 0.42, -0.76));
      vec3 viewDir = normalize(vec3(0.0, 0.03, 6.0) - vWorld);

      float keyDot = dot(normal, keyDir);
      float keyWrap = clamp((keyDot + 0.22) / 1.22, 0.0, 1.0);
      float fill = max(dot(normal, fillDir), 0.0);
      float topLight = max(dot(normal, topDir), 0.0);
      float hemisphere = normal.y * 0.5 + 0.5;
      float backRim = max(dot(normal, rimDir), 0.0);
      float ndv = max(dot(normal, viewDir), 0.0);
      float fresnel = pow(1.0 - ndv, 3.15);

      vec3 halfVector = normalize(keyDir + viewDir);
      float ndh = max(dot(normal, halfVector), 0.0);
      float specTight = pow(ndh, mix(54.0, 82.0, sheen)) * mix(0.034, 0.086, sheen);
      float specBroad = pow(ndh, mix(4.0, 6.8, sheen)) * mix(0.026, 0.062, sheen);

      float occlusion = mix(0.82, 1.0, smoothstep(-1.22, 0.10, vObject.y));
      vec3 studioAmbient = mix(vec3(0.92, 0.95, 1.00), vec3(1.00, 0.985, 0.945), hemisphere);
      float light = 0.355 + keyWrap * 0.565 + fill * 0.105 + topLight * 0.125 +
        hemisphere * 0.04 + backRim * 0.060;
      color *= light * occlusion;
      color *= studioAmbient;
      color *= 1.0 + weaveValue * 0.86;
      float knitLuma = dot(color, vec3(0.2126, 0.7152, 0.0722));
      color = mix(vec3(knitLuma), color, 1.10);
      // Dark performance knit picks up a cool studio bounce. Without it the
      // midnight sleeves collapse into a black silhouette on dark backdrops.
      float maxChannel = max(color.r, max(color.g, color.b));
      float darkMask = 1.0 - smoothstep(0.035, 0.24, maxChannel);
      color += mix(vec3(0.040, 0.052, 0.066), vec3(0.070, 0.062, 0.050), keyWrap * 0.65) *
        (darkMask * (0.22 + fill * 0.36 + topLight * 0.25 + fresnel * 0.56));
      color += mix(vec3(1.0, 0.975, 0.92), color, 0.34) * (specTight + specBroad);
      color += mix(color * 1.16, vec3(0.74, 0.84, 0.98), 0.28) *
        (fresnel * (0.10 + fill * 0.12 + topLight * 0.12 + backRim * 0.17));
      return max(color, vec3(0.0));
    }

    vec3 metalLight(vec3 color, vec3 normal, float brightness) {
      vec3 keyDir = normalize(vec3(-0.52, 0.78, 0.82));
      vec3 viewDir = normalize(vec3(0.0, 0.03, 6.0) - vWorld);
      vec3 halfVector = normalize(keyDir + viewDir);
      float diffuse = max(dot(normal, keyDir), 0.0);
      float spec = pow(max(dot(normal, halfVector), 0.0), 84.0);
      float fresnel = pow(1.0 - max(dot(normal, viewDir), 0.0), 3.0);
      color *= 0.42 + diffuse * 0.72 + fresnel * 0.32;
      color += vec3(0.86, 0.92, 0.98) * (spec * 1.18 * brightness + fresnel * 0.15);
      return max(color, vec3(0.0));
    }

    void main() {
      if (uMaterial == 5) {
        vec2 p = (vUv - 0.5) * 2.0;
        float radius = length(p);
        float core = 1.0 - smoothstep(0.08, 0.72, radius);
        float soft = 1.0 - smoothstep(0.34, 1.0, radius);
        float alpha = (core * 0.72 + soft * 0.28) * uShadowOpacity;
        gl_FragColor = vec4(0.0, 0.0, 0.0, alpha);
        return;
      }

      if (uMaterial == 10) {
        vec2 p = (vUv - 0.5) * 2.0;
        float radius = length(p);
        float angle = atan(p.y, p.x);
        float fleck = hash21(floor(vUv * 420.0));
        float grain = hash21(floor(vec2(vUv.x * 190.0, vUv.y * 74.0)));
        float vein = pow(0.5 + 0.5 * sin(radius * 21.0 + angle * 3.0 + grain * 1.8), 14.0);
        vec3 stoneA = vec3(0.078, 0.092, 0.100);
        vec3 stoneB = vec3(0.255, 0.270, 0.264);
        vec3 color = mix(stoneB, stoneA, smoothstep(0.02, 0.96, radius));
        color += (fleck - 0.5) * 0.014 + (grain - 0.5) * 0.009;
        color += vec3(0.36, 0.31, 0.23) * vein * 0.072;
        color += vec3(0.13, 0.16, 0.16) * pow(1.0 - radius, 3.2) * 0.18;
        gl_FragColor = vec4(clamp(color, 0.0, 1.0), 1.0);
        return;
      }

      if (uMaterial == 11) {
        float brushed = 0.5 + 0.5 * sin(vUv.x * 6.2831853 * 44.0 + sin(vUv.x * 72.0));
        float crown = 1.0 - smoothstep(0.0, 0.5, abs(vUv.y - 0.5));
        float micro = hash21(floor(vec2(vUv.x * 760.0, vUv.y * 22.0))) - 0.5;
        vec3 champagneA = vec3(0.27, 0.215, 0.135);
        vec3 champagneB = vec3(0.89, 0.75, 0.49);
        vec3 color = mix(champagneA, champagneB, 0.18 + brushed * 0.30 + crown * 0.30);
        color += micro * 0.028;
        color *= 0.83 + crown * 0.21;
        gl_FragColor = vec4(clamp(color, 0.0, 1.0), 1.0);
        return;
      }

      if (uMaterial == 16) {
        float grain = hash21(floor(vec2(vUv.x * 420.0, vUv.y * 48.0))) - 0.5;
        vec3 top = vec3(0.275, 0.290, 0.286);
        vec3 bottom = vec3(0.105, 0.118, 0.124);
        vec3 color = mix(bottom, top, smoothstep(0.0, 1.0, vUv.y));
        color += grain * 0.022;
        color *= 0.86 + 0.20 * (1.0 - abs(vUv.x - 0.5));
        gl_FragColor = vec4(clamp(color, 0.0, 1.0), 1.0);
        return;
      }

      vec3 color = vec3(0.5);
      vec3 normal = normalize(vNormal);
      float textureWeave = weave(vUv * vec2(7.4, 8.2)) * 0.50;
      float sheen = 0.30;
      bool useClothLight = true;
      float grainX = sin(vUv.x * 6.2831853 * 118.0 + sin(vUv.y * 6.2831853 * 11.0) * 1.4);
      float grainY = sin(vUv.y * 6.2831853 * 92.0 - sin(vUv.x * 6.2831853 * 9.0) * 1.2);
      normal = normalize(normal + vec3(grainX, grainY, 0.0) * 0.005);

      if (uMaterial == 0) {
        color = texture2D(uTexture, vUv).rgb;
        float faceX = vUv.x < 0.5 ? vUv.x * 2.0 : (vUv.x - 0.5) * 2.0;
        float centerDist = abs(faceX - 0.5) * 2.0;
        textureWeave += weave(vUv * vec2(13.0, 19.0)) * 0.22;
        float drapeWave = sin(vUv.y * 35.0 + centerDist * 8.0 + sin(centerDist * 12.0) * 1.15);
        float drapeMask = smoothstep(0.18, 0.38, vUv.y) * (1.0 - smoothstep(0.78, 0.97, vUv.y));
        float drapeFold = pow(0.5 + 0.5 * drapeWave, 9.0);
        float sidePull = pow(centerDist, 2.25);
        float crossFold = pow(0.5 + 0.5 * sin(vUv.y * 56.0 - faceX * 25.0 + 0.8), 10.0);
        float foldMask = (0.24 + sidePull * 0.76) * drapeMask;
        textureWeave += (drapeFold - 0.20) * (0.022 + sidePull * 0.066) * drapeMask;
        color *= 1.0 - (drapeFold * 0.044 + crossFold * 0.018) * foldMask;
        float underarmTension = exp(-pow((vUv.y - (0.705 + centerDist * 0.105)) / 0.036, 2.0)) *
          smoothstep(0.42, 0.92, centerDist);
        color *= 1.0 - underarmTension * 0.052;
        float chestCatch = exp(-pow((vUv.y - 0.715) / 0.17, 2.0)) * (1.0 - centerDist * 0.52);
        color *= 1.0 + chestCatch * 0.026;
        color *= 0.972 + 0.034 * smoothstep(0.0, 0.24, vUv.x) *
          (1.0 - smoothstep(0.76, 1.0, vUv.x));
        // Contact shading where the set-in sleeve overlaps the torso.
        float shoulderSeam = exp(-pow((vUv.y - 0.855) / 0.115, 2.0)) *
          smoothstep(0.52, 0.92, centerDist);
        color *= 1.0 - shoulderSeam * 0.14;
        sheen = 0.34;
      } else if (uMaterial == 1) {
        color = uSleeve;
        float outerFace = smoothstep(-0.08, 0.42, cos(vUv.x * 6.2831853));
        float stripeA = band(vUv.y, 0.664, 0.692, 0.008) * outerFace;
        float seamA = band(vUv.y, 0.090, 0.105, 0.008);
        float seamB = band(vUv.y, 0.825, 0.842, 0.008);
        float cuff = smoothstep(0.865, 0.905, vUv.y);
        float armhole = 1.0 - smoothstep(0.012, 0.075, vUv.y);
        float meshHole = meshKnit(vec2(vUv.x, vUv.y));
        color = mix(color, uAccent, stripeA * 0.13);
        color = mix(color, color * 0.76, max(seamA, seamB) * 0.29);
        color = mix(color, uSleeve * 0.76, cuff * 0.58);
        color = mix(color, uSleeve * 0.55, armhole * 0.34);
        color *= 1.0 - meshHole * 0.060;
        float down = smoothstep(0.04, 0.90, -cos(vUv.x * 6.2831853));
        float underarm = down * 0.11;
        float fold = pow(0.5 + 0.5 * sin(vUv.y * 28.0 + sin(vUv.x * 6.2831853) * 2.0), 7.0);
        color *= 1.0 - underarm - fold * 0.028 * smoothstep(0.1, 0.28, vUv.y);
        textureWeave += weave(vUv * vec2(15.0, 24.0)) * 0.24 + (meshHole - 0.24) * 0.032;
        sheen = 0.35;
      } else if (uMaterial == 22) {
        // Tailor's sleeve fill: the same performance knit, slightly lifted so
        // a ghost-mannequin opening never collapses into a flat black hole.
        float tension = pow(0.5 + 0.5 * sin(vUv.x * 6.2831853 * 5.0 + vUv.y * 5.0), 4.0);
        color = uSleeve * 1.24 + vec3(0.007, 0.010, 0.014);
        color *= 1.0 - tension * 0.065;
        textureWeave += weave(vUv * vec2(17.0, 26.0)) * 0.34;
        sheen = 0.43;
      } else if (uMaterial == 2) {
        float rib = pow(0.5 + 0.5 * sin(vUv.x * 6.2831853 * 40.0), 6.0);
        float baseSeam = 1.0 - smoothstep(0.04, 0.16, vUv.y);
        float topEdge = smoothstep(0.82, 1.0, vUv.y);
        color = mix(uCollar * 1.015, uCollar * 0.80, rib * 0.18);
        color *= 1.0 - baseSeam * 0.15;
        color += uCollar * topEdge * 0.018;
        textureWeave += (rib - 0.45) * 0.042;
        sheen = 0.27;
      } else if (uMaterial == 3) {
        float center = abs(vUv.x - 0.5);
        float toothZone = 1.0 - smoothstep(0.060, 0.118, center);
        float railZone = band(center, 0.085, 0.225, 0.016);
        float tooth = smoothstep(0.06, 0.42, abs(fract(vUv.y * 188.0) - 0.5));
        float alternating = 0.68 + 0.32 * sin(vUv.y * 6.2831853 * 188.0);
        vec3 tape = mix(uBase * 0.95, uPanel * 0.88, 0.46);
        vec3 rail = mix(uPanel * 0.76, uSleeve * 0.69, 0.34);
        vec3 metal = mix(vec3(0.19, 0.16, 0.12), vec3(0.84, 0.72, 0.48), tooth * alternating);
        color = tape;
        color = mix(color, rail, railZone * 0.78);
        color = mix(color, metal, toothZone * 0.94);
        color *= 1.0 - (1.0 - toothZone) * 0.10;
        normal = normalize(normal + vec3(0.0, 0.0, 0.1) * tooth);
        useClothLight = false;
        color = metalLight(color, normal, 0.40 + toothZone * 0.56);
      } else if (uMaterial == 4) {
        color = uSleeve * 0.34 + uBase * 0.08 + vec3(0.018, 0.024, 0.030);
        color *= 0.78 + 0.10 * abs(vObject.y);
        useClothLight = false;
        gl_FragColor = vec4(clamp(color, 0.0, 1.0), 1.0);
        return;
      } else if (uMaterial == 17) {
        float radial = 1.0 - smoothstep(0.0, 0.44, abs(vUv.x - 0.5) + abs(vUv.y - 0.5) * 0.35);
        color = mix(vec3(0.012, 0.016, 0.021), uSleeve * 0.30, 0.34);
        color *= 0.70 + radial * 0.22;
        textureWeave += weave(vUv * vec2(10.0, 14.0)) * 0.16;
        sheen = 0.08;
      } else if (uMaterial == 7) {
        float rib = pow(0.5 + 0.5 * sin(vUv.x * 6.2831853 * 88.0), 5.0);
        float topLine = smoothstep(0.80, 0.92, vUv.y);
        float lower = 1.0 - smoothstep(0.02, 0.26, vUv.y);
        vec2 dotCell = fract(vec2(vUv.x * 74.0, vUv.y * 5.2)) - 0.5;
        float grip = (1.0 - smoothstep(0.18, 0.38, length(dotCell))) * lower;
        color = uBase * 0.96;
        color = mix(color, color * 0.82, rib * 0.18);
        color = mix(color, color * 0.68, topLine * 0.54);
        color = mix(color, uAccent * 0.78, grip * 0.18);
        textureWeave += (rib - 0.42) * 0.038;
        sheen = 0.31;
      } else if (uMaterial == 8) {
        float topBand = smoothstep(0.978, 1.0, vUv.y);
        float opening = band(vUv.y, 0.932, 0.985, 0.018);
        float sideShadow = pow(abs(vUv.x - 0.5) * 2.0, 3.4) * 0.048;
        float bottomSeam = 1.0 - smoothstep(0.02, 0.12, vUv.y);
        float quilt = pow(0.5 + 0.5 * sin(vUv.x * 6.2831853 * 3.0), 8.0) * 0.012;
        color = mix(uBase * 0.975, uSleeve * 0.965, 0.42);
        color *= 1.0 - sideShadow - quilt;
        color = mix(color, color * 0.59, opening * 0.54);
        color = mix(color, color * 0.56, topBand * 0.42);
        color = mix(color, uAccent * 0.88, topBand * 0.025);
        color *= 1.0 - bottomSeam * 0.12;
        textureWeave += weave(vUv * vec2(11.0, 16.0)) * 0.30;
        sheen = 0.34;
      } else if (uMaterial == 12) {
        float brushed = 0.5 + 0.5 * sin(vUv.y * 6.2831853 * 28.0);
        color = mix(vec3(0.16, 0.18, 0.20), vec3(0.78, 0.82, 0.84), 0.35 + brushed * 0.45);
        normal = normalize(normal + vec3(0.0, 0.0, 0.15));
        useClothLight = false;
        color = metalLight(color, normal, 1.0);
      } else if (uMaterial == 14) {
        float rib = pow(0.5 + 0.5 * sin(vUv.x * 6.2831853 * 76.0), 5.0);
        float topLine = band(vUv.y, 0.855, 0.925, 0.026);
        float turn = 1.0 - smoothstep(0.02, 0.18, vUv.y);
        color = mix(uSleeve * 0.84, uSleeve * 0.98, smoothstep(0.0, 0.5, vUv.y));
        color = mix(color, color * 0.66, topLine * 0.56);
        color *= 1.0 - rib * 0.14 - turn * 0.11;
        textureWeave += (rib - 0.45) * 0.042;
        sheen = 0.31;
      } else if (uMaterial == 15) {
        float rib = pow(0.5 + 0.5 * sin(vUv.x * 6.2831853 * 74.0), 5.0);
        float topLine = smoothstep(0.76, 0.94, vUv.y) * band(vUv.y, 0.78, 0.955, 0.035);
        float underside = 1.0 - smoothstep(0.03, 0.26, vUv.y);
        color = mix(uBase * 0.94, uSleeve * 0.90, 0.34);
        color *= 1.0 - rib * 0.12 - underside * 0.12;
        color = mix(color, color * 0.50, topLine * 0.66);
        textureWeave += (rib - 0.45) * 0.028;
        sheen = 0.31;
      } else if (uMaterial == 18) {
        float stitch = 0.5 + 0.5 * sin(vUv.y * 6.2831853 * 62.0);
        float ridge = pow(0.5 + 0.5 * cos((vUv.x - 0.5) * 6.2831853), 3.0);
        vec3 bondedTape = mix(uBase * 0.91, uSleeve * 0.93, 0.24);
        vec3 tonalThread = mix(uBase * 1.02, uAccent * 0.84, 0.055 + ridge * 0.025);
        color = mix(bondedTape, tonalThread, 0.34 + ridge * 0.36 + stitch * 0.032);
        color *= 0.96 + ridge * 0.095;
        textureWeave += (stitch - 0.5) * 0.012;
        sheen = 0.36;
      } else if (uMaterial == 19) {
        float bevel = pow(0.5 + 0.5 * cos((vUv.x - 0.5) * 6.2831853), 2.0);
        float microBead = pow(0.5 + 0.5 * sin(vUv.y * 6.2831853 * 24.0), 4.0);
        float edgeThread = 1.0 - smoothstep(0.04, 0.18, abs(vUv.x - 0.5));
        vec3 graphiteTape = mix(uBase * 0.91, uSleeve * 0.90, 0.42);
        vec3 coolGlint = mix(uSleeve * 1.01, uBase * 1.00, 0.55);
        color = mix(graphiteTape, coolGlint, 0.24 + bevel * 0.27 + microBead * 0.028);
        color *= 0.95 + edgeThread * 0.055;
        textureWeave += (bevel - 0.32) * 0.018;
        sheen = 0.25;
      } else if (uMaterial == 20) {
        float formGrain = hash21(floor(vec2(vUv.x * 360.0, vUv.y * 210.0))) - 0.5;
        color = mix(vec3(0.032, 0.040, 0.045), vec3(0.086, 0.102, 0.108), 0.46 + normal.y * 0.34);
        color += formGrain * 0.008;
        textureWeave = 0.0;
        sheen = 0.16;
      } else if (uMaterial == 13) {
        vec3 keyDir = normalize(vec3(-0.48, 0.80, 0.86));
        float diffuse = max(dot(normal, keyDir), 0.0);
        color = uBase * (0.62 + diffuse * 0.46);
        color = mix(color, uAccent, 0.08);
        useClothLight = false;
        gl_FragColor = vec4(clamp(color, 0.0, 1.0), 1.0);
        return;
      }

      if (useClothLight) {
        color = clothLight(color, normal, textureWeave, sheen);
        color = pow(max(color, vec3(0.0)), vec3(0.98));
      }
      gl_FragColor = vec4(clamp(color, 0.0, 1.0), 1.0);
    }
  `;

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

  function safeColor(value, fallback) {
    return typeof value === "string" && /^#[0-9a-f]{6}$/i.test(value) ? value : fallback;
  }

  function safeLogo(value) {
    return typeof value === "string" &&
      /^data:image\/(?:png|jpe?g|webp|gif|svg\+xml);base64,[a-z0-9+/=]+$/i.test(value)
      ? value
      : "";
  }

  function sanitizeDesign(source) {
    const input = source && typeof source === "object" ? source : {};
    const patterns = ["solid", "slash", "contour", "dots", "checker", "grid"];
    return {
      base: safeColor(input.base, "#0d1726"),
      panel: safeColor(input.panel, "#b8a27e"),
      sleeve: safeColor(input.sleeve, "#192a36"),
      collar: safeColor(input.collar, "#cbb792"),
      accent: safeColor(input.accent, "#b7795c"),
      pattern: patterns.includes(input.pattern) ? input.pattern : "slash",
      text: typeof input.text === "string" ? input.text.slice(0, 12) : "",
      textColor: safeColor(input.textColor, "#fffaf0"),
      number: typeof input.number === "string" ? input.number.slice(0, 3) : "",
      logo: safeLogo(input.logo),
      clientArtwork: Boolean(input.clientArtwork),
    };
  }

  function hexToRgb(hex) {
    const safe = /^#[0-9a-f]{6}$/i.test(hex || "") ? hex : "#000000";
    return [
      parseInt(safe.slice(1, 3), 16) / 255,
      parseInt(safe.slice(3, 5), 16) / 255,
      parseInt(safe.slice(5, 7), 16) / 255,
    ];
  }

  function withAlpha(hex, alpha) {
    const [r, g, b] = hexToRgb(hex).map((value) => Math.round(value * 255));
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }

  function profile(value, keys) {
    if (value <= keys[0][0]) return keys[0][1];
    for (let index = 1; index < keys.length; index += 1) {
      if (value <= keys[index][0]) {
        const a = keys[index - 1];
        const b = keys[index];
        const t = smoothstep(a[0], b[0], value);
        return a[1] + (b[1] - a[1]) * t;
      }
    }
    return keys[keys.length - 1][1];
  }

  const TOP_Y = 0.975;
  const BOTTOM_Y = -1.195;
  const TORSO_HEIGHT = TOP_Y - BOTTOM_Y;

  const torsoWidth = [
    [0, 0.215],
    [0.025, 0.310],
    [0.055, 0.468],
    [0.085, 0.592],
    [0.12, 0.646],
    [0.17, 0.662],
    [0.25, 0.650],
    [0.30, 0.638],
    [0.46, 0.555],
    [0.62, 0.492],
    [0.80, 0.530],
    [1, 0.568],
  ];

  const torsoDepth = [
    [0, 0.162],
    [0.03, 0.226],
    [0.075, 0.322],
    [0.16, 0.378],
    [0.30, 0.382],
    [0.46, 0.346],
    [0.63, 0.294],
    [0.82, 0.320],
    [1, 0.334],
  ];

  function torsoSurface(t, phi) {
    const width = profile(t, torsoWidth);
    const depth = profile(t, torsoDepth);
    const side = Math.pow(Math.abs(Math.sin(phi)), 6);
    const middle = smoothstep(0.20, 0.42, t) * (1 - smoothstep(0.74, 0.94, t));
    const front = Math.max(Math.cos(phi), 0);
    const back = Math.max(-Math.cos(phi), 0);
    const ease =
      (0.0055 * Math.sin(phi * 4.0 + t * 9.0) + 0.0025 * Math.sin(phi * 8.0 - t * 6.0)) * middle;
    const sideTension = side * (0.0055 * Math.sin(t * 21.0 + Math.cos(phi) * 2.0)) * middle;
    const armpitDraw = Math.exp(-Math.pow((t - 0.19) / 0.095, 2)) * Math.pow(front, 3.0) *
      (0.0045 * Math.sin(phi * 6.0 + t * 25.0) + 0.002 * Math.sin(phi * 10.0 - t * 36.0));
    const waistDrape = Math.exp(-Math.pow((t - 0.62) / 0.20, 2)) *
      (0.0055 * Math.sin(phi * 5.0 - t * 32.0) + 0.0025 * Math.sin(phi * 8.0 + back * 4.0)) *
      (0.42 + 0.58 * Math.pow(Math.abs(Math.sin(phi)), 2.0));
    const hemGather = smoothstep(0.76, 0.98, t) *
      (0.0040 * Math.sin(phi * 11.0 + t * 9.0) + 0.0018 * Math.sin(phi * 18.0));
    const radial = ease + sideTension + armpitDraw + waistDrape + hemGather;
    const neckFade = 1 - smoothstep(0, 0.105, t);
    const frontDrop = 0.067 * Math.pow(front, 2.2);
    const backRise = 0.010 * Math.pow(Math.max(-Math.cos(phi), 0), 2);
    const y = TOP_Y - TORSO_HEIGHT * t - (frontDrop - backRise) * neckFade;
    const x = (width + radial) * Math.sin(phi);
    const chestVolume = Math.exp(-Math.pow((t - 0.29) / 0.19, 2)) * front * 0.025;
    const waistShape = Math.exp(-Math.pow((t - 0.63) / 0.14, 2)) * front * 0.010;
    const z = (depth + radial + chestVolume - waistShape) * Math.cos(phi);
    return {
      position: [x, y, z],
      uv: [0.5 + 0.5 * Math.sin(phi), 1 - t],
      outward: [Math.sin(phi), 0.08 * neckFade, Math.cos(phi)],
    };
  }

  function torsoPoint(t, phi) {
    return torsoSurface(t, phi).position;
  }

  function computeNormals(positions, indices) {
    const normals = new Float32Array(positions.length);
    for (let index = 0; index < indices.length; index += 3) {
      const ia = indices[index] * 3;
      const ib = indices[index + 1] * 3;
      const ic = indices[index + 2] * 3;
      const ax = positions[ia];
      const ay = positions[ia + 1];
      const az = positions[ia + 2];
      const bx = positions[ib] - ax;
      const by = positions[ib + 1] - ay;
      const bz = positions[ib + 2] - az;
      const cx = positions[ic] - ax;
      const cy = positions[ic + 1] - ay;
      const cz = positions[ic + 2] - az;
      const nx = by * cz - bz * cy;
      const ny = bz * cx - bx * cz;
      const nz = bx * cy - by * cx;
      normals[ia] += nx;
      normals[ia + 1] += ny;
      normals[ia + 2] += nz;
      normals[ib] += nx;
      normals[ib + 1] += ny;
      normals[ib + 2] += nz;
      normals[ic] += nx;
      normals[ic + 1] += ny;
      normals[ic + 2] += nz;
    }
    for (let index = 0; index < normals.length; index += 3) {
      const length = Math.hypot(normals[index], normals[index + 1], normals[index + 2]);
      if (length > 0.000001) {
        normals[index] /= length;
        normals[index + 1] /= length;
        normals[index + 2] /= length;
      } else {
        normals[index + 1] = 1;
      }
    }
    return normals;
  }

  function buildGrid(rows, cols, material, sample, options = {}) {
    const positions = new Float32Array((rows + 1) * (cols + 1) * 3);
    const uvs = new Float32Array((rows + 1) * (cols + 1) * 2);
    const outward = new Float32Array((rows + 1) * (cols + 1) * 3);
    let offset3 = 0;
    let offset2 = 0;

    for (let row = 0; row <= rows; row += 1) {
      const y = row / rows;
      for (let col = 0; col <= cols; col += 1) {
        const x = col / cols;
        const samplePoint = sample(y, x);
        const position = samplePoint && samplePoint.position ? samplePoint.position : samplePoint;
        positions[offset3] = position[0];
        positions[offset3 + 1] = position[1];
        positions[offset3 + 2] = position[2];
        const uv = options.uv
          ? options.uv(y, x, position)
          : samplePoint && samplePoint.uv
            ? samplePoint.uv
            : [x, y];
        uvs[offset2] = uv[0];
        uvs[offset2 + 1] = uv[1];
        const out =
          samplePoint && samplePoint.outward
            ? samplePoint.outward
            : options.outward
              ? options.outward(y, x, position)
              : null;
        if (out) {
          outward[offset3] = out[0];
          outward[offset3 + 1] = out[1];
          outward[offset3 + 2] = out[2];
        }
        offset3 += 3;
        offset2 += 2;
      }
    }

    const indices = [];
    for (let row = 0; row < rows; row += 1) {
      for (let col = 0; col < cols; col += 1) {
        const a = row * (cols + 1) + col;
        const b = (row + 1) * (cols + 1) + col;
        const c = row * (cols + 1) + col + 1;
        const d = (row + 1) * (cols + 1) + col + 1;
        indices.push(a, b, c, c, b, d);
      }
    }
    const indexArray = new Uint16Array(indices);
    const normals = computeNormals(positions, indexArray);
    for (let index = 0; index < positions.length; index += 3) {
      const dot =
        normals[index] * outward[index] +
        normals[index + 1] * outward[index + 1] +
        normals[index + 2] * outward[index + 2];
      if (dot < 0) {
        normals[index] *= -1;
        normals[index + 1] *= -1;
        normals[index + 2] *= -1;
      }
    }
    return { positions, normals, uvs, indices: indexArray, material };
  }

  function buildDisc(center, axisA, axisB, radiusA, radiusB, segments, material) {
    const positions = new Float32Array((segments + 2) * 3);
    const uvs = new Float32Array((segments + 2) * 2);
    positions[0] = center[0];
    positions[1] = center[1];
    positions[2] = center[2];
    uvs[0] = 0.5;
    uvs[1] = 0.5;
    for (let index = 0; index <= segments; index += 1) {
      const angle = (index / segments) * TAU;
      const offset = 3 + index * 3;
      positions[offset] =
        center[0] + axisA[0] * radiusA * Math.cos(angle) + axisB[0] * radiusB * Math.sin(angle);
      positions[offset + 1] =
        center[1] + axisA[1] * radiusA * Math.cos(angle) + axisB[1] * radiusB * Math.sin(angle);
      positions[offset + 2] =
        center[2] + axisA[2] * radiusA * Math.cos(angle) + axisB[2] * radiusB * Math.sin(angle);
      const uvOffset = 2 + index * 2;
      uvs[uvOffset] = 0.5 + Math.cos(angle) * 0.5;
      uvs[uvOffset + 1] = 0.5 + Math.sin(angle) * 0.5;
    }
    const indices = new Uint16Array(segments * 3);
    let out = 0;
    for (let index = 0; index < segments; index += 1) {
      indices[out++] = 0;
      indices[out++] = index + 1;
      indices[out++] = index + 2;
    }
    const normals = new Float32Array(positions.length);
    const nx = axisA[1] * axisB[2] - axisA[2] * axisB[1];
    const ny = axisA[2] * axisB[0] - axisA[0] * axisB[2];
    const nz = axisA[0] * axisB[1] - axisA[1] * axisB[0];
    const length = Math.hypot(nx, ny, nz) || 1;
    for (let index = 0; index < normals.length; index += 3) {
      normals[index] = nx / length;
      normals[index + 1] = ny / length;
      normals[index + 2] = nz / length;
    }
    return { positions, normals, uvs, indices, material };
  }

  function normalizeVector(vector) {
    const length = Math.hypot(vector[0], vector[1], vector[2]) || 1;
    return [vector[0] / length, vector[1] / length, vector[2] / length];
  }

  function buildTorso() {
    return buildGrid(
      58,
      88,
      0,
      (t, u) => {
        const phi = -Math.PI + u * TAU;
        const surface = torsoSurface(t, phi);
        const front = Math.cos(phi) >= 0;
        const sideCoord = front ? 0.5 + 0.5 * Math.sin(phi) : 0.5 - 0.5 * Math.sin(phi);
        surface.uv = [front ? 0.012 + sideCoord * 0.476 : 0.512 + sideCoord * 0.476, 1 - t];
        return surface;
      },
      {
        outward: (_t, _u, position) => [position[0], 0.05, position[2]],
      },
    );
  }

  function sleeveBasis(side) {
    return {
      p0: [side * 0.460, 0.680, -0.002],
      p1: [side * 0.670, 0.480, -0.014],
      p2: [side * 0.800, -0.035, -0.048],
    };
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

  function sleeveFrame(side, t) {
    const basis = sleeveBasis(side);
    const center = quadratic(basis.p0, basis.p1, basis.p2, t);
    const tangent = normalizeVector(quadraticDerivative(basis.p0, basis.p1, basis.p2, t));
    const across = normalizeVector([side * -tangent[1], side * tangent[0], 0]);
    return { center, tangent, across, depth: [0, 0, 1] };
  }

  function sleeveRadius(t) {
    return profile(t, [
      [0, 0.168],
      [0.18, 0.156],
      [0.46, 0.134],
      [0.72, 0.116],
      [0.9, 0.102],
      [1, 0.094],
    ]);
  }

  function sleevePoint(side, t, angle, inset = 1) {
    const frame = sleeveFrame(side, t);
    const wrinkle =
      1 +
      (0.014 * Math.sin(t * 23.0 + Math.sin(angle) * 2.8) +
        0.007 * Math.sin(t * 39.0 - angle * 4.0) +
        0.0045 * Math.sin(angle * 5.0 + t * 27.0)) *
        smoothstep(0.10, 0.32, t) *
        (1 - smoothstep(0.86, 1.0, t));
    const radiusW = sleeveRadius(t) * wrinkle * inset;
    const radiusD = radiusW * 0.87;
    return {
      position: [
        frame.center[0] + frame.across[0] * radiusW * Math.cos(angle) + frame.depth[0] * radiusD * Math.sin(angle),
        frame.center[1] + frame.across[1] * radiusW * Math.cos(angle) + frame.depth[1] * radiusD * Math.sin(angle),
        frame.center[2] + frame.across[2] * radiusW * Math.cos(angle) + frame.depth[2] * radiusD * Math.sin(angle),
      ],
      outward: [
        frame.across[0] * Math.cos(angle) + frame.depth[0] * Math.sin(angle),
        frame.across[1] * Math.cos(angle) + frame.depth[1] * Math.sin(angle),
        frame.across[2] * Math.cos(angle) + frame.depth[2] * Math.sin(angle),
      ],
    };
  }

  function buildSleeve(side) {
    return buildGrid(
      42,
      48,
      1,
      (t, u) => sleevePoint(side, t, u * TAU),
      { uv: (t, u) => [u, t] },
    );
  }

  function buildCuff(side) {
    const meshes = [];
    meshes.push(
      buildGrid(
        6,
        48,
        14,
        (bandT, u) => sleevePoint(side, 0.905 + bandT * 0.112, u * TAU, 1.018),
        {
          uv: (bandT, u) => [u, bandT],
          outward: (bandT, u) => sleevePoint(side, 0.905 + bandT * 0.112, u * TAU).outward,
        },
      ),
    );
    meshes.push(
      buildGrid(
        5,
        48,
        17,
        (bandT, u) => sleevePoint(side, 0.955 + bandT * 0.085, u * TAU, 0.84),
        {
          uv: (bandT, u) => [u, bandT],
          outward: (bandT, u, position) => {
            const frame = sleeveFrame(side, 1);
            return [frame.center[0] - position[0], frame.center[1] - position[1], frame.center[2] - position[2]];
          },
        },
      ),
    );
    const frame = sleeveFrame(side, 0.995);
    const insetCenter = [
      frame.center[0] - frame.tangent[0] * 0.052,
      frame.center[1] - frame.tangent[1] * 0.052,
      frame.center[2] - frame.tangent[2] * 0.052,
    ];
    meshes.push(
      buildDisc(
        insetCenter,
        frame.across,
        frame.depth,
        sleeveRadius(1) * 0.88,
        sleeveRadius(1) * 0.88 * 0.82,
        36,
        17,
      ),
    );
    return meshes;
  }

  function collarBase(theta) {
    const front = Math.pow(Math.max(Math.cos(theta), 0), 1.8);
    const back = Math.pow(Math.max(-Math.cos(theta), 0), 2);
    return {
      y: TOP_Y - 0.070 * front + 0.004 * back,
      height: 0.108 + 0.008 * (1 - front),
    };
  }

  function buildCollar() {
    const meshes = [];
    const rx = 0.214;
    const rz = 0.150;
    meshes.push(
      buildGrid(
        6,
        72,
        2,
        (heightMix, u) => {
          const theta = u * TAU;
          const base = collarBase(theta);
          const flare = 0.006 + Math.sin(heightMix * Math.PI * 0.78) * 0.010;
          return [
            (rx + flare) * Math.sin(theta),
            base.y + base.height * heightMix,
            (rz + flare) * Math.cos(theta),
          ];
        },
        {
          uv: (heightMix, u) => [u, heightMix],
          outward: (_heightMix, u) => [Math.sin(u * TAU), 0.1, Math.cos(u * TAU)],
        },
      ),
    );
    meshes.push(
      buildGrid(
        4,
        72,
        2,
        (rollMix, u) => {
          const theta = u * TAU;
          const base = collarBase(theta);
          const radial = mix(0.020, -0.011, rollMix);
          const roll = Math.sin(rollMix * Math.PI) * 0.005;
          return [
            (rx + radial) * Math.sin(theta),
            base.y + base.height + roll,
            (rz + radial) * Math.cos(theta),
          ];
        },
        {
          uv: (rollMix, u) => [u, 0.82 + rollMix * 0.18],
          outward: () => [0, 1, 0],
        },
      ),
    );
    meshes.push(
      buildGrid(
        4,
        72,
        4,
        (depthMix, u) => {
          const theta = u * TAU;
          const base = collarBase(theta);
          const radial = -0.011 - depthMix * 0.010;
          return [
            (rx + radial) * Math.sin(theta),
            base.y + base.height - 0.006 - depthMix * base.height * 0.42,
            (rz + radial) * Math.cos(theta),
          ];
        },
        {
          uv: (depthMix, u) => [u, depthMix],
          outward: (_depthMix, u) => [-Math.sin(u * TAU), -0.08, -Math.cos(u * TAU)],
        },
      ),
    );
    return meshes;
  }

  function buildHemBand() {
    return buildGrid(
      8,
      88,
      7,
      (bandT, u) => {
        const phi = -Math.PI + u * TAU;
        const t = 0.948 + bandT * 0.052;
        const surface = torsoSurface(t, phi).position;
        return [
          surface[0] * (1.012 + bandT * 0.002),
          surface[1] - 0.0025,
          surface[2] * (1.015 + bandT * 0.002),
        ];
      },
      {
        uv: (bandT, u) => [u, bandT],
        outward: (_bandT, u) => [Math.sin(-Math.PI + u * TAU), 0, Math.cos(-Math.PI + u * TAU)],
      },
    );
  }

  function buildTailoringDetails() {
    const meshes = [];
    // Bonded raglan seams follow the real front and back armhole curves.
    [-1, 1].forEach((side) => {
      [-1, 1].forEach((face) => {
        meshes.push(
          buildGrid(
            24,
            3,
            18,
            (v, u) => {
              const t = mix(0.021, 0.168, v);
              const reach = mix(0.50, 1.49, Math.pow(v, 0.86));
              const phi = face > 0 ? side * reach : side * (Math.PI - reach);
              const point = torsoPoint(t, phi);
              const length = Math.hypot(point[0], point[2]) || 1;
              const ridge = Math.sin(u * Math.PI) * 0.006;
              const offset = 0.010 + ridge;
              return [
                point[0] + (point[0] / length) * offset,
                point[1],
                point[2] + (point[2] / length) * offset,
              ];
            },
            {
              uv: (v, u) => [u, v * 2.8],
              outward: (v, u) => {
                const t = mix(0.021, 0.168, v);
                const reach = mix(0.50, 1.49, Math.pow(v, 0.86));
                const phi = face > 0 ? side * reach : side * (Math.PI - reach);
                return torsoSurface(t, phi).outward;
              },
            },
          ),
        );
      });
      // Reflective side bonding is placed on the true side seam for side views.
      meshes.push(
        buildGrid(
          28,
          3,
          19,
          (v, u) => {
            const t = mix(0.505, 0.916, v);
            const phi = side * (Math.PI / 2 + (u - 0.5) * 0.085);
            const point = torsoPoint(t, phi);
            const length = Math.hypot(point[0], point[2]) || 1;
            return [
              point[0] + (point[0] / length) * 0.013,
              point[1],
              point[2] + (point[2] / length) * 0.013,
            ];
          },
          {
            uv: (v, u) => [u, v],
            outward: (v, u) => torsoSurface(mix(0.505, 0.916, v), side * (Math.PI / 2 + (u - 0.5) * 0.085)).outward,
          },
        ),
      );
    });
    return meshes;
  }

  function backSurfaceZ(x, y) {
    const t = clamp((TOP_Y - y) / TORSO_HEIGHT, 0, 1);
    const width = profile(t, torsoWidth);
    const depth = profile(t, torsoDepth);
    const ratio = clamp(x / width, -0.96, 0.96);
    return -depth * Math.sqrt(Math.max(0.04, 1 - ratio * ratio));
  }

  function buildPockets() {
    const meshes = [];
    const ranges = [
      [-0.455, -0.105],
      [-0.085, 0.085],
      [0.105, 0.455],
    ];
    const yTop = -0.545;
    const yBottom = -1.085;
    ranges.forEach((range, pocketIndex) => {
      const center = (range[0] + range[1]) / 2;
      const halfWidth = (range[1] - range[0]) / 2;
      meshes.push(
        buildGrid(
          18,
          20,
          8,
          (v, u) => {
            const taper = 1 - 0.055 * v;
            const x = center + mix(-halfWidth, halfWidth, u) * taper;
            const y = mix(yTop, yBottom, v);
            const baseZ = backSurfaceZ(x, y);
            const bulge =
              Math.sin(u * Math.PI * 0.96 + 0.04) *
                Math.sin(clamp(v, 0, 1) * Math.PI * 0.86 + 0.10) *
                0.010 +
              0.004;
            const lip = Math.sin(u * Math.PI) * 0.0035 * (1 - smoothstep(0, 0.14, v));
            return [x, y, baseZ - bulge - lip - pocketIndex * 0.001];
          },
          { uv: (v, u) => [u, 1 - v], outward: () => [0, 0, -1] },
        ),
      );
      meshes.push(
        buildGrid(
          4,
          24,
          15,
          (v, u) => {
            const x = center + mix(-halfWidth, halfWidth, u) * 0.985;
            const y = yTop + 0.010 - v * 0.021 - Math.pow(Math.abs(u - 0.5) * 2, 4) * 0.0025;
            const baseZ = backSurfaceZ(x, y);
            const bulge = Math.sin(u * Math.PI) * (0.0065 + 0.0025 * Math.sin(v * Math.PI));
            return [x, y, baseZ - bulge - 0.012 - pocketIndex * 0.001];
          },
          { uv: (v, u) => [u, 1 - v], outward: () => [0, 0, -1] },
        ),
      );
      if (pocketIndex < 2) {
        const seamX = range[1] + (pocketIndex === 0 ? 0.004 : 0.006);
        meshes.push(
          buildGrid(
            12,
            2,
            19,
            (v, u) => {
              const x = seamX + (u - 0.5) * 0.010;
              const y = yTop - 0.014 - v * 0.512;
              const baseZ = backSurfaceZ(x, y);
              return [x, y, baseZ - 0.017 - Math.sin(v * Math.PI) * 0.0015];
            },
            { uv: (v, u) => [u, v], outward: () => [0, 0, -1] },
          ),
        );
      }
    });
    return meshes;
  }

  function buildZipper() {
    const meshes = [];
    meshes.push(
      buildGrid(
        54,
        4,
        3,
        (t, u) => {
          const point = torsoPoint(0.012 + t * 0.976, 0);
          return [point[0] + (u - 0.5) * 0.038, point[1], point[2] + 0.016];
        },
        { uv: (t, u) => [u, t], outward: () => [0, 0, 1] },
      ),
    );
    const sliderPoint = torsoPoint(0.046, 0);
    meshes.push(
      buildGrid(
        5,
        7,
        12,
        (v, u) => {
          const x = sliderPoint[0] + (u - 0.5) * 0.105;
          const y = sliderPoint[1] - 0.006 - v * 0.095;
          const crown = Math.sin(u * Math.PI) * Math.sin(v * Math.PI) * 0.012;
          return [x, y, sliderPoint[2] + 0.043 + crown];
        },
        { uv: (v, u) => [u, 1 - v], outward: () => [0, 0, 1] },
      ),
    );
    meshes.push(
      buildGrid(
        7,
        5,
        12,
        (v, u) => {
          const x = sliderPoint[0] + (u - 0.5) * 0.050;
          const y = sliderPoint[1] - 0.105 - v * 0.155;
          const crown = Math.sin(u * Math.PI) * Math.sin(v * Math.PI) * 0.008;
          return [x, y, sliderPoint[2] + 0.040 + crown];
        },
        { uv: (v, u) => [u, 1 - v], outward: () => [0, 0, 1] },
      ),
    );
    meshes.push(
      buildDisc(
        [sliderPoint[0], sliderPoint[1] - 0.174, sliderPoint[2] + 0.048],
        [1, 0, 0],
        [0, 1, 0],
        0.012,
        0.019,
        14,
        4,
      ),
    );
    return meshes;
  }

  function buildFormNeck() {
    const meshes = [];
    meshes.push(
      buildGrid(
        20,
        48,
        20,
        (v, u) => {
          const theta = u * TAU;
          const crown = Math.sin(v * Math.PI);
          const dome = v > 0.77
            ? Math.sqrt(Math.max(0.0001, 1 - Math.pow((v - 0.77) / 0.23, 2)))
            : 1;
          const rx = (0.132 + crown * 0.016) * dome;
          const rz = (0.112 + crown * 0.013) * dome;
          return [rx * Math.sin(theta), 0.890 + v * 0.208, rz * Math.cos(theta)];
        },
        {
          uv: (v, u) => [u, v],
          outward: (_v, u) => [Math.sin(u * TAU), 0.06, Math.cos(u * TAU)],
        },
      ),
    );
    return meshes;
  }

  function buildFormArm(side) {
    const meshes = [];
    const armRadius = sleeveRadius(1) * 0.955;
    meshes.push(
      buildGrid(
        24,
        48,
        22,
        (v, u) => {
          const t = mix(0.865, 1.055, v);
          const frame = sleeveFrame(side, t);
          const fullness = 1 + Math.sin(clamp(v, 0, 1) * Math.PI) * 0.018;
          const dome = v > 0.72
            ? Math.sqrt(Math.max(0.0001, 1 - Math.pow((v - 0.72) / 0.28, 2)))
            : 1;
          const radius = armRadius * fullness * dome;
          return [
            frame.center[0] + frame.across[0] * radius * Math.cos(u * TAU) +
              frame.depth[0] * radius * 0.84 * Math.sin(u * TAU),
            frame.center[1] + frame.across[1] * radius * Math.cos(u * TAU) +
              frame.depth[1] * radius * 0.84 * Math.sin(u * TAU),
            frame.center[2] + frame.across[2] * radius * Math.cos(u * TAU) +
              frame.depth[2] * radius * 0.84 * Math.sin(u * TAU),
          ];
        },
        {
          uv: (v, u) => [u, mix(0.82, 0.90, clamp(v, 0, 1))],
          outward: (v, u) => {
            const frame = sleeveFrame(side, mix(0.865, 1.04, clamp(v, 0, 1)));
            return [
              frame.across[0] * Math.cos(u * TAU) + frame.depth[0] * Math.sin(u * TAU),
              frame.across[1] * Math.cos(u * TAU) + frame.depth[1] * Math.sin(u * TAU),
              frame.across[2] * Math.cos(u * TAU) + frame.depth[2] * Math.sin(u * TAU),
            ];
          },
        },
      ),
    );
    return meshes;
  }

  function buildJerseyMeshes() {
    const meshes = [];
    meshes.push(buildTorso());
    meshes.push(buildSleeve(1));
    meshes.push(buildSleeve(-1));
    meshes.push(...buildCuff(1));
    meshes.push(...buildCuff(-1));
    meshes.push(...buildCollar());
    meshes.push(buildHemBand());
    meshes.push(...buildTailoringDetails());
    meshes.push(...buildPockets());
    meshes.push(...buildZipper());
    // Ghost-mannequin sleeve forms are covered in the same knit as the sleeve,
    // so the cuff reads as a softly filled garment opening rather than a dark
    // hole or a protruding mannequin arm.
    meshes.push(...buildFormArm(1));
    meshes.push(...buildFormArm(-1));
    meshes.push(buildDisc([0, TOP_Y - 0.060, 0], [1, 0, 0], [0, 0, 1], 0.202, 0.139, 48, 4));
    meshes.push(
      buildDisc(
        [0, BOTTOM_Y + 0.012, 0],
        [1, 0, 0],
        [0, 0, 1],
        profile(1, torsoWidth) * 0.94,
        profile(1, torsoDepth) * 0.94,
        52,
        4,
      ),
    );
    return meshes;
  }

  function buildPerchMeshes() {
    const meshes = [];
    const topY = -1.274;
    const radiusX = 1.27;
    const radiusZ = 0.71;
    meshes.push(buildDisc([0, topY, 0], [1, 0, 0], [0, 0, 1], radiusX, radiusZ, 128, 10));

    // Softly tapered smoked-stone drum with a separate foot lip. The extra
    // rows round the shoulder instead of leaving the old flat tile silhouette.
    meshes.push(
      buildGrid(
        12,
        128,
        16,
        (v, u) => {
          const theta = u * TAU;
          const radial = profile(v, [
            [0, 0.994],
            [0.09, 0.986],
            [0.28, 0.964],
            [0.62, 0.930],
            [0.86, 0.906],
            [1, 0.902],
          ]);
          return [
            radiusX * radial * Math.sin(theta),
            topY - 0.003 - v * 0.158,
            radiusZ * radial * Math.cos(theta),
          ];
        },
        {
          uv: (v, u) => [u, 1 - v],
          outward: (_v, u) => [Math.sin(u * TAU), 0, Math.cos(u * TAU)],
        },
      ),
    );
    meshes.push(
      buildGrid(
        6,
        128,
        16,
        (v, u) => {
          const theta = u * TAU;
          const radial = profile(v, [
            [0, 0.902],
            [0.34, 0.946],
            [0.68, 0.958],
            [1, 0.954],
          ]);
          return [
            radiusX * radial * Math.sin(theta),
            topY - 0.158 - v * 0.043,
            radiusZ * radial * Math.cos(theta),
          ];
        },
        {
          uv: (_v, u) => [u, 0.24],
          outward: (_v, u) => [Math.sin(u * TAU), 0.2, Math.cos(u * TAU)],
        },
      ),
    );

    // Narrow warm-metal inlay; it catches light like a precision instrument
    // bezel without the wide pale rim that previously competed with the jersey.
    meshes.push(
      buildGrid(
        3,
        128,
        11,
        (v, u) => {
          const theta = u * TAU;
          const radial = mix(0.927, 0.949, v);
          return [
            radiusX * radial * Math.sin(theta),
            topY + 0.0025,
            radiusZ * radial * Math.cos(theta),
          ];
        },
        { uv: (_v, u) => [u, 0.5], outward: () => [0, 1, 0] },
      ),
    );
    return meshes;
  }

  function buildShadowMesh() {
    return {
      positions: new Float32Array([
        -1.34, -1.252, -0.76,
        1.34, -1.252, -0.76,
        -1.34, -1.252, 0.76,
        1.34, -1.252, 0.76,
      ]),
      normals: new Float32Array([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0]),
      uvs: new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]),
      indices: new Uint16Array([0, 1, 2, 2, 1, 3]),
      material: 5,
    };
  }

  function mat4Identity() {
    return new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
  }

  function mat4Multiply(a, b) {
    const out = new Float32Array(16);
    for (let col = 0; col < 4; col += 1) {
      for (let row = 0; row < 4; row += 1) {
        out[col * 4 + row] =
          a[row] * b[col * 4] +
          a[4 + row] * b[col * 4 + 1] +
          a[8 + row] * b[col * 4 + 2] +
          a[12 + row] * b[col * 4 + 3];
      }
    }
    return out;
  }

  function mat4Perspective(fovY, aspect, near, far) {
    const f = 1 / Math.tan(fovY / 2);
    const range = near - far;
    return new Float32Array([
      f / aspect, 0, 0, 0,
      0, f, 0, 0,
      0, 0, (far + near) / range, -1,
      0, 0, (2 * far * near) / range, 0,
    ]);
  }

  function mat4LookAt(eye, target, up) {
    const zAxis = normalizeVector([eye[0] - target[0], eye[1] - target[1], eye[2] - target[2]]);
    const xAxis = normalizeVector([
      up[1] * zAxis[2] - up[2] * zAxis[1],
      up[2] * zAxis[0] - up[0] * zAxis[2],
      up[0] * zAxis[1] - up[1] * zAxis[0],
    ]);
    const yAxis = [
      zAxis[1] * xAxis[2] - zAxis[2] * xAxis[1],
      zAxis[2] * xAxis[0] - zAxis[0] * xAxis[2],
      zAxis[0] * xAxis[1] - zAxis[1] * xAxis[0],
    ];
    return new Float32Array([
      xAxis[0], yAxis[0], zAxis[0], 0,
      xAxis[1], yAxis[1], zAxis[1], 0,
      xAxis[2], yAxis[2], zAxis[2], 0,
      -(xAxis[0] * eye[0] + xAxis[1] * eye[1] + xAxis[2] * eye[2]),
      -(yAxis[0] * eye[0] + yAxis[1] * eye[1] + yAxis[2] * eye[2]),
      -(zAxis[0] * eye[0] + zAxis[1] * eye[1] + zAxis[2] * eye[2]),
      1,
    ]);
  }

  function mat4RotationX(angle) {
    const c = Math.cos(angle);
    const s = Math.sin(angle);
    return new Float32Array([1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]);
  }

  function mat4RotationY(angle) {
    const c = Math.cos(angle);
    const s = Math.sin(angle);
    return new Float32Array([c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]);
  }

  function mat4Scale(scale) {
    return new Float32Array([scale, 0, 0, 0, 0, scale, 0, 0, 0, 0, scale, 0, 0, 0, 0, 1]);
  }

  function compileShader(gl, type, source) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      const message = gl.getShaderInfoLog(shader) || "Shader compilation failed";
      gl.deleteShader(shader);
      throw new Error(message);
    }
    return shader;
  }

  function createProgram(gl) {
    const vertex = compileShader(gl, gl.VERTEX_SHADER, vertexSource);
    const fragment = compileShader(gl, gl.FRAGMENT_SHADER, fragmentSource);
    const program = gl.createProgram();
    gl.attachShader(program, vertex);
    gl.attachShader(program, fragment);
    gl.linkProgram(program);
    gl.deleteShader(vertex);
    gl.deleteShader(fragment);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      const message = gl.getProgramInfoLog(program) || "Shader link failed";
      gl.deleteProgram(program);
      throw new Error(message);
    }
    return program;
  }

  function roundedRectPath(ctx, x, y, width, height, radius) {
    const r = Math.min(radius, width / 2, height / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + width - r, y);
    ctx.quadraticCurveTo(x + width, y, x + width, y + r);
    ctx.lineTo(x + width, y + height - r);
    ctx.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
    ctx.lineTo(x + r, y + height);
    ctx.quadraticCurveTo(x, y + height, x, y + height - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  function fitFont(ctx, text, maxWidth, startSize, weight, family, minSize = 38) {
    let size = startSize;
    while (size > minSize) {
      ctx.font = `${weight} ${size}px ${family}`;
      if (ctx.measureText(text).width <= maxWidth) break;
      size -= 2;
    }
    return size;
  }

  function drawStitchLine(ctx, points, color, width = 2.5, dash = [11, 9]) {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.setLineDash(dash);
    ctx.beginPath();
    ctx.moveTo(points[0][0], points[0][1]);
    if (points.length === 4) {
      ctx.bezierCurveTo(points[1][0], points[1][1], points[2][0], points[2][1], points[3][0], points[3][1]);
    } else {
      for (let index = 1; index < points.length; index += 1) {
        ctx.lineTo(points[index][0], points[index][1]);
      }
    }
    ctx.stroke();
    ctx.restore();
  }

  function drawMeshPanel(ctx, x, y, width, height, flip) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, width, height);
    ctx.clip();
    ctx.strokeStyle = flip ? "rgba(255,255,255,.026)" : "rgba(0,0,0,.050)";
    ctx.lineWidth = 2;
    for (let offset = -height; offset < width + height; offset += 20) {
      ctx.beginPath();
      if (flip) {
        ctx.moveTo(x + offset, y + height);
        ctx.lineTo(x + offset + height, y);
      } else {
        ctx.moveTo(x + offset, y);
        ctx.lineTo(x + offset + height, y + height);
      }
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawPanelShape(ctx, view) {
    ctx.beginPath();
    if (view === "front") {
      ctx.moveTo(122, 106);
      ctx.bezierCurveTo(284, 44, 742, 42, 900, 104);
      ctx.lineTo(882, 360);
      ctx.bezierCurveTo(876, 582, 868, 766, 852, 924);
      ctx.bezierCurveTo(716, 955, 306, 952, 174, 924);
      ctx.bezierCurveTo(158, 738, 136, 570, 122, 360);
      ctx.closePath();
    } else {
      ctx.moveTo(124, 102);
      ctx.bezierCurveTo(286, 42, 742, 42, 900, 106);
      ctx.lineTo(882, 372);
      ctx.bezierCurveTo(876, 574, 868, 754, 852, 924);
      ctx.bezierCurveTo(708, 954, 314, 954, 174, 924);
      ctx.bezierCurveTo(158, 744, 138, 568, 124, 372);
      ctx.closePath();
    }
  }

  function drawFace(ctx, offset, view, design) {
    const W = 1024;
    const H = 1024;
    ctx.save();
    ctx.translate(offset, 0);
    ctx.beginPath();
    ctx.rect(0, 0, W, H);
    ctx.clip();
    ctx.fillStyle = design.base;
    ctx.fillRect(0, 0, W, H);

    const baseDepth = ctx.createLinearGradient(0, 0, W, H);
    baseDepth.addColorStop(0, "rgba(255,255,255,.035)");
    baseDepth.addColorStop(0.42, "rgba(255,255,255,0)");
    baseDepth.addColorStop(1, "rgba(0,0,0,.075)");
    ctx.fillStyle = baseDepth;
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = "rgba(0,0,0,.052)";
    ctx.fillRect(0, 118, 142, 790);
    ctx.fillRect(882, 118, 142, 790);
    drawMeshPanel(ctx, 0, 118, 142, 790, false);
    drawMeshPanel(ctx, 882, 118, 142, 790, true);

    drawPanelShape(ctx, view);
    const panelGradient = ctx.createLinearGradient(
      view === "front" ? 140 : 850,
      80,
      view === "front" ? 860 : 160,
      900,
    );
    panelGradient.addColorStop(0, withAlpha(design.panel, 0.995));
    panelGradient.addColorStop(0.50, withAlpha(design.panel, 0.985));
    panelGradient.addColorStop(0.84, withAlpha(design.panel, 0.970));
    panelGradient.addColorStop(1, withAlpha(design.panel, 0.935));
    ctx.fillStyle = panelGradient;
    ctx.fill();

    ctx.save();
    drawPanelShape(ctx, view);
    ctx.clip();
    drawPattern(ctx, design.pattern, design.accent, design.base, view, W, H);
    const panelLight = ctx.createLinearGradient(0, 70, 0, 950);
    panelLight.addColorStop(0, "rgba(255,255,255,.055)");
    panelLight.addColorStop(0.35, "rgba(255,255,255,.006)");
    panelLight.addColorStop(0.72, "rgba(0,0,0,.012)");
    panelLight.addColorStop(1, "rgba(0,0,0,.070)");
    ctx.fillStyle = panelLight;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();

    const sideShade = ctx.createLinearGradient(0, 0, W, 0);
    sideShade.addColorStop(0, "rgba(0,0,0,.115)");
    sideShade.addColorStop(0.08, "rgba(0,0,0,.008)");
    sideShade.addColorStop(0.92, "rgba(0,0,0,.008)");
    sideShade.addColorStop(1, "rgba(0,0,0,.115)");
    ctx.fillStyle = sideShade;
    ctx.fillRect(0, 0, W, H);

    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.strokeStyle = withAlpha(design.textColor, 0.12);
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(120, 170);
    ctx.bezierCurveTo(128, 390, 138, 650, 166, 922);
    ctx.moveTo(904, 170);
    ctx.bezierCurveTo(894, 410, 884, 660, 860, 922);
    ctx.stroke();
    drawStitchLine(ctx, [[108, 174], [118, 390, 130, 650], [156, 920]], "rgba(0,0,0,.145)");
    drawStitchLine(ctx, [[916, 174], [904, 410, 890, 660], [870, 920]], "rgba(0,0,0,.145)");
    drawStitchLine(ctx, [[176, 930], [330, 951, 694, 951], [850, 930]], "rgba(0,0,0,.135)");

    if (view === "front") {
      const zipTape = ctx.createLinearGradient(474, 0, 550, 0);
      zipTape.addColorStop(0, "rgba(0,0,0,.07)");
      zipTape.addColorStop(0.22, "rgba(0,0,0,.18)");
      zipTape.addColorStop(0.5, "rgba(0,0,0,.28)");
      zipTape.addColorStop(0.78, "rgba(0,0,0,.18)");
      zipTape.addColorStop(1, "rgba(0,0,0,.07)");
      ctx.fillStyle = zipTape;
      ctx.fillRect(484, 0, 56, H);
      ctx.fillStyle = "rgba(255,255,255,.10)";
      ctx.fillRect(482, 0, 2, H);
      ctx.fillRect(540, 0, 2, H);
    }

    if (view === "front") {
      ctx.save();
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      if (design.logo) {
        if (design.clientArtwork) {
          // 客户手绘稿：正面放在画面左侧胸口，避开正中拉链。
          drawContainedImage(ctx, design.logoImage, 152, 148, 312, 312);
        } else {
          drawContainedImage(ctx, design.logoImage, 330, 142, 364, 160);
        }
      }
      if (design.text) {
        const family = '"Arial Black", "Helvetica Neue", Arial, sans-serif';
        const mainY = design.logo ? 430 : 388;
        const fontSize = fitFont(ctx, design.text, 690, design.logo ? 112 : 128, 900, family, 44);
        ctx.save();
        ctx.shadowColor = "rgba(0,0,0,.25)";
        ctx.shadowBlur = 18;
        ctx.shadowOffsetY = 8;
        ctx.fillStyle = design.textColor;
        ctx.font = `900 ${fontSize}px ${family}`;
        ctx.fillText(design.text, 512, mainY, 700);
        ctx.restore();
        ctx.fillStyle = withAlpha(design.textColor, 0.72);
        ctx.font = '750 22px "Helvetica Neue", Arial, sans-serif';
        if ("letterSpacing" in ctx) ctx.letterSpacing = "5px";
        ctx.fillText("ENGINEERED IN MOTION", 512, mainY + 92);
        if ("letterSpacing" in ctx) ctx.letterSpacing = "0px";
      }
      ctx.restore();
      if (!design.clientArtwork) {
        ctx.fillStyle = withAlpha(design.textColor, 0.72);
        ctx.textAlign = "left";
        ctx.textBaseline = "middle";
        ctx.font = '800 19px "Helvetica Neue", Arial, sans-serif';
        ctx.fillText("AERO KNIT / RACE SYSTEM", 182, 724);
        ctx.fillStyle = withAlpha(design.textColor, 0.46);
        ctx.font = '700 15px "Helvetica Neue", Arial, sans-serif';
        ctx.fillText("4-WAY STRETCH  ·  UV PROTECTION", 182, 754);
        ctx.fillStyle = withAlpha(design.accent, 0.92);
        roundedRectPath(ctx, 178, 780, 122, 10, 5);
        ctx.fill();
        ctx.fillStyle = withAlpha(design.textColor, 0.26);
        roundedRectPath(ctx, 314, 780, 56, 10, 5);
        ctx.fill();
        ctx.textAlign = "right";
        ctx.fillStyle = withAlpha(design.textColor, 0.52);
        ctx.font = '800 18px "Helvetica Neue", Arial, sans-serif';
        ctx.fillText("RACE DIVISION  /  01", 842, 760);
      }
    } else {
      ctx.save();
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      if (design.logo) {
        if (design.clientArtwork) {
          // 客户手绘稿：背面放大居中，呈现完整 ALLEZ / KOM 自行车主视觉。
          drawContainedImage(ctx, design.logoImage, 246, 126, 532, 532);
        } else {
          drawContainedImage(ctx, design.logoImage, 352, 114, 320, 124);
        }
      }
      if (design.text) {
        const family = '"Arial Black", "Helvetica Neue", Arial, sans-serif';
        const size = fitFont(ctx, design.text, 620, 96, 900, family, 40);
        ctx.fillStyle = design.textColor;
        ctx.font = `900 ${size}px ${family}`;
        const backTextY = design.clientArtwork ? 704 : design.logo ? 305 : 240;
        ctx.fillText(design.text, 512, backTextY, 640);
      }
      if (!design.clientArtwork) {
        ctx.fillStyle = withAlpha(design.textColor, 0.60);
        ctx.font = '800 18px "Helvetica Neue", Arial, sans-serif';
        ctx.fillText("RACE DIVISION  ·  AERO SYSTEM", 512, 365);
      }
      if (design.number) {
        const size = fitFont(ctx, design.number, 640, 260, 900, '"Arial Black", Arial, sans-serif', 132);
        ctx.font = `900 ${size}px "Arial Black", Arial, sans-serif`;
        ctx.strokeStyle = withAlpha(design.accent, 0.52);
        ctx.lineWidth = 9;
        ctx.strokeText(design.number, 512, 548, 660);
        ctx.fillStyle = design.textColor;
        ctx.fillText(design.number, 512, 548, 660);
      }
      ctx.restore();
      const backLower = ctx.createLinearGradient(0, 690, 0, 1024);
      backLower.addColorStop(0, withAlpha(design.base, 0.96));
      backLower.addColorStop(0.24, withAlpha(design.base, 0.985));
      backLower.addColorStop(1, withAlpha(design.base, 0.955));
      ctx.fillStyle = backLower;
      ctx.fillRect(140, 704, 744, 270);
      drawMeshPanel(ctx, 140, 716, 744, 252, false);
      ctx.fillStyle = withAlpha(design.textColor, 0.10);
      ctx.fillRect(150, 718, 724, 3);
    }

    const printSheen = ctx.createLinearGradient(160, 0, 860, 0);
    printSheen.addColorStop(0, "rgba(255,255,255,0)");
    printSheen.addColorStop(0.42, "rgba(255,255,255,.075)");
    printSheen.addColorStop(0.60, "rgba(255,255,255,.018)");
    printSheen.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = printSheen;
    ctx.fillRect(120, 0, 784, H);
    ctx.restore();
  }

  function drawPattern(ctx, pattern, accent, base, view, W, H) {
    ctx.save();
    const direction = view === "front" ? 1 : -1;
    ctx.strokeStyle = withAlpha(accent, 0.52);
    ctx.fillStyle = withAlpha(accent, 0.50);
    ctx.lineCap = "round";
    if (pattern === "slash") {
      ctx.lineWidth = 24;
      for (let x = -420; x < W + 300; x += 154) {
        ctx.beginPath();
        ctx.moveTo(x, H + 20);
        ctx.lineTo(x + direction * 500, -20);
        ctx.stroke();
      }
      ctx.strokeStyle = withAlpha(accent, 0.18);
      ctx.lineWidth = 7;
      for (let x = -350; x < W + 300; x += 154) {
        ctx.beginPath();
        ctx.moveTo(x, H + 20);
        ctx.lineTo(x + direction * 500, -20);
        ctx.stroke();
      }
    } else if (pattern === "contour") {
      ctx.lineWidth = 15;
      for (let level = 0; level < 12; level += 1) {
        const y = 80 + level * 88;
        ctx.beginPath();
        ctx.moveTo(-50, y + 70);
        ctx.bezierCurveTo(W * 0.22, y - 92, W * 0.34, y + 128, W * 0.54, y + 18);
        ctx.bezierCurveTo(W * 0.72, y - 90, W * 0.83, y + 72, W + 60, y - 46);
        ctx.stroke();
      }
    } else if (pattern === "dots") {
      for (let y = 66; y < H + 30; y += 64) {
        for (let x = 82 + ((Math.floor(y / 64) % 2) * 32); x < W + 20; x += 64) {
          ctx.beginPath();
          ctx.arc(x, y, 9.5, 0, TAU);
          ctx.fill();
        }
      }
    } else if (pattern === "checker") {
      const cell = 86;
      for (let row = 0; row < 14; row += 1) {
        for (let col = 0; col < 14; col += 1) {
          if ((row + col) % 2 === 0) {
            ctx.globalAlpha = 0.56 - Math.min(0.28, Math.abs(col - 6.5) * 0.03);
            ctx.fillRect(col * cell - 80, row * cell - 80, cell, cell);
          }
        }
      }
      ctx.globalAlpha = 1;
    } else if (pattern === "grid") {
      ctx.lineWidth = 9;
      for (let x = 40; x < W + 40; x += 76) {
        ctx.beginPath();
        ctx.moveTo(x, -20);
        ctx.lineTo(x, H + 20);
        ctx.stroke();
      }
      for (let y = 28; y < H + 40; y += 76) {
        ctx.beginPath();
        ctx.moveTo(-30, y);
        ctx.lineTo(W + 30, y);
        ctx.stroke();
      }
    }
    if (pattern !== "solid" && pattern !== "dots" && pattern !== "checker") {
      const veil = ctx.createLinearGradient(0, 0, W, H);
      veil.addColorStop(0, withAlpha(base, 0.02));
      veil.addColorStop(0.58, withAlpha(base, 0.16));
      veil.addColorStop(1, withAlpha(base, 0.42));
      ctx.fillStyle = veil;
      ctx.fillRect(0, 0, W, H);
    }
    ctx.restore();
  }

  function drawContainedImage(ctx, image, x, y, width, height) {
    if (!image || !image.naturalWidth || !image.naturalHeight) return;
    const scale = Math.min(width / image.naturalWidth, height / image.naturalHeight);
    const drawWidth = image.naturalWidth * scale;
    const drawHeight = image.naturalHeight * scale;
    ctx.save();
    ctx.shadowColor = "rgba(0,0,0,.22)";
    ctx.shadowBlur = 14;
    ctx.shadowOffsetY = 5;
    ctx.drawImage(image, x + (width - drawWidth) / 2, y + (height - drawHeight) / 2, drawWidth, drawHeight);
    ctx.restore();
  }

  function uploadMesh(gl, mesh) {
    const createBuffer = (target, data) => {
      const buffer = gl.createBuffer();
      gl.bindBuffer(target, buffer);
      gl.bufferData(target, data, gl.STATIC_DRAW);
      return buffer;
    };
    return {
      ...mesh,
      positionBuffer: createBuffer(gl.ARRAY_BUFFER, mesh.positions),
      normalBuffer: createBuffer(gl.ARRAY_BUFFER, mesh.normals),
      uvBuffer: createBuffer(gl.ARRAY_BUFFER, mesh.uvs),
      indexBuffer: createBuffer(gl.ELEMENT_ARRAY_BUFFER, mesh.indices),
    };
  }

  function createRenderer(canvas) {
    if (!canvas) return null;
    let gl = null;
    try {
      gl = canvas.getContext("webgl", {
        alpha: true,
        antialias: true,
        depth: true,
        premultipliedAlpha: false,
        powerPreference: "high-performance",
      });
    } catch (_error) {
      gl = null;
    }
    if (!gl) return null;

    let program;
    try {
      program = createProgram(gl);
    } catch (_error) {
      return null;
    }

    const perchMeshes = buildPerchMeshes().map((mesh) => uploadMesh(gl, mesh));
    const jerseyMeshes = buildJerseyMeshes().map((mesh) => uploadMesh(gl, mesh));
    const shadowMesh = uploadMesh(gl, buildShadowMesh());
    const attributes = {
      position: gl.getAttribLocation(program, "aPosition"),
      normal: gl.getAttribLocation(program, "aNormal"),
      uv: gl.getAttribLocation(program, "aUv"),
    };
    const uniforms = {};
    [
      "uModel", "uView", "uProjection", "uTexture", "uMaterial", "uBase", "uPanel",
      "uSleeve", "uCollar", "uAccent", "uTextColor", "uShadowOpacity",
    ].forEach((name) => {
      uniforms[name] = gl.getUniformLocation(program, name);
    });

    const textureCanvas = document.createElement("canvas");
    textureCanvas.width = 2048;
    textureCanvas.height = 1024;
    const textureContext = textureCanvas.getContext("2d");
    const texture = gl.createTexture();
    let design = sanitizeDesign({});
    let logoSource = "";
    let logoImage = null;
    let logoToken = 0;
    let rotationY = 0;
    let rotationX = -2;
    let zoom = 1;
    let raf = 0;
    let destroyed = false;
    let contextLost = false;

    function uploadTexture() {
      if (!gl || contextLost) return;
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, textureCanvas);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.generateMipmap(gl.TEXTURE_2D);
    }

    function redrawTexture() {
      if (!textureContext) return;
      textureContext.clearRect(0, 0, textureCanvas.width, textureCanvas.height);
      const faceDesign = { ...design, logoImage };
      drawFace(textureContext, 0, "front", faceDesign);
      drawFace(textureContext, 1024, "back", faceDesign);
      uploadTexture();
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

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const width = Math.max(1, Math.round((canvas.clientWidth || 640) * dpr));
      const height = Math.max(1, Math.round((canvas.clientHeight || 520) * dpr));
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      gl.viewport(0, 0, canvas.width, canvas.height);
      return canvas.width / canvas.height;
    }

    function drawMesh(mesh) {
      gl.uniform1i(uniforms.uMaterial, mesh.material);
      gl.bindBuffer(gl.ARRAY_BUFFER, mesh.positionBuffer);
      gl.enableVertexAttribArray(attributes.position);
      gl.vertexAttribPointer(attributes.position, 3, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, mesh.normalBuffer);
      gl.enableVertexAttribArray(attributes.normal);
      gl.vertexAttribPointer(attributes.normal, 3, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, mesh.uvBuffer);
      gl.enableVertexAttribArray(attributes.uv);
      gl.vertexAttribPointer(attributes.uv, 2, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, mesh.indexBuffer);
      gl.drawElements(gl.TRIANGLES, mesh.indices.length, gl.UNSIGNED_SHORT, 0);
    }

    function draw() {
      raf = 0;
      if (destroyed || contextLost || gl.isContextLost()) return;
      const aspect = resize();
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      const distance = aspect < 0.82 ? 5.22 : aspect < 1.25 ? 5.00 : 4.78;
      const projection = mat4Perspective(32.5 * DEG, aspect, 0.1, 32);
      const view = mat4LookAt([0, 0.06, distance], [0, -0.095, 0], [0, 1, 0]);
      const model = mat4Multiply(
        mat4RotationX(rotationX * DEG),
        mat4Multiply(mat4RotationY(rotationY * DEG), mat4Scale(zoom)),
      );

      gl.useProgram(program);
      gl.disable(gl.CULL_FACE);
      gl.disable(gl.BLEND);
      gl.enable(gl.DEPTH_TEST);
      gl.depthMask(true);
      gl.depthFunc(gl.LEQUAL);
      gl.uniformMatrix4fv(uniforms.uProjection, false, projection);
      gl.uniformMatrix4fv(uniforms.uView, false, view);
      gl.uniform3fv(uniforms.uBase, hexToRgb(design.base));
      gl.uniform3fv(uniforms.uPanel, hexToRgb(design.panel));
      gl.uniform3fv(uniforms.uSleeve, hexToRgb(design.sleeve));
      gl.uniform3fv(uniforms.uCollar, hexToRgb(design.collar));
      gl.uniform3fv(uniforms.uAccent, hexToRgb(design.accent));
      gl.uniform3fv(uniforms.uTextColor, hexToRgb(design.textColor));
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.uniform1i(uniforms.uTexture, 0);

      gl.uniformMatrix4fv(uniforms.uModel, false, mat4Identity());
      gl.uniform1f(uniforms.uShadowOpacity, 0);
      perchMeshes.forEach(drawMesh);

      gl.disable(gl.DEPTH_TEST);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      gl.depthMask(false);
      gl.uniform1f(uniforms.uShadowOpacity, 0.43);
      drawMesh(shadowMesh);

      gl.disable(gl.BLEND);
      gl.enable(gl.DEPTH_TEST);
      gl.depthMask(true);
      gl.uniformMatrix4fv(uniforms.uModel, false, model);
      gl.uniform1f(uniforms.uShadowOpacity, 0);
      jerseyMeshes.forEach((mesh) => {
        if (mesh.material === 20) drawMesh(mesh);
      });
      jerseyMeshes.forEach((mesh) => {
        if (mesh.material === 4) drawMesh(mesh);
      });
      jerseyMeshes.forEach((mesh) => {
        if (mesh.material !== 4 && mesh.material !== 20) drawMesh(mesh);
      });
    }

    function requestRender() {
      if (destroyed || contextLost || raf) return;
      raf = window.requestAnimationFrame(draw);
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
      [...perchMeshes, ...jerseyMeshes, shadowMesh].forEach((mesh) => {
        gl.deleteBuffer(mesh.positionBuffer);
        gl.deleteBuffer(mesh.normalBuffer);
        gl.deleteBuffer(mesh.uvBuffer);
        gl.deleteBuffer(mesh.indexBuffer);
      });
      gl.deleteTexture(texture);
      gl.deleteProgram(program);
      const loseContext = gl.getExtension("WEBGL_lose_context");
      if (loseContext) loseContext.loseContext();
    }

    return {
      setDesign,
      setPose,
      render: requestRender,
      resize: () => {
        resize();
        requestRender();
      },
      destroy,
    };
  }

  function isSupported() {
    try {
      const canvas = document.createElement("canvas");
      return Boolean(canvas.getContext("webgl") || canvas.getContext("experimental-webgl"));
    } catch (_error) {
      return false;
    }
  }

  window.VeloceJersey3D = {
    create: createRenderer,
    isSupported,
  };
})();
