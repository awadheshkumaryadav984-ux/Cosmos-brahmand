import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import {
  Compass,
  Orbit,
  Sparkles,
  Telescope,
  Wand2,
  GraduationCap,
  Flag,
  MessageSquare,
  Globe,
  FolderKanban,
  User,
  Footprints,
  Rocket,
  Search,
  ChevronRight,
} from 'lucide-react';
import { useCosmoverse } from '../context/CosmoverseContext';
import { getAstronautRank, SPACE_MISSIONS } from '../data/academyAndMissionsData';
import { GraphicsQuality, NavDestination } from '../types/cosmoverse';
import {
  attachStudioEnvironment,
  createLoopScheduler,
  createProceduralPlanetTexture,
  createProceduralRingTexture,
  createSpaceRenderer,
  createStarfieldPoints,
  disposeSceneResources,
} from '../utils/threeHelpers';

const BRIDGE_DESTINATIONS: {
  id: NavDestination;
  title: string;
  subtitle: string;
  icon: React.FC<{ className?: string }>;
  group: 'Explore' | 'Create & Learn' | 'Command';
}[] = [
  {
    id: 'journey',
    title: 'Journey Mode',
    subtitle: 'Continuous zero-loading flight from Earth to distant galaxies',
    icon: Compass,
    group: 'Explore',
  },
  {
    id: 'solar-system',
    title: 'Solar System Explorer',
    subtitle: 'Interactive 3D Sun, 8 planets, moons, rings & travel simulator',
    icon: Orbit,
    group: 'Explore',
  },
  {
    id: 'galaxies',
    title: 'Galaxy Explorer',
    subtitle: '3D Milky Way, Andromeda, M51 & Cosmic Scale zoom-out',
    icon: Sparkles,
    group: 'Explore',
  },
  {
    id: 'deep-space',
    title: 'Deep Space',
    subtitle: '3D Black Hole lensing, neutron stars, supernovae & nebulae',
    icon: Telescope,
    group: 'Explore',
  },
  {
    id: 'surface',
    title: 'First-Person Surface',
    subtitle: 'Walk across simulated Moon, Mars, Mercury & Titan landscapes',
    icon: Footprints,
    group: 'Explore',
  },
  {
    id: 'studio',
    title: 'Universe Creation Studio',
    subtitle: 'Build custom 3D stars, planets, galaxies & solar systems with AI',
    icon: Wand2,
    group: 'Create & Learn',
  },
  {
    id: 'academy',
    title: 'Space Academy',
    subtitle: '10 astronomy modules, glossary, checkpoints & interactive quizzes',
    icon: GraduationCap,
    group: 'Create & Learn',
  },
  {
    id: 'missions',
    title: 'Space Missions',
    subtitle: '7 guided orbital & deep-space directives with XP and badges',
    icon: Flag,
    group: 'Create & Learn',
  },
  {
    id: 'mission-designer',
    title: 'Design a Space Mission',
    subtitle: 'Configure propulsion, instruments & launch orbital trajectories',
    icon: Rocket,
    group: 'Create & Learn',
  },
  {
    id: 'cosmo',
    title: 'COSMO AI Assistant',
    subtitle: 'Ultra-fast streaming science officer covering global space agencies & astrophysics',
    icon: MessageSquare,
    group: 'Command',
  },
  {
    id: 'discovery',
    title: 'Space Discovery Center',
    subtitle: 'ISRO, Roscosmos, ESA, CNSA, JAXA, NASA & live public space archives',
    icon: Globe,
    group: 'Command',
  },
  {
    id: 'my-universe',
    title: 'My Universe',
    subtitle: 'Manage, duplicate, rename & launch your saved fictional worlds',
    icon: FolderKanban,
    group: 'Command',
  },
  {
    id: 'profile',
    title: 'Astronaut Profile',
    subtitle: 'Rank progress, badges, discovery journal & local backup',
    icon: User,
    group: 'Command',
  },
];

