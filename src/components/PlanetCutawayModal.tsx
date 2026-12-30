import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { X, Layers, Thermometer } from 'lucide-react';
import { getPlanetInteriorSpec, PlanetInteriorSpec } from '../data/planetInteriorsData';
import {
  createPlanetaryTextureMaps,
  createPlanetCutawayGroup,
  PlanetVisualStyle,
} from '../utils/planetBuilder';
import {
  attachStudioEnvironment,
  createLoopScheduler,
  createSpaceRenderer,
  createStarfieldPoints,
  disposeSceneResources,
} from '../utils/threeHelpers';
import { GraphicsQuality } from '../types/cosmoverse';

interface PlanetCutawayModalProps {
  open: boolean;
  onClose: () => void;
  planetId: string;
  planetName: string;
  style: PlanetVisualStyle;
  baseColor: string;
  secondaryColor: string;
  customTextureDataUrl?: string;
  graphicsQuality: GraphicsQuality;
}

export const PlanetCutawayModal: React.FC<PlanetCutawayModalProps> = ({
  open,
  onClose,
  planetId,
  planetName,
  style,
  baseColor,
  secondaryColor,
  customTextureDataUrl,
  graphicsQuality,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const spec: PlanetInteriorSpec = getPlanetInteriorSpec(
    planetId,
    (['rocky', 'ocean', 'desert', 'volcanic', 'ice', 'gas', 'lush'].includes(style)
      ? style
      : undefined) as 'rocky' | 'ocean' | 'desert' | 'volcanic' | 'ice' | 'gas' | 'lush' | undefined
  );
  const [selectedLayerIdx, setSelectedLayerIdx] = useState(0);

  useEffect(() => {
    setSelectedLayerIdx(0);
  }, [planetId, open]);

  useEffect(() => {
    if (!open) return;
    const container = mountRef.current;
    if (!container) return;

    const { renderer, isSoftwareGl, qualitySettings } = createSpaceRenderer(
      container,
      graphicsQuality
    );

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#040812');
    const envTex = attachStudioEnvironment(renderer, scene);

    const camera = new THREE.PerspectiveCamera(
      42,
      (container.clientWidth || 560) / (container.clientHeight || 420),
      0.1,
      100
    );
    camera.position.set(4.6, 2.2, 5.2);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.minDistance = 4.2;
    controls.maxDistance = 12;

    const key = new THREE.DirectionalLight('#fff8eb', 2.4);
    key.position.set(8, 6, 8);
    scene.add(key);
    scene.add(new THREE.HemisphereLight('#93c5fd', '#0b1020', 0.75));
    scene.add(createStarfieldPoints(600, 60));

    const maps = createPlanetaryTextureMaps({
      seed: 137 + planetName.length * 19,
      style,
      baseColor,
      secondaryColor,
      width: graphicsQuality === 'low' ? 384 : 512,
      cloudCoverage: 0,
      maxAnisotropy: renderer.capabilities.getMaxAnisotropy(),
    });

    const cutawayGroup = createPlanetCutawayGroup(
      2.2,
      maps.albedoMap,
      spec,
      qualitySettings.sphereSegments
    );
    // Angle the open (-X, +Z) quadrant directly toward the default (+X, +Z) camera
    cutawayGroup.rotation.y = Math.PI * 0.72;
    scene.add(cutawayGroup);

    // If the user uploaded a custom surface image, swap it onto the outer cutaway shell
    let customTex: THREE.Texture | null = null;
    if (customTextureDataUrl) {
      const loader = new THREE.TextureLoader();
      loader.load(customTextureDataUrl, (loaded) => {
        loaded.colorSpace = THREE.SRGBColorSpace;
        customTex = loaded;
        const firstMesh = cutawayGroup.children[0] as THREE.Mesh | undefined;
        if (firstMesh && firstMesh.material instanceof THREE.MeshStandardMaterial) {
          firstMesh.material.map = loaded;
          firstMesh.material.needsUpdate = true;
        }
      });
    }

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || 560;
      const h = container.clientHeight || 420;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    const scheduler = createLoopScheduler(renderer, isSoftwareGl, (delta) => {
      cutawayGroup.rotation.y += delta * 0.14;
      controls.update();
      renderer.render(scene, camera);
    });
    scheduler.start();

    return () => {
      scheduler.stop();
      window.removeEventListener('resize', onResize);
      controls.dispose();
      maps.dispose();
      customTex?.dispose();
      envTex.dispose();
      disposeSceneResources(scene);
      renderer.dispose();
    };
  }, [open, planetId, planetName, style, baseColor, secondaryColor, customTextureDataUrl, graphicsQuality, spec]);

  if (!open) return null;

  const activeLayer = spec.layers[selectedLayerIdx] || spec.layers[0];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${planetName} 3D Interior Cutaway`}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 px-3 py-5 sm:px-6"
      onClick={onClose}
    >
      <div
        className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-xl border border-slate-700/90 bg-[#070d1c] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-slate-800 px-5 py-4">
          <div>
            <p className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-amber-400">
              <Layers className="h-3.5 w-3.5" />
              3D Planetary Interior Cross-Section
            </p>
            <h2 className="mt-0.5 font-display text-2xl font-bold text-white">
              {planetName} — Internal Structure
            </h2>
            <p className="mt-1 text-xs text-slate-400">{spec.summary}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close interior cutaway"
            className="rounded p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="grid flex-1 grid-cols-1 overflow-y-auto md:grid-cols-12">
          {/* Interactive 3D Cutaway Viewport */}
          <div className="relative h-[320px] bg-[#040812] md:col-span-7 md:h-auto md:min-h-[420px]">
            <div ref={mountRef} className="h-full w-full cursor-grab active:cursor-grabbing" />
            <div className="pointer-events-none absolute bottom-3 left-3 right-3 flex items-center justify-between font-mono text-[10px] text-slate-400">
              <span>Drag to orbit · Scroll to zoom</span>
              <span className="inline-flex items-center gap-1 rounded bg-[#070d1c]/90 px-2 py-0.5 text-amber-300 border border-slate-800">
                <Thermometer className="h-3 w-3" />
                Core: {spec.coreTempLabel}
              </span>
            </div>
          </div>

          {/* Layer Breakdown Legend */}
          <div className="border-t border-slate-800 p-5 md:col-span-5 md:border-l md:border-t-0 flex flex-col justify-between gap-4">
            <div className="space-y-2.5">
              <div className="font-mono text-[11px] uppercase tracking-wider text-slate-400">
                Concentric Layers ({spec.layers.length})
              </div>
              {spec.layers.map((layer, idx) => {
                const active = idx === selectedLayerIdx;
                return (
                  <button
                    key={layer.name}
                    type="button"
                    onClick={() => setSelectedLayerIdx(idx)}
                    className={`flex w-full items-start gap-3 rounded-lg border p-3 text-left transition-colors cursor-pointer ${
                      active
                        ? 'border-cyan-400/70 bg-cyan-950/30'
                        : 'border-slate-800 bg-[#050811] hover:border-slate-700'
                    }`}
                  >
                    <span
                      className="mt-0.5 h-3.5 w-3.5 shrink-0 rounded-full border border-white/25"
                      style={{ backgroundColor: layer.color }}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-1">
                        <span className="text-xs font-semibold text-white">{layer.name}</span>
                        <span className="font-mono text-[10px] text-cyan-300">{layer.thicknessLabel}</span>
                      </div>
                      <p className="mt-1 text-[11px] leading-relaxed text-slate-400">
                        {layer.description}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>

            {activeLayer && (
              <div className="rounded-lg border border-slate-800 bg-[#050811] p-3 text-[11px] text-slate-300">
                <strong className="text-white">{activeLayer.name}</strong> spans roughly{' '}
                <span className="font-mono text-cyan-300">
                  {Math.round(activeLayer.radiusRatio * 100)}%
                </span>{' '}
                of the body’s radius from center ({activeLayer.thicknessLabel}).
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
