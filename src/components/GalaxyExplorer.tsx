import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import {
  ChevronDown,
  ChevronUp,
  Info,
  X,
  MessageSquare,
  BookOpen,
  ZoomOut,
  Sparkles,
} from 'lucide-react';
import { COSMIC_SCALE_STEPS, GALAXIES_DATA } from '../data/galaxiesAndDeepSpaceData';
import { useCosmoverse } from '../context/CosmoverseContext';
import { GalaxyData } from '../types/cosmoverse';
import {
  createLoopScheduler,
  createProceduralPlanetTexture,
  createSpaceRenderer,
  createStarfieldPoints,
  disposeSceneResources,
} from '../utils/threeHelpers';

function buildGalaxyPoints(galaxy: GalaxyData, starCount: number): THREE.Group {
  const group = new THREE.Group();
  const positions = new Float32Array(starCount * 3);
  const colors = new Float32Array(starCount * 3);

  const coreCol = new THREE.Color(galaxy.visualConfig.coreColor);
  const outerCol = new THREE.Color(galaxy.visualConfig.outerColor);
  const nebCol = new THREE.Color(galaxy.visualConfig.nebulaTint);
  const tmpCol = new THREE.Color();

  const radius = 12;
  const arms = galaxy.visualConfig.arms;
  const spread = galaxy.visualConfig.spread;

  for (let i = 0; i < starCount; i++) {
    const t = Math.pow(Math.random(), 1.35);
    const r = t * radius;

    let x = 0;
    let y = 0;
    let z = 0;

    if (galaxy.classification === 'Elliptical' || galaxy.classification === 'Dwarf') {
      const u = Math.random();
      const v = Math.random();
      const theta = 2 * Math.PI * u;
      const phi = Math.acos(2 * v - 1);
      const er = Math.pow(Math.random(), 1.7) * radius * (galaxy.classification === 'Dwarf' ? 0.65 : 0.95);
      x = er * Math.sin(phi) * Math.cos(theta);
      y = er * Math.cos(phi) * galaxy.visualConfig.ellipticalRatio;
      z = er * Math.sin(phi) * Math.sin(theta) * (galaxy.classification === 'Dwarf' ? 1.35 : 0.92);
    } else if (galaxy.classification === 'Irregular') {
      const clusterAngle = (i % 5) * 1.25;
      const cx = Math.cos(clusterAngle) * 3.8;
      const cz = Math.sin(clusterAngle) * 3.2;
      x = cx + (Math.random() - 0.5) * 8.5;
      y = (Math.random() - 0.5) * 2.8;
      z = cz + (Math.random() - 0.5) * 8.5;
    } else {
      const armIndex = i % arms;
      const armAngle = (armIndex / arms) * Math.PI * 2;
      const spinAngle = r * (galaxy.id === 'sombrero' ? 0.52 : 0.68);
      const randomX = (Math.random() - 0.5) * spread * (1 + r * 0.42);
      const randomZ = (Math.random() - 0.5) * spread * (1 + r * 0.42);
      const verticalThick = galaxy.id === 'sombrero' ? 0.42 + (1 - t) * 2.1 : 0.25 + (1 - t) * 0.85;
      const randomY = (Math.random() - 0.5) * verticalThick;

      if (galaxy.classification === 'Barred Spiral' && r < 3.4) {
        x = (Math.random() - 0.5) * 6.4;
        y = (Math.random() - 0.5) * 0.9;
        z = (Math.random() - 0.5) * 1.7;
      } else {
        x = Math.cos(armAngle + spinAngle) * r + randomX;
        y = randomY;
        z = Math.sin(armAngle + spinAngle) * r + randomZ;
      }
    }

    positions[i * 3] = x;
    positions[i * 3 + 1] = y;
    positions[i * 3 + 2] = z;

    if (i % 7 === 0 && t > 0.25) {
      tmpCol.copy(nebCol);
    } else {
      tmpCol.copy(coreCol).lerp(outerCol, Math.min(1, t * 1.15));
    }
    colors[i * 3] = tmpCol.r;
    colors[i * 3 + 1] = tmpCol.g;
    colors[i * 3 + 2] = tmpCol.b;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

  const mat = new THREE.PointsMaterial({
    size: 0.19,
    vertexColors: true,
    transparent: true,
    opacity: 0.92,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  const points = new THREE.Points(geo, mat);
  group.add(points);

  // Central Galactic Bulge Glow
  const coreSphere = new THREE.Mesh(
    new THREE.SphereGeometry(galaxy.id === 'sombrero' ? 1.85 : 1.15, 24, 24),
    new THREE.MeshBasicMaterial({
      color: galaxy.visualConfig.coreColor,
      transparent: true,
      opacity: 0.55,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  group.add(coreSphere);

  if (galaxy.id === 'sombrero') {
    group.rotation.x = 0.14;
  } else {
    group.rotation.x = 0.42;
  }

  return group;
}

function buildCosmicScaleScene(mode: string, starMultiplier: number): THREE.Group {
  const group = new THREE.Group();

  if (mode === 'earth') {
    const tex = createProceduralPlanetTexture({
      seed: 101,
      baseColor: '#2563eb',
      secondaryColor: '#16a34a',
      style: 'earth',
      cloudCoverage: 0.5,
      size: 512,
    });
    const earth = new THREE.Mesh(
      new THREE.SphereGeometry(4.2, 36, 36),
      new THREE.MeshStandardMaterial({ map: tex, roughness: 0.65 })
    );
    const halo = new THREE.Mesh(
      new THREE.SphereGeometry(4.5, 28, 28),
      new THREE.MeshBasicMaterial({ color: '#38bdf8', transparent: true, opacity: 0.16, side: THREE.BackSide, blending: THREE.AdditiveBlending })
    );
    group.add(earth, halo);
  } else if (mode === 'solar') {
    const sun = new THREE.Mesh(
      new THREE.SphereGeometry(1.4, 24, 24),
      new THREE.MeshBasicMaterial({ color: '#f59e0b' })
    );
    group.add(sun);
    const radii = [2.6, 3.8, 5.2, 6.8, 9.2, 11.4, 13.5, 15.2];
    const cols = ['#94a3b8', '#eab308', '#38bdf8', '#dc2626', '#d97706', '#fde68a', '#67e8f9', '#3b82f6'];
    radii.forEach((r, idx) => {
      const pts: THREE.Vector3[] = [];
      for (let s = 0; s <= 72; s++) {
        const a = (s / 72) * Math.PI * 2;
        pts.push(new THREE.Vector3(Math.cos(a) * r, 0, Math.sin(a) * r));
      }
      group.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: '#334155', transparent: true, opacity: 0.65 })));
      const p = new THREE.Mesh(
        new THREE.SphereGeometry(idx >= 4 ? 0.36 : 0.2, 14, 14),
        new THREE.MeshBasicMaterial({ color: cols[idx] })
      );
      p.position.set(Math.cos(idx * 1.2) * r, 0, Math.sin(idx * 1.2) * r);
      group.add(p);
    });
    group.rotation.x = 0.45;
  } else if (mode === 'milkyway') {
    group.add(buildGalaxyPoints(GALAXIES_DATA[0], Math.round(7000 * starMultiplier)));
  } else if (mode === 'localgroup') {
    const mw = buildGalaxyPoints(GALAXIES_DATA[0], Math.round(2800 * starMultiplier));
    mw.scale.setScalar(0.38);
    mw.position.set(-5.2, -1.2, 1.5);
    const m31 = buildGalaxyPoints(GALAXIES_DATA[1], Math.round(3600 * starMultiplier));
    m31.scale.setScalar(0.5);
    m31.position.set(5.4, 1.8, -2.5);
    m31.rotation.z = 0.55;
    const m33 = buildGalaxyPoints(GALAXIES_DATA[2], Math.round(1400 * starMultiplier));
    m33.scale.setScalar(0.24);
    m33.position.set(1.2, -3.5, 4.5);
    group.add(mw, m31, m33);
  } else {
    // Cosmic Web filaments for Galaxy Clusters & Observable Universe
    const nodeCount = mode === 'universe' ? 85 : 42;
    const nodes: THREE.Vector3[] = [];
    for (let i = 0; i < nodeCount; i++) {
      const u = Math.random();
      const v = Math.random();
      const theta = 2 * Math.PI * u;
      const phi = Math.acos(2 * v - 1);
      const rad = (mode === 'universe' ? 14 : 11) * Math.cbrt(Math.random());
      nodes.push(new THREE.Vector3(rad * Math.sin(phi) * Math.cos(theta), rad * Math.cos(phi), rad * Math.sin(phi) * Math.sin(theta)));
    }
    const linePts: THREE.Vector3[] = [];
    for (let i = 0; i < nodes.length; i++) {
      for (let j = i + 1; j < nodes.length; j++) {
        if (nodes[i].distanceTo(nodes[j]) < (mode === 'universe' ? 5.6 : 6.4)) {
          linePts.push(nodes[i], nodes[j]);
        }
      }
    }
    const webLine = new THREE.LineSegments(
      new THREE.BufferGeometry().setFromPoints(linePts),
      new THREE.LineBasicMaterial({
        color: mode === 'universe' ? '#a855f7' : '#38bdf8',
        transparent: true,
        opacity: 0.42,
      })
    );
    group.add(webLine);

    const clusterPts = new Float32Array(nodes.length * 3);
    nodes.forEach((n, idx) => {
      clusterPts[idx * 3] = n.x;
      clusterPts[idx * 3 + 1] = n.y;
      clusterPts[idx * 3 + 2] = n.z;
    });
    const ptGeo = new THREE.BufferGeometry();
    ptGeo.setAttribute('position', new THREE.BufferAttribute(clusterPts, 3));
    group.add(
      new THREE.Points(
        ptGeo,
        new THREE.PointsMaterial({
          size: mode === 'universe' ? 0.55 : 0.72,
          color: mode === 'universe' ? '#f472b6' : '#7dd3fc',
          transparent: true,
          opacity: 0.92,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      )
    );

    if (mode === 'universe') {
      const horizon = new THREE.Mesh(
        new THREE.SphereGeometry(15.2, 32, 32),
        new THREE.MeshBasicMaterial({ color: '#38bdf8', wireframe: true, transparent: true, opacity: 0.08 })
      );
      group.add(horizon);
    }
  }

  return group;
}

export const GalaxyExplorer: React.FC = () => {
  const {
    profile,
    selectedTargetId,
    setSelectedTargetId,
    recordGalaxyVisit,
    setCosmoContext,
    askCosmoAbout,
    addJournalEntry,
  } = useCosmoverse();

  const [tab, setTab] = useState<'atlas' | 'scale'>('atlas');
  const [classFilter, setClassFilter] = useState<string>('All');
  const [selectedGalaxy, setSelectedGalaxy] = useState<GalaxyData>(
    () => GALAXIES_DATA.find((g) => g.id === selectedTargetId) || GALAXIES_DATA[0]
  );
  const [scaleIndex, setScaleIndex] = useState(2); // Milky Way default when switching to Cosmic Scale
  const [infoOpen, setInfoOpen] = useState(false);
  const [dockVisible, setDockVisible] = useState(true);

  const mountRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!selectedTargetId) return;
    const found = GALAXIES_DATA.find((g) => g.id === selectedTargetId);
    if (found) {
      setTab('atlas');
      setSelectedGalaxy(found);
      setInfoOpen(true);
      setSelectedTargetId(null);
    }
  }, [selectedTargetId, setSelectedTargetId]);

  useEffect(() => {
    if (tab === 'atlas') {
      recordGalaxyVisit(selectedGalaxy.id);
      setCosmoContext({
        section: 'Galaxy Explorer',
        selectedObject: selectedGalaxy.name,
        details: `${selectedGalaxy.classification}, Diameter ${selectedGalaxy.diameterLy}, Distance ${selectedGalaxy.distanceFromEarth}`,
      });
    } else {
      const step = COSMIC_SCALE_STEPS[scaleIndex];
      setCosmoContext({
        section: 'Cosmic Scale Explorer',
        selectedObject: step.title,
        details: `${step.scaleLabel} (${step.lightTravelTime})`,
      });
    }
  }, [tab, selectedGalaxy, scaleIndex, recordGalaxyVisit, setCosmoContext]);

  const filteredGalaxies =
    classFilter === 'All'
      ? GALAXIES_DATA
      : GALAXIES_DATA.filter((g) =>
          classFilter === 'Spiral'
            ? g.classification === 'Spiral' || g.classification === 'Barred Spiral'
            : g.classification === classFilter
        );

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const { renderer, isSoftwareGl, qualitySettings } = createSpaceRenderer(
      container,
      profile.graphicsQuality
    );

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#040710');

    const camera = new THREE.PerspectiveCamera(
      48,
      (container.clientWidth || 1200) / (container.clientHeight || 660),
      0.1,
      500
    );
    camera.position.set(0, 11, 22);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.minDistance = 6;
    controls.maxDistance = 65;

    const key = new THREE.DirectionalLight('#ffffff', 2.2);
    key.position.set(15, 12, 14);
    scene.add(key);
    scene.add(new THREE.HemisphereLight('#60a5fa', '#090e1c', 0.6));

    const bgStars = createStarfieldPoints(Math.round(1400 * qualitySettings.starMultiplier), 220);
    scene.add(bgStars);

    let activeGroup: THREE.Group;
    if (tab === 'atlas') {
      const count = Math.round(9200 * qualitySettings.starMultiplier);
      activeGroup = buildGalaxyPoints(selectedGalaxy, count);
    } else {
      activeGroup = buildCosmicScaleScene(COSMIC_SCALE_STEPS[scaleIndex].mode, qualitySettings.starMultiplier);
    }
    scene.add(activeGroup);

    const onResize = () => {
      if (!container) return;
      camera.aspect = (container.clientWidth || 1000) / (container.clientHeight || 600);
      camera.updateProjectionMatrix();
      renderer.setSize(container.clientWidth || 1000, container.clientHeight || 600);
    };
    window.addEventListener('resize', onResize);

    const scheduler = createLoopScheduler(renderer, isSoftwareGl, (delta) => {
      activeGroup.rotation.y += delta * 0.09;
      bgStars.rotation.y -= delta * 0.004;
      controls.update();
      renderer.render(scene, camera);
    });
    scheduler.start();

    return () => {
      scheduler.stop();
      window.removeEventListener('resize', onResize);
      controls.dispose();
      disposeSceneResources(scene);
      renderer.dispose();
    };
  }, [tab, selectedGalaxy, scaleIndex, profile.graphicsQuality]);

  const activeScaleStep = COSMIC_SCALE_STEPS[scaleIndex];

  return (
    <div className="relative h-[calc(100vh-3.5rem)] w-full overflow-hidden bg-[#040710]">
      <div ref={mountRef} className="absolute inset-0 h-full w-full cursor-grab active:cursor-grabbing" />

      {/* Top Left Identity + Mode Switch */}
      <div className="pointer-events-none absolute left-4 top-4 z-10 flex flex-col gap-2 sm:left-6 sm:top-5">
        <div>
          <h1 className="font-display text-lg sm:text-xl font-bold text-white">
            {tab === 'atlas' ? selectedGalaxy.name : `Cosmic Scale: ${activeScaleStep.title}`}
          </h1>
          <p className="font-mono text-[11px] text-slate-400">
            Artistic 3D astronomical representation · Drag to orbit, scroll to zoom
          </p>
        </div>

        <div className="pointer-events-auto inline-flex w-fit rounded-md border border-slate-700/80 bg-[#070d1c]/92 p-0.5 text-xs">
          <button
            type="button"
            onClick={() => setTab('atlas')}
            className={`inline-flex items-center gap-1.5 rounded px-3 py-1.5 cursor-pointer ${
              tab === 'atlas' ? 'bg-cyan-400 text-slate-950 font-semibold' : 'text-slate-300 hover:text-white'
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" />
            Galaxy Atlas
          </button>
          <button
            type="button"
            onClick={() => setTab('scale')}
            className={`inline-flex items-center gap-1.5 rounded px-3 py-1.5 cursor-pointer ${
              tab === 'scale' ? 'bg-cyan-400 text-slate-950 font-semibold' : 'text-slate-300 hover:text-white'
            }`}
          >
            <ZoomOut className="h-3.5 w-3.5" />
            Cosmic Scale
          </button>
        </div>
      </div>

      {/* Top Right Data Drawer Button */}
      {tab === 'atlas' && (
        <div className="absolute right-4 top-4 z-10 sm:right-6 sm:top-5">
          <button
            type="button"
            onClick={() => setInfoOpen((o) => !o)}
            className="inline-flex items-center gap-1.5 rounded-md border border-cyan-500/50 bg-[#081326]/92 px-3.5 py-2 text-xs font-semibold text-cyan-200 hover:bg-cyan-950/90 cursor-pointer"
          >
            <Info className="h-3.5 w-3.5" />
            Galaxy Dossier
          </button>
        </div>
      )}

      {/* Galaxy Scientific Dossier Drawer */}
      {tab === 'atlas' && infoOpen && (
        <aside className="absolute bottom-28 right-4 top-16 z-20 flex w-[calc(100vw-2rem)] max-w-md flex-col overflow-hidden rounded-xl border border-slate-700/80 bg-[#070d1c]/95 shadow-2xl sm:right-6">
          <div className="flex items-start justify-between gap-3 border-b border-slate-800 px-5 py-4">
            <div>
              <div className="font-mono text-[11px] text-cyan-400">
                {selectedGalaxy.catalogId} · {selectedGalaxy.classification}
              </div>
              <h2 className="mt-0.5 font-display text-2xl font-bold text-white">{selectedGalaxy.name}</h2>
            </div>
            <button
              type="button"
              onClick={() => setInfoOpen(false)}
              aria-label="Close galaxy dossier"
              className="rounded p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4 text-xs">
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() =>
                  askCosmoAbout(
                    `Explain the structure, star formation, and major discoveries about ${selectedGalaxy.name}.`,
                    { section: 'Galaxy Explorer', selectedObject: selectedGalaxy.name }
                  )
                }
                className="inline-flex items-center gap-1.5 rounded-md bg-cyan-400 px-3 py-2 font-semibold text-slate-950 hover:bg-cyan-300 cursor-pointer"
              >
                <MessageSquare className="h-3.5 w-3.5" />
                Ask COSMO
              </button>
              <button
                type="button"
                onClick={() =>
                  addJournalEntry({
                    title: `Galaxy Observation: ${selectedGalaxy.name}`,
                    objectRef: selectedGalaxy.name,
                    category: 'Galaxies',
                    notes: `${selectedGalaxy.classification} galaxy (${selectedGalaxy.diameterLy}), distance ${selectedGalaxy.distanceFromEarth}. ${selectedGalaxy.structure}`,
                  })
                }
                className="inline-flex items-center gap-1.5 rounded-md border border-slate-700 bg-slate-900 px-3 py-2 font-medium text-slate-200 hover:border-cyan-400/60 cursor-pointer"
              >
                <BookOpen className="h-3.5 w-3.5" />
                Log to Journal
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 border-y border-slate-800/80 py-3">
              <div>
                <div className="text-slate-500">Approximate Diameter</div>
                <div className="mt-0.5 font-mono text-slate-100">{selectedGalaxy.diameterLy}</div>
              </div>
              <div>
                <div className="text-slate-500">Distance from Earth</div>
                <div className="mt-0.5 font-mono text-slate-100">{selectedGalaxy.distanceFromEarth}</div>
              </div>
              <div className="col-span-2">
                <div className="text-slate-500">Estimated Star Population</div>
                <div className="mt-0.5 font-mono text-slate-100">{selectedGalaxy.starPopulation}</div>
              </div>
            </div>

            <div>
              <h3 className="font-semibold text-slate-200">Structure</h3>
              <p className="mt-1 leading-relaxed text-slate-400">{selectedGalaxy.structure}</p>
            </div>

            <div>
              <h3 className="font-semibold text-slate-200">Key Characteristics</h3>
              <ul className="mt-1.5 space-y-1.5 text-slate-400 list-disc pl-4">
                {selectedGalaxy.characteristics.map((c) => (
                  <li key={c}>{c}</li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="font-semibold text-slate-200">Notable Astronomical Objects</h3>
              <p className="mt-1 text-slate-400">{selectedGalaxy.notableObjects.join(' · ')}</p>
            </div>

            <div>
              <h3 className="font-semibold text-slate-200">Scientific Discoveries</h3>
              <ul className="mt-1.5 space-y-1.5 text-slate-400 list-disc pl-4">
                {selectedGalaxy.discoveries.map((d) => (
                  <li key={d}>{d}</li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="font-semibold text-slate-200">Interesting Facts</h3>
              <ul className="mt-1.5 space-y-1.5 text-slate-400 list-disc pl-4">
                {selectedGalaxy.facts.map((f) => (
                  <li key={f}>{f}</li>
                ))}
              </ul>
            </div>
          </div>
        </aside>
      )}

      {/* Unified Collapsible Bottom Dock */}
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
          <div className="pointer-events-auto w-full rounded-xl border border-slate-700/80 bg-[#070d1c]/94 p-3.5 shadow-2xl">
            {tab === 'atlas' ? (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-800/80">
                  <span className="text-xs text-slate-400">Galaxy Classification</span>
                  <div className="flex flex-wrap gap-1 text-xs">
                    {['All', 'Spiral', 'Elliptical', 'Irregular', 'Dwarf'].map((cls) => (
                      <button
                        key={cls}
                        type="button"
                        onClick={() => setClassFilter(cls)}
                        className={`rounded px-2.5 py-1 cursor-pointer ${
                          classFilter === cls ? 'bg-slate-700 text-white font-semibold' : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        {cls}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="mt-2.5 flex items-center gap-1.5 overflow-x-auto">
                  {filteredGalaxies.map((g) => (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => {
                        setSelectedGalaxy(g);
                        setInfoOpen(true);
                      }}
                      className={`shrink-0 rounded-md px-3 py-1.5 text-xs font-medium cursor-pointer whitespace-nowrap ${
                        selectedGalaxy.id === g.id
                          ? 'bg-cyan-400 text-slate-950 font-semibold'
                          : 'bg-slate-900 text-slate-300 hover:bg-slate-800 hover:text-white'
                      }`}
                    >
                      {g.name}
                    </button>
                  ))}
                </div>
              </>
            ) : (
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="font-mono text-xs text-cyan-400">
                      {activeScaleStep.scaleLabel} · {activeScaleStep.diameterMeters} · Light Travel: {activeScaleStep.lightTravelTime}
                    </div>
                    <p className="mt-1 text-xs text-slate-200">{activeScaleStep.summary}</p>
                    <p className="mt-1 text-xs text-slate-400">{activeScaleStep.scienceDetail}</p>
                  </div>
                </div>
                <div className="mt-3 flex items-center gap-1.5 overflow-x-auto pt-2 border-t border-slate-800/80">
                  {COSMIC_SCALE_STEPS.map((step, idx) => (
                    <button
                      key={step.id}
                      type="button"
                      onClick={() => setScaleIndex(idx)}
                      className={`shrink-0 rounded-md px-3 py-1.5 text-xs font-medium cursor-pointer whitespace-nowrap ${
                        scaleIndex === idx
                          ? 'bg-cyan-400 text-slate-950 font-semibold'
                          : 'bg-slate-900 text-slate-300 hover:bg-slate-800 hover:text-white'
                      }`}
                    >
                      {idx + 1}. {step.title}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