export const SpaceshipBridge: React.FC = () => {
  const { profile, navigateTo, setGraphicsQuality, setSearchOpen } = useCosmoverse();
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const pointerRef = useRef({ x: 0, y: 0 });

  const { current: rank, next: nextRank } = getAstronautRank(profile.xp);
  const nextMission =
    SPACE_MISSIONS.find((m) => !profile.completedMissions.includes(m.id)) || SPACE_MISSIONS[0];

  useEffect(() => {
    const container = canvasMountRef.current;
    if (!container) return;

    const { renderer, isSoftwareGl, qualitySettings } = createSpaceRenderer(
      container,
      profile.graphicsQuality
    );

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#040710');
    scene.fog = new THREE.FogExp2('#040710', 0.0042);

    const envTex = attachStudioEnvironment(renderer, scene);

    const camera = new THREE.PerspectiveCamera(
      48,
      (container.clientWidth || 1200) / (container.clientHeight || 600),
      0.1,
      400
    );
    camera.position.set(0, 1.2, 13.5);

    // Three-point celestial lighting
    const sunKey = new THREE.DirectionalLight('#fff3d6', 2.4);
    sunKey.position.set(18, 9, 10);
    scene.add(sunKey);

    const coolFill = new THREE.HemisphereLight('#38bdf8', '#090d1a', 0.55);
    scene.add(coolFill);

    const rimLight = new THREE.DirectionalLight('#6366f1', 0.9);
    rimLight.position.set(-14, -5, -8);
    scene.add(rimLight);

    // Starfield
    const stars = createStarfieldPoints(Math.round(1600 * qualitySettings.starMultiplier), 180);
    scene.add(stars);

    // Distant procedural nebula cloud particle band
    const nebulaCount = Math.round(650 * qualitySettings.starMultiplier);
    const nebPos = new Float32Array(nebulaCount * 3);
    const nebCol = new Float32Array(nebulaCount * 3);
    const c1 = new THREE.Color('#3b82f6');
    const c2 = new THREE.Color('#7c3aed');
    const c3 = new THREE.Color('#06b6d4');
    for (let i = 0; i < nebulaCount; i++) {
      const t = (i / nebulaCount - 0.5) * 2;
      nebPos[i * 3] = t * 55 + (Math.random() - 0.5) * 18;
      nebPos[i * 3 + 1] = Math.sin(t * 2.4) * 9 + (Math.random() - 0.5) * 14 + 4;
      nebPos[i * 3 + 2] = -68 - Math.random() * 25;
      const pick = i % 3 === 0 ? c1 : i % 3 === 1 ? c2 : c3;
      nebCol[i * 3] = pick.r;
      nebCol[i * 3 + 1] = pick.g;
      nebCol[i * 3 + 2] = pick.b;
    }
    const nebGeo = new THREE.BufferGeometry();
    nebGeo.setAttribute('position', new THREE.BufferAttribute(nebPos, 3));
    nebGeo.setAttribute('color', new THREE.BufferAttribute(nebCol, 3));
    const nebMat = new THREE.PointsMaterial({
      size: 2.8,
      vertexColors: true,
      transparent: true,
      opacity: 0.32,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const nebula = new THREE.Points(nebGeo, nebMat);
    scene.add(nebula);

    // Hero foreground ringed planet visible outside the panoramic cockpit window
    const planetGroup = new THREE.Group();
    planetGroup.position.set(5.4, -1.6, -6.5);
    planetGroup.rotation.z = THREE.MathUtils.degToRad(21);

    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const planetTex = createProceduralPlanetTexture({
      seed: 109,
      baseColor: '#1e40af',
      secondaryColor: '#0e7490',
      style: 'ocean',
      waterCoverage: 0.72,
      cloudCoverage: 0.45,
      cloudColor: '#e0f2fe',
      size: qualitySettings.textureSize,
      maxAnisotropy: maxAniso,
    });

    const planetMesh = new THREE.Mesh(
      new THREE.SphereGeometry(4.6, qualitySettings.sphereSegments, qualitySettings.sphereSegments),
      new THREE.MeshStandardMaterial({
        map: planetTex,
        roughness: 0.58,
        metalness: 0.08,
      })
    );
    planetGroup.add(planetMesh);

    // Atmospheric Fresnel glow shell
    const atmosMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.BackSide,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uColor: { value: new THREE.Color('#38bdf8') },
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
        varying vec3 vNormal;
        varying vec3 vViewPos;
        void main() {
          float rim = 1.0 - max(0.0, dot(normalize(vViewPos), vNormal));
          float glow = pow(rim, 3.0) * 0.85;
          gl_FragColor = vec4(uColor, glow);
        }
      `,
    });
    const atmosMesh = new THREE.Mesh(
      new THREE.SphereGeometry(4.92, qualitySettings.sphereSegments, qualitySettings.sphereSegments),
      atmosMat
    );
    planetGroup.add(atmosMesh);

    // Planetary Ring
    const ringTex = createProceduralRingTexture('#bae6fd', 77);
    const ringGeo = new THREE.RingGeometry(5.8, 9.4, 72);
    const posAttr = ringGeo.attributes.position;
    const uvAttr = ringGeo.attributes.uv;
    const v3 = new THREE.Vector3();
    for (let i = 0; i < posAttr.count; i++) {
      v3.fromBufferAttribute(posAttr, i);
      const u = (v3.length() - 5.8) / (9.4 - 5.8);
      uvAttr.setXY(i, u, 0.5);
    }
    const ringMesh = new THREE.Mesh(
      ringGeo,
      new THREE.MeshStandardMaterial({
        map: ringTex,
        transparent: true,
        side: THREE.DoubleSide,
        roughness: 0.7,
        metalness: 0.1,
        depthWrite: false,
      })
    );
    ringMesh.rotation.x = Math.PI / 2;
    planetGroup.add(ringMesh);
    scene.add(planetGroup);

    // Secondary distant golden moon
    const moonGroup = new THREE.Group();
    moonGroup.position.set(-7.5, 3.2, -16);
    const moonTex = createProceduralPlanetTexture({
      seed: 314,
      baseColor: '#d97706',
      secondaryColor: '#92400e',
      style: 'rocky',
      craterDensity: 0.65,
      size: 256,
    });
    const moonMesh = new THREE.Mesh(
      new THREE.SphereGeometry(1.4, 24, 24),
      new THREE.MeshStandardMaterial({ map: moonTex, roughness: 0.85, metalness: 0.05 })
    );
    moonGroup.add(moonMesh);
    scene.add(moonGroup);

    // Subtle spacecraft orbital beacon ring (3-part composite spacecraft hull silhouette outside window)
    const stationGroup = new THREE.Group();
    stationGroup.position.set(-5.2, -2.4, -2.5);
    const hub = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.24, 1.35, 16),
      new THREE.MeshStandardMaterial({ color: '#cbd5e1', metalness: 0.82, roughness: 0.25 })
    );
    const habRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.72, 0.075, 12, 36),
      new THREE.MeshStandardMaterial({ color: '#94a3b8', metalness: 0.78, roughness: 0.3 })
    );
    habRing.rotation.x = Math.PI / 2;
    const solarPanelL = new THREE.Mesh(
      new THREE.BoxGeometry(1.5, 0.03, 0.38),
      new THREE.MeshStandardMaterial({ color: '#1d4ed8', metalness: 0.45, roughness: 0.25, emissive: '#0c4a6e', emissiveIntensity: 0.4 })
    );
    solarPanelL.position.set(0, 0.45, 0);
    const dish = new THREE.Mesh(
      new THREE.ConeGeometry(0.22, 0.16, 16, 1, true),
      new THREE.MeshStandardMaterial({ color: '#f8fafc', metalness: 0.6, roughness: 0.35, side: THREE.DoubleSide })
    );
    dish.position.set(0, -0.78, 0);
    dish.rotation.x = Math.PI;
    stationGroup.add(hub, habRing, solarPanelL, dish);
    stationGroup.rotation.set(0.35, 0.2, -0.25);
    scene.add(stationGroup);

    const onPointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      pointerRef.current.x = ((e.clientX - rect.left) / Math.max(1, rect.width) - 0.5) * 2;
      pointerRef.current.y = ((e.clientY - rect.top) / Math.max(1, rect.height) - 0.5) * 2;
    };
    container.addEventListener('pointermove', onPointerMove);

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || 1000;
      const h = container.clientHeight || 540;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    const scheduler = createLoopScheduler(renderer, isSoftwareGl, (delta, elapsed) => {
      planetMesh.rotation.y += delta * 0.08;
      moonMesh.rotation.y += delta * 0.05;
      stationGroup.rotation.y += delta * 0.22;
      stars.rotation.y += delta * 0.008;
      nebula.rotation.z = Math.sin(elapsed * 0.05) * 0.04;

      const targetX = pointerRef.current.x * 1.1;
      const targetY = 1.2 - pointerRef.current.y * 0.65;
      camera.position.x = THREE.MathUtils.damp(camera.position.x, targetX, 3.5, delta);
      camera.position.y = THREE.MathUtils.damp(camera.position.y, targetY, 3.5, delta);
      camera.lookAt(1.6, -0.4, -6.5);

      renderer.render(scene, camera);
    });
    scheduler.start();

    return () => {
      scheduler.stop();
      container.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('resize', onResize);
      envTex.dispose();
      disposeSceneResources(scene);
      renderer.dispose();
    };
  }, [profile.graphicsQuality]);

  return (
    <div className="min-h-[calc(100vh-3.5rem)] bg-[#050811]">
      {/* Panoramic Spaceship Cockpit Observation Viewport */}
      <section className="relative h-[460px] sm:h-[520px] w-full overflow-hidden border-b border-slate-800/80">
        <div ref={canvasMountRef} className="absolute inset-0 h-full w-full" />

        {/* Subtle spacecraft observation frame geometry (non-occluding perimeter struts) */}
        <svg
          className="pointer-events-none absolute inset-0 h-full w-full opacity-35"
          viewBox="0 0 1440 520"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path d="M0 0 L240 62 L1200 62 L1440 0" fill="none" stroke="#38bdf8" strokeWidth="1" />
          <path d="M0 520 L210 470 L1230 470 L1440 520" fill="none" stroke="#38bdf8" strokeWidth="1" />
          <line x1="240" y1="62" x2="210" y2="470" stroke="#1e293b" strokeWidth="1.5" />
          <line x1="1200" y1="62" x2="1230" y2="470" stroke="#1e293b" strokeWidth="1.5" />
        </svg>

        {/* Measured readability scrim on left for hero typography */}
        <div
          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#050811]/90 via-[#050811]/55 to-transparent"
          aria-hidden="true"
        />

        {/* Bridge Command Overlay Content */}
        <div className="relative z-10 mx-auto flex h-full max-w-[1440px] flex-col justify-between px-4 py-8 sm:px-6 sm:py-10">
          {/* Top Bridge Strip: Astronaut Summary & Utility Controls */}
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3 text-xs text-slate-300">
              <img
                src="/src/assets/images/astronaut_emblem_crest_1797045849936.jpg"
                alt="COSMOVERSE Astronaut Crest"
                referrerPolicy="no-referrer"
                className="h-9 w-9 rounded-full border border-cyan-500/40 object-cover"
              />
              <div>
                <div className="font-semibold text-white">{profile.callsign}</div>
                <div className="font-mono text-[11px] text-slate-400">
                  {rank.title} · {profile.xp} XP · {profile.completedMissions.length}/{SPACE_MISSIONS.length} Missions
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => setSearchOpen(true)}
                className="inline-flex items-center gap-2 rounded-md border border-slate-700/90 bg-[#091022]/90 px-3.5 py-2 text-xs font-medium text-slate-200 hover:border-cyan-400/60 hover:text-white transition-colors cursor-pointer"
              >
                <Search className="h-3.5 w-3.5 text-cyan-400" />
                <span>Search Cosmos</span>
                <span className="hidden sm:inline font-mono text-[10px] text-slate-500">Ctrl K</span>
              </button>

              {/* Graphics Quality Selector */}
              <div
                className="inline-flex items-center rounded-md border border-slate-800 bg-[#091022]/90 p-0.5 text-xs"
                role="group"
                aria-label="3D graphics quality"
              >
                {(['low', 'medium', 'high'] as GraphicsQuality[]).map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => setGraphicsQuality(q)}
                    className={`rounded px-2.5 py-1 capitalize transition-colors cursor-pointer ${
                      profile.graphicsQuality === q
                        ? 'bg-cyan-400 text-slate-950 font-semibold'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Focal Hero Anchor */}
          <div className="max-w-2xl">
            <p className="font-mono text-xs tracking-[0.2em] text-cyan-400 uppercase">
              Explore · Discover · Create
            </p>
            <h1 className="mt-2 font-display text-3xl sm:text-5xl font-bold leading-tight text-white">
              The Universe Is Not Just Something You Observe. It’s Something You Explore.
            </h1>
            <p className="mt-3 max-w-xl text-sm sm:text-base leading-relaxed text-slate-300">
              Command your orbital observatory across a 3D Solar System, distant galaxies, relativistic black holes, real NASA archives, and an AI-assisted Universe Creation Studio.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => navigateTo('journey', { skipTransit: true })}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-md bg-cyan-400 px-5 py-2.5 text-sm font-semibold text-slate-950 hover:bg-cyan-300 transition-colors cursor-pointer"
              >
                <Compass className="h-4 w-4" />
                Start Journey
              </button>
              <button
                type="button"
                onClick={() => navigateTo('solar-system')}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-md border border-slate-600 bg-[#0b1326]/90 px-5 py-2.5 text-sm font-medium text-slate-100 hover:border-cyan-400/60 hover:text-white transition-colors cursor-pointer"
              >
                <Orbit className="h-4 w-4 text-cyan-400" />
                Solar System
              </button>
              <button
                type="button"
                onClick={() => navigateTo('studio')}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-md border border-slate-700 bg-[#0b1326]/80 px-5 py-2.5 text-sm font-medium text-slate-200 hover:border-cyan-400/60 hover:text-white transition-colors cursor-pointer"
              >
                <Wand2 className="h-4 w-4 text-cyan-400" />
                Creation Studio
              </button>
            </div>
          </div>

          {/* Bottom Observation Telemetry Summary Row */}
          <div className="hidden sm:flex items-center justify-between gap-6 border-t border-slate-800/70 pt-3 text-xs text-slate-400">
            <div className="flex items-center gap-5 font-mono tabular-nums">
              <span>Bodies Surveyed: {profile.visitedPlanets.length}/9</span>
              <span>Galaxies Logged: {profile.visitedGalaxies.length}/8</span>
              <span>Custom Worlds: {profile.creations.length}</span>
              <span>Academy Modules: {profile.completedLessons.length}/10</span>
            </div>
            <button
              type="button"
              onClick={() => navigateTo(nextMission.targetDestination)}
              className="inline-flex items-center gap-1.5 text-cyan-300 hover:text-cyan-200 transition-colors cursor-pointer"
            >
              <span>Active Directive: {nextMission.code} — {nextMission.title}</span>
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </section>

      {/* Full-Width Exploration Stats & Mission Strip */}
      <section className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-lg border border-slate-800/90 bg-[#0a1020] p-4">
            <div className="text-xs text-slate-400">Astronaut Standing</div>
            <div className="mt-1 font-display text-xl font-semibold text-white">{rank.title}</div>
            <div className="mt-1 font-mono text-xs text-cyan-400 tabular-nums">
              {profile.xp} XP {nextRank ? `/ ${nextRank.minXp} XP to ${nextRank.title}` : '· Max Rank'}
            </div>
          </div>

          <div className="rounded-lg border border-slate-800/90 bg-[#0a1020] p-4">
            <div className="text-xs text-slate-400">Active Space Mission</div>
            <div className="mt-1 font-display text-lg font-semibold text-white truncate">{nextMission.title}</div>
            <button
              type="button"
              onClick={() => navigateTo('missions')}
              className="mt-1 inline-flex items-center gap-1 text-xs text-cyan-400 hover:text-cyan-300 cursor-pointer"
            >
              View mission briefing <ChevronRight className="h-3 w-3" />
            </button>
          </div>

          <div className="rounded-lg border border-slate-800/90 bg-[#0a1020] p-4">
            <div className="text-xs text-slate-400">Personal Universe Library</div>
            <div className="mt-1 font-mono text-xl font-semibold text-white tabular-nums">
              {profile.creations.length} Saved {profile.creations.length === 1 ? 'Creation' : 'Creations'}
            </div>
            <button
              type="button"
              onClick={() => navigateTo('my-universe')}
              className="mt-1 inline-flex items-center gap-1 text-xs text-cyan-400 hover:text-cyan-300 cursor-pointer"
            >
              Open My Universe <ChevronRight className="h-3 w-3" />
            </button>
          </div>

          <div className="rounded-lg border border-slate-800/90 bg-[#0a1020] p-4">
            <div className="text-xs text-slate-400">Real Observatory Feeds</div>
            <div className="mt-1 font-display text-lg font-semibold text-white">NASA Open Data</div>
            <button
              type="button"
              onClick={() => navigateTo('discovery')}
              className="mt-1 inline-flex items-center gap-1 text-xs text-cyan-400 hover:text-cyan-300 cursor-pointer"
            >
              Browse APOD & Exoplanets <ChevronRight className="h-3 w-3" />
            </button>
          </div>
        </div>

        {/* Central Spaceship Navigation Console — All 12 Ship Modules */}
        <div className="mt-10">
          <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-800/80 pb-4">
            <div>
              <h2 className="font-display text-2xl font-bold text-white">Navigation Console</h2>
              <p className="mt-1 text-sm text-slate-400">
                Select any destination deck to engage orbital transit.
              </p>
            </div>
            <p className="font-mono text-xs text-slate-500">
              13 Interactive Modules · Real-Time 3D WebGL &amp; COSMO AI
            </p>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {BRIDGE_DESTINATIONS.map((dest) => {
              const Icon = dest.icon;
              return (
                <button
                  key={dest.id}
                  type="button"
                  onClick={() => navigateTo(dest.id)}
                  className="group flex flex-col justify-between rounded-lg border border-slate-800/90 bg-[#090f1d] p-5 text-left transition-all duration-150 hover:border-cyan-400/60 hover:bg-[#0d162b] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <Icon className="h-5 w-5 text-cyan-400 group-hover:text-cyan-300 transition-colors" />
                      <span className="font-mono text-[11px] text-slate-500">{dest.group}</span>
                    </div>
                    <h3 className="mt-3.5 font-display text-lg font-semibold text-slate-100 group-hover:text-white">
                      {dest.title}
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
                      {dest.subtitle}
                    </p>
                  </div>
                  <div className="mt-4 flex items-center gap-1 text-xs font-medium text-cyan-400 group-hover:text-cyan-300">
                    <span>Engage</span>
                    <ChevronRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
};
