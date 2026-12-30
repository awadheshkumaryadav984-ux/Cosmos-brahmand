import * as THREE from 'three';
import { PlanetInteriorSpec } from '../data/planetInteriorsData';

export type PlanetVisualStyle =
  | 'sun'
  | 'mercury'
  | 'venus'
  | 'earth'
  | 'mars'
  | 'jupiter'
  | 'saturn'
  | 'uranus'
  | 'neptune'
  | 'rocky'
  | 'ocean'
  | 'desert'
  | 'volcanic'
  | 'ice'
  | 'gas'
  | 'lush';

// ---------------------------------------------------------------------------
// Fast deterministic 3D value noise + FBM (seamless spherical sampling!)
// ---------------------------------------------------------------------------
function hash3(x: number, y: number, z: number, seed: number): number {
  let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 2147483647) + Math.imul(seed, 1274126177);
  n = (n ^ (n >>> 13)) >>> 0;
  n = Math.imul(n, 1274126177) >>> 0;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

function fade(t: number): number {
  return t * t * (3 - 2 * t);
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function noise3(x: number, y: number, z: number, seed: number): number {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const zi = Math.floor(z);
  const xf = fade(x - xi);
  const yf = fade(y - yi);
  const zf = fade(z - zi);

  const n000 = hash3(xi, yi, zi, seed);
  const n100 = hash3(xi + 1, yi, zi, seed);
  const n010 = hash3(xi, yi + 1, zi, seed);
  const n110 = hash3(xi + 1, yi + 1, zi, seed);
  const n001 = hash3(xi, yi, zi + 1, seed);
  const n101 = hash3(xi + 1, yi, zi + 1, seed);
  const n011 = hash3(xi, yi + 1, zi + 1, seed);
  const n111 = hash3(xi + 1, yi + 1, zi + 1, seed);

  const x00 = lerp(n000, n100, xf);
  const x10 = lerp(n010, n110, xf);
  const x01 = lerp(n001, n101, xf);
  const x11 = lerp(n011, n111, xf);

  const y0 = lerp(x00, x10, yf);
  const y1 = lerp(x01, x11, yf);
  return lerp(y0, y1, zf);
}

function fbm3(x: number, y: number, z: number, seed: number, octaves = 4): number {
  let value = 0;
  let amp = 0.5;
  let freq = 1;
  let norm = 0;
  for (let i = 0; i < octaves; i++) {
    value += noise3(x * freq, y * freq, z * freq, seed + i * 31) * amp;
    norm += amp;
    amp *= 0.5;
    freq *= 2.04;
  }
  return value / norm;
}

function mixRgb(
  a: [number, number, number],
  b: [number, number, number],
  t: number
): [number, number, number] {
  const k = Math.max(0, Math.min(1, t));
  return [
    a[0] + (b[0] - a[0]) * k,
    a[1] + (b[1] - a[1]) * k,
    a[2] + (b[2] - a[2]) * k,
  ];
}

function hexToRgb(hex: string): [number, number, number] {
  const c = new THREE.Color(hex);
  return [Math.round(c.r * 255), Math.round(c.g * 255), Math.round(c.b * 255)];
}

export interface PlanetaryTextureMaps {
  albedoMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  nightMap?: THREE.CanvasTexture;
  cloudMap?: THREE.CanvasTexture;
  dispose: () => void;
}

export interface PlanetaryMapOptions {
  seed: number;
  style: PlanetVisualStyle;
  baseColor: string;
  secondaryColor: string;
  waterCoverage?: number;
  mountainHeight?: number;
  craterDensity?: number;
  cloudCoverage?: number;
  cloudColor?: string;
  width?: number;
  maxAnisotropy?: number;
}

function seededRand(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Generates seamless 3D-noise equirectangular PBR maps (albedo, bump, roughness,
 * optional night city lights / lava emissive, and optional separate cloud deck).
 */
export function createPlanetaryTextureMaps(opts: PlanetaryMapOptions): PlanetaryTextureMaps {
  const w = Math.min(512, Math.max(256, opts.width || 384));
  const h = Math.floor(w / 2);

  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = w;
  albedoCanvas.height = h;
  const albedoCtx = albedoCanvas.getContext('2d')!;
  const albedoImg = albedoCtx.createImageData(w, h);

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = w;
  bumpCanvas.height = h;
  const bumpCtx = bumpCanvas.getContext('2d')!;
  const bumpImg = bumpCtx.createImageData(w, h);

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = w;
  roughCanvas.height = h;
  const roughCtx = roughCanvas.getContext('2d')!;
  const roughImg = roughCtx.createImageData(w, h);

  const needsNight = opts.style === 'earth' || opts.style === 'volcanic';
  const nightCanvas = needsNight ? document.createElement('canvas') : null;
  if (nightCanvas) {
    nightCanvas.width = w;
    nightCanvas.height = h;
  }
  const nightCtx = nightCanvas?.getContext('2d') ?? null;
  const nightImg = nightCtx ? nightCtx.createImageData(w, h) : null;

  const cloudCov = opts.cloudCoverage ?? (opts.style === 'earth' ? 0.48 : opts.style === 'venus' ? 0.85 : 0);
  const needsClouds = cloudCov > 0.05 && !['sun', 'mercury', 'jupiter', 'saturn', 'uranus', 'neptune', 'gas'].includes(opts.style);
  const cloudCanvas = needsClouds ? document.createElement('canvas') : null;
  if (cloudCanvas) {
    cloudCanvas.width = w;
    cloudCanvas.height = h;
  }
  const cloudCtx = cloudCanvas?.getContext('2d') ?? null;
  const cloudImg = cloudCtx ? cloudCtx.createImageData(w, h) : null;

  const baseRgb = hexToRgb(opts.baseColor);
  const secRgb = hexToRgb(opts.secondaryColor);
  const cloudRgb = hexToRgb(opts.cloudColor || '#f8fafc');
  const deepOcean: [number, number, number] = [9, 32, 74];
  const shallowOcean: [number, number, number] = [18, 92, 152];
  const beachRgb: [number, number, number] = [202, 178, 130];
  const forestRgb: [number, number, number] = [34, 102, 52];
  const highlandRgb: [number, number, number] = [122, 110, 88];
  const snowRgb: [number, number, number] = [241, 245, 249];

  // Precompute spherical craters for rocky/mars/mercury worlds
  const craterDensity =
    opts.craterDensity ??
    (opts.style === 'mercury' ? 0.75 : opts.style === 'mars' ? 0.45 : opts.style === 'rocky' ? 0.65 : 0);
  const craterCount = Math.floor(craterDensity * 52);
  const rand = seededRand(opts.seed + 777);
  const craters: { x: number; y: number; z: number; r: number }[] = [];
  for (let i = 0; i < craterCount; i++) {
    const u = rand();
    const v = rand();
    const theta = u * Math.PI * 2;
    const phi = Math.acos(2 * v - 1);
    craters.push({
      x: Math.sin(phi) * Math.cos(theta),
      y: Math.cos(phi),
      z: Math.sin(phi) * Math.sin(theta),
      r: 0.055 + Math.pow(rand(), 2.1) * 0.24,
    });
  }

  const waterThreshold =
    opts.style === 'earth'
      ? 0.51
      : opts.style === 'ocean'
        ? 0.35 + (opts.waterCoverage ?? 0.72) * 0.38
        : opts.style === 'lush'
          ? 0.46
          : 0.0;
  const mtAmp = opts.mountainHeight ?? 0.55;

  for (let py = 0; py < h; py++) {
    const v = (py + 0.5) / h;
    const phi = v * Math.PI; // 0 (north pole) -> PI (south pole)
    const sinPhi = Math.sin(phi);
    const cosPhi = Math.cos(phi);
    const absLat = Math.abs(cosPhi);

    for (let px = 0; px < w; px++) {
      const u = px / w;
      const theta = u * Math.PI * 2;
      const nx = sinPhi * Math.cos(theta);
      const ny = cosPhi;
      const nz = sinPhi * Math.sin(theta);

      const idx = (py * w + px) * 4;
      let rgb: [number, number, number] = baseRgb;
      let bumpVal = 128;
      let roughVal = 205; // 0..255
      let nightR = 0;
      let nightG = 0;
      let nightB = 0;

      // Domain-warped 3D FBM for organic shapes
      const warp = fbm3(nx * 2.1, ny * 2.1, nz * 2.1, opts.seed + 11, 3);
      const n = fbm3(
        nx * 2.4 + warp * 0.75,
        ny * 2.4 + warp * 0.45,
        nz * 2.4 + warp * 0.75,
        opts.seed,
        4
      );
      const detail = fbm3(nx * 7.2, ny * 7.2, nz * 7.2, opts.seed + 99, 3);

      if (opts.style === 'earth') {
        const elev = n * 0.8 + detail * 0.2;
        if (absLat + (detail - 0.5) * 0.14 > 0.88) {
          rgb = snowRgb;
          bumpVal = 165;
          roughVal = 115;
        } else if (elev < waterThreshold) {
          const depth = elev / waterThreshold;
          rgb = mixRgb(deepOcean, shallowOcean, Math.pow(depth, 2.2));
          bumpVal = 110;
          roughVal = 48; // Glossy ocean glint
        } else {
          const landH = (elev - waterThreshold) / (1 - waterThreshold);
          if (landH < 0.06) {
            rgb = beachRgb;
          } else if (landH < 0.42) {
            const arid = Math.max(0, 1 - Math.abs(absLat - 0.36) * 4.5) * (detail > 0.48 ? 1 : 0.4);
            rgb = mixRgb(forestRgb, [190, 158, 98], arid * 0.82);
          } else if (landH < 0.74) {
            rgb = mixRgb(highlandRgb, [98, 86, 74], (landH - 0.42) / 0.32);
          } else {
            rgb = snowRgb;
          }
          bumpVal = Math.min(255, Math.round(128 + landH * 127 * (0.65 + mtAmp * 0.6)));
          roughVal = Math.round(195 + landH * 40);

          // Procedural coastal & temperate city-light clusters on night map
          if (landH < 0.45 && absLat < 0.76) {
            const cityNoise = fbm3(nx * 14.0, ny * 14.0, nz * 14.0, opts.seed + 313, 3);
            const coastBoost = landH < 0.12 ? 0.12 : 0;
            const spark = hash3(px, py, opts.seed, 911);
            const density = cityNoise + coastBoost;
            if (density > 0.65 && spark > 0.25) {
              const intensity = Math.min(1, (density - 0.65) * 4.5) * (0.55 + spark * 0.45);
              nightR = Math.round(255 * intensity);
              nightG = Math.round(202 * intensity);
              nightB = Math.round(115 * intensity);
            }
          }
        }
      } else if (opts.style === 'ocean' || opts.style === 'lush') {
        const elev = n * 0.82 + detail * 0.18;
        if (absLat + (detail - 0.5) * 0.12 > 0.89) {
          rgb = snowRgb;
          bumpVal = 160;
          roughVal = 110;
        } else if (elev < waterThreshold) {
          const d = elev / Math.max(0.05, waterThreshold);
          rgb = mixRgb(mixRgb(baseRgb, [5, 18, 45], 0.55), baseRgb, d);
          bumpVal = 112;
          roughVal = 45;
        } else {
          const landH = (elev - waterThreshold) / Math.max(0.05, 1 - waterThreshold);
          rgb = landH > 0.75 ? mixRgb(secRgb, snowRgb, 0.7) : mixRgb(secRgb, highlandRgb, landH * 0.5);
          bumpVal = Math.min(255, Math.round(128 + landH * 125));
          roughVal = 205;
        }
      } else if (opts.style === 'mars') {
        const canyon = Math.abs(ny + Math.sin(theta * 2.0 + warp * 2) * 0.18);
        const canyonCut = canyon < 0.045 && Math.cos(theta) > 0.15 ? 0.28 : 0;
        let elev = n * 0.75 + detail * 0.25 - canyonCut;
        rgb = mixRgb([138, 52, 24], [218, 118, 66], elev);
        if (absLat + (detail - 0.5) * 0.1 > 0.90) {
          rgb = [242, 236, 230];
          roughVal = 125;
        } else {
          roughVal = 225;
        }
        if (canyonCut > 0) rgb = mixRgb(rgb, [74, 28, 14], 0.55);
        bumpVal = Math.max(0, Math.min(255, Math.round(elev * 225 + 25)));
      } else if (opts.style === 'venus') {
        const swirl = fbm3(nx * 2.5, ny * 6.5, nz * 2.5, opts.seed + 23, 4);
        rgb = mixRgb([168, 108, 42], [238, 198, 118], swirl * 0.8 + n * 0.2);
        bumpVal = Math.round(118 + swirl * 40);
        roughVal = 190;
      } else if (opts.style === 'volcanic') {
        const ridge = Math.abs(fbm3(nx * 4.5, ny * 4.5, nz * 4.5, opts.seed + 44, 4) - 0.5) * 2;
        const lava = ridge < 0.12 ? (1 - ridge / 0.12) : 0;
        rgb = mixRgb([36, 28, 34], baseRgb, n * 0.8);
        if (lava > 0.05) {
          rgb = mixRgb(rgb, [255, 110, 20], lava);
          nightR = Math.round(255 * lava);
          nightG = Math.round(108 * lava);
          nightB = Math.round(18 * lava);
        }
        bumpVal = Math.round(100 + ridge * 145);
        roughVal = lava > 0.2 ? 95 : 220;
      } else if (opts.style === 'jupiter' || opts.style === 'saturn' || opts.style === 'gas') {
        const bandFreq = opts.style === 'jupiter' ? 16 : opts.style === 'saturn' ? 12 : 13;
        const turb = (fbm3(nx * 3.8, ny * 11.5, nz * 3.8, opts.seed + 19, 4) - 0.5) * 0.24;
        const bandPos = (ny + turb) * bandFreq;
        const wave = 0.5 + 0.5 * Math.sin(bandPos * Math.PI);
        const fine = 0.5 + 0.5 * Math.sin((ny * 2.2 + turb * 1.4) * bandFreq * Math.PI);
        rgb = mixRgb(baseRgb, secRgb, wave * 0.68 + fine * 0.32);

        if (opts.style === 'jupiter') {
          // Great Red Spot around lat -22°
          const dLon = ((u - 0.62 + 1.5) % 1) - 0.5;
          const dLat = v - 0.63;
          const ell = (dLon * dLon) / (0.058 * 0.058) + (dLat * dLat) / (0.042 * 0.042);
          if (ell < 1.25) {
            const spotMix = Math.max(0, 1 - ell / 1.25);
            const swirlRing = 0.5 + 0.5 * Math.sin(ell * 14);
            rgb = mixRgb(rgb, mixRgb([196, 72, 34], [244, 178, 128], swirlRing * 0.45), spotMix * 0.92);
          }
          // Subtle cream equatorial zones
          if (Math.abs(ny) < 0.08) {
            rgb = mixRgb(rgb, [242, 224, 194], 0.32);
          }
        }
        bumpVal = Math.round(122 + wave * 18);
        roughVal = 155;
      } else if (opts.style === 'uranus' || opts.style === 'neptune' || opts.style === 'ice') {
        const turb = (fbm3(nx * 2.8, ny * 6.5, nz * 2.8, opts.seed + 51, 3) - 0.5) * 0.12;
        const band = 0.5 + 0.5 * Math.sin((ny + turb) * (opts.style === 'neptune' ? 10 : 6) * Math.PI);
        rgb = mixRgb(baseRgb, secRgb, band * 0.55 + detail * 0.2);
        if (opts.style === 'neptune') {
          // High-altitude methane cirrus streaks + dark storm
          const dLon = ((u - 0.38 + 1.5) % 1) - 0.5;
          const dLat = v - 0.60;
          const ell = (dLon * dLon) / (0.045 * 0.045) + (dLat * dLat) / (0.032 * 0.032);
          if (ell < 1.0) rgb = mixRgb(rgb, [18, 34, 98], (1 - ell) * 0.68);
          if (detail > 0.72) rgb = mixRgb(rgb, [224, 242, 254], (detail - 0.72) * 2.4);
        }
        if (opts.style === 'ice') {
          bumpVal = Math.round(120 + detail * 90);
          roughVal = 95;
        } else {
          bumpVal = Math.round(126 + band * 12);
          roughVal = 140;
        }
      } else if (opts.style === 'sun') {
        const plasma = fbm3(nx * 6.5, ny * 6.5, nz * 6.5, opts.seed + 13, 4);
        const cells = fbm3(nx * 14, ny * 14, nz * 14, opts.seed + 67, 2);
        rgb = mixRgb(baseRgb, secRgb, plasma * 0.7 + cells * 0.3);
        if (plasma > 0.68) rgb = mixRgb(rgb, [255, 250, 210], (plasma - 0.68) * 3.0);
        if (plasma < 0.28) rgb = mixRgb(rgb, [130, 38, 8], (0.28 - plasma) * 2.5);
        bumpVal = 128;
        roughVal = 255;
      } else {
        // rocky / desert / mercury
        const elev = n * 0.7 + detail * 0.3;
        rgb = mixRgb(baseRgb, secRgb, elev);
        bumpVal = Math.round(60 + elev * 180);
        roughVal = 228;
      }

      // Apply crisp 3D spherical crater rims & floors
      if (craters.length > 0 && opts.style !== 'sun') {
        for (let ci = 0; ci < craters.length; ci++) {
          const cr = craters[ci];
          const dx = nx - cr.x;
          const dy = ny - cr.y;
          const dz = nz - cr.z;
          const d = Math.sqrt(dx * dx + dy * dy + dz * dz);
          if (d < cr.r) {
            const t = d / cr.r;
            if (t < 0.76) {
              // Crater bowl depression
              const depth = (1 - (t / 0.76) ** 2) * 58;
              bumpVal = Math.max(0, bumpVal - Math.round(depth));
              rgb = mixRgb(rgb, [32, 34, 42], (1 - t / 0.76) * 0.28);
            } else {
              // Raised bright rim
              const rim = Math.sin(((t - 0.76) / 0.24) * Math.PI);
              bumpVal = Math.min(255, bumpVal + Math.round(rim * 42));
              rgb = mixRgb(rgb, [235, 232, 224], rim * 0.16);
            }
          }
        }
      }

      albedoImg.data[idx] = Math.round(Math.max(0, Math.min(255, rgb[0])));
      albedoImg.data[idx + 1] = Math.round(Math.max(0, Math.min(255, rgb[1])));
      albedoImg.data[idx + 2] = Math.round(Math.max(0, Math.min(255, rgb[2])));
      albedoImg.data[idx + 3] = 255;

      bumpImg.data[idx] = bumpVal;
      bumpImg.data[idx + 1] = bumpVal;
      bumpImg.data[idx + 2] = bumpVal;
      bumpImg.data[idx + 3] = 255;

      roughImg.data[idx] = roughVal;
      roughImg.data[idx + 1] = roughVal;
      roughImg.data[idx + 2] = roughVal;
      roughImg.data[idx + 3] = 255;

      if (nightImg) {
        nightImg.data[idx] = nightR;
        nightImg.data[idx + 1] = nightG;
        nightImg.data[idx + 2] = nightB;
        nightImg.data[idx + 3] = 255;
      }

      if (cloudImg) {
        const cw = fbm3(nx * 2.9, ny * 3.6, nz * 2.9, opts.seed + 503, 4);
        const swirl = fbm3(nx * 5.8 + cw * 0.85, ny * 4.5, nz * 5.8 - cw * 0.85, opts.seed + 719, 3);
        const raw = cw * 0.65 + swirl * 0.35;
        const threshold = 0.68 - cloudCov * 0.32;
        const alpha = raw > threshold ? Math.min(1, (raw - threshold) / (1 - threshold) * 1.45) : 0;
        cloudImg.data[idx] = cloudRgb[0];
        cloudImg.data[idx + 1] = cloudRgb[1];
        cloudImg.data[idx + 2] = cloudRgb[2];
        cloudImg.data[idx + 3] = Math.round(alpha * 225);
      }
    }
  }

  albedoCtx.putImageData(albedoImg, 0, 0);
  bumpCtx.putImageData(bumpImg, 0, 0);
  roughCtx.putImageData(roughImg, 0, 0);

  const makeTex = (canvas: HTMLCanvasElement, srgb: boolean) => {
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    if (opts.maxAnisotropy) tex.anisotropy = opts.maxAnisotropy;
    tex.needsUpdate = true;
    return tex;
  };

  const albedoMap = makeTex(albedoCanvas, true);
  const bumpMap = makeTex(bumpCanvas, false);
  const roughnessMap = makeTex(roughCanvas, false);

  let nightMap: THREE.CanvasTexture | undefined;
  if (nightCanvas && nightCtx && nightImg) {
    nightCtx.putImageData(nightImg, 0, 0);
    nightMap = makeTex(nightCanvas, true);
  }

  let cloudMap: THREE.CanvasTexture | undefined;
  if (cloudCanvas && cloudCtx && cloudImg) {
    cloudCtx.putImageData(cloudImg, 0, 0);
    cloudMap = makeTex(cloudCanvas, true);
  }

  return {
    albedoMap,
    bumpMap,
    roughnessMap,
    nightMap,
    cloudMap,
    dispose() {
      albedoMap.dispose();
      bumpMap.dispose();
      roughnessMap.dispose();
      nightMap?.dispose();
      cloudMap?.dispose();
    },
  };
}

// ---------------------------------------------------------------------------
// Custom GLSL Day/Night Shader (with night-side city lights & twilight band!)
// ---------------------------------------------------------------------------
export function createDayNightPlanetMaterial(opts: {
  albedoMap: THREE.Texture;
  nightMap: THREE.Texture;
  roughnessMap?: THREE.Texture;
  atmosphereColor: string;
  sunWorldPos: THREE.Vector3;
}): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uAlbedo: { value: opts.albedoMap },
      uNight: { value: opts.nightMap },
      uAtmosColor: { value: new THREE.Color(opts.atmosphereColor) },
      uSunPos: { value: opts.sunWorldPos.clone() },
      uAmbient: { value: 0.14 },
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vWorldNormal;
      varying vec3 vWorldPos;
      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        vWorldNormal = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform sampler2D uAlbedo;
      uniform sampler2D uNight;
      uniform vec3 uAtmosColor;
      uniform vec3 uSunPos;
      uniform float uAmbient;
      varying vec2 vUv;
      varying vec3 vWorldNormal;
      varying vec3 vWorldPos;

      void main() {
        vec3 N = normalize(vWorldNormal);
        vec3 L = normalize(uSunPos - vWorldPos);
        vec3 V = normalize(cameraPosition - vWorldPos);
        vec3 H = normalize(L + V);

        float ndl = dot(N, L);
        float dayFactor = smoothstep(-0.18, 0.25, ndl);
        float nightFactor = smoothstep(0.16, -0.24, ndl);

        vec3 albedo = texture2D(uAlbedo, vUv).rgb;
        vec3 nightLights = texture2D(uNight, vUv).rgb;

        // Subtle warm sunset glow across the terminator
        float terminator = exp(-pow((ndl - 0.02) / 0.14, 2.0));
        vec3 sunsetTint = vec3(0.95, 0.42, 0.18) * terminator * 0.24 * (0.4 + 0.6 * dayFactor);

        // Specular glint on oceans (detect blue-dominant pixels)
        float oceanMask = smoothstep(0.05, 0.22, albedo.b - max(albedo.r, albedo.g * 0.92));
        float spec = pow(max(0.0, dot(N, H)), 42.0) * oceanMask * dayFactor * 0.68;

        // Fresnel limb scattering on sunlit side
        float rim = 1.0 - max(0.0, dot(N, V));
        vec3 limbGlow = uAtmosColor * pow(rim, 3.2) * (0.28 + 0.72 * max(0.0, ndl + 0.25)) * 0.52;

        vec3 dayLit = albedo * (uAmbient + (1.0 - uAmbient) * max(0.0, ndl));
        vec3 color = dayLit + vec3(1.0, 0.96, 0.88) * spec + sunsetTint + nightLights * nightFactor * 1.45 + limbGlow;

        gl_FragColor = vec4(color, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
}

// ---------------------------------------------------------------------------
// Sun-Directional Rayleigh Fresnel Atmosphere Halo
// ---------------------------------------------------------------------------
export function createDirectionalAtmosphereMesh(
  radius: number,
  colorHex: string,
  sunWorldPos: THREE.Vector3,
  density = 0.75,
  segments = 36
): THREE.Mesh {
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.BackSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uColor: { value: new THREE.Color(colorHex) },
      uSunPos: { value: sunWorldPos.clone() },
      uDensity: { value: density },
    },
    vertexShader: `
      varying vec3 vWorldNormal;
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        vWorldNormal = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform vec3 uSunPos;
      uniform float uDensity;
      varying vec3 vWorldNormal;
      varying vec3 vWorldPos;
      void main() {
        vec3 N = normalize(vWorldNormal);
        vec3 V = normalize(cameraPosition - vWorldPos);
        vec3 L = normalize(uSunPos - vWorldPos);
        float rim = clamp(0.68 - dot(-N, V), 0.0, 1.0);
        float sunSide = smoothstep(-0.45, 0.55, dot(-N, L));
        float glow = pow(rim, 2.8) * (0.32 + 0.95 * sunSide) * uDensity;
        gl_FragColor = vec4(uColor, glow);
      }
    `,
  });
  return new THREE.Mesh(new THREE.SphereGeometry(radius, segments, segments), mat);
}

