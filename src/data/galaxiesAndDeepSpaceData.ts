import { CosmicScaleStep, DeepSpaceObjectData, GalaxyData } from '../types/cosmoverse';

export const GALAXIES_DATA: GalaxyData[] = [
  {
    id: 'milky-way',
    name: 'Milky Way',
    catalogId: 'Home Galaxy · SBbc',
    classification: 'Barred Spiral',
    diameterLy: '~105,700 light-years',
    distanceFromEarth: '0 ly (Solar System sits ~26,670 ly from core)',
    starPopulation: '100 – 400 billion stars',
    structure:
      'A prominent barred spiral featuring a central stellar bar, four major spiral arms (Perseus, Scutum-Centaurus, Sagittarius, Norma), the local Orion Spur, and a surrounding dark matter halo.',
    characteristics: [
      'Central supermassive black hole Sagittarius A* (~4.3 million solar masses)',
      'Thin star-forming disk surrounded by an older thick disk and ~150 globular clusters',
      'Gravitationally bound within the Local Group alongside Andromeda and Triangulum',
    ],
    notableObjects: ['Sagittarius A*', 'Orion Nebula (M42)', 'Carina Nebula', 'Omega Centauri'],
    discoveries: [
      'Event Horizon Telescope captured the first direct shadow image of Sagittarius A* in 2022',
      'ESA Gaia mission mapped precise positions and velocities of over 1.8 billion Milky Way stars',
    ],
    facts: [
      'Our Solar System takes about 230 million years — one "Galactic Year" — to orbit the galactic center.',
      'The Milky Way and Andromeda are approaching each other at ~110 km/s and are projected to merge in ~4.5 billion years.',
    ],
    visualConfig: {
      arms: 4,
      coreColor: '#fef08a',
      outerColor: '#38bdf8',
      nebulaTint: '#a855f7',
      spread: 0.52,
      ellipticalRatio: 1,
    },
  },
  {
    id: 'andromeda',
    name: 'Andromeda Galaxy',
    catalogId: 'Messier 31 (M31) · SA(s)b',
    classification: 'Spiral',
    diameterLy: '~152,000 – 220,000 light-years',
    distanceFromEarth: '2.537 million light-years',
    starPopulation: '~1 trillion stars',
    structure:
      'The largest spiral galaxy in the Local Group, featuring sweeping dust lanes, a bright double-peaked eccentric nuclear star cluster, and over 450 globular clusters.',
    characteristics: [
      'Most distant astronomical object easily visible to the unaided human eye under dark skies',
      'Hosts a central supermassive black hole estimated at 100–200 million solar masses',
      'Surrounded by satellite dwarf galaxies including M32 and M110',
    ],
    notableObjects: ['M32 & M110 satellites', 'Mayall II (G1) globular cluster', 'P1/P2 double nucleus'],
    discoveries: [
      'Edwin Hubble’s 1923 Cepheid variable measurements in M31 proved galaxies exist beyond the Milky Way',
      'Hubble Space Telescope’s PHAT survey resolved over 100 million individual stars in Andromeda’s disk',
    ],
    facts: [
      'Although Andromeda appears tiny to the naked eye, its full faint disk spans six times the apparent width of the Full Moon.',
      'Even during the future Milky Way–Andromeda merger, individual stars are so far apart that direct stellar collisions will be exceedingly rare.',
    ],
    visualConfig: {
      arms: 2,
      coreColor: '#fde68a',
      outerColor: '#60a5fa',
      nebulaTint: '#c084fc',
      spread: 0.44,
      ellipticalRatio: 1,
    },
  },
  {
    id: 'triangulum',
    name: 'Triangulum Galaxy',
    catalogId: 'Messier 33 (M33) · SA(s)cd',
    classification: 'Spiral',
    diameterLy: '~61,100 light-years',
    distanceFromEarth: '2.73 million light-years',
    starPopulation: '~40 billion stars',
    structure:
      'A pure, unbarred face-on spiral galaxy packed with luminous H II star-forming regions and loosely wound bluish spiral arms.',
    characteristics: [
      'Third-largest member of the Local Group',
      'Exceptionally high star-formation rate per unit area compared to Andromeda',
      'No confirmed central supermassive black hole above ~1,500 solar masses',
    ],
    notableObjects: ['NGC 604 (giant star-forming nebula 1,500 ly wide)', 'M33 X-7 stellar black hole binary'],
    discoveries: [
      'NGC 604 in M33 is nearly 40 times larger than our Orion Nebula and contains over 200 brilliant young O-type stars',
    ],
    facts: [
      'Triangulum is likely gravitationally perturbed by Andromeda, evidenced by subtle hydrogen gas bridges.',
    ],
    visualConfig: {
      arms: 3,
      coreColor: '#e0f2fe',
      outerColor: '#22d3ee',
      nebulaTint: '#f472b6',
      spread: 0.66,
      ellipticalRatio: 1,
    },
  },
  {
    id: 'whirlpool',
    name: 'Whirlpool Galaxy',
    catalogId: 'Messier 51a (NGC 5194) · SA(s)bc',
    classification: 'Spiral',
    diameterLy: '~76,900 light-years',
    distanceFromEarth: '31 million light-years',
    starPopulation: '~160 billion stars',
    structure:
      'Textbook grand-design spiral galaxy whose crisp logarithmic arms are amplified by tidal gravitational interactions with its companion galaxy NGC 5195.',
    characteristics: [
      'First galaxy in which spiral structure was visually identified (Lord Rosse, 1845)',
      'Active Seyfert 2 galactic nucleus shrouded by an obscuring dust torus',
      'Striking contrast between crimson star-forming knots and blue supergiant clusters',
    ],
    notableObjects: ['Companion galaxy NGC 5195', 'Tidal bridge of stars and gas', 'Supernova SN 2011dh site'],
    discoveries: [
      'JWST MIRI and NIRCam mapped intricate filamentary dust skeletons weaving across M51’s spiral arms',
    ],
    facts: [
      'Astronomers use M51 as a primary laboratory to study density wave theory in spiral arms.',
    ],
    visualConfig: {
      arms: 2,
      coreColor: '#fef3c7',
      outerColor: '#38bdf8',
      nebulaTint: '#fb7185',
      spread: 0.36,
      ellipticalRatio: 1,
    },
  },
  {
    id: 'sombrero',
    name: 'Sombrero Galaxy',
    catalogId: 'Messier 104 (NGC 4594) · SA(s)a',
    classification: 'Spiral',
    diameterLy: '~49,000 – 50,000 light-years',
    distanceFromEarth: '31.1 million light-years',
    starPopulation: '~100 billion stars',
    structure:
      'Viewed nearly edge-on (6° tilt), combining an unusually luminous spherical stellar bulge with a razor-sharp symmetric ring of dark interstellar dust.',
    characteristics: [
      'Rich swarm of ~2,000 globular clusters — over 10× more than the Milky Way',
      'Central black hole estimated at ~1 billion solar masses',
      'Spitzer & JWST infrared observations show dual elliptical halo + spiral disk traits',
    ],
    notableObjects: ['Symmetric outer dust ring', 'Billion-solar-mass LINER core'],
    discoveries: [
      'JWST MIRI (2024) revealed clumpy polycyclic aromatic hydrocarbon dust structures along the outer ring instead of smooth filaments',
    ],
    facts: [
      'Its dramatic silhouette resembles a wide-brimmed hat, earning the nickname Sombrero Galaxy.',
    ],
    visualConfig: {
      arms: 2,
      coreColor: '#fffbeb',
      outerColor: '#f59e0b',
      nebulaTint: '#94a3b8',
      spread: 0.24,
      ellipticalRatio: 1,
    },
  },
  {
    id: 'messier-87',
    name: 'Messier 87',
    catalogId: 'M87 (Virgo A) · E0p',
    classification: 'Elliptical',
    diameterLy: '~132,000 – 240,000 light-years',
    distanceFromEarth: '53.5 million light-years',
    starPopulation: '~1+ trillion stars',
    structure:
      'Supergiant elliptical galaxy dominating the Virgo Cluster, composed primarily of older golden stars moving in three-dimensional randomized orbits without spiral arms.',
    characteristics: [
      'Hosts M87*, a 6.5-billion-solar-mass supermassive black hole',
      'Launches a relativistic plasma jet extending nearly 5,000 light-years into space',
      'Surrounded by an extraordinary ~12,000 globular clusters',
    ],
    notableObjects: ['M87* Black Hole', '5,000-ly Relativistic Plasma Jet'],
    discoveries: [
      'In April 2019, the Event Horizon Telescope unveiled humanity’s first direct image of a black hole shadow at the core of M87',
    ],
    facts: [
      'M87 grew to immense proportions by gravitationally merging with dozens of smaller galaxies over billions of years.',
    ],
    visualConfig: {
      arms: 1,
      coreColor: '#fef08a',
      outerColor: '#f59e0b',
      nebulaTint: '#fb923c',
      spread: 0.95,
      ellipticalRatio: 0.72,
    },
  },
  {
    id: 'lmc',
    name: 'Large Magellanic Cloud',
    catalogId: 'LMC · SB(s)m',
    classification: 'Irregular',
    diameterLy: '~32,200 light-years',
    distanceFromEarth: '163,000 light-years',
    starPopulation: '~20 – 30 billion stars',
    structure:
      'A disrupted satellite irregular galaxy orbiting the Milky Way, warped by gravitational tides with an off-center stellar bar and intense starburst complexes.',
    characteristics: [
      'Visible to the naked eye from the Southern Hemisphere',
      'Connected to the Small Magellanic Cloud by the Magellanic Stream of neutral hydrogen',
      'Contains the Tarantula Nebula, the most active starburst region in the Local Group',
    ],
    notableObjects: ['Tarantula Nebula (30 Doradus)', 'Supernova 1987A remnant', 'R136a1 hypergiant star'],
    discoveries: [
      'SN 1987A in the LMC was the closest observed supernova since the invention of the telescope, allowing detection of supernova neutrinos',
    ],
    facts: [
      'Henrietta Swan Leavitt studied Cepheid stars in the Magellanic Clouds to establish the cosmic distance ladder.',
    ],
    visualConfig: {
      arms: 2,
      coreColor: '#93c5fd',
      outerColor: '#38bdf8',
      nebulaTint: '#ec4899',
      spread: 1.15,
      ellipticalRatio: 0.85,
    },
  },
  {
    id: 'sagittarius-dwarf',
    name: 'Sagittarius Dwarf Spheroidal',
    catalogId: 'Sgr dSph · dSph(t)',
    classification: 'Dwarf',
    diameterLy: '~10,000 light-years',
    distanceFromEarth: '65,000 light-years',
    starPopulation: '~400 million stars',
    structure:
      'A compact, tidally elongated dwarf galaxy looping over the Milky Way’s poles while slowly being shredded into immense stellar streams.',
    characteristics: [
      'Repeatedly plunges through the Milky Way disk every few hundred million years',
      'Globular cluster M54 sits at its dense core',
      'Rich in dark matter relative to its luminous stellar mass',
    ],
    notableObjects: ['Messier 54 nucleus', 'Sagittarius Polar Stellar Stream'],
    discoveries: [
      'Gaia data suggests past collisions by Sagittarius Dwarf may have triggered major waves of star formation in the Milky Way, possibly coinciding with the Sun’s birth ~4.6 billion years ago',
    ],
    facts: [
      'Dwarf galaxies are the most abundant type of galaxy in the universe and serve as building blocks of larger spirals.',
    ],
    visualConfig: {
      arms: 1,
      coreColor: '#cbd5e1',
      outerColor: '#818cf8',
      nebulaTint: '#6366f1',
      spread: 1.0,
      ellipticalRatio: 0.55,
    },
  },
];

