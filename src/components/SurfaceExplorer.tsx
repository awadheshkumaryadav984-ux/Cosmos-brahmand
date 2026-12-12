import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import {
  ArrowUp,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  Compass,
  BookOpen,
  MessageSquare,
  MapPin,
} from 'lucide-react';
import { useCosmoverse } from '../context/CosmoverseContext';
import {
  createLoopScheduler,
  createSpaceRenderer,
  createStarfieldPoints,
  disposeSceneResources,
} from '../utils/threeHelpers';

interface SurfaceWorldSpec {
  id: 'moon' | 'mars' | 'mercury' | 'titan';
  name: string;
  siteName: string;
  gravity: string;
  temperature: string;
  atmosphere: string;
  skyColor: string;
  fogColor: string;
  fogDensity: number;
  groundColor: string;
  sunColor: string;
  sunIntensity: number;
  roughness: number;
  heightScale: number;
  skyBody?: { label: string; color: string; radius: number; hasRings?: boolean };
  features: {
    id: string;
    name: string;
    x: number;
    z: number;
    summary: string;
    scienceNote: string;
  }[];
}

const SURFACE_WORLDS: SurfaceWorldSpec[] = [
  {
    id: 'mars',
    name: 'Mars',
    siteName: 'Jezero Crater Delta Rim',
    gravity: '3.72 m/s² (0.38 g)',
    temperature: '-63 °C average',
    atmosphere: 'Thin CO₂ (0.6% Earth sea-level pressure) with suspended iron-oxide dust',
    skyColor: '#452318',
    fogColor: '#5c2d1e',
    fogDensity: 0.015,
    groundColor: '#9a4326',
    sunColor: '#fde68a',
    sunIntensity: 2.0,
    roughness: 0.92,
    heightScale: 3.4,
    features: [
      {
        id: 'mars-delta',
        name: 'Ancient River Delta Terrace',
        x: 12,
        z: -16,
        summary: 'Layered clay-bearing sedimentary strata deposited ~3.5 billion years ago.',
        scienceNote: 'NASA’s Perseverance rover collects core samples from comparable delta strata in Jezero Crater to test for ancient microbial biosignatures.',
      },
      {
        id: 'mars-basalt',
        name: 'Olivine Basalt Boulder Field',
        x: -16,
        z: -12,
        summary: 'Dark volcanic rocks fractured by impact ejecta and thermal cycling.',
        scienceNote: 'Volcanic igneous rocks help planetary geologists radiometrically date when ancient lakes filled and evaporated on Mars.',
      },
      {
        id: 'mars-ridge',
        name: 'Wind-Sculpted Regolith Ridge',
        x: 6,
        z: -32,
        summary: 'Rippled eolian sand dunes driven by thin supersonic Martian dust devils.',
        scienceNote: 'Despite less than 1% of Earth’s atmospheric density, Martian winds slowly migrate dark basaltic sand ripples across craters.',
      },
    ],
  },
  {
    id: 'moon',
    name: 'The Moon',
    siteName: 'Mare Tranquillitatis (Sea of Tranquility)',
    gravity: '1.62 m/s² (0.165 g)',
    temperature: '-173 °C (night) to +127 °C (day)',
    atmosphere: 'Near-vacuum surface-bounded exosphere',
    skyColor: '#02040a',
    fogColor: '#050811',
    fogDensity: 0.005,
    groundColor: '#7c8491',
    sunColor: '#ffffff',
    sunIntensity: 2.6,
    roughness: 0.95,
    heightScale: 2.8,
    skyBody: { label: 'Earth', color: '#38bdf8', radius: 5.5 },
    features: [
      {
        id: 'moon-crater',
        name: 'Impact Breccia Crater Rim',
        x: 10,
        z: -18,
        summary: 'Sharp-rimmed impact depression preserved for billions of years with zero wind erosion.',
        scienceNote: 'Without liquid water or weather, lunar regolith changes mainly through micrometeorite gardening and solar wind sputtering.',
      },
      {
        id: 'moon-mare',
        name: 'Flood Basalt Plain',
        x: -14,
        z: -14,
        summary: 'Dark solidified lava plain formed 3.1–3.9 billion years ago.',
        scienceNote: 'Apollo 11 landed on the dark basalt plains of Mare Tranquillitatis in July 1969, returning 21.5 kg of lunar samples.',
      },
      {
        id: 'moon-shadow',
        name: 'Permanently Shadowed Alcove',
        x: -4,
        z: -30,
        summary: 'Deep sunless depression illustrating how polar lunar craters trap water ice.',
        scienceNote: 'NASA’s Artemis program targets the Lunar South Pole where shadowed craters retain frozen volatiles vital for future habitats.',
      },
    ],
  },
  {
    id: 'titan',
    name: 'Titan (Saturn Moon)',
    siteName: 'Shangri-La Hydrocarbon Dunes',
    gravity: '1.35 m/s² (0.14 g)',
    temperature: '-179 °C (94 K)',
    atmosphere: 'Dense 1.45-bar Nitrogen + Methane photochemical golden haze',
    skyColor: '#3f2c11',
    fogColor: '#593d16',
    fogDensity: 0.022,
    groundColor: '#8c622b',
    sunColor: '#fcd34d',
    sunIntensity: 1.35,
    roughness: 0.85,
    heightScale: 2.4,
    skyBody: { label: 'Saturn', color: '#e5c17b', radius: 7.5, hasRings: true },
    features: [
      {
        id: 'titan-ice',
        name: 'Water-Ice Bedrock Cobbles',
        x: 11,
        z: -15,
        summary: 'Rounded pebbles made of rock-hard frozen water ice smoothed by liquid methane rivers.',
        scienceNote: 'At -179 °C, water ice behaves like granite bedrock while methane plays the meteorological role of water on Earth.',
      },
      {
        id: 'titan-dune',
        name: 'Organic Tholin Sand Dunes',
        x: -15,
        z: -18,
        summary: 'Complex carbon-nitrogen hydrocarbon grains precipitated from upper-atmosphere sunlight chemistry.',
        scienceNote: 'NASA’s upcoming Dragonfly rotorcraft will fly across Titan’s dunes to study prebiotic organic chemistry.',
      },
    ],
  },
  {
    id: 'mercury',
    name: 'Mercury',
    siteName: 'Caloris Basin Rim',
    gravity: '3.70 m/s² (0.38 g)',
    temperature: '+430 °C sunlit / -180 °C shadow',
    atmosphere: 'Ultra-thin metallic exosphere',
    skyColor: '#03050c',
    fogColor: '#050811',
    fogDensity: 0.004,
    groundColor: '#696e7a',
    sunColor: '#fffbeb',
    sunIntensity: 3.1,
    roughness: 0.94,
    heightScale: 3.8,
    skyBody: { label: 'The Sun (3× Apparent Size)', color: '#fef08a', radius: 8.5 },
    features: [
      {
        id: 'merc-scarp',
        name: 'Lobate Tectonic Scarp',
        x: 14,
        z: -20,
        summary: 'Kilometer-tall thrust fault cliff formed as Mercury’s giant iron core cooled and contracted.',
        scienceNote: 'MESSENGER imagery showed Mercury’s radius shrank by roughly 7 kilometers over 4 billion years.',
      },
      {
        id: 'merc-hollow',
        name: 'Bright Volatile Hollows',
        x: -13,
        z: -15,
        summary: 'Shallow rimless pits where volatile minerals sublimated under blistering solar heat.',
        scienceNote: 'Unique to Mercury, these bright bluish depressions suggest surprisingly volatile-rich subsurface crust.',
      },
    ],
  },
];