// ---------------------------------------------------------------------------
// Planetary Ring with Real Ray-Sphere Planet Shadow Shader!
// ---------------------------------------------------------------------------
export function createShadowedRingMesh(opts: {
  innerRadius: number;
  outerRadius: number;
  ringTexture: THREE.Texture;
  planetRadius: number;
  sunWorldPos: THREE.Vector3;
}): THREE.Mesh {
  const geo = new THREE.RingGeometry(opts.innerRadius, opts.outerRadius, 96, 2);
  const posAttr = geo.attributes.position;
  const uvAttr = geo.attributes.uv;
  const v3 = new THREE.Vector3();
  for (let i = 0; i < posAttr.count; i++) {
    v3.fromBufferAttribute(posAttr, i);
    const u = (v3.length() - opts.innerRadius) / (opts.outerRadius - opts.innerRadius);
    uvAttr.setXY(i, u, 0.5);
  }

  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: {
      uRingTex: { value: opts.ringTexture },
      uSunPos: { value: opts.sunWorldPos.clone() },
      uPlanetCenter: { value: new THREE.Vector3(0, 0, 0) },
      uPlanetRadius: { value: opts.planetRadius },
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vWorldPos;
      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform sampler2D uRingTex;
      uniform vec3 uSunPos;
      uniform vec3 uPlanetCenter;
      uniform float uPlanetRadius;
      varying vec2 vUv;
      varying vec3 vWorldPos;

      void main() {
        vec4 tex = texture2D(uRingTex, vUv);
        if (tex.a < 0.02) discard;

        // Analytic ray-sphere shadow cast by the planet onto the ring plane
        vec3 toSun = normalize(uSunPos - vWorldPos);
        vec3 oc = vWorldPos - uPlanetCenter;
        float proj = dot(oc, toSun);
        float shadow = 1.0;
        if (proj < 0.0) {
          float distSq = dot(oc, oc) - proj * proj;
          float r = uPlanetRadius;
          float rSoft = r * 1.06;
          shadow = smoothstep(r * r * 0.92, rSoft * rSoft, distSq);
          shadow = 0.14 + 0.86 * shadow;
        }

        gl_FragColor = vec4(tex.rgb * shadow, tex.a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.rotation.x = Math.PI / 2;
  return mesh;
}

// ---------------------------------------------------------------------------
// Instanced 3D Main Asteroid Belt (Single Draw Call!)
// ---------------------------------------------------------------------------
export function createAsteroidBelt(
  count: number,
  innerRadius: number,
  outerRadius: number,
  seed = 2026
): THREE.InstancedMesh {
  const baseGeo = new THREE.IcosahedronGeometry(1, 0);
  const pos = baseGeo.attributes.position;
  const rand = seededRand(seed);

  // Subtle irregular rocky displacement on base asteroid geometry
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const n = 0.72 + noise3(x * 2.5, y * 2.5, z * 2.5, seed) * 0.56;
    pos.setXYZ(i, x * n, y * n * 0.78, z * n);
  }
  baseGeo.computeVertexNormals();

  const mat = new THREE.MeshStandardMaterial({
    color: '#9ca3af',
    roughness: 0.94,
    metalness: 0.08,
  });

  const mesh = new THREE.InstancedMesh(baseGeo, mat, count);
  const dummy = new THREE.Object3D();
  const col = new THREE.Color();

  for (let i = 0; i < count; i++) {
    const angle = rand() * Math.PI * 2;
    const t = rand();
    // Slightly denser near center of the belt
    const r = innerRadius + (0.25 + 0.75 * Math.sqrt(t)) * (outerRadius - innerRadius) * 0.85;
    const y = (rand() - 0.5) * 1.15;
    const scale = 0.045 + Math.pow(rand(), 2.8) * 0.16;

    dummy.position.set(Math.cos(angle) * r, y, Math.sin(angle) * r);
    dummy.rotation.set(rand() * Math.PI, rand() * Math.PI, rand() * Math.PI);
    dummy.scale.set(scale * (0.8 + rand() * 0.5), scale * (0.7 + rand() * 0.5), scale * (0.8 + rand() * 0.5));
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);

    const tone = 0.48 + rand() * 0.36;
    col.setRGB(tone * 1.03, tone * 0.96, tone * 0.88);
    mesh.setColorAt(i, col);
  }

  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  return mesh;
}

// ---------------------------------------------------------------------------
// Interactive 3D Planet Interior Cutaway (3/4 Sphere + Concentric Wedges!)
// ---------------------------------------------------------------------------
function createCutawayWedgeCanvas(layers: PlanetInteriorSpec['layers'], size = 512): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size * 2;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Draw concentric semicircles centered on the left edge (x=0, y=size) filling full width=size
  const sorted = [...layers].sort((a, b) => b.radiusRatio - a.radiusRatio);
  const cx = 0;
  const cy = size;
  const maxR = size;

  for (const layer of sorted) {
    const r = Math.max(4, layer.radiusRatio * maxR);
    ctx.beginPath();
    ctx.arc(cx, cy, r, -Math.PI / 2, Math.PI / 2);
    ctx.closePath();
    ctx.fillStyle = layer.color;
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.28)';
    ctx.lineWidth = 3;
    ctx.stroke();
  }
  return canvas;
}

