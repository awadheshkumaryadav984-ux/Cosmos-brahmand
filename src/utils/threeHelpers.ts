import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { GraphicsQuality } from '../types/cosmoverse';

let cachedSoftwareGl: boolean | null = null;

export function detectSoftwareWebGL(): boolean {
  if (cachedSoftwareGl !== null) return cachedSoftwareGl;
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) {
      cachedSoftwareGl = true;
      return true;
    }
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    cachedSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    return cachedSoftwareGl;
  } catch {
    cachedSoftwareGl = true;
    return true;
  }
}

export function getQualitySettings(quality: GraphicsQuality, isSoftwareGl: boolean) {
  if (quality === 'low') {
    return {
      pixelRatio: 1,
      starMultiplier: 0.45,
      sphereSegments: 24,
      textureSize: 256,
    };
  }
  if (quality === 'high') {
    return {
      pixelRatio: isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2),
      starMultiplier: 1.35,
      sphereSegments: 48,
      textureSize: 512,
    };
  }
  return {
    pixelRatio: isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 1.5),
    starMultiplier: 1.0,
    sphereSegments: 36,
    textureSize: 512,
  };
}

export function createSpaceRenderer(
  container: HTMLElement,
  quality: GraphicsQuality,
  options?: { preserveDrawingBuffer?: boolean }
) {
  const isSoftwareGl = detectSoftwareWebGL();
  const q = getQualitySettings(quality, isSoftwareGl);

  const renderer = new THREE.WebGLRenderer({
    antialias: !isSoftwareGl && quality !== 'low',
    powerPreference: 'high-performance',
    preserveDrawingBuffer: Boolean(options?.preserveDrawingBuffer),
  });

  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.setPixelRatio(q.pixelRatio);
  renderer.setSize(container.clientWidth || 800, container.clientHeight || 500);
  renderer.shadowMap.enabled = false;

  container.innerHTML = '';
  container.appendChild(renderer.domElement);

  renderer.domElement.addEventListener(
    'webglcontextlost',
    (ev) => {
      ev.preventDefault();
    },
    false
  );

  return { renderer, isSoftwareGl, qualitySettings: q };
}

export function attachStudioEnvironment(renderer: THREE.WebGLRenderer, scene: THREE.Scene) {
  const pmremGenerator = new THREE.PMREMGenerator(renderer);
  const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex;
  pmremGenerator.dispose();
  return envTex;
}

/**
 * Software-WebGL-safe frame scheduler using WebGL2 fenceSync polling
 * so CPU rasterizers never starve UI interaction or page rendering.
 */
export function createLoopScheduler(
  renderer: THREE.WebGLRenderer,
  isSoftwareGl: boolean,
  onTick: (delta: number, elapsed: number) => void
) {
  let active = true;
  let rafId = 0;
  let timerId = 0;
  let lastTime = performance.now();
  const startTime = lastTime;

  function afterDraw(cb: () => void) {
    if (!active) return;
    const gl = renderer.getContext() as WebGL2RenderingContext;
    if (typeof gl.fenceSync === 'function') {
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (!active) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          timerId = window.setTimeout(poll, 8);
        } else {
          if (sync) gl.deleteSync(sync);
          timerId = window.setTimeout(cb, 80);
        }
      };
      timerId = window.setTimeout(poll, 8);
    } else {
      timerId = window.setTimeout(cb, 90);
    }
  }

  function step() {
    if (!active) return;
    const now = performance.now();
    const delta = Math.min(0.1, (now - lastTime) / 1000);
    const elapsed = (now - startTime) / 1000;
    lastTime = now;

    onTick(delta, elapsed);

    if (!active) return;
    if (isSoftwareGl) {
      afterDraw(step);
    } else {
      rafId = requestAnimationFrame(step);
    }
  }

  return {
    start() {
      active = true;
      lastTime = performance.now();
      step();
    },
    stop() {
      active = false;
      cancelAnimationFrame(rafId);
      clearTimeout(timerId);
    },
  };
}

