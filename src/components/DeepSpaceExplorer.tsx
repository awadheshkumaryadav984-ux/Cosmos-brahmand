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
  Grid,
} from 'lucide-react';
import { DEEP_SPACE_OBJECTS } from '../data/galaxiesAndDeepSpaceData';
import { useCosmoverse } from '../context/CosmoverseContext';
import { DeepSpaceObjectData } from '../types/cosmoverse';
import {
  createLoopScheduler,
  createSpaceRenderer,
  createStarfieldPoints,
  disposeSceneResources,
} from '../utils/threeHelpers';

function createBlackHoleScene(showCurvatureGrid: boolean): {
  group: THREE.Group;
  update: (delta: number, elapsed: number) => void;
  gridMesh: THREE.LineSegments;
} {
  const group = new THREE.Group();

  // 1. Event Horizon (pure light-trapping black sphere)
  const horizon = new THREE.Mesh(
    new THREE.SphereGeometry(2.35, 40, 40),
    new THREE.MeshBasicMaterial({ color: '#000000' })
  );
  group.add(horizon);

  // 2. Relativistic Photon Ring (Fresnel grazing-angle glow)
  const photonMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.BackSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uColor: { value: new THREE.Color('#fdba74') },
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
        float intensity = pow(rim, 3.6) * 1.45;
        gl_FragColor = vec4(uColor, intensity);
      }
    `,
  });
  const photonSphere = new THREE.Mesh(new THREE.SphereGeometry(2.68, 36, 36), photonMat);
  group.add(photonSphere);

  // 3. Swirling Relativistic Accretion Disk (custom GLSL shader)
  const diskMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vPos;
      void main() {
        vUv = uv;
        vPos = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      varying vec2 vUv;
      varying vec3 vPos;
      void main() {
        float r = length(vPos.xy);
        float angle = atan(vPos.y, vPos.x);
        float normR = clamp((r - 3.0) / 7.2, 0.0, 1.0);
        float swirl = sin(angle * 4.0 - uTime * 2.2 + r * 2.4) * 0.5 + 0.5;
        float fine = sin(angle * 11.0 - uTime * 3.8 + r * 5.0) * 0.5 + 0.5;
        float radialFade = smoothstep(0.0, 0.14, normR) * (1.0 - smoothstep(0.62, 1.0, normR));
        vec3 innerHot = vec3(1.0, 0.96, 0.85);
        vec3 midOrange = vec3(0.98, 0.48, 0.12);
        vec3 outerCrimson = vec3(0.55, 0.12, 0.16);
        vec3 col = mix(innerHot, midOrange, smoothstep(0.0, 0.42, normR));
        col = mix(col, outerCrimson, smoothstep(0.42, 0.95, normR));
        // Relativistic Doppler beaming brightening left side
        float doppler = 0.72 + 0.42 * cos(angle + 0.6);
        float alpha = radialFade * (0.42 + 0.45 * swirl + 0.18 * fine);
        gl_FragColor = vec4(col * doppler * 1.2, alpha);
      }
    `,
  });
  const disk = new THREE.Mesh(new THREE.RingGeometry(3.0, 10.2, 96, 12), diskMat);
  disk.rotation.x = Math.PI / 2 - 0.18;
  group.add(disk);

  // 4. Gravitational Lensing Arch (warped far-side accretion light bent over/under horizon)
  const lensingArch = new THREE.Mesh(new THREE.RingGeometry(2.72, 4.95, 72, 6), diskMat);
  lensingArch.rotation.y = 0.25;
  group.add(lensingArch);

  // 5. Spacetime Curvature Gravity Well Grid (toggleable educational mesh)
  const gridPts: THREE.Vector3[] = [];
  const size = 18;
  const step = 1.8;
  const wellY = (x: number, z: number) => {
    const d = Math.hypot(x, z);
    return -3.2 - 14.0 / (d + 2.1);
  };
  for (let x = -size; x <= size; x += step) {
    for (let z = -size; z < size; z += step) {
      gridPts.push(new THREE.Vector3(x, wellY(x, z), z), new THREE.Vector3(x, wellY(x, z + step), z + step));
    }
  }
  for (let z = -size; z <= size; z += step) {
    for (let x = -size; x < size; x += step) {
      gridPts.push(new THREE.Vector3(x, wellY(x, z), z), new THREE.Vector3(x + step, wellY(x + step, z), z));
    }
  }
  const gridMesh = new THREE.LineSegments(
    new THREE.BufferGeometry().setFromPoints(gridPts),
    new THREE.LineBasicMaterial({ color: '#22d3ee', transparent: true, opacity: 0.28 })
  );
  gridMesh.visible = showCurvatureGrid;
  group.add(gridMesh);

  return {
    group,
    gridMesh,
    update: (_delta, elapsed) => {
      diskMat.uniforms.uTime.value = elapsed;
    },
  };
}