export function createPlanetCutawayGroup(
  radius: number,
  surfaceMap: THREE.Texture,
  spec: PlanetInteriorSpec,
  segments = 42
): THREE.Group {
  const group = new THREE.Group();

  // Outer 3/4 sphere leaving the front-right quadrant open
  const outerGeo = new THREE.SphereGeometry(
    radius,
    segments,
    segments,
    Math.PI * 0.5,
    Math.PI * 1.5
  );
  const outerMat = new THREE.MeshStandardMaterial({
    map: surfaceMap,
    roughness: 0.65,
    metalness: 0.08,
  });
  const outerShell = new THREE.Mesh(outerGeo, outerMat);
  group.add(outerShell);

  // Concentric inner solid core sphere protruding slightly for visual depth
  const sorted = [...spec.layers].sort((a, b) => a.radiusRatio - b.radiusRatio);
  const innerCore = sorted[0];
  if (innerCore) {
    const coreMesh = new THREE.Mesh(
      new THREE.SphereGeometry(radius * Math.max(0.18, innerCore.radiusRatio), 28, 28),
      new THREE.MeshStandardMaterial({
        color: innerCore.color,
        emissive: innerCore.emissive || innerCore.color,
        emissiveIntensity: innerCore.emissive ? 0.55 : 0.12,
        roughness: 0.4,
      })
    );
    group.add(coreMesh);
  }

  // Two true semicircular cap meshes closing the 90° cutaway edge-to-edge
  const wedgeTex = new THREE.CanvasTexture(createCutawayWedgeCanvas(spec.layers, 512));
  wedgeTex.colorSpace = THREE.SRGBColorSpace;
  const capGeo = new THREE.CircleGeometry(radius * 0.998, 56, -Math.PI / 2, Math.PI);
  const capPos = capGeo.attributes.position;
  const capUv = capGeo.attributes.uv;
  for (let i = 0; i < capPos.count; i++) {
    const px = capPos.getX(i);
    const py = capPos.getY(i);
    capUv.setXY(i, px / radius, 0.5 + py / (2 * radius));
  }
  capUv.needsUpdate = true;

  const capMat = new THREE.MeshBasicMaterial({
    map: wedgeTex,
    side: THREE.DoubleSide,
  });

  // Cap A at phi = PI/2 (+Z edge)
  const capA = new THREE.Mesh(capGeo, capMat);
  capA.rotation.y = -Math.PI / 2;
  group.add(capA);

  // Cap B at phi = 2*PI (-X edge in Three.js SphereGeometry convention)
  const capB = new THREE.Mesh(capGeo, capMat);
  capB.rotation.y = Math.PI;
  group.add(capB);

  return group;
}

// ---------------------------------------------------------------------------
// Utility: Resize uploaded image to max 1024x512 JPEG data URL (safe for storage!)
// ---------------------------------------------------------------------------
export function resizeUploadedTextureToDataUrl(
  file: File,
  maxW = 1024,
  maxH = 512
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read uploaded image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Unsupported or corrupted image format.'));
      img.onload = () => {
        const scale = Math.min(1, maxW / img.width, maxH / img.height);
        const w = Math.max(64, Math.round(img.width * scale));
        const h = Math.max(64, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas context unavailable.'));
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', 0.84));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}
