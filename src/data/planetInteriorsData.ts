export interface PlanetInteriorLayer {
  name: string;
  radiusRatio: number; // 0..1 outer boundary relative to planet radius
  color: string;
  emissive?: string;
  description: string;
  thicknessLabel: string;
}

export interface PlanetInteriorSpec {
  id: string;
  title: string;
  summary: string;
  coreTempLabel: string;
  layers: PlanetInteriorLayer[];
}

export const PLANET_INTERIORS: Record<string, PlanetInteriorSpec> = {
  sun: {
    id: 'sun',
    title: 'Solar Interior',
    summary: 'Nuclear fusion in the blazing core drives energy outward through radiative and convective plasma zones.',
    coreTempLabel: '~15,000,000 K',
    layers: [
      { name: 'Thermonuclear Core', radiusRatio: 0.25, color: '#fef9c3', emissive: '#fef08a', thicknessLabel: '0–175,000 km', description: 'Fuses ~600 million tons of hydrogen into helium every second.' },
      { name: 'Radiative Zone', radiusRatio: 0.70, color: '#fb923c', emissive: '#f97316', thicknessLabel: '175k–487k km', description: 'Photons bounce randomly for ~100,000+ years escaping dense plasma.' },
      { name: 'Convective Zone', radiusRatio: 0.96, color: '#ea580c', emissive: '#c2410c', thicknessLabel: '487k–696k km', description: 'Giant boiling plasma currents transport heat to the surface.' },
      { name: 'Photosphere', radiusRatio: 1.0, color: '#fde047', emissive: '#f59e0b', thicknessLabel: '~500 km shell', description: 'Visible glowing granulation layer radiating sunlight at ~5,778 K.' },
    ],
  },
  mercury: {
    id: 'mercury',
    title: 'Mercury Interior',
    summary: 'Mercury possesses an oversized metallic iron core making up roughly 85% of the planet’s radius.',
    coreTempLabel: '~2,000 K',
    layers: [
      { name: 'Solid Iron Inner Core', radiusRatio: 0.40, color: '#fef08a', emissive: '#f59e0b', thicknessLabel: '~1,000 km radius', description: 'Solid crystalline iron–nickel alloy under high central pressure.' },
      { name: 'Molten Iron Outer Core', radiusRatio: 0.82, color: '#d97706', emissive: '#b45309', thicknessLabel: '~1,020 km thick', description: 'Liquid iron–sulfur alloy powering Mercury’s weak magnetic field.' },
      { name: 'Thin Silicate Mantle', radiusRatio: 0.96, color: '#78716c', thicknessLabel: '~350 km thick', description: 'Compact rocky shell compressed above the massive metallic core.' },
      { name: 'Cratered Crust', radiusRatio: 1.0, color: '#9ca3af', thicknessLabel: '~35 km thick', description: 'Ancient heavily cratered basaltic silicate regolith.' },
    ],
  },
  venus: {
    id: 'venus',
    title: 'Venus Interior',
    summary: 'Similar in bulk size to Earth, Venus harbors an iron core beneath a thick rocky mantle and volcanic crust.',
    coreTempLabel: '~5,200 K',
    layers: [
      { name: 'Metallic Iron–Nickel Core', radiusRatio: 0.52, color: '#fbbf24', emissive: '#d97706', thicknessLabel: '~3,200 km radius', description: 'Partially or fully molten metallic core with no strong internal dynamo.' },
      { name: 'Silicate Rocky Mantle', radiusRatio: 0.95, color: '#c2410c', emissive: '#7c2d12', thicknessLabel: '~2,800 km thick', description: 'Hot convecting rock feeding widespread shield volcanism.' },
      { name: 'Basaltic Crust & Dense Clouds', radiusRatio: 1.0, color: '#d97706', thicknessLabel: '~20–50 km crust', description: 'Resurfaced by lava plains beneath 92-bar CO₂ and sulfuric acid skies.' },
    ],
  },
  earth: {
    id: 'earth',
    title: 'Earth Interior',
    summary: 'Convection inside Earth’s liquid iron outer core drives the magnetosphere that shields life from solar wind.',
    coreTempLabel: '~5,700 K',
    layers: [
      { name: 'Solid Inner Core', radiusRatio: 0.19, color: '#fef9c3', emissive: '#fde047', thicknessLabel: '1,220 km radius', description: 'Super-dense solid iron–nickel sphere held solid by ~3.6 million atm.' },
      { name: 'Liquid Outer Core', radiusRatio: 0.54, color: '#fb923c', emissive: '#ea580c', thicknessLabel: '2,260 km thick', description: 'Churning molten iron–nickel generating Earth’s protective magnetic field.' },
      { name: 'Silicate Mantle', radiusRatio: 0.96, color: '#991b1b', emissive: '#7f1d1d', thicknessLabel: '2,890 km thick', description: 'Slowly convecting hot rock driving plate tectonics and volcanoes.' },
      { name: 'Oceanic & Continental Crust', radiusRatio: 1.0, color: '#2563eb', thicknessLabel: '5–70 km thick', description: 'Thin rocky shell cradling oceans, continents, and Earth’s biosphere.' },
    ],
  },
  mars: {
    id: 'mars',
    title: 'Mars Interior',
    summary: 'InSight seismic data revealed a large liquid iron–alloy core rich in lighter elements like sulfur and oxygen.',
    coreTempLabel: '~2,100 K',
    layers: [
      { name: 'Liquid Iron–Alloy Core', radiusRatio: 0.53, color: '#f59e0b', emissive: '#b45309', thicknessLabel: '~1,830 km radius', description: 'Surprisingly large molten metallic core enriched with lighter elements.' },
      { name: 'Silicate Mantle', radiusRatio: 0.95, color: '#9a3412', thicknessLabel: '~1,500 km thick', description: 'Dormant rocky mantle that once powered Olympus Mons and Tharsis.' },
      { name: 'Thick Basaltic Crust', radiusRatio: 1.0, color: '#b45309', thicknessLabel: '~24–72 km thick', description: 'Iron-oxide dusted rocky crust carved by Valles Marineris and dry deltas.' },
    ],
  },
  jupiter: {
    id: 'jupiter',
    title: 'Jupiter Interior',
    summary: 'Extreme pressure compresses hydrogen into a vast conducting ocean of liquid metallic hydrogen.',
    coreTempLabel: '~20,000 K',
    layers: [
      { name: 'Fuzzy Heavy-Element Core', radiusRatio: 0.25, color: '#e2e8f0', emissive: '#60a5fa', thicknessLabel: '~15–20 Earth masses', description: 'Dilute high-pressure blend of rock, metals, and superheated ices.' },
      { name: 'Liquid Metallic Hydrogen', radiusRatio: 0.78, color: '#60a5fa', emissive: '#1d4ed8', thicknessLabel: '~40,000 km thick', description: 'Electrically conducting quantum fluid powering Jupiter’s massive magnetosphere.' },
      { name: 'Molecular Hydrogen Layer', radiusRatio: 0.97, color: '#d97706', thicknessLabel: '~14,000 km thick', description: 'Supercritical fluid transitioning smoothly into gaseous cloud decks.' },
      { name: 'Ammonia Cloud Tops', radiusRatio: 1.0, color: '#f59e0b', thicknessLabel: '~100 km visible deck', description: 'Turbulent jet streams, storms, and the centuries-old Great Red Spot.' },
    ],
  },
  saturn: {
    id: 'saturn',
    title: 'Saturn Interior',
    summary: 'Saturn’s low average density is less than liquid water due to its vast envelope of hydrogen and helium.',
    coreTempLabel: '~11,700 K',
    layers: [
      { name: 'Dense Rock–Ice Core', radiusRatio: 0.28, color: '#cbd5e1', emissive: '#94a3b8', thicknessLabel: '~9–22 Earth masses', description: 'Compressed silicates, metals, and dense water–ammonia ices.' },
      { name: 'Liquid Metallic Hydrogen', radiusRatio: 0.60, color: '#93c5fd', emissive: '#3b82f6', thicknessLabel: '~20,000 km thick', description: 'Conducting hydrogen shell generating Saturn’s axisymmetric magnetic field.' },
      { name: 'Liquid Molecular Hydrogen', radiusRatio: 0.96, color: '#d6bc8e', thicknessLabel: '~21,000 km thick', description: 'Warm supercritical hydrogen–helium fluid enveloping the deep core.' },
      { name: 'Banded Golden Haze', radiusRatio: 1.0, color: '#e5d4a6', thicknessLabel: 'Outer atmosphere', description: 'Fast zonal winds and ammonia clouds crowned by its iconic ring plane.' },
    ],
  },
  uranus: {
    id: 'uranus',
    title: 'Uranus Interior',
    summary: 'An ice giant dominated by a dense supercritical ocean of water, ammonia, and methane ices.',
    coreTempLabel: '~5,000 K',
    layers: [
      { name: 'Silicate–Nickel Core', radiusRatio: 0.22, color: '#94a3b8', thicknessLabel: '~0.55 Earth masses', description: 'Compact rocky center beneath enormous fluid-ice pressures.' },
      { name: 'Supercritical Ice Mantle', radiusRatio: 0.80, color: '#0284c7', emissive: '#0369a1', thicknessLabel: '~15,000 km thick', description: 'Hot, dense, electrically conducting water–ammonia–methane fluid.' },
      { name: 'Hydrogen–Helium–Methane Atmosphere', radiusRatio: 1.0, color: '#67e8f9', thicknessLabel: '~5,000 km thick', description: 'Methane absorbs red light, giving Uranus its pale cyan hue.' },
    ],
  },
  neptune: {
    id: 'neptune',
    title: 'Neptune Interior',
    summary: 'Internal heat radiates more than twice the energy Neptune absorbs from the distant Sun, fueling supersonic winds.',
    coreTempLabel: '~5,400 K',
    layers: [
      { name: 'Rocky Iron–Silicate Core', radiusRatio: 0.24, color: '#cbd5e1', thicknessLabel: '~1.2 Earth masses', description: 'High-pressure rocky core possibly surrounded by diamond rain layers.' },
      { name: 'Water–Ammonia–Methane Mantle', radiusRatio: 0.80, color: '#1d4ed8', emissive: '#1e40af', thicknessLabel: '~14,000 km thick', description: 'Superheated ionic ocean driving Neptune’s tilted magnetic dynamo.' },
      { name: 'Deep Azure Atmosphere', radiusRatio: 1.0, color: '#3b82f6', thicknessLabel: '~5,000 km thick', description: 'High-altitude methane cirrus streaks swept by >2,000 km/h winds.' },
    ],
  },
};

export function getPlanetInteriorSpec(
  planetId: string,
  style?: 'rocky' | 'ocean' | 'desert' | 'volcanic' | 'ice' | 'gas' | 'lush'
): PlanetInteriorSpec {
  if (PLANET_INTERIORS[planetId]) return PLANET_INTERIORS[planetId];
  if (style === 'gas') return PLANET_INTERIORS.jupiter;
  if (style === 'ice') return PLANET_INTERIORS.neptune;
  if (style === 'volcanic') return PLANET_INTERIORS.venus;
  return PLANET_INTERIORS.earth;
}