export const COSMIC_SCALE_STEPS: CosmicScaleStep[] = [
  {
    id: 'earth',
    title: 'Earth',
    scaleLabel: '12,742 km diameter',
    diameterMeters: '1.27 × 10⁷ m',
    lightTravelTime: '0.04 seconds across',
    summary: 'Our planetary home — a rocky ocean world orbiting a G-type star.',
    scienceDetail:
      'Earth provides our baseline unit of astronomical length: the Astronomical Unit (1 AU ≈ 149.6 million km), the mean distance between Earth and the Sun.',
    color: '#38bdf8',
    mode: 'earth',
  },
  {
    id: 'solar-system',
    title: 'Solar System',
    scaleLabel: '~9 billion km (Neptune orbit) · ~2 ly (Oort Cloud)',
    diameterMeters: '9.0 × 10¹² m (planetary zone)',
    lightTravelTime: '8.3 hours across Neptune’s orbit',
    summary: 'The Sun, eight planets, dwarf planets, asteroid belts, Kuiper Belt, and distant Oort Cloud.',
    scienceDetail:
      'Voyager 1, launched in 1977 and traveling at ~17 km/s, crossed the heliopause in 2012 yet will still need ~30,000 years to pass through the outer Oort Cloud.',
    color: '#f59e0b',
    mode: 'solar',
  },
  {
    id: 'milky-way',
    title: 'Milky Way Galaxy',
    scaleLabel: '~105,700 light-years across',
    diameterMeters: '1.0 × 10²¹ m',
    lightTravelTime: '105,700 years across',
    summary: 'A barred spiral metropolis containing 100–400 billion stars and vast molecular clouds.',
    scienceDetail:
      'If our entire Solar System out to Neptune were shrunk to the size of a US quarter coin, the Milky Way would span the entire continental United States.',
    color: '#a855f7',
    mode: 'milkyway',
  },
  {
    id: 'local-group',
    title: 'Local Group',
    scaleLabel: '~10 million light-years across',
    diameterMeters: '9.5 × 10²² m',
    lightTravelTime: '10 million years across',
    summary: 'Our gravitationally bound neighborhood of over 80 galaxies dominated by the Milky Way and Andromeda.',
    scienceDetail:
      'Local gravity overcomes cosmic expansion inside the Local Group, drawing the Milky Way and Andromeda closer while distant galaxies recede.',
    color: '#60a5fa',
    mode: 'localgroup',
  },
  {
    id: 'galaxy-clusters',
    title: 'Laniakea & Galaxy Clusters',
    scaleLabel: '~520 million light-years (Laniakea Supercluster)',
    diameterMeters: '4.9 × 10²⁴ m',
    lightTravelTime: '520 million years across',
    summary: 'Enormous cosmic filaments of roughly 100,000 galaxies flowing along dark-matter gravitational highways.',
    scienceDetail:
      'Galaxy clusters are the largest gravitationally bound structures in the cosmos, intertwined with vast empty cosmic voids hundreds of millions of light-years wide.',
    color: '#22d3ee',
    mode: 'clusters',
  },
  {
    id: 'observable-universe',
    title: 'Observable Universe',
    scaleLabel: '~93 billion light-years across',
    diameterMeters: '8.8 × 10²⁶ m',
    lightTravelTime: '13.8 billion years of cosmic history',
    summary: 'The spherical cosmic horizon from which light has had time to reach Earth since the Big Bang.',
    scienceDetail:
      'Although the universe is ~13.8 billion years old, metric expansion of space stretches the present distance to the most distant visible regions to ~46.5 billion light-years in every direction, encompassing an estimated 2 trillion galaxies.',
    color: '#f472b6',
    mode: 'universe',
  },
];