function createDeepSpaceObjectScene(
  obj: DeepSpaceObjectData,
  starMultiplier: number,
  showCurvatureGrid: boolean
): {
  group: THREE.Group;
  update: (delta: number, elapsed: number) => void;
  gridMesh?: THREE.LineSegments;
} {
  if (obj.visualType === 'black-hole') {
    return createBlackHoleScene(showCurvatureGrid);
  }

  const group = new THREE.Group();

  if (obj.visualType === 'neutron-star' || obj.visualType === 'pulsar') {
    const core = new THREE.Mesh(
      new THREE.SphereGeometry(1.6, 32, 32),
      new THREE.MeshBasicMaterial({ color: '#e0f2fe' })
    );
    const glow = new THREE.Mesh(
      new THREE.SphereGeometry(2.2, 24, 24),
      new THREE.MeshBasicMaterial({ color: '#38bdf8', transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    group.add(core, glow);

    // Dipole magnetic field rings
    for (let i = 0; i < 6; i++) {
      const torus = new THREE.Mesh(
        new THREE.TorusGeometry(4.2, 0.04, 8, 48),
        new THREE.MeshBasicMaterial({ color: '#60a5fa', transparent: true, opacity: 0.45 })
      );
      torus.rotation.y = (i / 6) * Math.PI;
      torus.position.x = Math.cos((i / 6) * Math.PI) * 2.1;
      torus.position.z = Math.sin((i / 6) * Math.PI) * 2.1;
      group.add(torus);
    }

    // Relativistic polar radiation beams
    const beamGroup = new THREE.Group();
    const beamMat = new THREE.MeshBasicMaterial({
      color: obj.visualType === 'pulsar' ? '#22d3ee' : '#93c5fd',
      transparent: true,
      opacity: 0.55,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const topBeam = new THREE.Mesh(new THREE.ConeGeometry(1.4, 14, 20, 1, true), beamMat);
    topBeam.position.y = 7.5;
    topBeam.rotation.x = Math.PI;
    const botBeam = new THREE.Mesh(new THREE.ConeGeometry(1.4, 14, 20, 1, true), beamMat);
    botBeam.position.y = -7.5;
    beamGroup.add(topBeam, botBeam);
    beamGroup.rotation.z = obj.visualType === 'pulsar' ? 0.55 : 0.22;
    group.add(beamGroup);

    const spinSpeed = obj.visualType === 'pulsar' ? 4.2 : 1.8;
    return {
      group,
      update: (delta) => {
        group.rotation.y += delta * spinSpeed;
      },
    };
  }

  if (obj.visualType === 'supernova') {
    const count = Math.round(4200 * starMultiplier);
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const palette = [new THREE.Color('#fef08a'), new THREE.Color('#fb7185'), new THREE.Color('#38bdf8'), new THREE.Color('#f97316')];
    for (let i = 0; i < count; i++) {
      const u = Math.random();
      const v = Math.random();
      const theta = 2 * Math.PI * u;
      const phi = Math.acos(2 * v - 1);
      const shellR = 3.5 + Math.pow(Math.random(), 0.5) * 6.5 + Math.sin(theta * 5) * 0.8;
      pos[i * 3] = shellR * Math.sin(phi) * Math.cos(theta);
      pos[i * 3 + 1] = shellR * Math.cos(phi);
      pos[i * 3 + 2] = shellR * Math.sin(phi) * Math.sin(theta);
      const c = palette[i % palette.length];
      col[i * 3] = c.r;
      col[i * 3 + 1] = c.g;
      col[i * 3 + 2] = c.b;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const cloud = new THREE.Points(
      geo,
      new THREE.PointsMaterial({ size: 0.28, vertexColors: true, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    const remnant = new THREE.Mesh(new THREE.SphereGeometry(0.65, 20, 20), new THREE.MeshBasicMaterial({ color: '#ffffff' }));
    group.add(cloud, remnant);

    return {
      group,
      update: (delta, elapsed) => {
        const pulse = 1 + Math.sin(elapsed * 0.9) * 0.06;
        cloud.scale.setScalar(pulse);
        group.rotation.y += delta * 0.14;
      },
    };
  }

  if (obj.visualType === 'nebula') {
    const count = Math.round(5200 * starMultiplier);
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const c1 = new THREE.Color('#c084fc');
    const c2 = new THREE.Color('#22d3ee');
    const c3 = new THREE.Color('#f43f5e');
    for (let i = 0; i < count; i++) {
      const t = (i / count - 0.5) * Math.PI * 2;
      const spread = 2.8 + Math.random() * 5.2;
      pos[i * 3] = Math.cos(t) * spread + (Math.random() - 0.5) * 5.5;
      pos[i * 3 + 1] = Math.sin(t * 2) * 3.4 + (Math.random() - 0.5) * 4.5;
      pos[i * 3 + 2] = Math.sin(t) * spread + (Math.random() - 0.5) * 5.5;
      const c = i % 3 === 0 ? c1 : i % 3 === 1 ? c2 : c3;
      col[i * 3] = c.r;
      col[i * 3 + 1] = c.g;
      col[i * 3 + 2] = c.b;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const neb = new THREE.Points(
      geo,
      new THREE.PointsMaterial({ size: 0.45, vertexColors: true, transparent: true, opacity: 0.65, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    group.add(neb);
    return {
      group,
      update: (delta) => {
        group.rotation.y += delta * 0.08;
        group.rotation.z += delta * 0.02;
      },
    };
  }

  if (obj.visualType === 'quasar') {
    const core = new THREE.Mesh(new THREE.SphereGeometry(1.7, 28, 28), new THREE.MeshBasicMaterial({ color: '#ffffff' }));
    const disk = new THREE.Mesh(
      new THREE.RingGeometry(2.2, 8.2, 64),
      new THREE.MeshBasicMaterial({ color: '#818cf8', transparent: true, opacity: 0.72, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    disk.rotation.x = Math.PI / 2 - 0.25;
    const jetMat = new THREE.MeshBasicMaterial({ color: '#38bdf8', transparent: true, opacity: 0.68, blending: THREE.AdditiveBlending, depthWrite: false });
    const jetTop = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.9, 17, 16), jetMat);
    jetTop.position.y = 8.5;
    const jetBot = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.15, 17, 16), jetMat);
    jetBot.position.y = -8.5;
    group.add(core, disk, jetTop, jetBot);
    group.rotation.z = 0.22;
    return {
      group,
      update: (delta) => {
        disk.rotation.z += delta * 1.4;
        group.rotation.y += delta * 0.2;
      },
    };
  }

  if (obj.visualType === 'exoplanet') {
    const star = new THREE.Mesh(new THREE.SphereGeometry(2.6, 32, 32), new THREE.MeshBasicMaterial({ color: '#fbbf24' }));
    const hzRing = new THREE.Mesh(
      new THREE.RingGeometry(6.8, 9.2, 64),
      new THREE.MeshBasicMaterial({ color: '#10b981', transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false })
    );
    hzRing.rotation.x = Math.PI / 2;
    const planetPivot = new THREE.Group();
    const planet = new THREE.Mesh(
      new THREE.SphereGeometry(0.85, 28, 28),
      new THREE.MeshStandardMaterial({ color: '#0ea5e9', roughness: 0.55 })
    );
    planet.position.set(8.0, 0, 0);
    planetPivot.add(planet);
    group.add(star, hzRing, planetPivot);
    return {
      group,
      update: (delta) => {
        planetPivot.rotation.y += delta * 0.75;
      },
    };
  }

  if (obj.visualType === 'dark-matter') {
    // Spiral core surrounded by a translucent dark-matter spherical gravitational halo
    const count = Math.round(3200 * starMultiplier);
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const r = Math.pow(Math.random(), 1.2) * 6.5;
      const a = (i % 2) * Math.PI + r * 0.85 + (Math.random() - 0.5) * 0.6;
      pos[i * 3] = Math.cos(a) * r;
      pos[i * 3 + 1] = (Math.random() - 0.5) * 0.5;
      pos[i * 3 + 2] = Math.sin(a) * r;
    }
    const gGeo = new THREE.BufferGeometry();
    gGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const gal = new THREE.Points(gGeo, new THREE.PointsMaterial({ size: 0.18, color: '#bae6fd' }));
    const halo = new THREE.Mesh(
      new THREE.SphereGeometry(9.5, 28, 28),
      new THREE.MeshBasicMaterial({ color: '#6366f1', wireframe: true, transparent: true, opacity: 0.2 })
    );
    group.add(gal, halo);
    return {
      group,
      update: (delta) => {
        gal.rotation.y += delta * 0.35;
        halo.rotation.y -= delta * 0.08;
      },
    };
  }

  if (obj.visualType === 'dark-energy') {
    const grid = new THREE.Mesh(
      new THREE.IcosahedronGeometry(7.2, 2),
      new THREE.MeshBasicMaterial({ color: '#ec4899', wireframe: true, transparent: true, opacity: 0.35 })
    );
    const nodes = new THREE.Points(
      new THREE.IcosahedronGeometry(7.2, 2),
      new THREE.PointsMaterial({ color: '#fbcfe8', size: 0.35 })
    );
    group.add(grid, nodes);
    return {
      group,
      update: (delta, elapsed) => {
        const sc = 0.85 + ((elapsed * 0.22) % 0.65);
        grid.scale.setScalar(sc);
        nodes.scale.setScalar(sc);
        group.rotation.y += delta * 0.14;
      },
    };
  }

  if (obj.visualType === 'cmb') {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 256;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#0f766e';
    ctx.fillRect(0, 0, 512, 256);
    const colors = ['#1d4ed8', '#0ea5e9', '#10b981', '#facc15', '#f97316'];
    for (let i = 0; i < 600; i++) {
      const x = ((i * 83) % 512);
      const y = ((i * 59) % 256);
      const r = 4 + (i % 14);
      ctx.globalAlpha = 0.35;
      ctx.fillStyle = colors[i % colors.length];
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    const sphere = new THREE.Mesh(
      new THREE.SphereGeometry(5.6, 40, 40),
      new THREE.MeshBasicMaterial({ map: tex })
    );
    group.add(sphere);
    return {
      group,
      update: (delta) => {
        sphere.rotation.y += delta * 0.18;
      },
    };
  }

  if (obj.visualType === 'star-cluster') {
    const count = Math.round(4500 * starMultiplier);
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const c1 = new THREE.Color('#fef08a');
    const c2 = new THREE.Color('#93c5fd');
    for (let i = 0; i < count; i++) {
      const r = Math.pow(Math.random(), 2.2) * 9.5;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      pos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      pos[i * 3 + 1] = r * Math.cos(phi);
      pos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
      const c = i % 3 === 0 ? c2 : c1;
      col[i * 3] = c.r;
      col[i * 3 + 1] = c.g;
      col[i * 3 + 2] = c.b;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    group.add(new THREE.Points(geo, new THREE.PointsMaterial({ size: 0.2, vertexColors: true, blending: THREE.AdditiveBlending, depthWrite: false })));
    return {
      group,
      update: (delta) => {
        group.rotation.y += delta * 0.12;
      },
    };
  }

  // Interstellar Space: Heliosphere bubble + incoming cosmic ray stream
  const helio = new THREE.Mesh(
    new THREE.SphereGeometry(4.2, 28, 28),
    new THREE.MeshBasicMaterial({ color: '#38bdf8', wireframe: true, transparent: true, opacity: 0.25 })
  );
  helio.scale.set(1.4, 0.95, 0.95);
  const sun = new THREE.Mesh(new THREE.SphereGeometry(0.55, 16, 16), new THREE.MeshBasicMaterial({ color: '#fbbf24' }));
  sun.position.x = 1.6;
  const rays = createStarfieldPoints(Math.round(1400 * starMultiplier), 32);
  group.add(helio, sun, rays);
  return {
    group,
    update: (delta) => {
      rays.position.x -= delta * 2.2;
      if (rays.position.x < -12) rays.position.x = 12;
    },
  };
}

export const DeepSpaceExplorer: React.FC = () => {
  const {
    profile,
    selectedTargetId,
    setSelectedTargetId,
    recordDeepSpaceVisit,
    setCosmoContext,
    askCosmoAbout,
    addJournalEntry,
  } = useCosmoverse();

  const [selectedObj, setSelectedObj] = useState<DeepSpaceObjectData>(
    () => DEEP_SPACE_OBJECTS.find((o) => o.id === selectedTargetId) || DEEP_SPACE_OBJECTS[0]
  );
  const [showCurvatureGrid, setShowCurvatureGrid] = useState(true);
  const [infoOpen, setInfoOpen] = useState(false);
  const [dockVisible, setDockVisible] = useState(true);

  const mountRef = useRef<HTMLDivElement | null>(null);
  const gridRef = useRef<THREE.LineSegments | undefined>(undefined);

  useEffect(() => {
    if (!selectedTargetId) return;
    const found = DEEP_SPACE_OBJECTS.find((o) => o.id === selectedTargetId);
    if (found) {
      setSelectedObj(found);
      setInfoOpen(true);
      setSelectedTargetId(null);
    }
  }, [selectedTargetId, setSelectedTargetId]);

  useEffect(() => {
    recordDeepSpaceVisit(selectedObj.id);
    setCosmoContext({
      section: 'Deep Space Observatory',
      selectedObject: selectedObj.name,
      details: `${selectedObj.category} · ${selectedObj.keyMetricLabel}: ${selectedObj.keyMetricValue}`,
    });
  }, [selectedObj, recordDeepSpaceVisit, setCosmoContext]);

  useEffect(() => {
    if (gridRef.current) {
      gridRef.current.visible = showCurvatureGrid;
    }
  }, [showCurvatureGrid]);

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
    camera.position.set(0, 6.5, 19);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.minDistance = 5.5;
    controls.maxDistance = 55;

    scene.add(new THREE.DirectionalLight('#ffffff', 2.0));
    scene.add(new THREE.HemisphereLight('#60a5fa', '#050811', 0.6));

    const bgStars = createStarfieldPoints(Math.round(1800 * qualitySettings.starMultiplier), 220);
    scene.add(bgStars);

    const built = createDeepSpaceObjectScene(selectedObj, qualitySettings.starMultiplier, showCurvatureGrid);
    gridRef.current = built.gridMesh;
    scene.add(built.group);

    const onResize = () => {
      if (!container) return;
      camera.aspect = (container.clientWidth || 1000) / (container.clientHeight || 600);
      camera.updateProjectionMatrix();
      renderer.setSize(container.clientWidth || 1000, container.clientHeight || 600);
    };
    window.addEventListener('resize', onResize);

    const scheduler = createLoopScheduler(renderer, isSoftwareGl, (delta, elapsed) => {
      built.update(delta, elapsed);
      bgStars.rotation.y += delta * 0.004;
      controls.update();
      renderer.render(scene, camera);
    });
    scheduler.start();

    return () => {
      scheduler.stop();
      gridRef.current = undefined;
      window.removeEventListener('resize', onResize);
      controls.dispose();
      disposeSceneResources(scene);
      renderer.dispose();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedObj, profile.graphicsQuality]);

  return (
    <div className="relative h-[calc(100vh-3.5rem)] w-full overflow-hidden bg-[#040710]">
      <div ref={mountRef} className="absolute inset-0 h-full w-full cursor-grab active:cursor-grabbing" />

      {/* Top Left Identity */}
      <div className="pointer-events-none absolute left-4 top-4 z-10 sm:left-6 sm:top-5">
        <p className="font-mono text-[10px] uppercase tracking-wider text-amber-400">
          Interactive Scientific Simulation · Not an Actual Photograph
        </p>
        <h1 className="mt-0.5 font-display text-xl font-bold text-white">{selectedObj.name}</h1>
        <p className="font-mono text-xs text-slate-400">
          {selectedObj.category} · {selectedObj.keyMetricLabel}: {selectedObj.keyMetricValue}
        </p>
      </div>

      {/* Top Right Action Buttons */}
      <div className="absolute right-4 top-4 z-10 flex items-center gap-2 sm:right-6 sm:top-5">
        {selectedObj.visualType === 'black-hole' && (
          <button
            type="button"
            onClick={() => setShowCurvatureGrid((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-md border px-3 py-2 text-xs font-medium cursor-pointer ${
              showCurvatureGrid
                ? 'border-cyan-500/60 bg-cyan-950/60 text-cyan-200'
                : 'border-slate-700 bg-[#080f1e]/92 text-slate-300'
            }`}
          >
            <Grid className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Spacetime Grid: {showCurvatureGrid ? 'On' : 'Off'}</span>
          </button>
        )}
        <button
          type="button"
          onClick={() => setInfoOpen((o) => !o)}
          className="inline-flex items-center gap-1.5 rounded-md border border-cyan-500/50 bg-[#081326]/92 px-3.5 py-2 text-xs font-semibold text-cyan-200 hover:bg-cyan-950/90 cursor-pointer"
        >
          <Info className="h-3.5 w-3.5" />
          Physics Briefing
        </button>
      </div>

      {/* Scientific Inspection Drawer */}
      {infoOpen && (
        <aside className="absolute bottom-28 right-4 top-16 z-20 flex w-[calc(100vw-2rem)] max-w-md flex-col overflow-hidden rounded-xl border border-slate-700/80 bg-[#070d1c]/95 shadow-2xl sm:right-6">
          <div className="flex items-start justify-between gap-3 border-b border-slate-800 px-5 py-4">
            <div>
              <div className="font-mono text-[11px] text-cyan-400">{selectedObj.category}</div>
              <h2 className="mt-0.5 font-display text-2xl font-bold text-white">{selectedObj.name}</h2>
              <p className="mt-1 text-xs text-slate-400">{selectedObj.subtitle}</p>
            </div>
            <button
              type="button"
              onClick={() => setInfoOpen(false)}
              aria-label="Close physics briefing"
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
                    `Explain the astrophysics behind ${selectedObj.name}, including how astronomers observe it and what remains theoretical.`,
                    { section: 'Deep Space Observatory', selectedObject: selectedObj.name }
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
                    title: `Deep Space Study: ${selectedObj.name}`,
                    objectRef: selectedObj.name,
                    category: 'Deep Space',
                    notes: `${selectedObj.subtitle}. ${selectedObj.physicsExplanation}`,
                  })
                }
                className="inline-flex items-center gap-1.5 rounded-md border border-slate-700 bg-slate-900 px-3 py-2 font-medium text-slate-200 hover:border-cyan-400/60 cursor-pointer"
              >
                <BookOpen className="h-3.5 w-3.5" />
                Log to Journal
              </button>
            </div>

            <div>
              <h3 className="font-semibold text-slate-200">Key Structural Components</h3>
              <div className="mt-2 space-y-2">
                {selectedObj.components.map((comp) => (
                  <div key={comp.name} className="rounded-md border border-slate-800 bg-[#0b1326] p-3">
                    <div className="font-semibold text-cyan-300">{comp.name}</div>
                    <p className="mt-0.5 leading-relaxed text-slate-400">{comp.description}</p>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <h3 className="font-semibold text-slate-200">Formation</h3>
              <p className="mt-1 leading-relaxed text-slate-400">{selectedObj.formation}</p>
            </div>

            <div>
              <h3 className="font-semibold text-slate-200">Underlying Physics</h3>
              <p className="mt-1 leading-relaxed text-slate-400">{selectedObj.physicsExplanation}</p>
            </div>

            <div>
              <h3 className="font-semibold text-slate-200">Scientific Observations</h3>
              <p className="mt-1 leading-relaxed text-slate-300">{selectedObj.observations}</p>
            </div>

            <div>
              <h3 className="font-semibold text-slate-200">Key Facts</h3>
              <ul className="mt-1.5 space-y-1.5 text-slate-400 list-disc pl-4">
                {selectedObj.facts.map((f) => (
                  <li key={f}>{f}</li>
                ))}
              </ul>
            </div>
          </div>
        </aside>
      )}

      {/* Collapsible Bottom Selector Dock for all 12 Deep Space Phenomena */}
      <div className="pointer-events-none fixed bottom-4 left-1/2 z-20 flex w-[min(1020px,95vw)] -translate-x-1/2 flex-col items-center">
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
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              {DEEP_SPACE_OBJECTS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setSelectedObj(item);
                    setInfoOpen(true);
                  }}
                  className={`shrink-0 rounded-md px-3 py-1.5 text-xs font-medium cursor-pointer whitespace-nowrap ${
                    selectedObj.id === item.id
                      ? 'bg-cyan-400 text-slate-950 font-semibold'
                      : 'bg-slate-900 text-slate-300 hover:bg-slate-800 hover:text-white'
                  }`}
                >
                  {item.name}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
