import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import {
  ChevronDown,
  ChevronUp,
  Pause,
  Play,
  Navigation,
  Ruler,
  BookOpen,
  MessageSquare,
  Footprints,
  X,
  RotateCcw,
  FastForward,
  Info,
  Layers,
} from 'lucide-react';
import { SOLAR_SYSTEM_BODIES } from '../data/solarSystemData';
import { useCosmoverse } from '../context/CosmoverseContext';
import { CelestialBodyData } from '../types/cosmoverse';
import { PlanetCutawayModal } from './PlanetCutawayModal';
import {
  createAsteroidBelt,
  createDayNightPlanetMaterial,
  createDirectionalAtmosphereMesh,
  createPlanetaryTextureMaps,
  createShadowedRingMesh,
  PlanetVisualStyle,
} from '../utils/planetBuilder';
import {
  attachStudioEnvironment,
  createLoopScheduler,
  createProceduralRingTexture,
  createSpaceRenderer,
  createStarfieldPoints,
  disposeSceneResources,
} from '../utils/threeHelpers';

const PLANET_STYLE_MAP: Record<string, PlanetVisualStyle> = {
  sun: 'sun',
  mercury: 'mercury',
  venus: 'venus',
  earth: 'earth',
  mars: 'mars',
  jupiter: 'jupiter',
  saturn: 'saturn',
  uranus: 'uranus',
  neptune: 'neptune',
};

