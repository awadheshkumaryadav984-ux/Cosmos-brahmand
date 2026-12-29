export interface JourneyStage {
  id: 'earth' | 'moon' | 'solar-system' | 'milky-way' | 'distant-galaxies';
  index: number;
  title: string;
  progressAnchor: number;
  rangeStart: number;
  rangeEnd: number;
  distanceLabel: string;
  scaleNote: string;
  caption: string;
  fact: string;
  accentHex: string;
}

export const JOURNEY_STAGES: JourneyStage[] = [
  {
    id: 'earth',
    index: 0,
    title: 'Earth Orbit',
    progressAnchor: 0.04,
    rangeStart: 0,
    rangeEnd: 0.19,
    distanceLabel: '400 – 12,000 km altitude',
    scaleNote: 'Procedural Earth · Simulated orbit',
    caption:
      'Our home world — a rocky ocean planet wrapped in a thin nitrogen–oxygen atmosphere that shields life and holds liquid water.',
    fact: 'Earth travels around the Sun at ~29.8 km/s, tilted 23.4° to create our seasons.',
    accentHex: '#38bdf8',
  },
  {
    id: 'moon',
    index: 1,
    title: 'The Moon',
    progressAnchor: 0.28,
    rangeStart: 0.19,
    rangeEnd: 0.4,
    distanceLabel: '~384,400 km from Earth',
    scaleNote: 'Simulated flyby · Distance compressed',
    caption:
      'Earth’s only natural satellite — cratered by billions of years of impacts and explored by Apollo, Luna, Chang’e, SLIM, and Chandrayaan.',
    fact: 'Sunlight bouncing off the Moon takes just 1.28 seconds to reach Earth.',
    accentHex: '#cbd5e1',
  },
  {
    id: 'solar-system',
    index: 2,
    title: 'Solar System',
    progressAnchor: 0.51,
    rangeStart: 0.4,
    rangeEnd: 0.63,
    distanceLabel: '0 – 30.1 AU (4.5 billion km)',
    scaleNote: 'Not to scale · Compressed orbits',
    caption:
      'Eight planets, dwarf worlds, moons, and asteroids orbit our G2V star — from scorching Mercury to windswept Neptune.',
    fact: 'Sunlight takes 8.3 minutes to reach Earth and over 4 hours to reach Neptune.',
    accentHex: '#f59e0b',
  },
  {
    id: 'milky-way',
    index: 3,
    title: 'Milky Way Galaxy',
    progressAnchor: 0.73,
    rangeStart: 0.63,
    rangeEnd: 0.83,
    distanceLabel: '~100,000 light-years across',
    scaleNote: 'Artist-guided simulation · Not to scale',
    caption:
      'A barred spiral galaxy holding 100–400 billion stars. Our entire Solar System sits along the Orion Spur, ~26,670 light-years from the center.',
    fact: 'Our Sun takes roughly 225–250 million years to complete one orbit around the galaxy.',
    accentHex: '#a78bfa',
  },
  {
    id: 'distant-galaxies',
    index: 4,
    title: 'Distant Galaxies',
    progressAnchor: 0.94,
    rangeStart: 0.83,
    rangeEnd: 1.0,
    distanceLabel: 'Millions to billions of light-years',
    scaleNote: 'Cosmic-scale simulation · Not to scale',
    caption:
      'Beyond the Milky Way lie over 2 trillion galaxies — spirals, ellipticals, and clusters woven across the expanding cosmic web.',
    fact: 'Andromeda (M31) is our nearest giant neighbor, roughly 2.5 million light-years away.',
    accentHex: '#22d3ee',
  },
];

export function getJourneyStageForProgress(progress: number): JourneyStage {
  const p = Math.max(0, Math.min(1, progress));
  for (let i = JOURNEY_STAGES.length - 1; i >= 0; i--) {
    if (p >= JOURNEY_STAGES[i].rangeStart) return JOURNEY_STAGES[i];
  }
  return JOURNEY_STAGES[0];
}