export const DEEP_SPACE_OBJECTS: DeepSpaceObjectData[] = [
  {
    id: 'black-hole',
    name: 'Black Holes',
    category: 'Relativistic Singularity',
    visualType: 'black-hole',
    subtitle: 'Regions where spacetime curvature traps light inside the event horizon',
    keyMetricLabel: 'Schwarzschild Radius (10 M☉)',
    keyMetricValue: '~29.5 km',
    formation:
      'Stellar-mass black holes form when massive stars (>20–25 solar masses) exhaust nuclear fuel and undergo core-collapse supernovae. Supermassive black holes (millions to billions of solar masses) reside at galactic centers, growing via mergers and gas accretion.',
    physicsExplanation:
      'According to General Relativity, mass-energy curves spacetime. Inside the event horizon, the escape velocity exceeds the speed of light (c). Matter spiraling inward forms a superheated relativistic accretion disk, while severe gravitational lensing bends light from the far side of the disk over and under the black hole’s shadow.',
    observations:
      'Confirmed directly via LIGO/Virgo gravitational-wave detections of binary black hole mergers (2015–present) and Event Horizon Telescope radio interferometry images of M87* (2019) and Sagittarius A* (2022).',
    components: [
      {
        name: 'Event Horizon',
        description: 'The causal boundary beyond which neither matter nor electromagnetic radiation can escape outward.',
      },
      {
        name: 'Accretion Disk',
        description: 'Superheated magnetized plasma orbiting at relativistic speeds, emitting intense X-rays and visible light via friction.',
      },
      {
        name: 'Gravitational Lensing & Photon Ring',
        description: 'Warped spacetime bends light rays from behind the black hole, making the far side of the disk appear arched above and below the shadow.',
      },
      {
        name: 'Spacetime Curvature Well',
        description: 'Extreme gravitational potential distorting spatial geometry and slowing clocks (gravitational time dilation) near the horizon.',
      },
    ],
    facts: [
      'A black hole does not "suck" like a vacuum; if the Sun were magically replaced by a 1-solar-mass black hole, Earth’s orbit would remain unchanged (though Earth would freeze).',
      'Time runs dramatically slower for an observer hovering near an event horizon compared to a distant astronaut.',
    ],
    accentColor: '#f59e0b',
  },
  {
    id: 'neutron-star',
    name: 'Neutron Stars',
    category: 'Compact Stellar Remnant',
    visualType: 'neutron-star',
    subtitle: 'City-sized atomic nuclei crushed to nuclear density by gravity',
    keyMetricLabel: 'Typical Density',
    keyMetricValue: '~4 × 10¹⁷ kg/m³',
    formation:
      'Born when stars of roughly 8–20 solar masses explode as core-collapse supernovae, forcing protons and electrons to merge into neutrons until neutron degeneracy pressure halts collapse.',
    physicsExplanation:
      'Packing 1.4 to 2.1 solar masses into a sphere just ~20 km wide produces surface gravity ~200 billion times Earth’s and magnetic fields trillions of times stronger than Earth’s (especially in magnetars).',
    observations:
      'Observed in radio, X-ray, and gamma-ray wavelengths, as well as the multi-messenger gravitational-wave kilonova merger GW170817 (2017), which proved neutron star collisions forge heavy elements like gold and platinum.',
    components: [
      { name: 'Iron-Ion Crust', description: 'Ultra-rigid crystalline lattice kilometers thick beneath a millimeter-thin atmosphere.' },
      { name: 'Neutron Superfluid Core', description: 'Frictionless quantum fluid of tightly packed neutrons.' },
      { name: 'Dipole Magnetosphere', description: 'Colossal magnetic field lines accelerating charged particles to near light speed.' },
    ],
    facts: [
      'A single sugar-cube-sized scoop of neutron star matter would weigh roughly a billion metric tons on Earth.',
    ],
    accentColor: '#38bdf8',
  },
  {
    id: 'supernova',
    name: 'Supernovae',
    category: 'Cataclysmic Stellar Explosion',
    visualType: 'supernova',
    subtitle: 'Luminous shockwaves that briefly outshine entire galaxies and seed heavy elements',
    keyMetricLabel: 'Peak Energy Output',
    keyMetricValue: '~10⁴⁴ Joules',
    formation:
      'Occur primarily via two mechanisms: Type II core collapse of massive stars (>8 M☉) running out of fusion fuel, or Type Ia thermonuclear detonation of a white dwarf exceeding the Chandrasekhar limit (~1.4 M☉) in a binary system.',
    physicsExplanation:
      'The rebound shockwave and immense neutrino flux blast outer stellar layers outward at up to 10% the speed of light, synthesizing elements heavier than iron and triggering new waves of star formation in surrounding gas clouds.',
    observations:
      'Historical observations include the Crab Nebula (SN 1054), Tycho’s and Kepler’s supernovae, and SN 1987A. Type Ia supernovae act as "standardizable candles" for measuring cosmic expansion.',
    components: [
      { name: 'Expanding Blast Wave', description: 'Supersonic shockfront heating interstellar gas to millions of degrees.' },
      { name: 'Heavy-Element Ejecta', description: 'Filaments rich in oxygen, silicon, iron, and radioactive nickel-56.' },
      { name: 'Central Compact Remnant', description: 'Either a newly forged neutron star or stellar black hole (in Type II events).' },
    ],
    facts: [
      'The iron in human blood and calcium in our bones were forged inside ancient stars and dispersed by supernovae.',
    ],
    accentColor: '#fb7185',
  },
  {
    id: 'nebula',
    name: 'Nebulae',
    category: 'Interstellar Nursery & Remnant',
    visualType: 'nebula',
    subtitle: 'Sculpted clouds of ionized gas and cosmic dust where stars are born and recycled',
    keyMetricLabel: 'Typical Span',
    keyMetricValue: '1 – 100+ light-years',
    formation:
      'Emission and reflection nebulae condense within giant molecular clouds, while planetary nebulae and supernova remnants form when aging stars shed their outer envelopes back into interstellar space.',
    physicsExplanation:
      'Ultraviolet radiation from newborn hot stars ionizes surrounding hydrogen (glowing ruby-pink H-alpha) and doubly ionized oxygen (glowing teal-cyan), while gravitational pockets collapse into protostars and protoplanetary disks.',
    observations:
      'Iconic observatories like Hubble and JWST have revealed fine dust pillars in the Eagle Nebula (Pillars of Creation), Carina Nebula, and Orion Nebula.',
    components: [
      { name: 'Ionized Hydrogen Clouds', description: 'Glowing plasma excited by fierce ultraviolet starlight.' },
      { name: 'Dark Molecular Dust Pillars', description: 'Dense cold cocoons shielding nascent protostars from erosion.' },
      { name: 'Embedded Star Cluster', description: 'Young massive stars carving cavities via fierce stellar winds.' },
    ],
    facts: [
      'Even a dense-looking nebula is vastly more tenuous than the best laboratory vacuum achievable on Earth.',
    ],
    accentColor: '#c084fc',
  },
  {
    id: 'pulsar',
    name: 'Pulsars',
    category: 'Rotating Neutron Lighthouse',
    visualType: 'pulsar',
    subtitle: 'Rapidly spinning magnetized neutron stars sweeping precision radiation beams',
    keyMetricLabel: 'Fastest Known Spin',
    keyMetricValue: '716 rotations / sec',
    formation:
      'Conservation of angular momentum spins newly collapsed neutron stars up to tens or hundreds of rotations per second; binary "millisecond pulsars" are spun up even faster by accreting companion gas.',
    physicsExplanation:
      'Because the magnetic axis is misaligned with the rotation axis, narrow electromagnetic beams emitted from the magnetic poles sweep past Earth like a cosmic lighthouse at clockwork intervals.',
    observations:
      'First discovered by Jocelyn Bell Burnell in 1967. Pulsar timing arrays (NANOGrav, EPTA) now use dozens of millisecond pulsars as a galaxy-sized gravitational-wave detector.',
    components: [
      { name: 'Spin Axis vs Magnetic Axis', description: 'Offset tilt creating the periodic sweeping pulse observed from Earth.' },
      { name: 'Polar Radio/X-Ray Beams', description: 'Focused relativistic radiation cones radiating from magnetic poles.' },
    ],
    facts: [
      'Millisecond pulsars rival atomic clocks in long-term timing stability.',
    ],
    accentColor: '#22d3ee',
  },
  {
    id: 'quasar',
    name: 'Quasars',
    category: 'Active Galactic Nucleus',
    visualType: 'quasar',
    subtitle: 'Supermassive black holes feeding furiously and outshining thousands of galaxies',
    keyMetricLabel: 'Luminosity',
    keyMetricValue: 'Up to 10⁴⁰ Watts',
    formation:
      'Powered when galaxy mergers funnel colossal reservoirs of gas into a galaxy’s central supermassive black hole, especially common in the early universe 8–12 billion years ago.',
    physicsExplanation:
      'Gravitational energy converts up to 10–40% of infalling mass directly into radiation (far more efficient than nuclear fusion’s 0.7%), while twisted magnetic fields launch twin relativistic jets across hundreds of thousands of light-years.',
    observations:
      '3C 273 was the first identified quasar (Maarten Schmidt, 1963). JWST now detects early luminous quasars formed less than a billion years after the Big Bang.',
    components: [
      { name: 'Supermassive Accretion Engine', description: 'Ultra-luminous central disk outshining the host galaxy.' },
      { name: 'Relativistic Bipolar Jets', description: 'Collimated beams of plasma propelled near light speed.' },
      { name: 'Dusty Obscuring Torus', description: 'Thick doughnut of molecular dust surrounding the inner engine.' },
    ],
    facts: [
      'Quasar light passing through intergalactic clouds acts like a cosmic X-ray backlight, revealing the structure of the cosmic web.',
    ],
    accentColor: '#818cf8',
  },
  {
    id: 'exoplanets',
    name: 'Exoplanets',
    category: 'Extrasolar Worlds',
    visualType: 'exoplanet',
    subtitle: 'Over 5,700 confirmed planets orbiting stars beyond our Sun',
    keyMetricLabel: 'Confirmed Worlds',
    keyMetricValue: '5,700+ (NASA Archive)',
    formation:
      'Condense inside swirling protoplanetary disks of gas and dust around newborn stars, yielding astonishing diversity: Hot Jupiters, Super-Earths, Sub-Neptunes, and rocky temperate worlds.',
    physicsExplanation:
      'Scientists primarily detect exoplanets via the Transit Method (measuring tiny periodic starlight dips as a planet crosses its star) and Radial Velocity (measuring subtle gravitational wobbles in the host star’s spectrum).',
    observations:
      'Kepler, TESS, and JWST have revolutionized exoplanet science — JWST now performs transmission spectroscopy to detect water vapor, CO₂, and methane in distant planetary atmospheres.',
    components: [
      { name: 'Host Star', description: 'From cool long-lived M-dwarf stars (like TRAPPIST-1) to Sun-like G-dwarfs.' },
      { name: 'Habitable Zone Band', description: 'Orbital region where stellar flux permits liquid water on a rocky surface with adequate atmosphere.' },
      { name: 'Transit Light Dip', description: 'Periodic fractional dimming revealing planetary radius and orbital period.' },
    ],
    facts: [
      'Statistical data from NASA’s Kepler mission indicates there are more planets than stars in the Milky Way.',
    ],
    accentColor: '#34d399',
  },
  {
    id: 'dark-matter',
    name: 'Dark Matter',
    category: 'Invisible Gravitational Scaffolding',
    visualType: 'dark-matter',
    subtitle: 'Non-luminous matter comprising ~27% of the universe’s mass-energy budget',
    keyMetricLabel: 'Share of Cosmic Matter',
    keyMetricValue: '~85% of all matter',
    formation:
      'In the Lambda-CDM cosmological model, primordial dark matter perturbations clumped first after the Big Bang, creating gravitational wells that pulled ordinary gas together to form the first galaxies.',
    physicsExplanation:
      'Dark matter neither emits, absorbs, nor reflects electromagnetic radiation, yet exerts measurable gravity. Its particle nature remains one of modern physics’ deepest open questions (leading hypotheses include WIMPs and axions).',
    observations:
      'Inferred independently from flat galactic rotation curves (Vera Rubin), gravitational lensing arcs in galaxy clusters (like the Bullet Cluster), and acoustic peaks in the Cosmic Microwave Background.',
    components: [
      { name: 'Galactic Dark Matter Halo', description: 'Vast spherical gravitational envelope keeping fast-spinning outer stars bound.' },
      { name: 'Gravitational Lensing Signature', description: 'Distortion of distant background galaxies revealing invisible mass concentrations.' },
    ],
    facts: [
      'Ordinary atomic matter — every star, planet, and living organism — accounts for only ~5% of the universe’s total energy density.',
    ],
    accentColor: '#6366f1',
  },
  {
    id: 'dark-energy',
    name: 'Dark Energy',
    category: 'Accelerating Cosmic Expansion',
    visualType: 'dark-energy',
    subtitle: 'Unknown energy component driving the accelerating expansion of space (~68% of cosmos)',
    keyMetricLabel: 'Energy Budget Share',
    keyMetricValue: '~68% of Universe',
    formation:
      'While matter slowed cosmic expansion during the first ~9 billion years, dark energy’s repulsive effect became dominant ~5 billion years ago as matter diluted in expanding space.',
    physicsExplanation:
      'Modeled most simply as Einstein’s cosmological constant (Λ) — an intrinsic vacuum energy density of space itself — though dynamic field models ("quintessence") are actively tested by modern surveys.',
    observations:
      'Discovered in 1998 by two independent teams studying distant Type Ia supernovae (2011 Nobel Prize in Physics); currently mapped with unprecedented precision by ESA’s Euclid telescope and DESI.',
    components: [
      { name: 'Metric Space Expansion', description: 'Space stretches uniformly on mega-parsec scales between unbound galaxy clusters.' },
      { name: 'Cosmological Redshift', description: 'Light wavelengths stretch in transit across expanding space, shifting distant galaxies redward.' },
    ],
    facts: [
      'Understanding the physical origin of dark energy is one of the foremost unsolved problems in contemporary cosmology.',
    ],
    accentColor: '#ec4899',
  },
  {
    id: 'cmb',
    name: 'Cosmic Microwave Background',
    category: 'Relic Afterglow of the Big Bang',
    visualType: 'cmb',
    subtitle: 'Thermal snapshot of the universe just 380,000 years after the Big Bang',
    keyMetricLabel: 'Present Temperature',
    keyMetricValue: '2.7255 Kelvin',
    formation:
      'Before 380,000 years after the Big Bang, the universe was an opaque hot plasma. Once cooling allowed electrons and protons to combine into neutral atoms (Recombination), photons streamed freely across space.',
    physicsExplanation:
      'Over 13.8 billion years of cosmic expansion, that 3,000 K glow redshifted by a factor of ~1,100 into microwaves. Tiny temperature ripples (~1 part in 100,000) reveal the quantum density seeds of every galaxy cluster today.',
    observations:
      'Discovered accidentally by Arno Penzias and Robert Wilson in 1964, then mapped in exquisite detail by COBE, WMAP, and ESA’s Planck satellite.',
    components: [
      { name: 'Hot/Cold Anisotropy Ripples', description: 'Micro-Kelvin variations encoding acoustic oscillations in the primordial plasma.' },
      { name: 'Surface of Last Scattering', description: 'The farthest electromagnetic boundary observable with light telescopes.' },
    ],
    facts: [
      'Roughly 411 CMB photons occupy every single cubic centimeter of space everywhere in the universe right now.',
    ],
    accentColor: '#14b8a6',
  },
  {
    id: 'star-clusters',
    name: 'Star Clusters',
    category: 'Gravitationally Bound Stellar Families',
    visualType: 'star-cluster',
    subtitle: 'Open nurseries and ancient globular spheres of up to millions of coeval stars',
    keyMetricLabel: 'Globular Cluster Age',
    keyMetricValue: '10 – 13 billion years',
    formation:
      'All stars in a cluster condense nearly simultaneously from the same parent molecular cloud, giving them shared age and initial chemical composition.',
    physicsExplanation:
      'Open clusters (like the Pleiades) contain hundreds to thousands of young stars and disperse over hundreds of millions of years. Globular clusters (like Omega Centauri) pack hundreds of thousands of ancient stars into tight spheres orbiting galactic halos.',
    observations:
      'Because cluster stars share a common distance and birth date, plotting their brightness versus temperature (Hertzsprung-Russell diagram) directly tests theories of stellar evolution.',
    components: [
      { name: 'Dense Stellar Core', description: 'High stellar encounters producing blue stragglers and millisecond pulsars.' },
      { name: 'Co-evolving Population', description: 'Natural laboratory showing massive stars aging faster than low-mass siblings.' },
    ],
    facts: [
      'If Earth orbited a star inside the core of a globular cluster, the night sky would blaze with thousands of stars brighter than Sirius.',
    ],
    accentColor: '#fbbf24',
  },
  {
    id: 'interstellar',
    name: 'Interstellar Space',
    category: 'The Medium Between Stars',
    visualType: 'interstellar',
    subtitle: 'Beyond the Sun’s protective heliosphere where galactic cosmic rays and sparse gas roam',
    keyMetricLabel: 'Heliopause Distance',
    keyMetricValue: '~120 AU from the Sun',
    formation:
      'Defined as the region outside a star’s astrosphere (heliosphere) where the tenuous interstellar medium (ISM) of hydrogen, helium, cosmic dust, and galactic magnetic fields dominates.',
    physicsExplanation:
      'Though averaging roughly 1 atom per cubic centimeter, the ISM holds roughly 10–15% of the Milky Way’s visible mass and serves as the reservoir linking stellar deaths with future star birth.',
    observations:
      'Humanity has sent two functioning spacecraft directly into interstellar space: Voyager 1 (2012) and Voyager 2 (2018), measuring plasma density jumps and galactic cosmic ray surges.',
    components: [
      { name: 'Heliopause Boundary', description: 'Pressure balance frontier where outgoing solar wind yields to the interstellar wind.' },
      { name: 'Galactic Cosmic Rays', description: 'High-energy atomic nuclei accelerated by distant supernova shockwaves.' },
    ],
    facts: [
      'Even at Voyager 1’s speed (~61,000 km/h), reaching the nearest neighboring star Proxima Centauri (4.24 ly away) would take over 73,000 years.',
    ],
    accentColor: '#38bdf8',
  },
];
