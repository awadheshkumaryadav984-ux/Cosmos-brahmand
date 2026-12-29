import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import {
  ChevronLeft,
  ChevronRight,
  FastForward,
  Pause,
  Play,
  RotateCcw,
  Orbit,
} from 'lucide-react';
import { useCosmoverse } from '../context/CosmoverseContext';
import { GraphicsQuality } from '../types/cosmoverse';
import { JOURNEY_STAGES, getJourneyStageForProgress } from '../data/journeyStages';
import {
  attachStudioEnvironment,
  createLoopScheduler,
  createProceduralPlanetTexture,
  createProceduralRingTexture,
  createSpaceRenderer,
  createStarfieldPoints,
  disposeSceneResources,
} from '../utils/threeHelpers';

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / Math.max(0.0001, edge1 - edge0));
  return t * t * (3 - 2 * t);
}

/** Trapezoidal fade envelope: fades in [a,b], stays 1 on [b,c], fades out [c,d] */
function bandAlpha(p: number, a: number, b: number, c: number, d: number): number {
  if (p <= a || p >= d) return 0;
  if (p < b) return smoothstep(a, b, p);
  if (p > c) return 1 - smoothstep(c, d, p);
  return 1;
}

function createSoftGlowSpriteTexture(innerColor: string, midColor: string): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grad.addColorStop(0, innerColor);
  grad.addColorStop(0.28, midColor);
  grad.addColorStop(0.65, 'rgba(56, 189, 248, 0.08)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createGalaxyDiscTexture(coreHex: string, armHex: string, outerHex: string): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const cx = size / 2;
  const cy = size / 2;

  const core = ctx.createRadialGradient(cx, cy, 0, cx, cy, size * 0.5);
  core.addColorStop(0, coreHex);
  core.addColorStop(0.22, armHex);
  core.addColorStop(0.55, outerHex);
  core.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = core;
  ctx.fillRect(0, 0, size, size);

  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = armHex;
  ctx.lineWidth = 4;
  ctx.globalAlpha = 0.42;
  for (let arm = 0; arm < 2; arm++) {
    ctx.beginPath();
    for (let i = 0; i < 42; i++) {
      const t = i / 41;
      const angle = arm * Math.PI + t * Math.PI * 2.1;
      const r = 4 + t * (size * 0.42);
      const x = Math.cos(angle) * r;
      const y = Math.sin(angle) * r;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createRingLine(radius: number, colorHex: string, opacity: number, segments = 96): THREE.LineLoop {
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i < segments; i++) {
    const a = (i / segments) * Math.PI * 2;
    pts.push(new THREE.Vector3(Math.cos(a) * radius, 0, Math.sin(angleSafe(a)) * radius));
  }
  const geo = new THREE.BufferGeometry().setFromPoints(pts);
  const mat = new THREE.LineBasicMaterial({
    color: colorHex,
    transparent: true,
    opacity,
    depthWrite: false,
  });
  mat.userData.baseOpacity = opacity;
  return new THREE.LineLoop(geo, mat);
}

function angleSafe(a: number): number {
  return a;
}

function buildSpiralGalaxyPoints(
  count: number,
  radius: number,
  arms: number,
  coreHex: string,
  armHex: string,
  outerHex: string,
  pointSize: number,
  barStrength = 0.0,
  seedOffset = 0
): THREE.Points {
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const cCore = new THREE.Color(coreHex);
  const cArm = new THREE.Color(armHex);
  const cOuter = new THREE.Color(outerHex);
  const tmp = new THREE.Color();

  // Deterministic pseudo-random for stable frame-to-frame layout
  let s = (1337 + seedOffset * 7919) >>> 0;
  const rnd = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };

  for (let i = 0; i < count; i++) {
    const t = Math.pow(rnd(), 0.72);
    const r = t * radius;
    const armIndex = i % arms;
    const branchAngle = (armIndex / arms) * Math.PI * 2;
    const spinAngle = t * Math.PI * (2.6 + barStrength * 0.4);
    const scatter = (1 - t * 0.3) * (radius * 0.14);

    const randX = (rnd() - 0.5) * 2 * scatter * (0.4 + t * 0.7);
    const randY = (rnd() - 0.5) * 2 * (radius * (0.045 + (1 - t) * 0.095));
    const randZ = (rnd() - 0.5) * 2 * scatter * (0.4 + t * 0.7);

    let x = Math.cos(branchAngle + spinAngle) * r + randX;
    let z = Math.sin(branchAngle + spinAngle) * r + randZ;

    // Gentle barred bulge for Milky Way
    if (barStrength > 0 && t < 0.24) {
      const k = (0.24 - t) / 0.24;
      x *= 1 + k * barStrength * 0.9;
      z *= 1 - k * barStrength * 0.45;
    }

    positions[i * 3] = x;
    positions[i * 3 + 1] = randY;
    positions[i * 3 + 2] = z;

    if (t < 0.28) {
      tmp.copy(cCore).lerp(cArm, t / 0.28);
    } else {
      tmp.copy(cArm).lerp(cOuter, (t - 0.28) / 0.72);
    }
    const dim = 0.68 + rnd() * 0.32;
    colors[i * 3] = tmp.r * dim;
    colors[i * 3 + 1] = tmp.g * dim;
    colors[i * 3 + 2] = tmp.b * dim;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

  const mat = new THREE.PointsMaterial({
    size: pointSize,
    vertexColors: true,
    transparent: true,
    opacity: 0.92,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    sizeAttenuation: true,
  });
  mat.userData.baseOpacity = 0.92;
  return new THREE.Points(geo, mat);
}

function registerBaseOpacity(root: THREE.Object3D) {
  root.traverse((obj) => {
    const mat = (obj as THREE.Mesh).material;
    if (!mat) return;
    const list = Array.isArray(mat) ? mat : [mat];
    for (const m of list) {
      if (m.userData.baseOpacity === undefined) {
        if (m instanceof THREE.ShaderMaterial && m.uniforms?.uOpacity) {
          m.userData.baseOpacity = Number(m.uniforms.uOpacity.value) || 1;
        } else {
          m.userData.baseOpacity = m.opacity ?? 1;
        }
      }
      if (!(m instanceof THREE.ShaderMaterial)) {
        m.transparent = true;
      }
    }
  });
}

function applyGroupOpacity(root: THREE.Object3D, alpha: number) {
  const clamped = clamp01(alpha);
  root.visible = clamped > 0.004;
  if (!root.visible) return;
  root.traverse((obj) => {
    const mat = (obj as THREE.Mesh).material;
    if (!mat) return;
    const list = Array.isArray(mat) ? mat : [mat];
    for (const m of list) {
      const base = typeof m.userData.baseOpacity === 'number' ? m.userData.baseOpacity : 1;
      if (m instanceof THREE.ShaderMaterial && m.uniforms?.uOpacity) {
        m.uniforms.uOpacity.value = base * clamped;
      } else {
        m.opacity = base * clamped;
      }
    }
  });
}

export const JourneyMode: React.FC = () => {
  const { profile, setGraphicsQuality, navigateTo, setCosmoContext } = useCosmoverse();
  const mountRef = useRef<HTMLDivElement | null>(null);

  // Target progress controlled by scroll, pinch, swipe, keys, or buttons
  const targetProgressRef = useRef(0.0);
  const smoothProgressRef = useRef(0.0);
  const autoPlayRef = useRef(false);
  const activeStageIndexRef = useRef(0);
  const dragPointerRef = useRef<{ active: boolean; y: number } | null>(null);
  const pinchDistRef = useRef<number | null>(null);

  const [progressUi, setProgressUi] = useState(0);
  const [stageIndex, setStageIndex] = useState(0);
  const [autoPlay, setAutoPlay] = useState(false);
  const [hasInteracted, setHasInteracted] = useState(false);

  const currentStage = JOURNEY_STAGES[stageIndex] || JOURNEY_STAGES[0];

  useEffect(() => {
    autoPlayRef.current = autoPlay;
  }, [autoPlay]);

  useEffect(() => {
    setCosmoContext({
      section: 'Journey Mode',
      selectedObject: currentStage.title,
      details: `${currentStage.distanceLabel} — ${currentStage.caption}`,
    });
  }, [currentStage, setCosmoContext]);

  const jumpToStage = (idx: number) => {
    const clampedIdx = Math.max(0, Math.min(JOURNEY_STAGES.length - 1, idx));
    targetProgressRef.current = JOURNEY_STAGES[clampedIdx].progressAnchor;
    setAutoPlay(false);
    setHasInteracted(true);
  };

  const handleToggleAutoPlay = () => {
    setHasInteracted(true);
    setAutoPlay((prev) => {
      if (!prev && targetProgressRef.current >= 0.985) {
        targetProgressRef.current = 0;
        smoothProgressRef.current = 0;
      }
      return !prev;
    });
  };

  const handleReplay = () => {
    targetProgressRef.current = 0;
    setHasInteracted(true);
    setAutoPlay(true);
  };

  const handleSkipToBridge = () => {
    navigateTo('bridge', { skipTransit: true });
  };

  const handleExploreSolarSystem = () => {
    navigateTo('solar-system', { skipTransit: true });
  };

  // Input listeners: wheel, pinch-to-zoom, 1-finger drag, keyboard
  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      setAutoPlay(false);
      setHasInteracted(true);
      const delta = e.deltaMode === 1 ? e.deltaY * 0.0045 : e.deltaY * 0.00048;
      targetProgressRef.current = clamp01(targetProgressRef.current + delta);
    };

    const getPinchDist = (touches: TouchList) => {
      const dx = touches[0].clientX - touches[1].clientX;
      const dy = touches[0].clientY - touches[1].clientY;
      return Math.hypot(dx, dy);
    };

    const onTouchStart = (e: TouchEvent) => {
      setHasInteracted(true);
      if (e.touches.length === 2) {
        pinchDistRef.current = getPinchDist(e.touches);
        dragPointerRef.current = null;
        setAutoPlay(false);
      } else if (e.touches.length === 1) {
        pinchDistRef.current = null;
        dragPointerRef.current = { active: true, y: e.touches[0].clientY };
      }
    };

    const onTouchMove = (e: TouchEvent) => {
      if (e.touches.length === 2 && pinchDistRef.current !== null) {
        e.preventDefault();
        setAutoPlay(false);
        const dist = getPinchDist(e.touches);
        const diff = dist - pinchDistRef.current;
        // Spreading fingers zooms outward through the cosmos (forward)
        targetProgressRef.current = clamp01(targetProgressRef.current + diff * 0.00145);
        pinchDistRef.current = dist;
      } else if (e.touches.length === 1 && dragPointerRef.current?.active) {
        e.preventDefault();
        setAutoPlay(false);
        const dy = dragPointerRef.current.y - e.touches[0].clientY;
        dragPointerRef.current.y = e.touches[0].clientY;
        // Swipe up moves forward deeper into space
        targetProgressRef.current = clamp01(targetProgressRef.current + dy * 0.0011);
      }
    };

    const onTouchEnd = () => {
      pinchDistRef.current = null;
      dragPointerRef.current = null;
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      dragPointerRef.current = { active: true, y: e.clientY };
      setHasInteracted(true);
    };

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch' || !dragPointerRef.current?.active) return;
      const dy = dragPointerRef.current.y - e.clientY;
      if (Math.abs(dy) > 1) setAutoPlay(false);
      dragPointerRef.current.y = e.clientY;
      targetProgressRef.current = clamp01(targetProgressRef.current + dy * 0.00085);
    };

    const onPointerUp = () => {
      dragPointerRef.current = null;
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        navigateTo('bridge', { skipTransit: true });
        return;
      }
      if (e.key === 'ArrowDown' || e.key === 'ArrowRight' || e.key === 'PageDown') {
        e.preventDefault();
        setAutoPlay(false);
        setHasInteracted(true);
        targetProgressRef.current = clamp01(targetProgressRef.current + 0.05);
      } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft' || e.key === 'PageUp') {
        e.preventDefault();
        setAutoPlay(false);
        setHasInteracted(true);
        targetProgressRef.current = clamp01(targetProgressRef.current - 0.05);
      } else if (e.key === ' ') {
        e.preventDefault();
        handleToggleAutoPlay();
      }
    };

    el.addEventListener('wheel', onWheel, { passive: false });
    el.addEventListener('touchstart', onTouchStart, { passive: true });
    el.addEventListener('touchmove', onTouchMove, { passive: false });
    el.addEventListener('touchend', onTouchEnd);
    el.addEventListener('touchcancel', onTouchEnd);
    el.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('keydown', onKeyDown);

    return () => {
      el.removeEventListener('wheel', onWheel);
      el.removeEventListener('touchstart', onTouchStart);
      el.removeEventListener('touchmove', onTouchMove);
      el.removeEventListener('touchend', onTouchEnd);
      el.removeEventListener('touchcancel', onTouchEnd);
      el.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('keydown', onKeyDown);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [navigateTo]);

  // One continuous multi-scale WebGL scene
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const { renderer, isSoftwareGl, qualitySettings } = createSpaceRenderer(
      container,
      profile.graphicsQuality
    );
    const maxAniso = renderer.capabilities.getMaxAnisotropy();

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#02050d');

    const envTex = attachStudioEnvironment(renderer, scene);

    const camera = new THREE.PerspectiveCamera(
      50,
      (container.clientWidth || 1000) / (container.clientHeight || 600),
      0.08,
      600
    );
    camera.position.set(0, 1.2, 8.6);

    // Balanced celestial lighting
    const sunKey = new THREE.DirectionalLight('#fff4dc', 2.45);
    sunKey.position.set(16, 6, 12);
    scene.add(sunKey);

    const coolFill = new THREE.HemisphereLight('#38bdf8', '#060a14', 0.48);
    scene.add(coolFill);

    const rimLight = new THREE.DirectionalLight('#6366f1', 0.72);
    rimLight.position.set(-14, -4, -10);
    scene.add(rimLight);

    // Deep omnipresent starfield
    const deepStarCount =
      profile.graphicsQuality === 'low' ? 1100 : profile.graphicsQuality === 'high' ? 3600 : 2100;
    const bgStars = createStarfieldPoints(deepStarCount, 240);
    scene.add(bgStars);

    // Subtle parallax dust star layer for depth motion cue
    const midStarCount =
      profile.graphicsQuality === 'low' ? 380 : profile.graphicsQuality === 'high' ? 1200 : 750;
    const midStars = createStarfieldPoints(midStarCount, 95);
    (midStars.material as THREE.PointsMaterial).size = 0.75;
    (midStars.material as THREE.PointsMaterial).opacity = 0.55;
    scene.add(midStars);

    // =========================================================================
    // STAGE 1 & 2: EARTH–MOON SYSTEM
    // =========================================================================
    const earthMoonGroup = new THREE.Group();
    scene.add(earthMoonGroup);

    const earthPivot = new THREE.Group();
    earthMoonGroup.add(earthPivot);

    const earthTex = createProceduralPlanetTexture({
      seed: 404,
      baseColor: '#1d4ed8',
      secondaryColor: '#0f766e',
      style: 'earth',
      waterCoverage: 0.7,
      cloudCoverage: 0.52,
      cloudColor: '#f1f5f9',
      size: qualitySettings.textureSize,
      maxAnisotropy: maxAniso,
    });
    const earthGeo = new THREE.SphereGeometry(
      2.65,
      qualitySettings.sphereSegments,
      qualitySettings.sphereSegments
    );
    const earthMat = new THREE.MeshStandardMaterial({
      map: earthTex,
      roughness: 0.62,
      metalness: 0.08,
    });
    const earthMesh = new THREE.Mesh(earthGeo, earthMat);
    earthMesh.rotation.z = THREE.MathUtils.degToRad(23.4);
    earthPivot.add(earthMesh);

    // Thin atmospheric Fresnel glow shell around Earth
    const earthAtmosMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.BackSide,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uColor: { value: new THREE.Color('#38bdf8') },
        uOpacity: { value: 0.9 },
      },
      vertexShader: `
        varying vec3 vNormal;
        varying vec3 vViewPos;
        void main() {
          vNormal = normalize(normalMatrix * normal);
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          vViewPos = -mv.xyz;
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: `
        uniform vec3 uColor;
        uniform float uOpacity;
        varying vec3 vNormal;
        varying vec3 vViewPos;
        void main() {
          float rim = 1.0 - max(0.0, dot(normalize(vViewPos), vNormal));
          float glow = pow(rim, 2.9) * uOpacity;
          gl_FragColor = vec4(uColor, glow);
        }
      `,
    });
    const earthAtmos = new THREE.Mesh(
      new THREE.SphereGeometry(
        2.86,
        qualitySettings.sphereSegments,
        qualitySettings.sphereSegments
      ),
      earthAtmosMat
    );
    earthPivot.add(earthAtmos);

    // Minimal low-Earth-orbit satellite silhouette (3-part composite)
    const satGroup = new THREE.Group();
    const satBody = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.06, 0.24, 10),
      new THREE.MeshStandardMaterial({ color: '#e2e8f0', metalness: 0.85, roughness: 0.25 })
    );
    const satWingL = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 0.015, 0.12),
      new THREE.MeshStandardMaterial({
        color: '#2563eb',
        emissive: '#0ea5e9',
        emissiveIntensity: 0.3,
        metalness: 0.5,
        roughness: 0.3,
      })
    );
    satWingL.position.x = 0.26;
    const satWingR = satWingL.clone();
    satWingR.position.x = -0.26;
    satGroup.add(satBody, satWingL, satWingR);
    satGroup.position.set(2.3, 1.85, 1.9);
    satGroup.rotation.set(0.3, 0.4, 0.5);
    earthPivot.add(satGroup);

    // Moon orbit guide ring
    const moonOrbitLine = createRingLine(11.4, '#64748b', 0.24, 96);
    earthMoonGroup.add(moonOrbitLine);

    // The Moon
    const moonPivot = new THREE.Group();
    moonPivot.position.set(8.8, 0.75, -7.2);
    earthMoonGroup.add(moonPivot);

    const moonTex = createProceduralPlanetTexture({
      seed: 901,
      baseColor: '#94a3b8',
      secondaryColor: '#475569',
      style: 'rocky',
      craterDensity: 0.92,
      size: profile.graphicsQuality === 'low' ? 256 : 512,
      maxAnisotropy: maxAniso,
    });
    const moonMesh = new THREE.Mesh(
      new THREE.SphereGeometry(
        1.15,
        Math.max(20, qualitySettings.sphereSegments - 8),
        Math.max(20, qualitySettings.sphereSegments - 8)
      ),
      new THREE.MeshStandardMaterial({ map: moonTex, roughness: 0.92, metalness: 0.04 })
    );
    moonPivot.add(moonMesh);

    registerBaseOpacity(earthMoonGroup);

    // =========================================================================
    // STAGE 3: SOLAR SYSTEM
    // =========================================================================
    const solarGroup = new THREE.Group();
    scene.add(solarGroup);

    const sunTex = createProceduralPlanetTexture({
      seed: 11,
      baseColor: '#f59e0b',
      secondaryColor: '#fef08a',
      style: 'sun',
      size: 256,
      maxAnisotropy: maxAniso,
    });
    const sunMesh = new THREE.Mesh(
      new THREE.SphereGeometry(2.15, 28, 28),
      new THREE.MeshBasicMaterial({ map: sunTex, color: '#fde68a' })
    );
    solarGroup.add(sunMesh);

    const sunGlowTex = createSoftGlowSpriteTexture(
      'rgba(254, 249, 195, 0.95)',
      'rgba(245, 158, 11, 0.42)'
    );
    const sunGlow = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: sunGlowTex,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        opacity: 0.85,
      })
    );
    sunGlow.scale.set(12.5, 12.5, 1);
    solarGroup.add(sunGlow);

    interface JourneyPlanetNode {
      orbit: number;
      speed: number;
      angle: number;
      mesh: THREE.Group;
    }

    const planetSpecs: {
      name: string;
      radius: number;
      orbit: number;
      speed: number;
      angle: number;
      color: string;
      secondary: string;
      style: 'rocky' | 'desert' | 'earth' | 'mars' | 'jupiter' | 'saturn' | 'ice' | 'ocean';
      hasRing?: boolean;
    }[] = [
      { name: 'Mercury', radius: 0.24, orbit: 3.8, speed: 0.52, angle: 0.8, color: '#94a3b8', secondary: '#64748b', style: 'rocky' },
      { name: 'Venus', radius: 0.36, orbit: 5.4, speed: 0.38, angle: 2.3, color: '#d97706', secondary: '#fef3c7', style: 'desert' },
      { name: 'Earth', radius: 0.4, orbit: 7.3, speed: 0.29, angle: -0.45, color: '#2563eb', secondary: '#15803d', style: 'earth' },
      { name: 'Mars', radius: 0.3, orbit: 9.3, speed: 0.22, angle: 1.5, color: '#c2410c', secondary: '#9a3412', style: 'mars' },
      { name: 'Jupiter', radius: 1.12, orbit: 13.8, speed: 0.12, angle: -1.65, color: '#d97706', secondary: '#fde68a', style: 'jupiter' },
      { name: 'Saturn', radius: 0.94, orbit: 18.2, speed: 0.088, angle: 0.42, color: '#eab308', secondary: '#fef3c7', style: 'saturn', hasRing: true },
      { name: 'Uranus', radius: 0.62, orbit: 22.0, speed: 0.06, angle: 2.7, color: '#38bdf8', secondary: '#bae6fd', style: 'ice' },
      { name: 'Neptune', radius: 0.58, orbit: 25.4, speed: 0.048, angle: -2.4, color: '#2563eb', secondary: '#1d4ed8', style: 'ocean' },
    ];

    const solarNodes: JourneyPlanetNode[] = [];
    const saturnRingTex = createProceduralRingTexture('#fde68a', 55);

    planetSpecs.forEach((p, idx) => {
      const orbitRing = createRingLine(p.orbit, p.name === 'Earth' ? '#38bdf8' : '#475569', p.name === 'Earth' ? 0.52 : 0.26, 96);
      solarGroup.add(orbitRing);

      const node = new THREE.Group();
      const tex = createProceduralPlanetTexture({
        seed: 200 + idx * 37,
        baseColor: p.color,
        secondaryColor: p.secondary,
        style: p.style,
        size: 128,
      });
      const mesh = new THREE.Mesh(
        new THREE.SphereGeometry(p.radius, 18, 18),
        new THREE.MeshStandardMaterial({ map: tex, roughness: 0.65, metalness: 0.06 })
      );
      node.add(mesh);

      if (p.hasRing) {
        const rg = new THREE.RingGeometry(p.radius * 1.35, p.radius * 2.35, 56);
        const pos = rg.attributes.position;
        const uv = rg.attributes.uv;
        const tmp = new THREE.Vector3();
        for (let i = 0; i < pos.count; i++) {
          tmp.fromBufferAttribute(pos, i);
          const u = (tmp.length() - p.radius * 1.35) / (p.radius * 1.0);
          uv.setXY(i, u, 0.5);
        }
        const rm = new THREE.Mesh(
          rg,
          new THREE.MeshBasicMaterial({
            map: saturnRingTex,
            transparent: true,
            side: THREE.DoubleSide,
            depthWrite: false,
            opacity: 0.9,
          })
        );
        rm.rotation.x = Math.PI / 2 - 0.35;
        node.add(rm);
      }

      if (p.name === 'Earth') {
        const markerGlow = new THREE.Sprite(
          new THREE.SpriteMaterial({
            map: createSoftGlowSpriteTexture('rgba(186,230,253,0.9)', 'rgba(56,189,248,0.45)'),
            transparent: true,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
            opacity: 0.72,
          })
        );
        markerGlow.scale.set(2.3, 2.3, 1);
        node.add(markerGlow);
      }

      node.position.set(Math.cos(p.angle) * p.orbit, 0, Math.sin(p.angle) * p.orbit);
      solarGroup.add(node);
      solarNodes.push({ orbit: p.orbit, speed: p.speed, angle: p.angle, mesh: node });
    });

    // Asteroid belt particle ring between Mars & Jupiter
    const beltCount =
      profile.graphicsQuality === 'low' ? 320 : profile.graphicsQuality === 'high' ? 1100 : 650;
    const beltPos = new Float32Array(beltCount * 3);
    for (let i = 0; i < beltCount; i++) {
      const a = (i / beltCount) * Math.PI * 2 + Math.random() * 0.2;
      const r = 10.6 + Math.random() * 1.9;
      beltPos[i * 3] = Math.cos(a) * r;
      beltPos[i * 3 + 1] = (Math.random() - 0.5) * 0.55;
      beltPos[i * 3 + 2] = Math.sin(a) * r;
    }
    const beltGeo = new THREE.BufferGeometry();
    beltGeo.setAttribute('position', new THREE.BufferAttribute(beltPos, 3));
    const beltPoints = new THREE.Points(
      beltGeo,
      new THREE.PointsMaterial({
        color: '#94a3b8',
        size: 0.14,
        transparent: true,
        opacity: 0.55,
        depthWrite: false,
      })
    );
    solarGroup.add(beltPoints);

    registerBaseOpacity(solarGroup);

    // =========================================================================
    // STAGE 4: MILKY WAY GALAXY
    // =========================================================================
    const milkyWayGroup = new THREE.Group();
    milkyWayGroup.rotation.x = THREE.MathUtils.degToRad(14);
    scene.add(milkyWayGroup);

    const mwStarCount =
      profile.graphicsQuality === 'low' ? 2200 : profile.graphicsQuality === 'high' ? 9000 : 5200;
    const mwStars = buildSpiralGalaxyPoints(
      mwStarCount,
      36,
      4,
      '#fef3c7',
      '#7dd3fc',
      '#818cf8',
      profile.graphicsQuality === 'low' ? 0.85 : 0.62,
      0.85,
      1
    );
    milkyWayGroup.add(mwStars);

    const mwDustCount = Math.round(mwStarCount * 0.28);
    const mwDust = buildSpiralGalaxyPoints(
      mwDustCount,
      32,
      4,
      '#fde68a',
      '#a855f7',
      '#0ea5e9',
      profile.graphicsQuality === 'low' ? 2.1 : 1.75,
      0.55,
      2
    );
    (mwDust.material as THREE.PointsMaterial).opacity = 0.24;
    milkyWayGroup.add(mwDust);

    const mwCoreGlow = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: createSoftGlowSpriteTexture('rgba(254, 243, 199, 0.95)', 'rgba(245, 158, 11, 0.45)'),
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        opacity: 0.85,
      })
    );
    mwCoreGlow.scale.set(16, 16, 1);
    milkyWayGroup.add(mwCoreGlow);

    // "Solar System — Orion Spur" marker dot (~26,670 ly from galactic center)
    const sunBeacon = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: createSoftGlowSpriteTexture('rgba(224,242,254,1)', 'rgba(34,211,238,0.65)'),
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        opacity: 0.95,
      })
    );
    sunBeacon.position.set(12.2, 0.4, 7.6);
    sunBeacon.scale.set(3.2, 3.2, 1);
    milkyWayGroup.add(sunBeacon);

    registerBaseOpacity(milkyWayGroup);

    // =========================================================================
    // STAGE 5: DISTANT GALAXIES & COSMIC WEB
    // =========================================================================
    const cosmicGroup = new THREE.Group();
    scene.add(cosmicGroup);

    const spiralDiscTex = createGalaxyDiscTexture(
      'rgba(254,249,195,0.95)',
      'rgba(96,165,250,0.65)',
      'rgba(124,58,237,0.18)'
    );
    const goldDiscTex = createGalaxyDiscTexture(
      'rgba(254,243,199,0.95)',
      'rgba(251,191,36,0.52)',
      'rgba(217,119,6,0.12)'
    );
    const cyanDiscTex = createGalaxyDiscTexture(
      'rgba(224,242,254,0.95)',
      'rgba(34,211,238,0.6)',
      'rgba(59,130,246,0.14)'
    );

    // Featured Andromeda neighbor (M31)
    const andromeda = buildSpiralGalaxyPoints(
      profile.graphicsQuality === 'low' ? 900 : 2400,
      16,
      2,
      '#fef3c7',
      '#93c5fd',
      '#a855f7',
      0.65,
      0.2,
      17
    );
    andromeda.position.set(30, 8, -28);
    andromeda.rotation.set(0.65, 0.25, -0.45);
    cosmicGroup.add(andromeda);

    // Scattered distant galaxies
    const galaxyNodes: THREE.Vector3[] = [new THREE.Vector3(0, 0, 0), andromeda.position.clone()];
    const distantCount = profile.graphicsQuality === 'low' ? 36 : 72;
    let seed = 8888;
    const gRnd = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };

    for (let i = 0; i < distantCount; i++) {
      const theta = gRnd() * Math.PI * 2;
      const phi = Math.acos(2 * gRnd() - 1);
      const dist = 26 + gRnd() * 88;
      const pos = new THREE.Vector3(
        dist * Math.sin(phi) * Math.cos(theta),
        dist * Math.sin(phi) * Math.sin(theta) * 0.72,
        dist * Math.cos(phi)
      );
      galaxyNodes.push(pos);

      const texChoice = i % 3 === 0 ? spiralDiscTex : i % 3 === 1 ? goldDiscTex : cyanDiscTex;
      const sprite = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: texChoice,
          transparent: true,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          opacity: 0.55 + gRnd() * 0.4,
        })
      );
      const size = 5 + gRnd() * 14;
      sprite.position.copy(pos);
      sprite.scale.set(size, size * (0.55 + gRnd() * 0.45), 1);
      cosmicGroup.add(sprite);
    }

    // Subtle cosmic web filament lines connecting nearby galaxy clusters
    const filamentVerts: number[] = [];
    for (let i = 0; i < galaxyNodes.length; i++) {
      for (let j = i + 1; j < galaxyNodes.length; j++) {
        const d = galaxyNodes[i].distanceTo(galaxyNodes[j]);
        if (d < 28 && filamentVerts.length < 240 * 6) {
          filamentVerts.push(
            galaxyNodes[i].x,
            galaxyNodes[i].y,
            galaxyNodes[i].z,
            galaxyNodes[j].x,
            galaxyNodes[j].y,
            galaxyNodes[j].z
          );
        }
      }
    }
    const filamentGeo = new THREE.BufferGeometry();
    filamentGeo.setAttribute('position', new THREE.Float32BufferAttribute(filamentVerts, 3));
    const filaments = new THREE.LineSegments(
      filamentGeo,
      new THREE.LineBasicMaterial({
        color: '#38bdf8',
        transparent: true,
        opacity: 0.14,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    cosmicGroup.add(filaments);

    registerBaseOpacity(cosmicGroup);

    // Resize listener
    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || 1000;
      const h = container.clientHeight || 600;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    // Pre-allocated temporaries for zero-GC animation loop
    const camPos = new THREE.Vector3();
    const camLook = new THREE.Vector3();
    const tmpA = new THREE.Vector3();
    const tmpB = new THREE.Vector3();
    let uiThrottle = 0;

    const scheduler = createLoopScheduler(renderer, isSoftwareGl, (delta, elapsed) => {
      // Optional gentle auto-flight
      if (autoPlayRef.current) {
        targetProgressRef.current = clamp01(targetProgressRef.current + delta * 0.042);
        if (targetProgressRef.current >= 0.999) {
          autoPlayRef.current = false;
          setAutoPlay(false);
        }
      }

      // Smooth damped continuous progress
      smoothProgressRef.current = THREE.MathUtils.damp(
        smoothProgressRef.current,
        targetProgressRef.current,
        5.5,
        delta
      );
      const p = smoothProgressRef.current;

      // Ambient rotations
      earthMesh.rotation.y += delta * 0.09;
      satGroup.position.x = Math.cos(elapsed * 0.45) * 3.35;
      satGroup.position.z = Math.sin(elapsed * 0.45) * 3.35;
      satGroup.position.y = Math.sin(elapsed * 0.45) * 1.1;
      satGroup.rotation.y += delta * 0.35;

      moonMesh.rotation.y += delta * 0.035;
      sunMesh.rotation.y += delta * 0.05;
      beltPoints.rotation.y += delta * 0.015;
      mwStars.rotation.y += delta * 0.018;
      mwDust.rotation.y += delta * 0.015;
      andromeda.rotation.y += delta * 0.012;
      bgStars.rotation.y += delta * 0.004;
      midStars.rotation.y += delta * 0.006;

      for (let i = 0; i < solarNodes.length; i++) {
        const n = solarNodes[i];
        n.angle += delta * n.speed * 0.25;
        n.mesh.position.set(Math.cos(n.angle) * n.orbit, 0, Math.sin(n.angle) * n.orbit);
        n.mesh.rotation.y += delta * 0.3;
      }

      // Continuous scale & cross-fade choreography (0.00 -> 1.00)
      const earthMoonAlpha = bandAlpha(p, -0.05, 0.0, 0.36, 0.47);
      const solarAlpha = bandAlpha(p, 0.34, 0.44, 0.61, 0.72);
      const milkyAlpha = bandAlpha(p, 0.59, 0.68, 0.84, 0.96);
      const cosmicAlpha = bandAlpha(p, 0.79, 0.88, 1.05, 1.2);

      // Gentle scale shrinks as camera keeps pulling out so every world stays crisp inside clip planes
      const emScale = THREE.MathUtils.lerp(1, 0.22, smoothstep(0.32, 0.47, p));
      earthMoonGroup.scale.setScalar(emScale);

      const solarScale = THREE.MathUtils.lerp(
        THREE.MathUtils.lerp(0.38, 1.0, smoothstep(0.34, 0.46, p)),
        0.12,
        smoothstep(0.59, 0.72, p)
      );
      solarGroup.scale.setScalar(solarScale);

      const mwScale = THREE.MathUtils.lerp(
        THREE.MathUtils.lerp(0.32, 1.0, smoothstep(0.59, 0.7, p)),
        0.18,
        smoothstep(0.81, 0.97, p)
      );
      milkyWayGroup.scale.setScalar(mwScale);

      const cosmicScale = THREE.MathUtils.lerp(0.6, 1.05, smoothstep(0.79, 1.0, p));
      cosmicGroup.scale.setScalar(cosmicScale);

      applyGroupOpacity(earthMoonGroup, earthMoonAlpha);
      applyGroupOpacity(solarGroup, solarAlpha);
      applyGroupOpacity(milkyWayGroup, milkyAlpha);
      applyGroupOpacity(cosmicGroup, cosmicAlpha);

      // Smooth piecewise-interpolated camera flight path
      if (p < 0.25) {
        // Stage 1: Close Earth Orbit -> sweeping toward the Moon
        const t = smoothstep(0.0, 0.25, p);
        camPos.set(
          THREE.MathUtils.lerp(0.0, 6.2, t),
          THREE.MathUtils.lerp(0.95, 2.2, t),
          THREE.MathUtils.lerp(7.6, 1.8, t)
        );
        camLook.set(
          THREE.MathUtils.lerp(0.0, 5.2, t),
          THREE.MathUtils.lerp(0.0, 0.4, t),
          THREE.MathUtils.lerp(0.0, -4.5, t)
        );
      } else if (p < 0.44) {
        // Stage 2: Moon flyby -> pulling back into Solar System plane
        const t = smoothstep(0.25, 0.44, p);
        tmpA.set(6.2, 2.2, 1.8);
        tmpB.set(0.0, 14.0, 26.0);
        camPos.lerpVectors(tmpA, tmpB, t);

        tmpA.set(8.6, 0.7, -7.2);
        tmpB.set(0.0, 0.0, 0.0);
        camLook.lerpVectors(tmpA, tmpB, t);
      } else if (p < 0.66) {
        // Stage 3: Full Solar System overview pulling back to Orion Spur
        const t = smoothstep(0.44, 0.66, p);
        tmpA.set(0.0, 14.0, 26.0);
        tmpB.set(-8.0, 32.0, 54.0);
        camPos.lerpVectors(tmpA, tmpB, t);
        camLook.set(0, 0, 0);
      } else if (p < 0.86) {
        // Stage 4: Milky Way grand barred-spiral vista pulling upward
        const t = smoothstep(0.66, 0.86, p);
        tmpA.set(-8.0, 32.0, 54.0);
        tmpB.set(16.0, 44.0, 74.0);
        camPos.lerpVectors(tmpA, tmpB, t);
        camLook.set(0, 0, 0);
      } else {
        // Stage 5: Distant Galaxies & Cosmic Web expansion
        const t = smoothstep(0.86, 1.0, p);
        tmpA.set(16.0, 44.0, 74.0);
        tmpB.set(30.0, 56.0, 112.0);
        camPos.lerpVectors(tmpA, tmpB, t);
        camLook.set(6.0, 1.0, -8.0);
      }

      // Subtle living drift for cinematic feel
      camPos.x += Math.sin(elapsed * 0.25) * 0.28;
      camPos.y += Math.cos(elapsed * 0.22) * 0.18;

      camera.position.copy(camPos);
      camera.lookAt(camLook);

      renderer.render(scene, camera);

      // Update React UI smoothly at ~15 Hz to keep phones buttery fast
      uiThrottle += delta;
      if (uiThrottle >= 0.06) {
        uiThrottle = 0;
        setProgressUi(p);
        const st = getJourneyStageForProgress(p);
        if (st.index !== activeStageIndexRef.current) {
          activeStageIndexRef.current = st.index;
          setStageIndex(st.index);
        }
      }
    });
    scheduler.start();

    return () => {
      scheduler.stop();
      window.removeEventListener('resize', onResize);
      envTex.dispose();
      disposeSceneResources(scene);
      renderer.dispose();
    };
  }, [profile.graphicsQuality]);

  return (
    <div className="relative h-[100dvh] w-full overflow-hidden bg-[#02050d] text-slate-100 select-none">
      {/* Live Continuous 3D Canvas — Zero Loading Screens */}
      <div
        ref={mountRef}
        className="absolute inset-0 h-full w-full touch-none cursor-grab active:cursor-grabbing"
        aria-label="Continuous 3D space journey canvas. Scroll, pinch, or swipe vertically to fly from Earth to distant galaxies."
      />

      {/* Top Overlay Bar: Stage Indicator, Graphics Mode, Skip */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-start justify-between gap-3 p-3.5 sm:p-5">
        <div className="pointer-events-auto rounded-lg border border-slate-700/60 bg-[#050811]/75 px-3.5 py-2 backdrop-blur-md">
          <div className="flex items-center gap-2">
            <span
              className="h-2 w-2 rounded-full shrink-0"
              style={{ backgroundColor: currentStage.accentHex }}
              aria-hidden="true"
            />
            <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-200">
              Journey {stageIndex + 1} / {JOURNEY_STAGES.length}
            </span>
          </div>
          <p className="mt-0.5 font-mono text-[11px] text-cyan-300 tabular-nums">
            {currentStage.distanceLabel}
          </p>
        </div>

        <div className="pointer-events-auto flex items-center gap-2">
          <div
            className="hidden sm:inline-flex items-center rounded-lg border border-slate-700/60 bg-[#050811]/75 p-1 text-xs backdrop-blur-md"
            role="group"
            aria-label="Graphics quality"
          >
            {(['low', 'medium', 'high'] as GraphicsQuality[]).map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => setGraphicsQuality(q)}
                className={`min-h-[34px] rounded-md px-2.5 py-1 capitalize transition-colors cursor-pointer ${
                  profile.graphicsQuality === q
                    ? 'bg-cyan-400 text-slate-950 font-semibold'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {q === 'medium' ? 'Med' : q}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleSkipToBridge}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-slate-600/80 bg-[#070d1b]/85 px-4 py-2 text-sm font-semibold text-white backdrop-blur-md transition-colors hover:border-cyan-400 hover:bg-slate-900 cursor-pointer"
          >
            <FastForward className="h-4 w-4 text-cyan-400" />
            <span>Skip</span>
          </button>
        </div>
      </div>

      {/* Subtle First-Load Scroll / Pinch Hint */}
      {!hasInteracted && progressUi < 0.04 && (
        <div className="pointer-events-none absolute inset-x-0 top-24 z-10 flex justify-center px-4 sm:top-20">
          <div className="rounded-lg border border-cyan-500/30 bg-[#050811]/70 px-4 py-2 text-center text-xs font-medium text-cyan-100 backdrop-blur-md">
            Scroll, pinch, or swipe up to fly from Earth to distant galaxies
          </div>
        </div>
      )}

      {/* Bottom Stage Caption & Navigation Controls */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 p-3 sm:p-5">
        <div className="pointer-events-auto mx-auto max-w-3xl rounded-xl border border-slate-700/70 bg-[#060b16]/85 p-4 shadow-2xl backdrop-blur-md sm:p-5">
          {/* Caption & Honest Scale Note */}
          <div className="flex flex-col gap-1.5 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <h1 className="font-display text-xl font-bold text-white sm:text-2xl">
                  {currentStage.title}
                </h1>
                <span className="font-mono text-[11px] text-amber-300/90">
                  {currentStage.scaleNote}
                </span>
              </div>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-200">
                {currentStage.caption}
              </p>
              <p className="mt-1 hidden text-xs text-slate-400 sm:block">
                {currentStage.fact}
              </p>
            </div>
          </div>

          {/* 5-Stage Continuous Progress Rail */}
          <div className="mt-4">
            <div className="relative h-2 w-full overflow-hidden rounded-full bg-slate-800/90">
              <div
                className="h-full rounded-full bg-gradient-to-r from-sky-400 via-amber-300 to-cyan-300 transition-[width] duration-75"
                style={{ width: `${Math.max(2, Math.round(progressUi * 100))}%` }}
              />
            </div>

            <div className="mt-2 grid grid-cols-5 gap-1">
              {JOURNEY_STAGES.map((st, idx) => {
                const active = idx === stageIndex;
                return (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => jumpToStage(idx)}
                    className={`min-h-[36px] rounded-md px-1 py-1 text-center text-[11px] font-medium transition-colors cursor-pointer sm:text-xs ${
                      active
                        ? 'bg-cyan-500/20 text-cyan-200 border border-cyan-400/50'
                        : 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-200'
                    }`}
                  >
                    <span className="truncate block">
                      {st.id === 'solar-system'
                        ? 'Solar'
                        : st.id === 'distant-galaxies'
                          ? 'Galaxies'
                          : st.id === 'milky-way'
                            ? 'Milky Way'
                            : st.title.replace('The ', '')}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Primary Large Touch Action Row */}
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => jumpToStage(stageIndex - 1)}
                disabled={stageIndex === 0}
                aria-label="Previous stage"
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1 rounded-lg border border-slate-700 bg-slate-900/90 px-3 text-sm font-medium text-slate-200 hover:border-cyan-400/60 hover:text-white disabled:opacity-40 cursor-pointer"
              >
                <ChevronLeft className="h-4 w-4" />
                <span className="hidden sm:inline">Back</span>
              </button>

              <button
                type="button"
                onClick={handleToggleAutoPlay}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-cyan-400 px-4 text-sm font-semibold text-slate-950 hover:bg-cyan-300 transition-colors cursor-pointer"
              >
                {autoPlay ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                <span>{autoPlay ? 'Pause Flight' : progressUi >= 0.98 ? 'Fly Again' : 'Auto Fly'}</span>
              </button>

              <button
                type="button"
                onClick={() => jumpToStage(stageIndex + 1)}
                disabled={stageIndex === JOURNEY_STAGES.length - 1}
                aria-label="Next stage"
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1 rounded-lg border border-slate-700 bg-slate-900/90 px-3 text-sm font-medium text-slate-200 hover:border-cyan-400/60 hover:text-white disabled:opacity-40 cursor-pointer"
              >
                <span className="hidden sm:inline">Next</span>
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>

            <div className="flex items-center gap-2">
              {progressUi >= 0.92 && (
                <>
                  <button
                    type="button"
                    onClick={handleReplay}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900/90 px-3 text-xs font-medium text-slate-200 hover:border-cyan-400/60 cursor-pointer"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Replay
                  </button>
                  <button
                    type="button"
                    onClick={handleExploreSolarSystem}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-cyan-500/50 bg-cyan-950/70 px-3.5 text-xs font-semibold text-cyan-200 hover:bg-cyan-900/80 cursor-pointer"
                  >
                    <Orbit className="h-3.5 w-3.5" />
                    Explore System
                  </button>
                </>
              )}

              {/* Mobile compact quality switcher */}
              <button
                type="button"
                onClick={() => {
                  const next: GraphicsQuality =
                    profile.graphicsQuality === 'low'
                      ? 'medium'
                      : profile.graphicsQuality === 'medium'
                        ? 'high'
                        : 'low';
                  setGraphicsQuality(next);
                }}
                className="sm:hidden inline-flex min-h-[44px] items-center rounded-lg border border-slate-700 bg-slate-900/90 px-3 font-mono text-xs uppercase text-slate-200 cursor-pointer"
              >
                {profile.graphicsQuality === 'medium' ? 'Med' : profile.graphicsQuality}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