function surfaceHeightAt(x: number, z: number, heightScale: number, seedShift: number): number {
  const broad =
    Math.sin((x + seedShift) * 0.08) * Math.cos((z - seedShift) * 0.07) * heightScale +
    Math.sin(x * 0.19 + z * 0.14) * (heightScale * 0.35);
  // Subtle crater rim bowl near (10, -18)
  const distCrater = Math.hypot(x - 10, z + 18);
  const craterEffect =
    distCrater < 7.5
      ? -Math.cos((distCrater / 7.5) * Math.PI * 0.5) * 1.4
      : distCrater < 10.5
        ? Math.sin(((distCrater - 7.5) / 3) * Math.PI) * 0.75
        : 0;
  return broad + craterEffect;
}

export const SurfaceExplorer: React.FC = () => {
  const {
    profile,
    selectedTargetId,
    setSelectedTargetId,
    recordSurfaceVisit,
    setCosmoContext,
    askCosmoAbout,
    addJournalEntry,
  } = useCosmoverse();

  const [worldId, setWorldId] = useState<'moon' | 'mars' | 'mercury' | 'titan'>(() => {
    if (selectedTargetId === 'moon' || selectedTargetId === 'mars' || selectedTargetId === 'mercury' || selectedTargetId === 'titan') {
      return selectedTargetId;
    }
    return 'mars';
  });

  const world = SURFACE_WORLDS.find((w) => w.id === worldId) || SURFACE_WORLDS[0];
  const [activeFeature, setActiveFeature] = useState(world.features[0]);
  const [coords, setCoords] = useState({ x: 0, z: 4, heading: 0 });

  const mountRef = useRef<HTMLDivElement | null>(null);
  const keysRef = useRef<Record<string, boolean>>({});
  const yawRef = useRef(0);
  const pitchRef = useRef(-0.06);
  const posRef = useRef(new THREE.Vector3(0, 2.2, 4));
  const teleportRef = useRef<{ x: number; z: number } | null>(null);

  useEffect(() => {
    if (selectedTargetId === 'moon' || selectedTargetId === 'mars' || selectedTargetId === 'mercury' || selectedTargetId === 'titan') {
      setWorldId(selectedTargetId);
      setSelectedTargetId(null);
    }
  }, [selectedTargetId, setSelectedTargetId]);

  useEffect(() => {
    setActiveFeature(world.features[0]);
    posRef.current.set(0, 2.2, 4);
    yawRef.current = 0;
    pitchRef.current = -0.05;
    recordSurfaceVisit(world.id);
    setCosmoContext({
      section: 'First-Person Surface Explorer',
      selectedObject: `${world.name} — ${world.siteName}`,
      details: `Gravity: ${world.gravity}, Temp: ${world.temperature}`,
    });
  }, [world, recordSurfaceVisit, setCosmoContext]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const { renderer, isSoftwareGl, qualitySettings } = createSpaceRenderer(
      container,
      profile.graphicsQuality
    );

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(world.skyColor);
    scene.fog = new THREE.FogExp2(world.fogColor, world.fogDensity);

    const camera = new THREE.PerspectiveCamera(
      64,
      (container.clientWidth || 1200) / (container.clientHeight || 620),
      0.1,
      260
    );

    // Lighting
    const sun = new THREE.DirectionalLight(world.sunColor, world.sunIntensity);
    sun.position.set(35, 28, -45);
    scene.add(sun);

    const hemi = new THREE.HemisphereLight(world.skyColor === '#02040a' ? '#94a3b8' : world.fogColor, '#111827', 0.65);
    scene.add(hemi);

    // Starfield visible in thin/airless atmospheres
    if (world.id === 'moon' || world.id === 'mercury' || world.id === 'mars') {
      const stars = createStarfieldPoints(
        Math.round((world.id === 'mars' ? 500 : 1400) * qualitySettings.starMultiplier),
        190
      );
      scene.add(stars);
    }

    // Sky Body (Earth over Moon, Saturn over Titan, Huge Sun over Mercury)
    if (world.skyBody) {
      const skyGroup = new THREE.Group();
      skyGroup.position.set(22, 34, -85);
      const sphere = new THREE.Mesh(
        new THREE.SphereGeometry(world.skyBody.radius, 28, 28),
        new THREE.MeshBasicMaterial({ color: world.skyBody.color })
      );
      skyGroup.add(sphere);
      if (world.skyBody.hasRings) {
        const ring = new THREE.Mesh(
          new THREE.RingGeometry(world.skyBody.radius * 1.35, world.skyBody.radius * 2.25, 48),
          new THREE.MeshBasicMaterial({ color: '#fde68a', transparent: true, opacity: 0.55, side: THREE.DoubleSide })
        );
        ring.rotation.x = Math.PI * 0.42;
        ring.rotation.y = 0.25;
        skyGroup.add(ring);
      }
      scene.add(skyGroup);
    }

    // Extended procedural terrain mesh (no boxed indoor walls!)
    const seedShift = world.id === 'mars' ? 11 : world.id === 'moon' ? 27 : world.id === 'titan' ? 43 : 61;
    const terrainSize = 180;
    const terrainSegs = profile.graphicsQuality === 'low' ? 48 : 84;
    const terrainGeo = new THREE.PlaneGeometry(terrainSize, terrainSize, terrainSegs, terrainSegs);
    terrainGeo.rotateX(-Math.PI / 2);

    const posAttr = terrainGeo.attributes.position;
    for (let i = 0; i < posAttr.count; i++) {
      const x = posAttr.getX(i);
      const z = posAttr.getZ(i);
      posAttr.setY(i, surfaceHeightAt(x, z, world.heightScale, seedShift));
    }
    terrainGeo.computeVertexNormals();

    const terrainMat = new THREE.MeshStandardMaterial({
      color: world.groundColor,
      roughness: world.roughness,
      metalness: 0.04,
      flatShading: false,
    });
    const terrainMesh = new THREE.Mesh(terrainGeo, terrainMat);
    scene.add(terrainMesh);

    // Instanced scattered surface rocks grounded flush to terrain height
    const rockCount = profile.graphicsQuality === 'low' ? 60 : 140;
    const rockGeo = new THREE.DodecahedronGeometry(0.45, 0);
    const rockMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(world.groundColor).multiplyScalar(0.75),
      roughness: 0.96,
      metalness: 0.05,
    });
    const rocks = new THREE.InstancedMesh(rockGeo, rockMat, rockCount);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < rockCount; i++) {
      const rx = (((i * 73) % 110) - 55);
      const rz = (((i * 97) % 110) - 70);
      const ry = surfaceHeightAt(rx, rz, world.heightScale, seedShift);
      const sc = 0.4 + ((i * 29) % 14) * 0.12;
      dummy.position.set(rx, ry + sc * 0.22, rz);
      dummy.rotation.set(i * 0.4, i * 0.7, i * 0.2);
      dummy.scale.set(sc * 1.2, sc * 0.75, sc);
      dummy.updateMatrix();
      rocks.setMatrixAt(i, dummy.matrix);
    }
    rocks.computeBoundingSphere();
    scene.add(rocks);

    // Interactive Geographical Feature Beacons (composite 3-part science markers)
    const beaconMeshes: THREE.Group[] = [];
    world.features.forEach((feat) => {
      const g = new THREE.Group();
      const gy = surfaceHeightAt(feat.x, feat.z, world.heightScale, seedShift);
      g.position.set(feat.x, gy, feat.z);

      const tripod = new THREE.Mesh(
        new THREE.CylinderGeometry(0.08, 0.28, 1.4, 8),
        new THREE.MeshStandardMaterial({ color: '#cbd5e1', metalness: 0.75, roughness: 0.3 })
      );
      tripod.position.y = 0.7;

      const sensorHead = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.28, 0),
        new THREE.MeshStandardMaterial({ color: '#22d3ee', emissive: '#06b6d4', emissiveIntensity: 0.85, roughness: 0.2 })
      );
      sensorHead.position.y = 1.7;

      const beam = new THREE.Mesh(
        new THREE.CylinderGeometry(0.03, 0.03, 12, 8),
        new THREE.MeshBasicMaterial({ color: '#22d3ee', transparent: true, opacity: 0.38, depthWrite: false })
      );
      beam.position.y = 7.5;

      g.add(tripod, sensorHead, beam);
      g.userData.feature = feat;
      scene.add(g);
      beaconMeshes.push(g);
    });

    // Pointer drag to look around
    let dragging = false;
    let lastPtr = { x: 0, y: 0 };

    const onPointerDown = (e: PointerEvent) => {
      dragging = true;
      lastPtr = { x: e.clientX, y: e.clientY };
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!dragging) return;
      const dx = e.clientX - lastPtr.x;
      const dy = e.clientY - lastPtr.y;
      lastPtr = { x: e.clientX, y: e.clientY };
      yawRef.current -= dx * 0.0042;
      pitchRef.current = THREE.MathUtils.clamp(pitchRef.current - dy * 0.0032, -0.75, 0.85);
    };
    const onPointerUp = () => {
      dragging = false;
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (['INPUT', 'TEXTAREA'].includes((document.activeElement as HTMLElement)?.tagName || '')) return;
      keysRef.current[e.code] = true;
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current[e.code] = false;
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    const onResize = () => {
      if (!container) return;
      camera.aspect = (container.clientWidth || 1000) / (container.clientHeight || 600);
      camera.updateProjectionMatrix();
      renderer.setSize(container.clientWidth || 1000, container.clientHeight || 600);
    };
    window.addEventListener('resize', onResize);

    const forward = new THREE.Vector3();
    const right = new THREE.Vector3();
    const euler = new THREE.Euler(0, 0, 0, 'YXZ');
    let coordSyncTimer = 0;

    const scheduler = createLoopScheduler(renderer, isSoftwareGl, (delta, elapsed) => {
      if (teleportRef.current) {
        posRef.current.x = teleportRef.current.x;
        posRef.current.z = teleportRef.current.z + 4.5;
        yawRef.current = 0;
        pitchRef.current = -0.05;
        teleportRef.current = null;
      }

      const speed = 7.5 * delta;
      forward.set(-Math.sin(yawRef.current), 0, -Math.cos(yawRef.current));
      right.set(Math.cos(yawRef.current), 0, -Math.sin(yawRef.current));

      if (keysRef.current['KeyW'] || keysRef.current['ArrowUp']) posRef.current.addScaledVector(forward, speed);
      if (keysRef.current['KeyS'] || keysRef.current['ArrowDown']) posRef.current.addScaledVector(forward, -speed);
      if (keysRef.current['KeyA'] || keysRef.current['ArrowLeft']) posRef.current.addScaledVector(right, -speed);
      if (keysRef.current['KeyD'] || keysRef.current['ArrowRight']) posRef.current.addScaledVector(right, speed);

      // Keep rover/astronaut inside playable survey radius
      posRef.current.x = THREE.MathUtils.clamp(posRef.current.x, -45, 45);
      posRef.current.z = THREE.MathUtils.clamp(posRef.current.z, -52, 40);

      const groundY = surfaceHeightAt(posRef.current.x, posRef.current.z, world.heightScale, seedShift);
      posRef.current.y = THREE.MathUtils.damp(posRef.current.y, groundY + 1.85, 8, delta);

      camera.position.copy(posRef.current);
      euler.set(pitchRef.current, yawRef.current, 0, 'YXZ');
      camera.quaternion.setFromEuler(euler);

      beaconMeshes.forEach((b) => {
        if (b.children[1]) {
          b.children[1].rotation.y = elapsed * 1.4;
        }
      });

      coordSyncTimer += delta;
      if (coordSyncTimer > 0.25) {
        coordSyncTimer = 0;
        const headingDeg = ((Math.round(-THREE.MathUtils.radToDeg(yawRef.current)) % 360) + 360) % 360;
        setCoords({
          x: Math.round(posRef.current.x),
          z: Math.round(posRef.current.z),
          heading: headingDeg,
        });
      }

      renderer.render(scene, camera);
    });
    scheduler.start();

    return () => {
      scheduler.stop();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('resize', onResize);
      disposeSceneResources(scene);
      renderer.dispose();
    };
  }, [world, profile.graphicsQuality]);

  const holdKey = (code: string, down: boolean) => {
    keysRef.current[code] = down;
  };

  return (
    <div className="relative h-[calc(100vh-3.5rem)] w-full overflow-hidden bg-[#040710]">
      <div ref={mountRef} className="absolute inset-0 h-full w-full cursor-crosshair" />

      {/* Top HUD Bar */}
      <div className="pointer-events-none absolute inset-x-4 top-4 z-10 flex flex-wrap items-start justify-between gap-3 sm:inset-x-6">
        <div className="pointer-events-auto rounded-lg border border-slate-700/80 bg-[#070d1c]/90 px-4 py-3">
          <p className="font-mono text-[10px] uppercase tracking-wider text-amber-400">
            Conceptual 3D Surface Simulation · Not Live Physical Telemetry
          </p>
          <h1 className="mt-0.5 font-display text-lg font-bold text-white">
            {world.name} — {world.siteName}
          </h1>
          <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 font-mono text-[11px] text-slate-300 tabular-nums">
            <span>Gravity: {world.gravity}</span>
            <span>Temp: {world.temperature}</span>
            <span>
              Pos: ({coords.x}m, {coords.z}m) · HDG {coords.heading}°
            </span>
          </div>
        </div>

        {/* World Selector */}
        <div className="pointer-events-auto flex flex-wrap gap-1.5 rounded-lg border border-slate-700/80 bg-[#070d1c]/90 p-1.5">
          {SURFACE_WORLDS.map((w) => (
            <button
              key={w.id}
              type="button"
              onClick={() => setWorldId(w.id)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                w.id === worldId ? 'bg-cyan-400 text-slate-950 font-semibold' : 'text-slate-300 hover:bg-slate-800 hover:text-white'
              }`}
            >
              {w.name}
            </button>
          ))}
        </div>
      </div>

      {/* Bottom Dock: Geographical Features + Movement Pad */}
      <div className="pointer-events-none fixed bottom-4 inset-x-4 z-20 mx-auto flex max-w-[1100px] flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        {/* Selected Geological Feature Briefing */}
        <div className="pointer-events-auto max-w-xl flex-1 rounded-xl border border-slate-700/80 bg-[#070d1c]/94 p-4 shadow-2xl">
          <div className="flex flex-wrap items-center gap-1.5 pb-2.5 border-b border-slate-800">
            {world.features.map((feat) => (
              <button
                key={feat.id}
                type="button"
                onClick={() => {
                  setActiveFeature(feat);
                  teleportRef.current = { x: feat.x, z: feat.z };
                }}
                className={`inline-flex items-center gap-1 rounded px-2.5 py-1 text-xs cursor-pointer ${
                  activeFeature.id === feat.id
                    ? 'bg-cyan-500/20 text-cyan-200 border border-cyan-500/50'
                    : 'bg-slate-900 text-slate-400 hover:text-white'
                }`}
              >
                <MapPin className="h-3 w-3" />
                {feat.name}
              </button>
            ))}
          </div>

          <div className="mt-2.5">
            <p className="text-xs font-medium text-slate-100">{activeFeature.summary}</p>
            <p className="mt-1 text-xs leading-relaxed text-slate-400">{activeFeature.scienceNote}</p>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono text-[11px] text-slate-500">
                Drag canvas to look · WASD / Arrows or D-pad to walk
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() =>
                    addJournalEntry({
                      title: `Surface Field Note: ${activeFeature.name} (${world.name})`,
                      objectRef: world.name,
                      category: 'Surface Exploration',
                      notes: `${activeFeature.summary} ${activeFeature.scienceNote}`,
                    })
                  }
                  className="inline-flex items-center gap-1 rounded border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-slate-200 hover:border-cyan-400/60 cursor-pointer"
                >
                  <BookOpen className="h-3.5 w-3.5" />
                  Save Note
                </button>
                <button
                  type="button"
                  onClick={() =>
                    askCosmoAbout(
                      `Explain the geology and environmental challenges an astronaut would face exploring ${world.siteName} on ${world.name}.`,
                      { section: 'Surface Explorer', selectedObject: `${world.name} (${world.siteName})` }
                    )
                  }
                  className="inline-flex items-center gap-1 rounded bg-cyan-400 px-2.5 py-1.5 text-xs font-semibold text-slate-950 hover:bg-cyan-300 cursor-pointer"
                >
                  <MessageSquare className="h-3.5 w-3.5" />
                  Ask COSMO
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Touch & Mouse First-Person Movement Pad */}
        <div className="pointer-events-auto self-end rounded-xl border border-slate-700/80 bg-[#070d1c]/94 p-3">
          <div className="mb-1.5 flex items-center justify-center gap-1 font-mono text-[10px] text-slate-400">
            <Compass className="h-3 w-3 text-cyan-400" />
            <span>MOVE</span>
          </div>
          <div className="grid grid-cols-3 gap-1">
            <div />
            <button
              type="button"
              aria-label="Move forward"
              onPointerDown={() => holdKey('KeyW', true)}
              onPointerUp={() => holdKey('KeyW', false)}
              onPointerLeave={() => holdKey('KeyW', false)}
              className="flex h-10 w-10 items-center justify-center rounded bg-slate-800 text-white hover:bg-cyan-500 hover:text-slate-950 cursor-pointer"
            >
              <ArrowUp className="h-4 w-4" />
            </button>
            <div />
            <button
              type="button"
              aria-label="Move left"
              onPointerDown={() => holdKey('KeyA', true)}
              onPointerUp={() => holdKey('KeyA', false)}
              onPointerLeave={() => holdKey('KeyA', false)}
              className="flex h-10 w-10 items-center justify-center rounded bg-slate-800 text-white hover:bg-cyan-500 hover:text-slate-950 cursor-pointer"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              aria-label="Move backward"
              onPointerDown={() => holdKey('KeyS', true)}
              onPointerUp={() => holdKey('KeyS', false)}
              onPointerLeave={() => holdKey('KeyS', false)}
              className="flex h-10 w-10 items-center justify-center rounded bg-slate-800 text-white hover:bg-cyan-500 hover:text-slate-950 cursor-pointer"
            >
              <ArrowDown className="h-4 w-4" />
            </button>
            <button
              type="button"
              aria-label="Move right"
              onPointerDown={() => holdKey('KeyD', true)}
              onPointerUp={() => holdKey('KeyD', false)}
              onPointerLeave={() => holdKey('KeyD', false)}
              className="flex h-10 w-10 items-center justify-center rounded bg-slate-800 text-white hover:bg-cyan-500 hover:text-slate-950 cursor-pointer"
            >
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
