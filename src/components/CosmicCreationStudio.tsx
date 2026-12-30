import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import {
  Wand2,
  Save,
  Camera,
  Plus,
  Trash2,
  RotateCcw,
  AlertCircle,
  FolderKanban,
  Sparkles,
  Upload,
  Layers,
  X,
} from 'lucide-react';
import { useCosmoverse } from '../context/CosmoverseContext';
import { PlanetCutawayModal } from './PlanetCutawayModal';
import {
  createDirectionalAtmosphereMesh,
  createPlanetaryTextureMaps,
  createShadowedRingMesh,
  resizeUploadedTextureToDataUrl,
} from '../utils/planetBuilder';
import {
  CreationType,
  CustomGalaxyConfig,
  CustomPlanetConfig,
  CustomSolarSystemConfig,
  CustomStarConfig,
  CustomUniverseConfig,
  SavedCreation,
} from '../types/cosmoverse';
import {
  attachStudioEnvironment,
  createLoopScheduler,
  createProceduralPlanetTexture,
  createProceduralRingTexture,
  createSpaceRenderer,
  createStarfieldPoints,
  disposeSceneResources,
} from '../utils/threeHelpers';

const DEFAULT_STAR: CustomStarConfig = {
  name: 'Solaria Prime',
  color: '#fbbf24',
  coronaColor: '#f97316',
  temperatureK: 6200,
  size: 1.8,
  brightness: 1.4,
  massSolar: 1.25,
  surfaceTurbulence: 0.55,
  glowIntensity: 1.2,
  stage: 'Main Sequence',
};

const DEFAULT_PLANET: CustomPlanetConfig = {
  name: 'Celestia IV',
  size: 1.6,
  baseColor: '#2563eb',
  secondaryColor: '#06b6d4',
  surfaceStyle: 'ocean',
  atmosphereColor: '#38bdf8',
  atmosphereDensity: 0.65,
  cloudColor: '#e2e8f0',
  cloudCoverage: 0.45,
  hasRings: true,
  ringSize: 2.2,
  ringColor: '#cbd5e1',
  moonCount: 2,
  rotationSpeed: 0.6,
  waterCoverage: 0.62,
  mountainHeight: 0.5,
  craterDensity: 0.15,
  terrainRoughness: 0.48,
};

const DEFAULT_GALAXY: CustomGalaxyConfig = {
  name: 'Valkyrie Spiral',
  classification: 'Spiral',
  starCount: 7500,
  spiralArms: 4,
  radius: 9.5,
  coreColor: '#fef08a',
  outerColor: '#38bdf8',
  nebulaTint: '#a855f7',
  nebulaDistribution: 0.5,
  centralBrightness: 1.15,
  starDensity: 0.65,
};

const DEFAULT_SYSTEM: CustomSolarSystemConfig = {
  name: 'Hyperion System',
  starName: 'Hyperion A',
  starColor: '#fbbf24',
  starSize: 1.9,
  planets: [
    { id: 'sys-p1', name: 'Pyros', color: '#ea580c', size: 0.42, orbitRadius: 5.0, orbitSpeed: 1.15, hasRings: false, ringColor: '#cbd5e1', moonCount: 0 },
    { id: 'sys-p2', name: 'Oceanis', color: '#0ea5e9', size: 0.68, orbitRadius: 8.6, orbitSpeed: 0.75, hasRings: false, ringColor: '#cbd5e1', moonCount: 2 },
    { id: 'sys-p3', name: 'Kronos Minor', color: '#a855f7', size: 1.02, orbitRadius: 13.4, orbitSpeed: 0.42, hasRings: true, ringColor: '#e2e8f0', moonCount: 3 },
  ],
};

const DEFAULT_UNIVERSE: CustomUniverseConfig = {
  name: 'Astraea Cosmos',
  description: 'Personal multi-system cluster combining saved fictional creations.',
  memberCreationIds: [],
  expansionFactor: 1.0,
  backgroundTint: '#060a18',
};