// Deterministic seeded pseudo-random for rich procedural planet textures
function mulberry32(seed: number) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface ProceduralPlanetTextureOptions {
  seed: number;
  baseColor: string;
  secondaryColor: string;
  style: 'sun' | 'rocky' | 'ocean' | 'desert' | 'volcanic' | 'ice' | 'gas' | 'lush' | 'earth' | 'mars' | 'jupiter' | 'saturn';
  waterCoverage?: number;
  craterDensity?: number;
  mountainHeight?: number;
  cloudCoverage?: number;
  cloudColor?: string;
  size?: number;
  maxAnisotropy?: number;
}

export function createProceduralPlanetTexture(opts: ProceduralPlanetTextureOptions): THREE.CanvasTexture {
  const width = opts.size || 512;
  const height = Math.floor(width / 2);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  const rand = mulberry32(opts.seed);

  // Base gradient fill
  const baseGrad = ctx.createLinearGradient(0, 0, 0, height);
  baseGrad.addColorStop(0, opts.secondaryColor);
  baseGrad.addColorStop(0.5, opts.baseColor);
  baseGrad.addColorStop(1, opts.secondaryColor);
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, width, height);

  if (opts.style === 'gas' || opts.style === 'jupiter' || opts.style === 'saturn') {
    const bandCount = opts.style === 'jupiter' ? 18 : 14;
    for (let i = 0; i < bandCount; i++) {
      const y = (i / bandCount) * height;
      const bandH = (height / bandCount) * (0.65 + rand() * 0.7);
      ctx.fillStyle = i % 2 === 0 ? opts.baseColor : opts.secondaryColor;
      ctx.globalAlpha = 0.25 + rand() * 0.45;
      ctx.fillRect(0, y, width, bandH);
    }
    // Swirling zonal eddies
    ctx.globalAlpha = 0.28;
    for (let i = 0; i < 45; i++) {
      const x = rand() * width;
      const y = rand() * height;
      const rx = 18 + rand() * 55;
      const ry = 3 + rand() * 9;
      ctx.fillStyle = i % 3 === 0 ? '#ffffff' : opts.secondaryColor;
      ctx.beginPath();
      ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    if (opts.style === 'jupiter') {
      // Great Red Spot
      ctx.globalAlpha = 0.88;
      ctx.fillStyle = '#c2410c';
      ctx.beginPath();
      ctx.ellipse(width * 0.62, height * 0.64, width * 0.065, height * 0.065, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#fed7aa';
      ctx.lineWidth = 3;
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  } else if (opts.style === 'sun') {
    for (let i = 0; i < 240; i++) {
      const x = rand() * width;
      const y = rand() * height;
      const r = 4 + rand() * 24;
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, i % 4 === 0 ? '#ffffff' : opts.secondaryColor);
      g.addColorStop(1, 'rgba(245, 158, 11, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // Continents / terrain patches
    const waterCov = opts.waterCoverage ?? (opts.style === 'earth' || opts.style === 'ocean' ? 0.65 : 0.15);
    const patchCount = Math.floor(38 + (1 - waterCov) * 85);
    for (let i = 0; i < patchCount; i++) {
      const x = rand() * width;
      const y = height * 0.1 + rand() * height * 0.8;
      const rx = 12 + rand() * (opts.mountainHeight ? 42 + opts.mountainHeight * 34 : 48);
      const ry = 8 + rand() * 30;
      ctx.globalAlpha = 0.25 + rand() * 0.48;
      ctx.fillStyle =
        opts.style === 'earth'
          ? i % 5 === 0
            ? '#ca8a04'
            : '#15803d'
          : opts.style === 'volcanic'
            ? i % 3 === 0
              ? '#f97316'
              : '#1e1b4b'
            : opts.secondaryColor;
      ctx.beginPath();
      ctx.ellipse(x, y, rx, ry, rand() * Math.PI, 0, Math.PI * 2);
      ctx.fill();
    }

    // Polar ice caps for Earth, Mars, Ice, Ocean
    if (['earth', 'mars', 'ice', 'ocean', 'lush'].includes(opts.style)) {
      ctx.globalAlpha = opts.style === 'mars' ? 0.65 : 0.82;
      ctx.fillStyle = '#f8fafc';
      const capH = height * (opts.style === 'ice' ? 0.22 : 0.085);
      ctx.fillRect(0, 0, width, capH);
      ctx.fillRect(0, height - capH, width, capH);
    }

    // Craters
    const craters = Math.floor((opts.craterDensity ?? (opts.style === 'rocky' || opts.style === 'mars' ? 0.6 : 0.15)) * 70);
    for (let i = 0; i < craters; i++) {
      const x = rand() * width;
      const y = rand() * height;
      const r = 2 + rand() * 11;
      ctx.globalAlpha = 0.3;
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.22)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    // Cloud wisps if requested
    if (opts.cloudCoverage && opts.cloudCoverage > 0.05) {
      ctx.globalAlpha = Math.min(0.65, opts.cloudCoverage * 0.62);
      ctx.fillStyle = opts.cloudColor || '#f8fafc';
      const wisps = Math.floor(opts.cloudCoverage * 75);
      for (let i = 0; i < wisps; i++) {
        const x = rand() * width;
        const y = rand() * height;
        ctx.beginPath();
        ctx.ellipse(x, y, 16 + rand() * 44, 3 + rand() * 9, (rand() - 0.5) * 0.4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  if (opts.maxAnisotropy) texture.anisotropy = opts.maxAnisotropy;
  texture.needsUpdate = true;
  return texture;
}

export function createProceduralRingTexture(colorHex: string, seed = 42): THREE.CanvasTexture {
  const width = 512;
  const height = 32;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  const rand = mulberry32(seed);
  const c = new THREE.Color(colorHex);
  const r = Math.round(c.r * 255);
  const g = Math.round(c.g * 255);
  const b = Math.round(c.b * 255);

  for (let x = 0; x < width; x++) {
    const t = x / width;
    // Edge feathering + Cassini-style gap around 0.62
    const edgeFade = Math.sin(t * Math.PI);
    const cassiniGap = t > 0.58 && t < 0.65 ? 0.12 : 1;
    const bandWave = 0.55 + 0.45 * Math.sin(t * 95) * Math.cos(t * 23);
    const alpha = Math.max(0, Math.min(0.92, edgeFade * cassiniGap * bandWave * (0.7 + rand() * 0.3)));
    ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${alpha.toFixed(3)})`;
    ctx.fillRect(x, 0, 1, height);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createStarfieldPoints(count: number, radius = 260): THREE.Points {
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const palette = [
    new THREE.Color('#ffffff'),
    new THREE.Color('#bae6fd'),
    new THREE.Color('#fef3c7'),
    new THREE.Color('#c7d2fe'),
    new THREE.Color('#fed7aa'),
  ];

  for (let i = 0; i < count; i++) {
    const u = Math.random();
    const v = Math.random();
    const theta = 2 * Math.PI * u;
    const phi = Math.acos(2 * v - 1);
    const r = radius * (0.55 + Math.random() * 0.45);
    positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    positions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
    positions[i * 3 + 2] = r * Math.cos(phi);

    const col = palette[i % palette.length];
    const brightness = 0.65 + Math.random() * 0.35;
    colors[i * 3] = col.r * brightness;
    colors[i * 3 + 1] = col.g * brightness;
    colors[i * 3 + 2] = col.b * brightness;
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));

  const material = new THREE.PointsMaterial({
    size: 1.25,
    vertexColors: true,
    transparent: true,
    opacity: 0.9,
    sizeAttenuation: true,
    depthWrite: false,
  });

  return new THREE.Points(geometry, material);
}

export function disposeSceneResources(scene: THREE.Scene) {
  scene.traverse((obj) => {
    if ((obj as THREE.Mesh).geometry) {
      (obj as THREE.Mesh).geometry.dispose();
    }
    const mat = (obj as THREE.Mesh).material;
    if (mat) {
      const list = Array.isArray(mat) ? mat : [mat];
      for (const m of list) {
        const std = m as THREE.MeshStandardMaterial;
        std.map?.dispose();
        std.alphaMap?.dispose();
        std.bumpMap?.dispose();
        std.roughnessMap?.dispose();
        m.dispose();
      }
    }
  });
}