export const SolarSystemExplorer: React.FC = () => {
  const {
    profile,
    selectedTargetId,
    setSelectedTargetId,
    setCosmoContext,
    askCosmoAbout,
    recordPlanetVisit,
    addJournalEntry,
    navigateTo,
  } = useCosmoverse();

  const mountRef = useRef<HTMLDivElement | null>(null);

  const [selectedBody, setSelectedBody] = useState<CelestialBodyData>(
    () => SOLAR_SYSTEM_BODIES.find((b) => b.id === selectedTargetId) || SOLAR_SYSTEM_BODIES[3] // Default Earth
  );
  const [infoOpen, setInfoOpen] = useState(false);
  const [dockVisible, setDockVisible] = useState(true);
  const [viewMode, setViewMode] = useState<'educational' | 'cinematic'>('educational');
  const [showMoons, setShowMoons] = useState(true);
  const [timeScale, setTimeScale] = useState(1);
  const [paused, setPaused] = useState(false);
  const [compareOpen, setCompareOpen] = useState(false);
  const [cutawayOpen, setCutawayOpen] = useState(false);

  // Travel-to-planet cinematic flight state
  const [travelState, setTravelState] = useState<{
    active: boolean;
    target: CelestialBodyData;
    progress: number;
    paused: boolean;
  } | null>(null);

  // Refs synced into Three.js render loop without remounting WebGL
  const selectedIdRef = useRef<string>(selectedBody.id);
  const viewModeRef = useRef(viewMode);
  const showMoonsRef = useRef(showMoons);
  const timeScaleRef = useRef(timeScale);
  const pausedRef = useRef(paused);
  const cameraFollowRef = useRef<string | null>(null);
  const overviewResetRef = useRef(false);

  useEffect(() => {
    selectedIdRef.current = selectedBody.id;
    recordPlanetVisit(selectedBody.id);
    setCosmoContext({
      section: 'Solar System Explorer',
      selectedObject: selectedBody.name,
      details: `${selectedBody.type}, Distance: ${selectedBody.distanceFromSunLabel}, Temp: ${selectedBody.surfaceTempLabel}`,
    });
  }, [selectedBody, recordPlanetVisit, setCosmoContext]);

  useEffect(() => {
    viewModeRef.current = viewMode;
  }, [viewMode]);

  useEffect(() => {
    showMoonsRef.current = showMoons;
  }, [showMoons]);

  useEffect(() => {
    timeScaleRef.current = timeScale;
  }, [timeScale]);

  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);

  // Honor external search jump
  useEffect(() => {
    if (!selectedTargetId) return;
    const found = SOLAR_SYSTEM_BODIES.find((b) => b.id === selectedTargetId);
    if (found) {
      setSelectedBody(found);
      setInfoOpen(true);
      cameraFollowRef.current = found.id;
      setSelectedTargetId(null);
    }
  }, [selectedTargetId, setSelectedTargetId]);

  // Travel progress animation
  useEffect(() => {
    if (!travelState || !travelState.active || travelState.paused) return;
    const interval = window.setInterval(() => {
      setTravelState((prev) => {
        if (!prev) return null;
        const next = prev.progress + 4;
        if (next >= 100) {
          setSelectedBody(prev.target);
          cameraFollowRef.current = prev.target.id;
          setInfoOpen(true);
          return null;
        }
        return { ...prev, progress: next };
      });
    }, 95);
    return () => clearInterval(interval);
  }, [travelState]);

  const initiateTravel = (body: CelestialBodyData) => {
    setTravelState({
      active: true,
      target: body,
      progress: 0,
      paused: false,
    });
  };

  // Three.js 3D Solar System Engine
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const { renderer, isSoftwareGl, qualitySettings } = createSpaceRenderer(
      container,
      profile.graphicsQuality
    );

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#040710');
    const envTex = attachStudioEnvironment(renderer, scene);

    const camera = new THREE.PerspectiveCamera(
      50,
      (container.clientWidth || 1200) / (container.clientHeight || 680),
      0.1,
      900
    );
    camera.position.set(0, 26, 46);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.minDistance = 2.5;
    controls.maxDistance = 160;
    controls.addEventListener('start', () => {
      // Cancel scripted glide so controls never fight user dragging
      cameraFollowRef.current = null;
      overviewResetRef.current = false;
    });

    // Lighting
    const sunPoint = new THREE.PointLight('#fff4d4', 520, 320, 1.55);
    sunPoint.position.set(0, 0, 0);
    scene.add(sunPoint);

    const hemiFill = new THREE.HemisphereLight('#93c5fd', '#0b1020', 0.42);
    scene.add(hemiFill);

    // Background starfield
    const starCount = Math.round(2200 * qualitySettings.starMultiplier);
    const stars = createStarfieldPoints(starCount, 340);
    scene.add(stars);

    const maxAniso = renderer.capabilities.getMaxAnisotropy();

    interface BodyNode {
      data: CelestialBodyData;
      pivot: THREE.Group;
      mesh: THREE.Mesh;
      cloudMesh?: THREE.Mesh;
      ringMesh?: THREE.Mesh;
      orbitLine?: THREE.Line;
      moonGroup?: THREE.Group;
      angle: number;
    }

    const bodyNodes: BodyNode[] = [];
    const clickableMeshes: THREE.Object3D[] = [];
    const disposableTextures: THREE.Texture[] = [];
    const sunWorldPos = new THREE.Vector3(0, 0, 0);

    // Main Asteroid Belt between Mars (r=16) and Jupiter (r=22)
    const asteroidCount =
      profile.graphicsQuality === 'low' ? 450 : profile.graphicsQuality === 'high' ? 1200 : 850;
    const asteroidBelt = createAsteroidBelt(asteroidCount, 17.6, 19.6, 2026);
    scene.add(asteroidBelt);

    SOLAR_SYSTEM_BODIES.forEach((body, idx) => {
      const pivot = new THREE.Group();
      scene.add(pivot);

      const style = PLANET_STYLE_MAP[body.id] || 'rocky';
      const maps = createPlanetaryTextureMaps({
        seed: 50 + idx * 97,
        baseColor: body.primaryColor,
        secondaryColor: body.secondaryColor,
        style,
        cloudCoverage: body.id === 'earth' ? 0.52 : body.id === 'venus' ? 0.85 : 0,
        cloudColor: body.id === 'venus' ? '#fde68a' : '#f8fafc',
        width: profile.graphicsQuality === 'low' ? 256 : 384,
        maxAnisotropy: maxAniso,
      });
      disposableTextures.push(maps.albedoMap, maps.bumpMap, maps.roughnessMap);
      if (maps.nightMap) disposableTextures.push(maps.nightMap);
      if (maps.cloudMap) disposableTextures.push(maps.cloudMap);

      const geo = new THREE.SphereGeometry(
        body.visualRadius,
        qualitySettings.sphereSegments,
        qualitySettings.sphereSegments
      );

      let mat: THREE.Material;
      if (body.id === 'sun') {
        mat = new THREE.MeshBasicMaterial({ map: maps.albedoMap });
      } else if (body.id === 'earth' && maps.nightMap) {
        // Custom GLSL Earth day/night terminator, ocean specular glint & night-side city lights
        mat = createDayNightPlanetMaterial({
          albedoMap: maps.albedoMap,
          nightMap: maps.nightMap,
          atmosphereColor: body.atmosphereColor || '#38bdf8',
          sunWorldPos,
        });
      } else {
        mat = new THREE.MeshStandardMaterial({
          map: maps.albedoMap,
          bumpMap: maps.bumpMap,
          bumpScale:
            body.id === 'mercury' || body.id === 'mars'
              ? 0.08
              : body.type === 'Terrestrial Planet'
                ? 0.05
                : 0.015,
          roughnessMap: maps.roughnessMap,
          roughness: body.type === 'Terrestrial Planet' ? 0.9 : 0.62,
          metalness: body.type === 'Terrestrial Planet' ? 0.08 : 0.04,
        });
      }

      const mesh = new THREE.Mesh(geo, mat);
      mesh.rotation.z = THREE.MathUtils.degToRad(body.axialTiltDeg);
      mesh.userData.bodyId = body.id;
      pivot.add(mesh);
      clickableMeshes.push(mesh);

      // Independent Rotating 3D Cloud Shell (Earth & Venus)
      let cloudMesh: THREE.Mesh | undefined;
      if (maps.cloudMap && (body.id === 'earth' || body.id === 'venus')) {
        cloudMesh = new THREE.Mesh(
          new THREE.SphereGeometry(
            body.visualRadius * 1.022,
            qualitySettings.sphereSegments,
            qualitySettings.sphereSegments
          ),
          new THREE.MeshStandardMaterial({
            map: maps.cloudMap,
            transparent: true,
            opacity: body.id === 'venus' ? 0.68 : 0.85,
            depthWrite: false,
            roughness: 0.92,
            metalness: 0.0,
          })
        );
        mesh.add(cloudMesh);
      }

      // Sun solar corona glow shell
      if (body.id === 'sun') {
        const coronaMat = new THREE.ShaderMaterial({
          transparent: true,
          depthWrite: false,
          side: THREE.BackSide,
          blending: THREE.AdditiveBlending,
          uniforms: {
            uColor: { value: new THREE.Color('#fb923c') },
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
            varying vec3 vN;
            varying vec3 vV;
            void main() {
              float rim = 1.0 - max(0.0, dot(normalize(vV), vN));
              gl_FragColor = vec4(uColor, pow(rim, 2.2) * 0.95);
            }
          `,
        });
        const corona = new THREE.Mesh(new THREE.SphereGeometry(body.visualRadius * 1.28, 32, 32), coronaMat);
        mesh.add(corona);
      }

      // Sun-Directional Rayleigh Fresnel Atmosphere Halo
      if (body.atmosphereColor && body.id !== 'sun') {
        const halo = createDirectionalAtmosphereMesh(
          body.visualRadius * 1.085,
          body.atmosphereColor,
          sunWorldPos,
          body.id === 'earth' ? 0.85 : body.id === 'venus' ? 0.72 : 0.55,
          32
        );
        mesh.add(halo);
      }

      // Planetary Rings with REAL Analytic Ray-Sphere Planet Shadow Shader!
      let ringMesh: THREE.Mesh | undefined;
      if (body.hasRings && body.ringInner && body.ringOuter) {
        const ringTex = createProceduralRingTexture(body.ringColor || '#e2d5b5', idx * 33 + 7);
        disposableTextures.push(ringTex);
        ringMesh = createShadowedRingMesh({
          innerRadius: body.ringInner,
          outerRadius: body.ringOuter,
          ringTexture: ringTex,
          planetRadius: body.visualRadius,
          sunWorldPos,
        });
        mesh.add(ringMesh);
      }

      // Realistic Cratered / Icy Textured Moons
      let moonGroup: THREE.Group | undefined;
      if (body.notableMoons.length > 0) {
        moonGroup = new THREE.Group();
        const count = Math.min(body.notableMoons.length, 4);
        const moonMaps = createPlanetaryTextureMaps({
          seed: 901 + idx * 41,
          style: body.id === 'jupiter' ? 'ice' : 'rocky',
          baseColor: body.id === 'saturn' ? '#d4b483' : '#9ca3af',
          secondaryColor: body.id === 'jupiter' ? '#e0f2fe' : '#64748b',
          craterDensity: 0.75,
          width: 256,
          maxAnisotropy: maxAniso,
        });
        disposableTextures.push(moonMaps.albedoMap, moonMaps.bumpMap, moonMaps.roughnessMap);

        for (let m = 0; m < count; m++) {
          const moonSize = Math.max(0.11, body.visualRadius * 0.14);
          const moonOrbit = body.visualRadius * (1.6 + m * 0.48) + (body.hasRings ? 1.85 : 0);
          const moonMesh = new THREE.Mesh(
            new THREE.SphereGeometry(moonSize, 18, 18),
            new THREE.MeshStandardMaterial({
              map: moonMaps.albedoMap,
              bumpMap: moonMaps.bumpMap,
              bumpScale: 0.04,
              roughness: 0.88,
            })
          );
          const mAngle = (m / count) * Math.PI * 2;
          moonMesh.position.set(Math.cos(mAngle) * moonOrbit, (m - 1) * 0.12, Math.sin(mAngle) * moonOrbit);
          moonMesh.userData.moonOrbit = moonOrbit;
          moonMesh.userData.moonAngle = mAngle;
          moonMesh.userData.moonSpeed = 0.8 + m * 0.35;
          moonGroup.add(moonMesh);
        }
        pivot.add(moonGroup);
      }

      // Orbit path ellipse line
      let orbitLine: THREE.Line | undefined;
      if (body.orbitRadius > 0) {
        const segments = 120;
        const pts: THREE.Vector3[] = [];
        for (let s = 0; s <= segments; s++) {
          const theta = (s / segments) * Math.PI * 2;
          pts.push(new THREE.Vector3(Math.cos(theta) * body.orbitRadius, 0, Math.sin(theta) * body.orbitRadius));
        }
        const orbitGeo = new THREE.BufferGeometry().setFromPoints(pts);
        const orbitMat = new THREE.LineBasicMaterial({
          color: '#334155',
          transparent: true,
          opacity: 0.65,
        });
        orbitLine = new THREE.Line(orbitGeo, orbitMat);
        scene.add(orbitLine);
      }

      const initialAngle = idx * 1.18;
      if (body.orbitRadius > 0) {
        pivot.position.set(Math.cos(initialAngle) * body.orbitRadius, 0, Math.sin(initialAngle) * body.orbitRadius);
      }

      bodyNodes.push({
        data: body,
        pivot,
        mesh,
        cloudMesh,
        ringMesh,
        orbitLine,
        moonGroup,
        angle: initialAngle,
      });
    });

    // Raycasting click-to-select planet
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let downPos = { x: 0, y: 0 };

    const onPointerDown = (e: PointerEvent) => {
      downPos = { x: e.clientX, y: e.clientY };
    };

    const onPointerUp = (e: PointerEvent) => {
      const dist = Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y);
      if (dist > 6) return; // Was a drag, not a click

      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);

      const hits = raycaster.intersectObjects(clickableMeshes, false);
      if (hits.length > 0) {
        const hitId = hits[0].object.userData.bodyId as string;
        const found = SOLAR_SYSTEM_BODIES.find((b) => b.id === hitId);
        if (found) {
          setSelectedBody(found);
          setInfoOpen(true);
          cameraFollowRef.current = found.id;
        }
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || 1000;
      const h = container.clientHeight || 600;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    // Pre-allocated math vectors (Zero GC inside render loop)
    const desiredTarget = new THREE.Vector3();
    const desiredCamPos = new THREE.Vector3();

    const scheduler = createLoopScheduler(renderer, isSoftwareGl, (delta) => {
      const speedFactor = pausedRef.current ? 0 : timeScaleRef.current;

      if (speedFactor > 0) {
        asteroidBelt.rotation.y += delta * 0.018 * speedFactor;
      }

      for (const node of bodyNodes) {
        if (node.data.orbitRadius > 0 && speedFactor > 0) {
          node.angle += delta * node.data.orbitSpeed * 0.22 * speedFactor;
          node.pivot.position.set(
            Math.cos(node.angle) * node.data.orbitRadius,
            0,
            Math.sin(node.angle) * node.data.orbitRadius
          );
        }

        node.mesh.rotation.y += delta * node.data.rotationSpeed * (pausedRef.current ? 0.15 : 0.8);
        if (node.cloudMesh) {
          node.cloudMesh.rotation.y += delta * 0.09;
        }
        if (node.ringMesh && node.ringMesh.material instanceof THREE.ShaderMaterial) {
          node.ringMesh.material.uniforms.uPlanetCenter.value.copy(node.pivot.position);
        }

        if (node.orbitLine) {
          const isEducational = viewModeRef.current === 'educational';
          node.orbitLine.visible = isEducational;
          const mat = node.orbitLine.material as THREE.LineBasicMaterial;
          mat.color.set(node.data.id === selectedIdRef.current ? '#22d3ee' : '#334155');
          mat.opacity = node.data.id === selectedIdRef.current ? 0.9 : 0.45;
        }

        if (node.moonGroup) {
          node.moonGroup.visible = showMoonsRef.current;
          if (showMoonsRef.current && speedFactor > 0) {
            node.moonGroup.children.forEach((m) => {
              m.userData.moonAngle += delta * m.userData.moonSpeed * 0.6 * speedFactor;
              const r = m.userData.moonOrbit;
              m.position.x = Math.cos(m.userData.moonAngle) * r;
              m.position.z = Math.sin(m.userData.moonAngle) * r;
            });
          }
        }
      }

      // Smooth damped camera focus on selected planet or overview reset
      if (overviewResetRef.current) {
        desiredTarget.set(0, 0, 0);
        desiredCamPos.set(0, 28, 48);
        controls.target.lerp(desiredTarget, 1 - Math.exp(-4.5 * delta));
        camera.position.lerp(desiredCamPos, 1 - Math.exp(-4.5 * delta));
        if (camera.position.distanceTo(desiredCamPos) < 0.4) {
          overviewResetRef.current = false;
        }
      } else if (cameraFollowRef.current) {
        const focusNode = bodyNodes.find((n) => n.data.id === cameraFollowRef.current);
        if (focusNode) {
          desiredTarget.copy(focusNode.pivot.position);
          const offset = Math.max(4.5, focusNode.data.visualRadius * 4.2);
          desiredCamPos.set(
            focusNode.pivot.position.x + offset,
            focusNode.pivot.position.y + offset * 0.52,
            focusNode.pivot.position.z + offset
          );
          const alpha = 1 - Math.exp(-4.0 * delta);
          controls.target.lerp(desiredTarget, alpha);
          camera.position.lerp(desiredCamPos, alpha);
        }
      }

      controls.update();
      renderer.render(scene, camera);
    });
    scheduler.start();

    return () => {
      scheduler.stop();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('resize', onResize);
      controls.dispose();
      disposableTextures.forEach((t) => t.dispose());
      envTex.dispose();
      disposeSceneResources(scene);
      renderer.dispose();
    };
  }, [profile.graphicsQuality]);

  return (
    <div className="relative h-[calc(100vh-3.5rem)] w-full overflow-hidden bg-[#040710]">
      {/* Isolated 3D WebGL Canvas Mount */}
      <div ref={mountRef} className="absolute inset-0 h-full w-full cursor-grab active:cursor-grabbing" />

      {/* Minimal Top-Left Scene Identity (non-occluding) */}
      <div className="pointer-events-none absolute left-4 top-4 z-10 flex flex-col gap-1 sm:left-6 sm:top-5">
        <h1 className="font-display text-lg sm:text-xl font-bold text-white">Solar System Explorer</h1>
        <p className="font-mono text-[11px] text-slate-400">
          {viewMode === 'educational'
            ? 'Visualization scale compressed for visibility — click any body to inspect'
            : 'Cinematic orbital mode — drag to orbit, scroll to zoom'}
        </p>
      </div>

      {/* Top-Right Compact Inspection Trigger (when info panel is closed) */}
      <div className="absolute right-4 top-4 z-10 flex items-center gap-2 sm:right-6 sm:top-5">
        <button
          type="button"
          onClick={() => setCutawayOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-md border border-amber-500/45 bg-[#191308]/92 px-3 py-2 text-xs font-medium text-amber-200 hover:border-amber-400 hover:text-white cursor-pointer"
        >
          <Layers className="h-3.5 w-3.5 text-amber-400" />
          <span className="hidden sm:inline">Interior Cutaway</span>
        </button>
        <button
          type="button"
          onClick={() => setCompareOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-md border border-slate-700/90 bg-[#080e1d]/92 px-3 py-2 text-xs font-medium text-slate-200 hover:border-cyan-400/60 hover:text-white cursor-pointer"
        >
          <Ruler className="h-3.5 w-3.5 text-cyan-400" />
          <span className="hidden sm:inline">Compare Scale</span>
        </button>
        <button
          type="button"
          onClick={() => setInfoOpen((o) => !o)}
          className="inline-flex items-center gap-1.5 rounded-md border border-cyan-500/50 bg-[#081326]/92 px-3 py-2 text-xs font-semibold text-cyan-200 hover:bg-cyan-950/90 cursor-pointer"
        >
          <Info className="h-3.5 w-3.5" />
          <span>{selectedBody.name} Data</span>
        </button>
      </div>

      {/* Collapsible Planetary Information Drawer (only open on demand) */}
      {infoOpen && (
        <aside className="absolute bottom-24 right-4 top-16 z-20 flex w-[calc(100vw-2rem)] max-w-md flex-col overflow-hidden rounded-xl border border-slate-700/80 bg-[#070d1c]/95 shadow-2xl sm:right-6">
          <div className="flex items-start justify-between gap-3 border-b border-slate-800 px-5 py-4">
            <div>
              <div className="font-mono text-[11px] text-cyan-400">
                {selectedBody.type} · {selectedBody.distanceFromSunLabel}
              </div>
              <h2 className="mt-0.5 font-display text-2xl font-bold text-white">{selectedBody.name}</h2>
              <p className="mt-1 text-xs text-slate-400">{selectedBody.tagline}</p>
            </div>
            <button
              type="button"
              onClick={() => setInfoOpen(false)}
              aria-label="Close planet data panel"
              className="rounded p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5 text-xs">
            {/* Action buttons */}
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => initiateTravel(selectedBody)}
                className="inline-flex items-center gap-1.5 rounded-md bg-cyan-400 px-3.5 py-2 font-semibold text-slate-950 hover:bg-cyan-300 cursor-pointer"
              >
                <Navigation className="h-3.5 w-3.5" />
                Travel to {selectedBody.name}
              </button>
              <button
                type="button"
                onClick={() => setCutawayOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-md border border-amber-500/45 bg-amber-950/35 px-3 py-2 font-medium text-amber-200 hover:border-amber-400 cursor-pointer"
              >
                <Layers className="h-3.5 w-3.5 text-amber-400" />
                3D Interior
              </button>
              <button
                type="button"
                onClick={() =>
                  askCosmoAbout(
                    `Give me an engaging scientific breakdown of ${selectedBody.name}, including its geology, atmosphere, and major space missions.`,
                    {
                      section: 'Solar System Explorer',
                      selectedObject: selectedBody.name,
                      details: `${selectedBody.type}, Diameter ${selectedBody.diameterLabel}`,
                    }
                  )
                }
                className="inline-flex items-center gap-1.5 rounded-md border border-slate-700 bg-slate-900 px-3 py-2 font-medium text-slate-200 hover:border-cyan-400/60 cursor-pointer"
              >
                <MessageSquare className="h-3.5 w-3.5 text-cyan-400" />
                Ask COSMO
              </button>
              {selectedBody.surfaceExplorerId && (
                <button
                  type="button"
                  onClick={() =>
                    navigateTo('surface', { targetId: selectedBody.surfaceExplorerId })
                  }
                  className="inline-flex items-center gap-1.5 rounded-md border border-slate-700 bg-slate-900 px-3 py-2 font-medium text-slate-200 hover:border-cyan-400/60 cursor-pointer"
                >
                  <Footprints className="h-3.5 w-3.5 text-amber-400" />
                  Surface View
                </button>
              )}
              <button
                type="button"
                onClick={() =>
                  addJournalEntry({
                    title: `Planetary Survey: ${selectedBody.name}`,
                    objectRef: selectedBody.name,
                    category: 'Solar System',
                    notes: `${selectedBody.tagline}. Distance: ${selectedBody.distanceFromSunLabel}. Temp: ${selectedBody.surfaceTempLabel}.`,
                  })
                }
                className="inline-flex items-center gap-1.5 rounded-md border border-slate-700 bg-slate-900 px-3 py-2 font-medium text-slate-200 hover:border-cyan-400/60 cursor-pointer"
              >
                <BookOpen className="h-3.5 w-3.5 text-slate-300" />
                Log Note
              </button>
            </div>

            {/* Key Physical Telemetry Grid */}
            <div className="grid grid-cols-2 gap-3 border-y border-slate-800/80 py-3.5">
              <div>
                <div className="text-slate-500">Diameter</div>
                <div className="mt-0.5 font-mono text-slate-100">{selectedBody.diameterLabel}</div>
              </div>
              <div>
                <div className="text-slate-500">Mass</div>
                <div className="mt-0.5 font-mono text-slate-100">{selectedBody.massLabel}</div>
              </div>
              <div>
                <div className="text-slate-500">Surface Gravity</div>
                <div className="mt-0.5 font-mono text-slate-100">{selectedBody.gravityLabel}</div>
              </div>
              <div>
                <div className="text-slate-500">Temperature</div>
                <div className="mt-0.5 font-mono text-slate-100">{selectedBody.surfaceTempLabel}</div>
              </div>
              <div>
                <div className="text-slate-500">Rotation Period</div>
                <div className="mt-0.5 font-mono text-slate-100">{selectedBody.rotationPeriod}</div>
              </div>
              <div>
                <div className="text-slate-500">Orbital Period</div>
                <div className="mt-0.5 font-mono text-slate-100">{selectedBody.orbitalPeriod}</div>
              </div>
            </div>

            <div>
              <h3 className="font-semibold text-slate-200">Atmosphere</h3>
              <p className="mt-1 leading-relaxed text-slate-400">{selectedBody.atmosphere}</p>
            </div>

            <div>
              <h3 className="font-semibold text-slate-200">
                Known Moons ({selectedBody.knownMoons})
              </h3>
              <p className="mt-1 leading-relaxed text-slate-400">
                {selectedBody.notableMoons.length > 0
                  ? selectedBody.notableMoons.join(' · ')
                  : 'No natural moons confirmed.'}
              </p>
            </div>

            <div>
              <h3 className="font-semibold text-slate-200">Surface & Interior Conditions</h3>
              <p className="mt-1 leading-relaxed text-slate-400">{selectedBody.surfaceConditions}</p>
            </div>

            <div>
              <h3 className="font-semibold text-slate-200">Possibility of Life (Scientific Context)</h3>
              <p className="mt-1 leading-relaxed text-slate-300">{selectedBody.possibilityOfLife}</p>
            </div>

            <div>
              <h3 className="font-semibold text-slate-200">Key Scientific Discoveries</h3>
              <ul className="mt-1.5 space-y-1.5 text-slate-400 list-disc pl-4">
                {selectedBody.discoveries.map((d) => (
                  <li key={d}>{d}</li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="font-semibold text-slate-200">Space Missions</h3>
              <p className="mt-1 text-slate-400">{selectedBody.missions.join(' · ')}</p>
            </div>

            <div>
              <h3 className="font-semibold text-slate-200">Notable Facts</h3>
              <ul className="mt-1.5 space-y-1.5 text-slate-400 list-disc pl-4">
                {selectedBody.facts.map((f) => (
                  <li key={f}>{f}</li>
                ))}
              </ul>
            </div>
          </div>
        </aside>
      )}

      {/* Unified Collapsible Bottom Control Dock (Zero Viewport Occlusion) */}
      <div className="pointer-events-none fixed bottom-4 left-1/2 z-20 flex w-[min(980px,95vw)] -translate-x-1/2 flex-col items-center">
        <button
          type="button"
          onClick={() => setDockVisible((v) => !v)}
          className="pointer-events-auto mb-1.5 inline-flex items-center gap-1.5 rounded-md border border-slate-700/80 bg-[#070d1c]/95 px-3 py-1 text-[11px] font-medium text-slate-300 hover:text-white cursor-pointer"
        >
          {dockVisible ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronUp className="h-3.5 w-3.5" />}
          {dockVisible ? 'Hide Controls' : 'Show Controls'}
        </button>

        {dockVisible && (
          <div className="pointer-events-auto w-full rounded-xl border border-slate-700/80 bg-[#070d1c]/94 p-3 shadow-2xl">
            {/* Row 1: Celestial Bodies Selector */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-2 border-b border-slate-800/80">
              {SOLAR_SYSTEM_BODIES.map((body) => {
                const active = selectedBody.id === body.id;
                return (
                  <button
                    key={body.id}
                    type="button"
                    onClick={() => {
                      setSelectedBody(body);
                      cameraFollowRef.current = body.id;
                      setInfoOpen(true);
                    }}
                    className={`shrink-0 rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                      active
                        ? 'bg-cyan-400 text-slate-950 font-semibold'
                        : 'bg-slate-900/80 text-slate-300 hover:bg-slate-800 hover:text-white'
                    }`}
                  >
                    {body.name}
                  </button>
                );
              })}
            </div>

            {/* Row 2: Orbital Time, View Mode, Moons & Overview Controls */}
            <div className="mt-2.5 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPaused((p) => !p)}
                  className="inline-flex items-center gap-1.5 rounded-md border border-slate-700 bg-slate-900 px-3 py-1.5 text-slate-200 hover:border-cyan-400/60 cursor-pointer"
                >
                  {paused ? <Play className="h-3.5 w-3.5 text-cyan-400" /> : <Pause className="h-3.5 w-3.5 text-cyan-400" />}
                  {paused ? 'Resume' : 'Pause'}
                </button>

                <div className="inline-flex rounded-md border border-slate-800 bg-[#050811] p-0.5">
                  {[1, 5, 15].map((spd) => (
                    <button
                      key={spd}
                      type="button"
                      onClick={() => {
                        setTimeScale(spd);
                        setPaused(false);
                      }}
                      className={`rounded px-2 py-1 font-mono text-[11px] cursor-pointer ${
                        timeScale === spd && !paused
                          ? 'bg-slate-700 text-white font-semibold'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      {spd}×
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowMoons((m) => !m)}
                  className={`rounded-md border px-2.5 py-1.5 cursor-pointer ${
                    showMoons
                      ? 'border-cyan-500/50 bg-cyan-950/40 text-cyan-200'
                      : 'border-slate-700 bg-slate-900 text-slate-400'
                  }`}
                >
                  Moons: {showMoons ? 'On' : 'Off'}
                </button>

                <div className="inline-flex rounded-md border border-slate-800 bg-[#050811] p-0.5">
                  {(['educational', 'cinematic'] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setViewMode(m)}
                      className={`rounded px-2.5 py-1 capitalize cursor-pointer ${
                        viewMode === m ? 'bg-slate-700 text-white font-medium' : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      {m}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => {
                    cameraFollowRef.current = null;
                    overviewResetRef.current = true;
                  }}
                  className="inline-flex items-center gap-1 rounded-md border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-slate-200 hover:border-cyan-400/50 cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Overview
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Cinematic Travel-to-Planet Modal */}
      {travelState && travelState.active && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#03060e]/92 px-4"
        >
          <div className="w-full max-w-lg rounded-xl border border-cyan-500/40 bg-[#070f21] p-6 text-center shadow-2xl">
            <p className="font-mono text-xs tracking-[0.2em] text-cyan-400 uppercase">
              Interplanetary Flight Sequence
            </p>
            <h2 className="mt-2 font-display text-3xl font-bold text-white">
              Approaching {travelState.target.name}
            </h2>
            <p className="mt-1 font-mono text-xs text-slate-400">
              Actual Solar Distance: {travelState.target.distanceFromSunLabel}
            </p>

            {/* Progress Bar */}
            <div className="mt-5 h-2 w-full overflow-hidden rounded-full bg-slate-800">
              <div
                className="h-full bg-cyan-400 transition-all duration-100"
                style={{ width: `${travelState.progress}%` }}
              />
            </div>
            <div className="mt-2 flex justify-between font-mono text-[11px] text-slate-400 tabular-nums">
              <span>Transit Progress</span>
              <span>{travelState.progress}%</span>
            </div>

            <p className="mt-4 text-sm leading-relaxed text-slate-300">
              {travelState.target.facts[0]}
            </p>
            <p className="mt-2 text-[11px] text-slate-500">
              Note: Real spacecraft require months to years to traverse interplanetary distances; this journey is accelerated for educational exploration.
            </p>

            <div className="mt-6 flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => setTravelState((s) => (s ? { ...s, paused: !s.paused } : null))}
                className="inline-flex items-center gap-1.5 rounded-md border border-slate-700 bg-slate-900 px-4 py-2 text-xs font-medium text-slate-200 hover:text-white cursor-pointer"
              >
                {travelState.paused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
                {travelState.paused ? 'Resume' : 'Pause'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setSelectedBody(travelState.target);
                  cameraFollowRef.current = travelState.target.id;
                  setInfoOpen(true);
                  setTravelState(null);
                }}
                className="inline-flex items-center gap-1.5 rounded-md bg-cyan-400 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-cyan-300 cursor-pointer"
              >
                <FastForward className="h-3.5 w-3.5" />
                Skip to Orbit
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Compare Planetary Sizes & Distances Modal */}
      {compareOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 px-4 py-8"
          onClick={() => setCompareOpen(false)}
        >
          <div
            className="max-h-[85vh] w-full max-w-3xl overflow-y-auto rounded-xl border border-slate-700 bg-[#080f1f] p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b border-slate-800 pb-4">
              <div>
                <h2 className="font-display text-2xl font-bold text-white">
                  Planetary Size & Distance Comparison
                </h2>
                <p className="mt-1 text-xs text-slate-400">
                  Real astronomical ratios versus the compressed 3D visualization viewport. If the Sun were 1 meter wide, Earth would be a 9 mm bead 107 meters away.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCompareOpen(false)}
                aria-label="Close comparison"
                className="rounded p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-5 space-y-3.5">
              {SOLAR_SYSTEM_BODIES.filter((b) => b.id !== 'sun').map((planet) => {
                const sizePct = Math.max(4, (planet.diameterKm / 139820) * 100);
                const distPct = Math.max(3, (planet.distanceFromSunAU / 30.05) * 100);
                return (
                  <div key={planet.id} className="rounded-lg border border-slate-800/80 bg-[#0b1326] p-3.5">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-display text-sm font-semibold text-white">{planet.name}</span>
                      <span className="font-mono text-slate-400">
                        Diameter: {planet.diameterKm.toLocaleString()} km · Distance: {planet.distanceFromSunAU} AU
                      </span>
                    </div>
                    <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                      <div>
                        <div className="mb-1 text-[10px] text-slate-500">Relative Diameter (Jupiter = 100%)</div>
                        <div className="h-2 w-full rounded-full bg-slate-800">
                          <div
                            className="h-full rounded-full"
                            style={{ width: `${sizePct}%`, backgroundColor: planet.primaryColor }}
                          />
                        </div>
                      </div>
                      <div>
                        <div className="mb-1 text-[10px] text-slate-500">True Orbital Distance (Neptune = 30.05 AU)</div>
                        <div className="h-2 w-full rounded-full bg-slate-800">
                          <div
                            className="h-full rounded-full bg-cyan-400"
                            style={{ width: `${distPct}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      <PlanetCutawayModal
        open={cutawayOpen}
        onClose={() => setCutawayOpen(false)}
        planetId={selectedBody.id}
        planetName={selectedBody.name}
        style={PLANET_STYLE_MAP[selectedBody.id] || 'rocky'}
        baseColor={selectedBody.primaryColor}
        secondaryColor={selectedBody.secondaryColor}
        graphicsQuality={profile.graphicsQuality}
      />
    </div>
  );
};