export const CosmicCreationStudio: React.FC = () => {
  const {
    profile,
    selectedTargetId,
    setSelectedTargetId,
    saveCreation,
    setCosmoContext,
    navigateTo,
  } = useCosmoverse();

  const [mode, setMode] = useState<CreationType>('planet');
  const [editingId, setEditingId] = useState<string | null>(null);

  const [starCfg, setStarCfg] = useState<CustomStarConfig>(DEFAULT_STAR);
  const [planetCfg, setPlanetCfg] = useState<CustomPlanetConfig>(DEFAULT_PLANET);
  const [galaxyCfg, setGalaxyCfg] = useState<CustomGalaxyConfig>(DEFAULT_GALAXY);
  const [systemCfg, setSystemCfg] = useState<CustomSolarSystemConfig>(DEFAULT_SYSTEM);
  const [universeCfg, setUniverseCfg] = useState<CustomUniverseConfig>(() => ({
    ...DEFAULT_UNIVERSE,
    memberCreationIds: profile.creations.slice(0, 6).map((c) => c.id),
  }));

  const [aiPrompt, setAiPrompt] = useState('');
  const [aiRefineMode, setAiRefineMode] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiNote, setAiNote] = useState<string | null>(null);
  const [cutawayOpen, setCutawayOpen] = useState(false);
  const [texUploadError, setTexUploadError] = useState<string | null>(null);

  const surfaceFileInputRef = useRef<HTMLInputElement | null>(null);
  const ringFileInputRef = useRef<HTMLInputElement | null>(null);
  const mountRef = useRef<HTMLDivElement | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);

  // Load saved creation if navigated from My Universe
  useEffect(() => {
    if (!selectedTargetId) return;
    const found = profile.creations.find((c) => c.id === selectedTargetId);
    if (found) {
      setMode(found.type);
      setEditingId(found.id);
      if (found.type === 'star') setStarCfg(found.config as CustomStarConfig);
      if (found.type === 'planet') setPlanetCfg(found.config as CustomPlanetConfig);
      if (found.type === 'galaxy') setGalaxyCfg(found.config as CustomGalaxyConfig);
      if (found.type === 'solarSystem') setSystemCfg(found.config as CustomSolarSystemConfig);
      if (found.type === 'universe') setUniverseCfg(found.config as CustomUniverseConfig);
      setSelectedTargetId(null);
    }
  }, [selectedTargetId, profile.creations, setSelectedTargetId]);

  const activeName =
    mode === 'star'
      ? starCfg.name
      : mode === 'planet'
        ? planetCfg.name
        : mode === 'galaxy'
          ? galaxyCfg.name
          : mode === 'solarSystem'
            ? systemCfg.name
            : universeCfg.name;

  useEffect(() => {
    setCosmoContext({
      section: 'Cosmic Creation Studio',
      selectedObject: `${activeName} (Fictional ${mode})`,
      details: 'User-designed 3D fictional astronomical simulation',
    });
  }, [activeName, mode, setCosmoContext]);

  // Real-Time 3D Studio Preview Renderer
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const { renderer, isSoftwareGl, qualitySettings } = createSpaceRenderer(
      container,
      profile.graphicsQuality,
      { preserveDrawingBuffer: true }
    );
    rendererRef.current = renderer;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(mode === 'universe' ? universeCfg.backgroundTint : '#040710');
    sceneRef.current = scene;

    const envTex = attachStudioEnvironment(renderer, scene);

    const camera = new THREE.PerspectiveCamera(
      48,
      (container.clientWidth || 900) / (container.clientHeight || 600),
      0.1,
      500
    );
    camera.position.set(
      0,
      mode === 'solarSystem' || mode === 'galaxy' || mode === 'universe' ? 12 : 3.2,
      mode === 'solarSystem' ? 24 : mode === 'galaxy' || mode === 'universe' ? 20 : 8.2
    );
    cameraRef.current = camera;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.minDistance = 3;
    controls.maxDistance = 65;

    const keyLight = new THREE.DirectionalLight('#fff8eb', 2.4);
    keyLight.position.set(12, 8, 12);
    scene.add(keyLight);
    scene.add(new THREE.HemisphereLight('#60a5fa', '#070b18', 0.55));

    const stars = createStarfieldPoints(Math.round(1400 * qualitySettings.starMultiplier), 200);
    scene.add(stars);

    const subjectGroup = new THREE.Group();
    scene.add(subjectGroup);

    const orbitingNodes: { obj: THREE.Object3D; radius: number; speed: number; angle: number }[] = [];
    const extraDisposableTex: THREE.Texture[] = [];
    let primaryMesh: THREE.Object3D | null = null;
    let cloudLayerMesh: THREE.Mesh | null = null;
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const studioSunPos = keyLight.position.clone();

    if (mode === 'star') {
      const starTex = createProceduralPlanetTexture({
        seed: Math.round(starCfg.temperatureK),
        baseColor: starCfg.color,
        secondaryColor: starCfg.coronaColor,
        style: 'sun',
        size: qualitySettings.textureSize,
        maxAnisotropy: maxAniso,
      });
      const core = new THREE.Mesh(
        new THREE.SphereGeometry(starCfg.size, qualitySettings.sphereSegments, qualitySettings.sphereSegments),
        new THREE.MeshBasicMaterial({ map: starTex })
      );
      const glow = new THREE.Mesh(
        new THREE.SphereGeometry(starCfg.size * (1.15 + starCfg.glowIntensity * 0.18), 32, 32),
        new THREE.ShaderMaterial({
          transparent: true,
          depthWrite: false,
          side: THREE.BackSide,
          blending: THREE.AdditiveBlending,
          uniforms: {
            uColor: { value: new THREE.Color(starCfg.coronaColor) },
            uPower: { value: Math.max(0.4, starCfg.glowIntensity) },
          },
          vertexShader: `
            varying vec3 vN;
            varying vec3 vV;
            void main() {
              vN = normalize(normalMatrix * normal);
              vec4 mv = modelViewMatrix * vec4(position, 1.0);
              vV = -mv.xyz;
              gl_Position = projectionMatrix * mv;
            }
          `,
          fragmentShader: `
            uniform vec3 uColor;
            uniform float uPower;
            varying vec3 vN;
            varying vec3 vV;
            void main() {
              float rim = 1.0 - max(0.0, dot(normalize(vV), vN));
              gl_FragColor = vec4(uColor, pow(rim, 2.1) * uPower);
            }
          `,
        })
      );
      subjectGroup.add(core, glow);
      primaryMesh = core;
    } else if (mode === 'planet') {
      const maps = createPlanetaryTextureMaps({
        seed: 211 + Math.round(planetCfg.mountainHeight * 100 + planetCfg.waterCoverage * 50),
        baseColor: planetCfg.baseColor,
        secondaryColor: planetCfg.secondaryColor,
        style: planetCfg.surfaceStyle,
        waterCoverage: planetCfg.waterCoverage,
        mountainHeight: planetCfg.mountainHeight,
        craterDensity: planetCfg.craterDensity,
        cloudCoverage: planetCfg.cloudCoverage,
        cloudColor: planetCfg.cloudColor,
        width: profile.graphicsQuality === 'low' ? 256 : 384,
        maxAnisotropy: maxAniso,
      });
      extraDisposableTex.push(maps.albedoMap, maps.bumpMap, maps.roughnessMap);
      if (maps.nightMap) extraDisposableTex.push(maps.nightMap);
      if (maps.cloudMap) extraDisposableTex.push(maps.cloudMap);

      const planetMat = new THREE.MeshStandardMaterial({
        map: maps.albedoMap,
        bumpMap: maps.bumpMap,
        bumpScale: 0.045 + planetCfg.mountainHeight * 0.06,
        roughnessMap: maps.roughnessMap,
        roughness: THREE.MathUtils.clamp(0.35 + planetCfg.terrainRoughness * 0.58, 0.25, 0.96),
        metalness: planetCfg.surfaceStyle === 'ice' ? 0.2 : 0.06,
        emissive: planetCfg.surfaceStyle === 'volcanic' ? '#ffffff' : '#000000',
        emissiveMap: planetCfg.surfaceStyle === 'volcanic' && maps.nightMap ? maps.nightMap : null,
        emissiveIntensity: planetCfg.surfaceStyle === 'volcanic' ? 1.1 : 0,
      });

      // Override surface albedo with user-uploaded custom equirectangular map if present
      if (planetCfg.customTextureDataUrl) {
        const loader = new THREE.TextureLoader();
        loader.load(planetCfg.customTextureDataUrl, (loaded) => {
          loaded.colorSpace = THREE.SRGBColorSpace;
          loaded.wrapS = THREE.RepeatWrapping;
          loaded.wrapT = THREE.ClampToEdgeWrapping;
          loaded.anisotropy = maxAniso;
          extraDisposableTex.push(loaded);
          planetMat.map = loaded;
          planetMat.needsUpdate = true;
        });
      }

      const planet = new THREE.Mesh(
        new THREE.SphereGeometry(planetCfg.size, qualitySettings.sphereSegments, qualitySettings.sphereSegments),
        planetMat
      );
      subjectGroup.add(planet);
      primaryMesh = planet;

      // Independent Rotating 3D Cloud Shell
      if (maps.cloudMap && planetCfg.cloudCoverage > 0.06) {
        cloudLayerMesh = new THREE.Mesh(
          new THREE.SphereGeometry(
            planetCfg.size * 1.024,
            qualitySettings.sphereSegments,
            qualitySettings.sphereSegments
          ),
          new THREE.MeshStandardMaterial({
            map: maps.cloudMap,
            transparent: true,
            opacity: Math.min(0.88, 0.35 + planetCfg.cloudCoverage * 0.6),
            depthWrite: false,
            roughness: 0.92,
          })
        );
        subjectGroup.add(cloudLayerMesh);
      }

      // Sun-Directional Rayleigh Fresnel Atmosphere Shell
      if (planetCfg.atmosphereDensity > 0.04) {
        const atmos = createDirectionalAtmosphereMesh(
          planetCfg.size * 1.09,
          planetCfg.atmosphereColor,
          studioSunPos,
          planetCfg.atmosphereDensity * 1.15,
          36
        );
        subjectGroup.add(atmos);
      }

      // Planetary Rings with REAL Analytic Planet Shadow Shader!
      if (planetCfg.hasRings) {
        const inner = planetCfg.size * 1.32;
        const outer = planetCfg.size * Math.max(1.6, planetCfg.ringSize);
        const rTex = createProceduralRingTexture(planetCfg.ringColor, 88);
        extraDisposableTex.push(rTex);
        const ring = createShadowedRingMesh({
          innerRadius: inner,
          outerRadius: outer,
          ringTexture: rTex,
          planetRadius: planetCfg.size,
          sunWorldPos: studioSunPos,
        });
        ring.rotation.x = Math.PI / 2 - 0.25;
        subjectGroup.add(ring);

        if (planetCfg.customRingTextureDataUrl) {
          const loader = new THREE.TextureLoader();
          loader.load(planetCfg.customRingTextureDataUrl, (loaded) => {
            loaded.colorSpace = THREE.SRGBColorSpace;
            extraDisposableTex.push(loaded);
            if (ring.material instanceof THREE.ShaderMaterial) {
              ring.material.uniforms.uRingTex.value = loaded;
            }
          });
        }
      }

      // Realistic Textured Moons
      if (planetCfg.moonCount > 0) {
        const moonMaps = createPlanetaryTextureMaps({
          seed: 707,
          style: 'rocky',
          baseColor: '#9ca3af',
          secondaryColor: '#64748b',
          craterDensity: 0.72,
          width: 256,
          maxAnisotropy: maxAniso,
        });
        extraDisposableTex.push(moonMaps.albedoMap, moonMaps.bumpMap, moonMaps.roughnessMap);

        for (let m = 0; m < planetCfg.moonCount; m++) {
          const moon = new THREE.Mesh(
            new THREE.SphereGeometry(0.16 + (m % 2) * 0.08, 18, 18),
            new THREE.MeshStandardMaterial({
              map: moonMaps.albedoMap,
              bumpMap: moonMaps.bumpMap,
              bumpScale: 0.04,
              roughness: 0.88,
            })
          );
          const orbitR =
            planetCfg.size * (planetCfg.hasRings ? Math.max(2.1, planetCfg.ringSize + 0.35) : 1.75) +
            m * 0.72;
          const angle = (m / Math.max(1, planetCfg.moonCount)) * Math.PI * 2;
          moon.position.set(Math.cos(angle) * orbitR, (m - 1) * 0.25, Math.sin(angle) * orbitR);
          subjectGroup.add(moon);
          orbitingNodes.push({ obj: moon, radius: orbitR, speed: 0.75 / (1 + m * 0.25), angle });
        }
      }
    } else if (mode === 'galaxy') {
      const count = Math.round(galaxyCfg.starCount * qualitySettings.starMultiplier);
      const pos = new Float32Array(count * 3);
      const col = new Float32Array(count * 3);
      const cCore = new THREE.Color(galaxyCfg.coreColor);
      const cOuter = new THREE.Color(galaxyCfg.outerColor);
      const cNeb = new THREE.Color(galaxyCfg.nebulaTint);
      const tmp = new THREE.Color();

      for (let i = 0; i < count; i++) {
        const t = Math.pow(Math.random(), 1.35 - galaxyCfg.starDensity * 0.35);
        const r = t * galaxyCfg.radius;
        let x = 0;
        let y = 0;
        let z = 0;

        if (galaxyCfg.classification === 'Elliptical') {
          const theta = Math.random() * Math.PI * 2;
          const phi = Math.acos(2 * Math.random() - 1);
          x = r * Math.sin(phi) * Math.cos(theta);
          y = r * Math.cos(phi) * 0.65;
          z = r * Math.sin(phi) * Math.sin(theta);
        } else if (galaxyCfg.classification === 'Ring') {
          const ringR = galaxyCfg.radius * (0.65 + (Math.random() - 0.5) * 0.28);
          const a = Math.random() * Math.PI * 2;
          x = Math.cos(a) * ringR;
          y = (Math.random() - 0.5) * 0.6;
          z = Math.sin(a) * ringR;
        } else if (galaxyCfg.classification === 'Irregular') {
          x = (Math.random() - 0.5) * galaxyCfg.radius * 1.6;
          y = (Math.random() - 0.5) * 2.8;
          z = (Math.random() - 0.5) * galaxyCfg.radius * 1.6;
        } else {
          const arm = i % galaxyCfg.spiralArms;
          const armA = (arm / galaxyCfg.spiralArms) * Math.PI * 2;
          const spin = r * 0.65;
          const jitter = (1 - galaxyCfg.starDensity * 0.45) * (0.4 + r * 0.25);
          if (galaxyCfg.classification === 'Barred Spiral' && r < galaxyCfg.radius * 0.28) {
            x = (Math.random() - 0.5) * galaxyCfg.radius * 0.55;
            y = (Math.random() - 0.5) * 0.7;
            z = (Math.random() - 0.5) * 1.3;
          } else {
            x = Math.cos(armA + spin) * r + (Math.random() - 0.5) * jitter;
            y = (Math.random() - 0.5) * (0.3 + (1 - t) * 0.9);
            z = Math.sin(armA + spin) * r + (Math.random() - 0.5) * jitter;
          }
        }
        pos[i * 3] = x;
        pos[i * 3 + 1] = y;
        pos[i * 3 + 2] = z;

        if (Math.random() < galaxyCfg.nebulaDistribution * 0.3 && t > 0.2) {
          tmp.copy(cNeb);
        } else {
          tmp.copy(cCore).lerp(cOuter, t);
        }
        col[i * 3] = tmp.r;
        col[i * 3 + 1] = tmp.g;
        col[i * 3 + 2] = tmp.b;
      }

      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
      const pts = new THREE.Points(
        geo,
        new THREE.PointsMaterial({
          size: 0.18,
          vertexColors: true,
          transparent: true,
          opacity: 0.92,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      const bulge = new THREE.Mesh(
        new THREE.SphereGeometry(1.1 * galaxyCfg.centralBrightness, 20, 20),
        new THREE.MeshBasicMaterial({
          color: galaxyCfg.coreColor,
          transparent: true,
          opacity: Math.min(0.85, 0.35 * galaxyCfg.centralBrightness),
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      subjectGroup.add(pts, bulge);
      subjectGroup.rotation.x = 0.4;
      primaryMesh = subjectGroup;
    } else if (mode === 'solarSystem') {
      const star = new THREE.Mesh(
        new THREE.SphereGeometry(systemCfg.starSize, 28, 28),
        new THREE.MeshBasicMaterial({ color: systemCfg.starColor })
      );
      const starGlow = new THREE.Mesh(
        new THREE.SphereGeometry(systemCfg.starSize * 1.25, 24, 24),
        new THREE.MeshBasicMaterial({
          color: systemCfg.starColor,
          transparent: true,
          opacity: 0.28,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      const ptLight = new THREE.PointLight(systemCfg.starColor, 180, 120, 1.5);
      subjectGroup.add(star, starGlow, ptLight);

      systemCfg.planets.forEach((p, idx) => {
        const pts: THREE.Vector3[] = [];
        for (let s = 0; s <= 72; s++) {
          const a = (s / 72) * Math.PI * 2;
          pts.push(new THREE.Vector3(Math.cos(a) * p.orbitRadius, 0, Math.sin(a) * p.orbitRadius));
        }
        subjectGroup.add(
          new THREE.Line(
            new THREE.BufferGeometry().setFromPoints(pts),
            new THREE.LineBasicMaterial({ color: '#334155', transparent: true, opacity: 0.6 })
          )
        );

        const pGroup = new THREE.Group();
        const mesh = new THREE.Mesh(
          new THREE.SphereGeometry(p.size, 22, 22),
          new THREE.MeshStandardMaterial({ color: p.color, roughness: 0.6 })
        );
        pGroup.add(mesh);

        if (p.hasRings) {
          const r = new THREE.Mesh(
            new THREE.RingGeometry(p.size * 1.35, p.size * 2.2, 42),
            new THREE.MeshBasicMaterial({ color: p.ringColor, transparent: true, opacity: 0.7, side: THREE.DoubleSide })
          );
          r.rotation.x = Math.PI / 2 - 0.25;
          pGroup.add(r);
        }

        for (let m = 0; m < p.moonCount; m++) {
          const mn = new THREE.Mesh(
            new THREE.SphereGeometry(Math.max(0.08, p.size * 0.16), 10, 10),
            new THREE.MeshStandardMaterial({ color: '#e2e8f0' })
          );
          const ma = (m / Math.max(1, p.moonCount)) * Math.PI * 2;
          const mr = p.size * (p.hasRings ? 2.45 : 1.7) + m * 0.25;
          mn.position.set(Math.cos(ma) * mr, 0, Math.sin(ma) * mr);
          pGroup.add(mn);
        }

        const startA = idx * 1.4;
        pGroup.position.set(Math.cos(startA) * p.orbitRadius, 0, Math.sin(startA) * p.orbitRadius);
        subjectGroup.add(pGroup);
        orbitingNodes.push({ obj: pGroup, radius: p.orbitRadius, speed: p.orbitSpeed * 0.5, angle: startA });
      });
    } else {
      // Personal Universe Cluster combining selected saved creations
      const members = profile.creations.filter((c) => universeCfg.memberCreationIds.includes(c.id));
      const list = members.length > 0 ? members : profile.creations.slice(0, 6);
      const ptsForWeb: THREE.Vector3[] = [];

      list.forEach((item, idx) => {
        const angle = (idx / Math.max(1, list.length)) * Math.PI * 2;
        const rad = (5 + (idx % 3) * 3.2) * universeCfg.expansionFactor;
        const pos = new THREE.Vector3(
          Math.cos(angle) * rad,
          ((idx % 3) - 1) * 2.8,
          Math.sin(angle) * rad
        );
        ptsForWeb.push(pos);

        const color =
          item.type === 'star'
            ? (item.config as CustomStarConfig).color
            : item.type === 'planet'
              ? (item.config as CustomPlanetConfig).baseColor
              : item.type === 'galaxy'
                ? (item.config as CustomGalaxyConfig).outerColor
                : '#38bdf8';

        const nodeMesh = new THREE.Mesh(
          new THREE.SphereGeometry(item.type === 'galaxy' ? 1.35 : 0.9, 20, 20),
          new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.45, roughness: 0.35 })
        );
        nodeMesh.position.copy(pos);
        const haloRing = new THREE.Mesh(
          new THREE.TorusGeometry(item.type === 'galaxy' ? 2.1 : 1.35, 0.04, 8, 36),
          new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.55 })
        );
        haloRing.position.copy(pos);
        haloRing.rotation.x = Math.PI / 2 + idx * 0.3;
        subjectGroup.add(nodeMesh, haloRing);
      });

      if (ptsForWeb.length > 1) {
        const webSegs: THREE.Vector3[] = [];
        for (let i = 0; i < ptsForWeb.length; i++) {
          webSegs.push(ptsForWeb[i], ptsForWeb[(i + 1) % ptsForWeb.length]);
        }
        subjectGroup.add(
          new THREE.LineSegments(
            new THREE.BufferGeometry().setFromPoints(webSegs),
            new THREE.LineBasicMaterial({ color: '#38bdf8', transparent: true, opacity: 0.25 })
          )
        );
      }
      primaryMesh = subjectGroup;
    }

    const onResize = () => {
      if (!container) return;
      camera.aspect = (container.clientWidth || 800) / (container.clientHeight || 540);
      camera.updateProjectionMatrix();
      renderer.setSize(container.clientWidth || 800, container.clientHeight || 540);
    };
    window.addEventListener('resize', onResize);

    const scheduler = createLoopScheduler(renderer, isSoftwareGl, (delta) => {
      if (mode === 'planet' && primaryMesh) {
        primaryMesh.rotation.y += delta * planetCfg.rotationSpeed * 0.65;
        if (cloudLayerMesh) {
          cloudLayerMesh.rotation.y += delta * (planetCfg.rotationSpeed * 0.65 + 0.08);
        }
      } else if (primaryMesh) {
        primaryMesh.rotation.y += delta * 0.16;
      }

      for (const n of orbitingNodes) {
        n.angle += delta * n.speed;
        n.obj.position.x = Math.cos(n.angle) * n.radius;
        n.obj.position.z = Math.sin(n.angle) * n.radius;
        n.obj.rotation.y += delta * 0.5;
      }

      controls.update();
      renderer.render(scene, camera);
    });
    scheduler.start();

    return () => {
      scheduler.stop();
      window.removeEventListener('resize', onResize);
      controls.dispose();
      extraDisposableTex.forEach((t) => t.dispose());
      envTex.dispose();
      disposeSceneResources(scene);
      renderer.dispose();
      rendererRef.current = null;
      sceneRef.current = null;
      cameraRef.current = null;
    };
  }, [mode, starCfg, planetCfg, galaxyCfg, systemCfg, universeCfg, profile.graphicsQuality, profile.creations]);

  const handleSave = () => {
    const now = new Date().toISOString();
    const config =
      mode === 'star'
        ? starCfg
        : mode === 'planet'
          ? planetCfg
          : mode === 'galaxy'
            ? galaxyCfg
            : mode === 'solarSystem'
              ? systemCfg
              : universeCfg;

    const item: SavedCreation = {
      id: editingId || `creation-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      type: mode,
      name: activeName.trim() || `Unnamed ${mode}`,
      createdAt: now,
      updatedAt: now,
      config,
    };
    saveCreation(item);
    setEditingId(item.id);
  };

  const handleScreenshot = () => {
    if (!rendererRef.current || !sceneRef.current || !cameraRef.current) return;
    // Render synchronously right before export per Three.js skill
    rendererRef.current.render(sceneRef.current, cameraRef.current);
    const dataUrl = rendererRef.current.domElement.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `cosmoverse-${activeName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.png`;
    a.click();
  };

  const handleAiGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!aiPrompt.trim() || aiLoading || mode === 'universe') return;

    setAiLoading(true);
    setAiError(null);
    setAiNote(null);

    const currentConfig = aiRefineMode
      ? mode === 'star'
        ? starCfg
        : mode === 'planet'
          ? planetCfg
          : mode === 'galaxy'
            ? galaxyCfg
            : systemCfg
      : undefined;

    try {
      const res = await fetch('/api/studio/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode,
          prompt: aiPrompt.trim(),
          currentConfig,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAiError(data.error || 'Unable to generate creation parameters.');
        return;
      }

      if (mode === 'star') setStarCfg(data.config);
      if (mode === 'planet') setPlanetCfg(data.config);
      if (mode === 'galaxy') setGalaxyCfg(data.config);
      if (mode === 'solarSystem') setSystemCfg(data.config);

      setAiNote(data.config.scientificNotes || 'Parameters synthesized and rendered live in 3D.');
      setAiRefineMode(true);
      setAiPrompt('');
    } catch {
      setAiError('Network error reaching AI Studio backend.');
    } finally {
      setAiLoading(false);
    }
  };

  const addSystemPlanet = () => {
    if (systemCfg.planets.length >= 8) return;
    const nextIdx = systemCfg.planets.length + 1;
    const maxOrbit = systemCfg.planets.reduce((m, p) => Math.max(m, p.orbitRadius), 3.5);
    setSystemCfg((prev) => ({
      ...prev,
      planets: [
        ...prev.planets,
        {
          id: `sys-p-${Date.now()}`,
          name: `World ${nextIdx}`,
          color: ['#38bdf8', '#f59e0b', '#a855f7', '#10b981', '#f43f5e'][nextIdx % 5],
          size: 0.55,
          orbitRadius: Math.min(22, Number((maxOrbit + 2.8).toFixed(1))),
          orbitSpeed: Number(Math.max(0.18, 1.1 - nextIdx * 0.12).toFixed(2)),
          hasRings: false,
          ringColor: '#cbd5e1',
          moonCount: 1,
        },
      ],
    }));
  };

  return (
    <div className="flex min-h-[calc(100vh-3.5rem)] flex-col lg:flex-row bg-[#050811]">
      {/* Left Parameter & AI Synthesis Console */}
      <aside className="flex w-full lg:w-[390px] xl:w-[420px] shrink-0 flex-col border-b lg:border-b-0 lg:border-r border-slate-800 bg-[#080e1d]">
        {/* Mode Switcher */}
        <div className="border-b border-slate-800 px-4 py-3.5">
          <div className="flex items-center justify-between">
            <h1 className="font-display text-lg font-bold text-white">Cosmic Creation Studio</h1>
            <button
              type="button"
              onClick={() => navigateTo('my-universe')}
              className="inline-flex items-center gap-1 text-xs text-cyan-400 hover:text-cyan-300 cursor-pointer"
            >
              <FolderKanban className="h-3.5 w-3.5" />
              Library ({profile.creations.length})
            </button>
          </div>
          <p className="mt-0.5 font-mono text-[10px] text-amber-400 uppercase tracking-wider">
            Fictional 3D Simulation · User Creation Sandbox
          </p>

          <div className="mt-3 grid grid-cols-5 gap-1 rounded-md border border-slate-800 bg-[#050811] p-1 text-[11px]">
            {(
              [
                { id: 'star', label: 'Star' },
                { id: 'planet', label: 'Planet' },
                { id: 'galaxy', label: 'Galaxy' },
                { id: 'solarSystem', label: 'System' },
                { id: 'universe', label: 'Universe' },
              ] as { id: CreationType; label: string }[]
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  setMode(t.id);
                  setEditingId(null);
                  setAiRefineMode(false);
                  setAiError(null);
                  setAiNote(null);
                }}
                className={`rounded py-1.5 font-medium transition-colors cursor-pointer ${
                  mode === t.id ? 'bg-cyan-400 text-slate-950 font-semibold' : 'text-slate-400 hover:text-white'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {/* Gemini AI Natural Language Creator & Refiner */}
        {mode !== 'universe' && (
          <form onSubmit={handleAiGenerate} className="border-b border-slate-800 bg-[#0a1226] px-4 py-3.5">
            <div className="flex items-center justify-between text-xs">
              <span className="inline-flex items-center gap-1.5 font-semibold text-cyan-300">
                <Sparkles className="h-3.5 w-3.5" />
                AI Studio Synthesis
              </span>
              <label className="inline-flex items-center gap-1.5 text-[11px] text-slate-400 cursor-pointer">
                <input
                  type="checkbox"
                  checked={aiRefineMode}
                  onChange={(e) => setAiRefineMode(e.target.checked)}
                  className="accent-cyan-400"
                />
                Refine current
              </label>
            </div>
            <div className="mt-2 flex gap-2">
              <input
                type="text"
                value={aiPrompt}
                onChange={(e) => setAiPrompt(e.target.value)}
                placeholder={
                  aiRefineMode
                    ? 'e.g. Make it darker, enlarge rings, add more clouds...'
                    : mode === 'planet'
                      ? 'e.g. Massive blue ocean planet with purple clouds, 2 moons, silver rings...'
                      : `Describe your fictional ${mode}...`
                }
                className="flex-1 rounded-md border border-slate-700 bg-[#060b17] px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none"
              />
              <button
                type="submit"
                disabled={aiLoading || !aiPrompt.trim()}
                className="inline-flex items-center gap-1 rounded-md bg-cyan-400 px-3 py-2 text-xs font-semibold text-slate-950 hover:bg-cyan-300 disabled:opacity-40 cursor-pointer shrink-0"
              >
                <Wand2 className="h-3.5 w-3.5" />
                {aiLoading ? 'Building...' : 'Generate'}
              </button>
            </div>
            {aiError && (
              <div className="mt-2 flex items-start gap-1.5 text-[11px] text-rose-300">
                <AlertCircle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                <span>{aiError}</span>
              </div>
            )}
            {aiNote && <p className="mt-2 text-[11px] leading-relaxed text-slate-300">{aiNote}</p>}
          </form>
        )}

        {/* Scrollable Parameter Controls */}
        <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4 text-xs lg:max-h-[calc(100vh-19rem)]">
          {/* STAR CONTROLS */}
          {mode === 'star' && (
            <>
              <div>
                <label className="block text-slate-400 mb-1">Star Name</label>
                <input
                  type="text"
                  value={starCfg.name}
                  onChange={(e) => setStarCfg({ ...starCfg, name: e.target.value })}
                  className="w-full rounded-md border border-slate-700 bg-[#050811] px-3 py-2 text-white"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 mb-1">Photosphere Color</label>
                  <input
                    type="color"
                    value={starCfg.color}
                    onChange={(e) => setStarCfg({ ...starCfg, color: e.target.value })}
                    className="h-9 w-full rounded border border-slate-700 bg-transparent cursor-pointer"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Corona Glow Color</label>
                  <input
                    type="color"
                    value={starCfg.coronaColor}
                    onChange={(e) => setStarCfg({ ...starCfg, coronaColor: e.target.value })}
                    className="h-9 w-full rounded border border-slate-700 bg-transparent cursor-pointer"
                  />
                </div>
              </div>
              <div>
                <label className="block text-slate-400 mb-1">Stellar Stage</label>
                <select
                  value={starCfg.stage}
                  onChange={(e) => setStarCfg({ ...starCfg, stage: e.target.value as CustomStarConfig['stage'] })}
                  className="w-full rounded-md border border-slate-700 bg-[#050811] px-3 py-2 text-white"
                >
                  {['Protostar', 'Main Sequence', 'Red Giant', 'Blue Supergiant', 'White Dwarf'].map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
              {[
                { label: 'Temperature', key: 'temperatureK', min: 2500, max: 35000, step: 250, unit: 'K' },
                { label: 'Radius Scale', key: 'size', min: 0.7, max: 3.0, step: 0.1, unit: 'R' },
                { label: 'Mass', key: 'massSolar', min: 0.1, max: 40, step: 0.1, unit: 'M☉' },
                { label: 'Brightness', key: 'brightness', min: 0.5, max: 2.5, step: 0.1, unit: 'L' },
                { label: 'Glow Intensity', key: 'glowIntensity', min: 0.2, max: 2.0, step: 0.1, unit: '' },
              ].map((s) => (
                <div key={s.key}>
                  <div className="flex justify-between mb-1">
                    <span className="text-slate-400">{s.label}</span>
                    <span className="font-mono text-cyan-300">
                      {starCfg[s.key as keyof CustomStarConfig]} {s.unit}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={s.min}
                    max={s.max}
                    step={s.step}
                    value={Number(starCfg[s.key as keyof CustomStarConfig])}
                    onChange={(e) => setStarCfg({ ...starCfg, [s.key]: Number(e.target.value) })}
                    className="w-full accent-cyan-400"
                  />
                </div>
              ))}
            </>
          )}

          {/* PLANET CONTROLS */}
          {mode === 'planet' && (
            <>
              <div>
                <label className="block text-slate-400 mb-1">Planet Name</label>
                <input
                  type="text"
                  value={planetCfg.name}
                  onChange={(e) => setPlanetCfg({ ...planetCfg, name: e.target.value })}
                  className="w-full rounded-md border border-slate-700 bg-[#050811] px-3 py-2 text-white"
                />
              </div>
              <div>
                <label className="block text-slate-400 mb-1">Surface Biome / Texture</label>
                <select
                  value={planetCfg.surfaceStyle}
                  onChange={(e) =>
                    setPlanetCfg({ ...planetCfg, surfaceStyle: e.target.value as CustomPlanetConfig['surfaceStyle'] })
                  }
                  className="w-full rounded-md border border-slate-700 bg-[#050811] px-3 py-2 text-white capitalize"
                >
                  {['rocky', 'ocean', 'desert', 'volcanic', 'ice', 'gas', 'lush'].map((st) => (
                    <option key={st} value={st}>{st}</option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 mb-1">Base Color</label>
                  <input type="color" value={planetCfg.baseColor} onChange={(e) => setPlanetCfg({ ...planetCfg, baseColor: e.target.value })} className="h-8 w-full rounded border border-slate-700 bg-transparent cursor-pointer" />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Terrain Accent</label>
                  <input type="color" value={planetCfg.secondaryColor} onChange={(e) => setPlanetCfg({ ...planetCfg, secondaryColor: e.target.value })} className="h-8 w-full rounded border border-slate-700 bg-transparent cursor-pointer" />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Atmosphere</label>
                  <input type="color" value={planetCfg.atmosphereColor} onChange={(e) => setPlanetCfg({ ...planetCfg, atmosphereColor: e.target.value })} className="h-8 w-full rounded border border-slate-700 bg-transparent cursor-pointer" />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Cloud Tint</label>
                  <input type="color" value={planetCfg.cloudColor} onChange={(e) => setPlanetCfg({ ...planetCfg, cloudColor: e.target.value })} className="h-8 w-full rounded border border-slate-700 bg-transparent cursor-pointer" />
                </div>
              </div>

              {[
                { label: 'Planet Size', key: 'size', min: 0.6, max: 2.8, step: 0.1 },
                { label: 'Atmosphere Density', key: 'atmosphereDensity', min: 0, max: 1, step: 0.05 },
                { label: 'Cloud Coverage', key: 'cloudCoverage', min: 0, max: 1, step: 0.05 },
                { label: 'Water Coverage', key: 'waterCoverage', min: 0, max: 1, step: 0.05 },
                { label: 'Mountains / Elevation', key: 'mountainHeight', min: 0, max: 1, step: 0.05 },
                { label: 'Crater Density', key: 'craterDensity', min: 0, max: 1, step: 0.05 },
                { label: 'Rotation Speed', key: 'rotationSpeed', min: 0.1, max: 2.4, step: 0.1 },
                { label: 'Orbiting Moons', key: 'moonCount', min: 0, max: 6, step: 1 },
              ].map((s) => (
                <div key={s.key}>
                  <div className="flex justify-between mb-1">
                    <span className="text-slate-400">{s.label}</span>
                    <span className="font-mono text-cyan-300">{planetCfg[s.key as keyof CustomPlanetConfig]}</span>
                  </div>
                  <input
                    type="range"
                    min={s.min}
                    max={s.max}
                    step={s.step}
                    value={Number(planetCfg[s.key as keyof CustomPlanetConfig])}
                    onChange={(e) => setPlanetCfg({ ...planetCfg, [s.key]: Number(e.target.value) })}
                    className="w-full accent-cyan-400"
                  />
                </div>
              ))}

              <div className="rounded-md border border-slate-800 bg-[#050811] p-3 space-y-2.5">
                <label className="flex items-center justify-between cursor-pointer">
                  <span className="font-medium text-slate-200">Planetary Ring System</span>
                  <input
                    type="checkbox"
                    checked={planetCfg.hasRings}
                    onChange={(e) => setPlanetCfg({ ...planetCfg, hasRings: e.target.checked })}
                    className="accent-cyan-400"
                  />
                </label>
                {planetCfg.hasRings && (
                  <div className="grid grid-cols-2 gap-3 pt-1">
                    <div>
                      <span className="block text-slate-400 mb-1">Ring Width ({planetCfg.ringSize}×)</span>
                      <input
                        type="range"
                        min={1.4}
                        max={3.1}
                        step={0.1}
                        value={planetCfg.ringSize}
                        onChange={(e) => setPlanetCfg({ ...planetCfg, ringSize: Number(e.target.value) })}
                        className="w-full accent-cyan-400"
                      />
                    </div>
                    <div>
                      <span className="block text-slate-400 mb-1">Ring Color</span>
                      <input
                        type="color"
                        value={planetCfg.ringColor}
                        onChange={(e) => setPlanetCfg({ ...planetCfg, ringColor: e.target.value })}
                        className="h-7 w-full rounded border border-slate-700 bg-transparent cursor-pointer"
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Custom Image / Texture Map Uploader */}
              <div className="rounded-md border border-slate-800 bg-[#050811] p-3 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="font-medium text-slate-200">Custom Surface Texture (2:1 Map)</span>
                  {planetCfg.customTextureDataUrl && (
                    <button
                      type="button"
                      onClick={() => setPlanetCfg({ ...planetCfg, customTextureDataUrl: undefined })}
                      className="inline-flex items-center gap-1 text-[10px] text-rose-300 hover:text-rose-200 cursor-pointer"
                    >
                      <X className="h-3 w-3" /> Clear
                    </button>
                  )}
                </div>
                <p className="text-[11px] leading-relaxed text-slate-400">
                  Upload any equirectangular JPG/PNG/WebP planet map — auto-resized for smooth 3D playback &amp; offline saving.
                </p>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => surfaceFileInputRef.current?.click()}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-md border border-cyan-500/40 bg-cyan-950/30 px-3 py-1.5 text-[11px] font-medium text-cyan-200 hover:bg-cyan-950/60 cursor-pointer"
                  >
                    <Upload className="h-3.5 w-3.5" />
                    {planetCfg.customTextureDataUrl ? 'Replace Surface Map' : 'Upload Surface Map'}
                  </button>
                  {planetCfg.hasRings && (
                    <button
                      type="button"
                      onClick={() => ringFileInputRef.current?.click()}
                      className="inline-flex items-center justify-center gap-1.5 rounded-md border border-slate-700 bg-slate-900 px-3 py-1.5 text-[11px] font-medium text-slate-200 hover:border-cyan-400/50 cursor-pointer"
                    >
                      <Upload className="h-3.5 w-3.5" />
                      {planetCfg.customRingTextureDataUrl ? 'Replace Ring Map' : 'Ring Map'}
                    </button>
                  )}
                </div>
                {planetCfg.hasRings && planetCfg.customRingTextureDataUrl && (
                  <button
                    type="button"
                    onClick={() => setPlanetCfg({ ...planetCfg, customRingTextureDataUrl: undefined })}
                    className="text-[10px] text-rose-300 hover:text-rose-200 cursor-pointer"
                  >
                    Clear custom ring texture
                  </button>
                )}
                <input
                  ref={surfaceFileInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="hidden"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    e.target.value = '';
                    if (!file) return;
                    setTexUploadError(null);
                    try {
                      const dataUrl = await resizeUploadedTextureToDataUrl(file, 1024, 512);
                      setPlanetCfg((prev) => ({ ...prev, customTextureDataUrl: dataUrl }));
                    } catch (err) {
                      setTexUploadError(err instanceof Error ? err.message : 'Failed to load image.');
                    }
                  }}
                />
                <input
                  ref={ringFileInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="hidden"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    e.target.value = '';
                    if (!file) return;
                    setTexUploadError(null);
                    try {
                      const dataUrl = await resizeUploadedTextureToDataUrl(file, 512, 64);
                      setPlanetCfg((prev) => ({ ...prev, customRingTextureDataUrl: dataUrl }));
                    } catch (err) {
                      setTexUploadError(err instanceof Error ? err.message : 'Failed to load ring image.');
                    }
                  }}
                />
                {texUploadError && <p className="text-[11px] text-rose-300">{texUploadError}</p>}
              </div>
            </>
          )}

          {/* GALAXY CONTROLS */}
          {mode === 'galaxy' && (
            <>
              <div>
                <label className="block text-slate-400 mb-1">Galaxy Name</label>
                <input
                  type="text"
                  value={galaxyCfg.name}
                  onChange={(e) => setGalaxyCfg({ ...galaxyCfg, name: e.target.value })}
                  className="w-full rounded-md border border-slate-700 bg-[#050811] px-3 py-2 text-white"
                />
              </div>
              <div>
                <label className="block text-slate-400 mb-1">Classification</label>
                <select
                  value={galaxyCfg.classification}
                  onChange={(e) =>
                    setGalaxyCfg({ ...galaxyCfg, classification: e.target.value as CustomGalaxyConfig['classification'] })
                  }
                  className="w-full rounded-md border border-slate-700 bg-[#050811] px-3 py-2 text-white"
                >
                  {['Spiral', 'Barred Spiral', 'Elliptical', 'Irregular', 'Ring'].map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-slate-400 mb-1">Core</label>
                  <input type="color" value={galaxyCfg.coreColor} onChange={(e) => setGalaxyCfg({ ...galaxyCfg, coreColor: e.target.value })} className="h-8 w-full rounded border border-slate-700 bg-transparent cursor-pointer" />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Arms</label>
                  <input type="color" value={galaxyCfg.outerColor} onChange={(e) => setGalaxyCfg({ ...galaxyCfg, outerColor: e.target.value })} className="h-8 w-full rounded border border-slate-700 bg-transparent cursor-pointer" />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Nebula</label>
                  <input type="color" value={galaxyCfg.nebulaTint} onChange={(e) => setGalaxyCfg({ ...galaxyCfg, nebulaTint: e.target.value })} className="h-8 w-full rounded border border-slate-700 bg-transparent cursor-pointer" />
                </div>
              </div>
              {[
                { label: 'Simulated Star Count', key: 'starCount', min: 2000, max: 14000, step: 500 },
                { label: 'Spiral Arms', key: 'spiralArms', min: 2, max: 8, step: 1 },
                { label: 'Radius Span', key: 'radius', min: 5, max: 14, step: 0.5 },
                { label: 'Nebula Distribution', key: 'nebulaDistribution', min: 0, max: 1, step: 0.05 },
                { label: 'Central Brightness', key: 'centralBrightness', min: 0.4, max: 2, step: 0.1 },
                { label: 'Star Density', key: 'starDensity', min: 0.2, max: 1, step: 0.05 },
              ].map((s) => (
                <div key={s.key}>
                  <div className="flex justify-between mb-1">
                    <span className="text-slate-400">{s.label}</span>
                    <span className="font-mono text-cyan-300">{galaxyCfg[s.key as keyof CustomGalaxyConfig]}</span>
                  </div>
                  <input
                    type="range"
                    min={s.min}
                    max={s.max}
                    step={s.step}
                    value={Number(galaxyCfg[s.key as keyof CustomGalaxyConfig])}
                    onChange={(e) => setGalaxyCfg({ ...galaxyCfg, [s.key]: Number(e.target.value) })}
                    className="w-full accent-cyan-400"
                  />
                </div>
              ))}
            </>
          )}

          {/* SOLAR SYSTEM CONTROLS */}
          {mode === 'solarSystem' && (
            <>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-slate-400 mb-1">System Name</label>
                  <input
                    type="text"
                    value={systemCfg.name}
                    onChange={(e) => setSystemCfg({ ...systemCfg, name: e.target.value })}
                    className="w-full rounded-md border border-slate-700 bg-[#050811] px-2.5 py-1.5 text-white"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Central Star Color</label>
                  <input
                    type="color"
                    value={systemCfg.starColor}
                    onChange={(e) => setSystemCfg({ ...systemCfg, starColor: e.target.value })}
                    className="h-8 w-full rounded border border-slate-700 bg-transparent cursor-pointer"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-slate-800">
                <span className="font-semibold text-slate-200">Planets ({systemCfg.planets.length}/8)</span>
                <button
                  type="button"
                  onClick={addSystemPlanet}
                  disabled={systemCfg.planets.length >= 8}
                  className="inline-flex items-center gap-1 rounded bg-slate-800 px-2.5 py-1 text-cyan-300 hover:bg-slate-700 disabled:opacity-40 cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add Planet
                </button>
              </div>

              <div className="space-y-3">
                {systemCfg.planets.map((p, idx) => (
                  <div key={p.id} className="rounded-md border border-slate-800 bg-[#050811] p-3 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <input
                        type="text"
                        value={p.name}
                        onChange={(e) => {
                          const next = [...systemCfg.planets];
                          next[idx] = { ...p, name: e.target.value };
                          setSystemCfg({ ...systemCfg, planets: next });
                        }}
                        className="w-32 rounded border border-slate-700 bg-[#091020] px-2 py-1 text-white"
                      />
                      <div className="flex items-center gap-2">
                        <input
                          type="color"
                          value={p.color}
                          onChange={(e) => {
                            const next = [...systemCfg.planets];
                            next[idx] = { ...p, color: e.target.value };
                            setSystemCfg({ ...systemCfg, planets: next });
                          }}
                          className="h-6 w-8 rounded border border-slate-700 bg-transparent cursor-pointer"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setSystemCfg({
                              ...systemCfg,
                              planets: systemCfg.planets.filter((item) => item.id !== p.id),
                            })
                          }
                          aria-label={`Remove ${p.name}`}
                          className="text-slate-500 hover:text-rose-400 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                    <div className="grid grid-cols-3 gap-2 text-[10px] text-slate-400">
                      <label>
                        Orbit ({p.orbitRadius})
                        <input
                          type="range"
                          min={3.8}
                          max={22}
                          step={0.4}
                          value={p.orbitRadius}
                          onChange={(e) => {
                            const next = [...systemCfg.planets];
                            next[idx] = { ...p, orbitRadius: Number(e.target.value) };
                            setSystemCfg({ ...systemCfg, planets: next });
                          }}
                          className="w-full accent-cyan-400"
                        />
                      </label>
                      <label>
                        Speed ({p.orbitSpeed})
                        <input
                          type="range"
                          min={0.15}
                          max={1.8}
                          step={0.05}
                          value={p.orbitSpeed}
                          onChange={(e) => {
                            const next = [...systemCfg.planets];
                            next[idx] = { ...p, orbitSpeed: Number(e.target.value) };
                            setSystemCfg({ ...systemCfg, planets: next });
                          }}
                          className="w-full accent-cyan-400"
                        />
                      </label>
                      <label>
                        Size ({p.size})
                        <input
                          type="range"
                          min={0.25}
                          max={1.25}
                          step={0.05}
                          value={p.size}
                          onChange={(e) => {
                            const next = [...systemCfg.planets];
                            next[idx] = { ...p, size: Number(e.target.value) };
                            setSystemCfg({ ...systemCfg, planets: next });
                          }}
                          className="w-full accent-cyan-400"
                        />
                      </label>
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-slate-400">
                      <label className="inline-flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={p.hasRings}
                          onChange={(e) => {
                            const next = [...systemCfg.planets];
                            next[idx] = { ...p, hasRings: e.target.checked };
                            setSystemCfg({ ...systemCfg, planets: next });
                          }}
                          className="accent-cyan-400"
                        />
                        Rings
                      </label>
                      <label className="inline-flex items-center gap-1.5">
                        Moons:
                        <input
                          type="number"
                          min={0}
                          max={4}
                          value={p.moonCount}
                          onChange={(e) => {
                            const next = [...systemCfg.planets];
                            next[idx] = { ...p, moonCount: Math.max(0, Math.min(4, Number(e.target.value) || 0)) };
                            setSystemCfg({ ...systemCfg, planets: next });
                          }}
                          className="w-12 rounded border border-slate-700 bg-[#091020] px-1.5 py-0.5 text-center font-mono text-white"
                        />
                      </label>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}

          {/* UNIVERSE CLUSTER CONTROLS */}
          {mode === 'universe' && (
            <>
              <div>
                <label className="block text-slate-400 mb-1">Personal Universe Name</label>
                <input
                  type="text"
                  value={universeCfg.name}
                  onChange={(e) => setUniverseCfg({ ...universeCfg, name: e.target.value })}
                  className="w-full rounded-md border border-slate-700 bg-[#050811] px-3 py-2 text-white"
                />
              </div>
              <div>
                <div className="flex justify-between mb-1">
                  <span className="text-slate-400">Cluster Expansion Scale</span>
                  <span className="font-mono text-cyan-300">{universeCfg.expansionFactor}×</span>
                </div>
                <input
                  type="range"
                  min={0.6}
                  max={1.8}
                  step={0.1}
                  value={universeCfg.expansionFactor}
                  onChange={(e) => setUniverseCfg({ ...universeCfg, expansionFactor: Number(e.target.value) })}
                  className="w-full accent-cyan-400"
                />
              </div>
              <div>
                <p className="text-slate-400 mb-2">Include Saved Creations in Universe Map</p>
                <div className="space-y-1.5 max-h-56 overflow-y-auto">
                  {profile.creations.filter((c) => c.type !== 'universe').map((c) => {
                    const checked = universeCfg.memberCreationIds.includes(c.id);
                    return (
                      <label
                        key={c.id}
                        className="flex items-center justify-between rounded border border-slate-800 bg-[#050811] px-3 py-2 cursor-pointer"
                      >
                        <span className="text-slate-200 truncate">
                          {c.name} <span className="text-slate-500">· {c.type}</span>
                        </span>
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={(e) =>
                            setUniverseCfg((prev) => ({
                              ...prev,
                              memberCreationIds: e.target.checked
                                ? [...prev.memberCreationIds, c.id]
                                : prev.memberCreationIds.filter((id) => id !== c.id),
                            }))
                          }
                          className="accent-cyan-400"
                        />
                      </label>
                    );
                  })}
                </div>
              </div>
            </>
          )}
        </div>

        {/* Sticky Action Bar */}
        <div className="flex flex-wrap items-center gap-2 border-t border-slate-800 bg-[#060b16] p-3.5">
          <button
            type="button"
            onClick={handleSave}
            className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-md bg-cyan-400 px-3.5 py-2 text-xs font-semibold text-slate-950 hover:bg-cyan-300 cursor-pointer"
          >
            <Save className="h-3.5 w-3.5" />
            {editingId ? 'Update Saved' : 'Save to Universe'}
          </button>
          <button
            type="button"
            onClick={handleScreenshot}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-medium text-slate-200 hover:border-cyan-400/60 cursor-pointer"
          >
            <Camera className="h-3.5 w-3.5" />
            Export PNG
          </button>
          <button
            type="button"
            onClick={() => {
              setEditingId(null);
              if (mode === 'star') setStarCfg(DEFAULT_STAR);
              if (mode === 'planet') setPlanetCfg(DEFAULT_PLANET);
              if (mode === 'galaxy') setGalaxyCfg(DEFAULT_GALAXY);
              if (mode === 'solarSystem') setSystemCfg(DEFAULT_SYSTEM);
              if (mode === 'universe') setUniverseCfg(DEFAULT_UNIVERSE);
            }}
            title="Reset parameters"
            className="rounded-md border border-slate-700 bg-slate-900 p-2 text-slate-400 hover:text-white cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        </div>
      </aside>

      {/* Right Live 3D Preview Stage */}
      <div className="relative min-h-[420px] flex-1 bg-[#040710]">
        <div ref={mountRef} className="absolute inset-0 h-full w-full cursor-grab active:cursor-grabbing" />
        <div className="pointer-events-none absolute left-5 top-4 z-10">
          <p className="font-mono text-[10px] uppercase tracking-wider text-cyan-400">
            Live 3D Preview · Fictional Simulation
          </p>
          <h2 className="mt-0.5 font-display text-2xl font-bold text-white">{activeName}</h2>
        </div>

        {mode === 'planet' && (
          <button
            type="button"
            onClick={() => setCutawayOpen(true)}
            className="absolute right-4 top-4 z-10 inline-flex items-center gap-1.5 rounded-md border border-amber-500/45 bg-[#191308]/90 px-3 py-2 text-xs font-medium text-amber-200 hover:border-amber-400 hover:text-white cursor-pointer"
          >
            <Layers className="h-3.5 w-3.5 text-amber-400" />
            Interior Cutaway
          </button>
        )}
      </div>

      <PlanetCutawayModal
        open={cutawayOpen && mode === 'planet'}
        onClose={() => setCutawayOpen(false)}
        planetId={planetCfg.surfaceStyle}
        planetName={planetCfg.name}
        style={planetCfg.surfaceStyle}
        baseColor={planetCfg.baseColor}
        secondaryColor={planetCfg.secondaryColor}
        customTextureDataUrl={planetCfg.customTextureDataUrl}
        graphicsQuality={profile.graphicsQuality}
      />
    </div>
  );
};
