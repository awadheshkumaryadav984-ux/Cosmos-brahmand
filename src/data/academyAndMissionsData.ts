import { AcademyModule, SpaceMission } from '../types/cosmoverse';

export const ACADEMY_MODULES: AcademyModule[] = [
  {
    id: 'intro-astronomy',
    categoryNumber: '01',
    title: 'Introduction to Astronomy',
    difficulty: 'Beginner',
    estimatedMinutes: 8,
    introduction:
      'Astronomy is the observational and physical science of everything beyond Earth’s atmosphere — from planetary orbits to the origin of cosmic structure.',
    objectives: [
      'Distinguish between Astronomical Units (AU), light-years, and parsecs',
      'Understand how electromagnetic wavelengths reveal invisible cosmic phenomena',
      'Explain how telescopes collect light and resolve fine angular detail',
    ],
    sections: [
      {
        heading: 'Measuring Cosmic Distances',
        content:
          'Because space spans staggering distances, astronomers use layered units: 1 Astronomical Unit (AU ≈ 149.6 million km) measures Solar System scales; 1 light-year (~9.46 trillion km) tracks the distance light travels in one Julian year; and 1 parsec (~3.26 light-years) derives directly from geometric stellar parallax.',
        realWorldExample: 'Proxima Centauri lies 4.24 light-years (1.30 parsecs) away — its light left the star over four years before reaching your eyes.',
      },
      {
        heading: 'Multi-Wavelength Observation',
        content:
          'Visible light is only a narrow sliver of the electromagnetic spectrum. Radio arrays peer through dense dust clouds, infrared observatories like JWST capture redshifted early galaxies and cool exoplanet atmospheres, and X-ray telescopes expose superheated gas swirling into black holes.',
      },
    ],
    terminology: [
      { term: 'Light-Year', definition: 'Distance light travels in a vacuum in one Julian year (~9.461 × 10¹² km).' },
      { term: 'Parallax', definition: 'Apparent shift of a nearby star against distant background stars as Earth orbits the Sun.' },
      { term: 'Spectroscopy', definition: 'Splitting starlight into component wavelengths to determine chemical composition, temperature, and velocity.' },
    ],
    interestingFacts: [
      'Looking deeper into space always means looking further back in time because light travels at a finite speed (299,792 km/s).',
    ],
    checkpointPrompt: 'Why must infrared and X-ray telescopes typically operate in space rather than from sea level?',
    checkpointAnswer:
      'Earth’s atmosphere absorbs most X-rays and large bands of infrared radiation, blocking them from reaching ground-based observatories.',
    linkedDestination: 'galaxies',
    quiz: [
      {
        question: 'What does a light-year measure?',
        options: ['Time elapsed since a star formed', 'Distance light travels in one Earth year', 'Brightness of a main-sequence star', 'Orbital speed of a planet'],
        correctIndex: 1,
        explanation: 'A light-year is a unit of distance (~9.46 trillion km), not time.',
      },
      {
        question: 'Which technique lets astronomers identify chemical elements in a distant star’s atmosphere?',
        options: ['Radar ranging', 'Spectroscopy', 'Seismic profiling', 'Magnetometry'],
        correctIndex: 1,
        explanation: 'Every chemical element absorbs and emits characteristic spectral wavelengths — a unique optical fingerprint.',
      },
    ],
  },
  {
    id: 'solar-system-science',
    categoryNumber: '02',
    title: 'Solar System Architecture',
    difficulty: 'Beginner',
    estimatedMinutes: 10,
    introduction:
      'Our Solar System formed ~4.6 billion years ago from the gravitational collapse of a rotating solar nebula, sorting rocky inner worlds from giant outer worlds.',
    objectives: [
      'Explain the Frost Line and why rocky planets formed near the Sun while gas/ice giants formed farther out',
      'Compare terrestrial planets, gas giants, and ice giants',
      'Describe Kepler’s three laws of planetary motion',
    ],
    sections: [
      {
        heading: 'The Protoplanetary Disk & Frost Line',
        content:
          'Close to the young Sun, intense heat vaporized water, ammonia, and methane, leaving only refractory metals and silicates to accrete into Mercury, Venus, Earth, and Mars. Beyond the Frost Line (~2.7–3 AU), abundant water ice allowed protoplanetary cores to grow rapidly enough to capture huge envelopes of hydrogen and helium.',
        realWorldExample: 'Jupiter’s immense gravity sculpted the Asteroid Belt, preventing material there from coalescing into a fifth rocky planet.',
      },
      {
        heading: 'Kepler’s Laws of Orbital Motion',
        content:
          'Planets travel in elliptical orbits with the Sun at one focus (1st Law), sweep equal orbital areas in equal intervals — moving fastest at perihelion (2nd Law), and follow P² = a³ linking orbital period squared to semi-major axis cubed (3rd Law).',
      },
    ],
    terminology: [
      { term: 'Frost Line', definition: 'Distance from a young star beyond which volatile compounds like water condense into solid ice grains.' },
      { term: 'Perihelion', definition: 'The point in a planet’s elliptical orbit closest to the Sun.' },
      { term: 'Kuiper Belt', definition: 'Icy circumstellar ring beyond Neptune’s orbit home to Pluto, Eris, and short-period comets.' },
    ],
    interestingFacts: [
      'All eight planets orbit the Sun in the same counterclockwise direction (viewed from above the North Pole) and within a few degrees of the same ecliptic plane.',
    ],
    checkpointPrompt: 'Which planet moves faster in its orbit around the Sun: Mercury or Neptune?',
    checkpointAnswer: 'Mercury (~47.4 km/s) moves nearly nine times faster than Neptune (~5.4 km/s) because gravitational pull is far stronger closer to the Sun.',
    linkedDestination: 'solar-system',
    quiz: [
      {
        question: 'Why did gas giants like Jupiter and Saturn form beyond the Frost Line?',
        options: [
          'Solar wind pushed rocky iron outward',
          'Frozen ices provided abundant solid mass to build large cores that captured hydrogen/helium',
          'Gravity is stronger farther from the Sun',
          'Magnetic fields stopped inner planets from growing',
        ],
        correctIndex: 1,
        explanation: 'Beyond the Frost Line, water and volatile ices remained solid, enabling rapid core accretion.',
      },
      {
        question: 'According to Kepler’s Second Law, when does a planet move fastest in its orbit?',
        options: ['At aphelion (farthest from Sun)', 'At perihelion (closest to Sun)', 'At constant speed everywhere', 'Only during solstices'],
        correctIndex: 1,
        explanation: 'Conservation of angular momentum causes planets to accelerate near perihelion.',
      },
    ],
  },
  {
    id: 'stars-evolution',
    categoryNumber: '03',
    title: 'Stars and Stellar Evolution',
    difficulty: 'Intermediate',
    estimatedMinutes: 12,
    introduction:
      'Stars are self-gravitating fusion reactors whose mass at birth determines their color, luminosity, lifespan, and dramatic final fate.',
    objectives: [
      'Understand hydrostatic equilibrium balancing inward gravity against outward radiation pressure',
      'Read spectral classifications (O B A F G K M) and surface temperatures',
      'Compare the evolutionary end states of Sun-like stars vs. massive stars',
    ],
    sections: [
      {
        heading: 'Hydrostatic Equilibrium & Spectral Class',
        content:
          'Throughout the Main Sequence (~90% of a star’s life), core hydrogen fusion generates outward thermal and radiation pressure that exactly balances inward gravity. Massive O-type blue stars burn furiously (>30,000 K) and exhaust fuel in just millions of years, whereas cool red M-dwarfs (~3,000 K) sip fuel for trillions of years.',
        realWorldExample: 'Our Sun is a G2V star (~5,778 K) roughly halfway through its ~10-billion-year main-sequence lifetime.',
      },
      {
        heading: 'Life Cycles & Nucleosynthesis',
        content:
          'Low- and intermediate-mass stars (<8 M☉) swell into Red Giants, fuse helium into carbon and oxygen, shed a glowing planetary nebula, and leave behind a dense White Dwarf. Massive stars (>8 M☉) forge elements up to iron in concentric shells before collapsing in a core-collapse supernova into a Neutron Star or Black Hole.',
      },
    ],
    terminology: [
      { term: 'Main Sequence', definition: 'Stable core hydrogen-burning band spanning the Hertzsprung-Russell diagram.' },
      { term: 'White Dwarf', definition: 'Earth-sized, electron-degenerate stellar remnant of a Sun-like star.' },
      { term: 'Chandrasekhar Limit', definition: 'Maximum stable mass (~1.4 M☉) of a non-rotating white dwarf supported by electron degeneracy pressure.' },
    ],
    interestingFacts: [
      'Blue stars are dramatically hotter than red stars — the opposite of everyday plumbing faucet colors.',
    ],
    checkpointPrompt: 'Which single property at a star’s birth most strongly determines its entire life cycle?',
    checkpointAnswer: 'Initial mass — higher mass yields much higher core pressure, far faster fusion rates, shorter lifespans, and explosive endings.',
    linkedDestination: 'studio',
    quiz: [
      {
        question: 'Which star color indicates the highest surface temperature?',
        options: ['Red', 'Yellow', 'Orange', 'Blue-white'],
        correctIndex: 3,
        explanation: 'By Wien’s displacement law, hotter blackbodies peak at shorter, bluer wavelengths (O and B stars exceed 10,000–30,000 K).',
      },
      {
        question: 'What final remnant will our Sun eventually leave behind?',
        options: ['Black hole', 'Neutron star', 'White dwarf', 'Quasar'],
        correctIndex: 2,
        explanation: 'At 1 solar mass, the Sun lacks sufficient mass to go supernova and will become a carbon-oxygen white dwarf.',
      },
    ],
  },
  {
    id: 'galaxies-structure',
    categoryNumber: '04',
    title: 'Galaxies and Cosmic Structure',
    difficulty: 'Intermediate',
    estimatedMinutes: 10,
    introduction:
      'Galaxies are vast islands of stars, gas, dust, and dark matter organized into spirals, ellipticals, irregulars, and cosmic webs.',
    objectives: [
      'Classify galaxies across Hubble’s tuning-fork morphology',
      'Explain how galaxy interactions and mergers reshape galactic structure',
      'Understand why spiral arms remain prominent over billions of years',
    ],
    sections: [
      {
        heading: 'Morphology & Density Waves',
        content:
          'Spiral arms are not rigid spokes; rather, they behave like cosmic traffic jams (density waves) where interstellar gas compresses as it passes through, igniting bright short-lived blue stars that trace the sweeping pattern.',
        realWorldExample: 'The Whirlpool Galaxy (M51) displays grand-design spiral arms sculpted by tidal pulls from companion NGC 5195.',
      },
      {
        heading: 'Galaxy Mergers & Growth',
        content:
          'Giant elliptical galaxies like M87 typically form through hierarchical mergers of smaller spirals, randomizing stellar orbits and triggering bursts of star formation that consume remaining cold gas.',
      },
    ],
    terminology: [
      { term: 'Density Wave', definition: 'Quasi-stationary gravitational compression wave propagating through a galactic disk, triggering star formation.' },
      { term: 'Active Galactic Nucleus', definition: 'Compact luminous galactic core powered by matter accreting onto a central supermassive black hole.' },
    ],
    interestingFacts: [
      'Most large galaxies host a central supermassive black hole whose mass correlates closely with the mass of the galaxy’s central stellar bulge.',
    ],
    checkpointPrompt: 'Why do elliptical galaxies usually appear yellower/redder than spiral galaxy arms?',
    checkpointAnswer: 'Elliptical galaxies contain little cold gas for new star birth, so their light is dominated by older, cooler yellow and red stars.',
    linkedDestination: 'galaxies',
    quiz: [
      {
        question: 'What best explains why bright blue stars outline spiral galaxy arms?',
        options: [
          'Blue stars never orbit the galactic center',
          'Density waves compress gas inside the arms, triggering short-lived massive blue stars',
          'Dark matter glows blue in spiral arms',
          'Supermassive black holes eject blue stars outward',
        ],
        correctIndex: 1,
        explanation: 'Massive blue O/B stars live only a few million years and die before traveling far from the dense spiral arms where they formed.',
      },
    ],
  },
  {
    id: 'black-holes-relativity',
    categoryNumber: '05',
    title: 'Black Holes and General Relativity',
    difficulty: 'Advanced',
    estimatedMinutes: 14,
    introduction:
      'Explore Einstein’s geometric theory of gravity, event horizons, accretion physics, gravitational lensing, and gravitational wave astronomy.',
    objectives: [
      'Compute conceptual Schwarzschild radius scaling with mass',
      'Understand gravitational time dilation and spaghettification',
      'Explain how gravitational waves and VLBI imaging confirm black hole physics',
    ],
    sections: [
      {
        heading: 'Spacetime Curvature & The Event Horizon',
        content:
          'General Relativity describes gravity not as an invisible tether, but as curvature in four-dimensional spacetime. For a non-rotating mass M, the Schwarzschild radius is Rs = 2GM/c². Once mass compresses inside Rs, all future-directed light cones tilt inward.',
        realWorldExample: 'Compressing Earth to a black hole would require squeezing its entire mass into a sphere ~9 millimeters in radius.',
      },
      {
        heading: 'Tidal Forces & Hawking Radiation',
        content:
          'Near stellar-mass black holes, steep gravity gradients stretch infalling objects vertically ("spaghettification") outside the horizon. Paradoxically, near billion-solar-mass black holes like M87*, tidal forces at the horizon are gentle. Stephen Hawking theorized that quantum effects near horizons cause black holes to slowly radiate thermal energy — a widely studied theoretical prediction not yet directly detected.',
      },
    ],
    terminology: [
      { term: 'Schwarzschild Radius', definition: 'Radius of the event horizon for a non-rotating spherical black hole (Rs = 2GM/c²).' },
      { term: 'Photon Sphere', definition: 'Unstable orbital shell at 1.5 Rs where gravity bends light into circular paths.' },
      { term: 'Gravitational Waves', definition: 'Ripples in spacetime propagating at the speed of light, generated by accelerating massive bodies.' },
    ],
    interestingFacts: [
      'LIGO measures spacetime distortions smaller than one ten-thousandth the width of a proton across 4-kilometer laser arms.',
    ],
    checkpointPrompt: 'Does a more massive black hole have stronger or gentler tidal forces right at its event horizon?',
    checkpointAnswer: 'Gentler! Tidal force at the horizon scales inversely with mass squared (∝ 1/M²), so supermassive black holes have mild tides at the horizon.',
    linkedDestination: 'deep-space',
    linkedTargetId: 'black-hole',
    quiz: [
      {
        question: 'If the Sun were replaced by a black hole of the exact same mass, what would happen to Earth’s orbit?',
        options: [
          'Earth would immediately be sucked in',
          'Earth’s orbital path would remain essentially unchanged',
          'Earth would be flung into interstellar space',
          'Earth would speed up to light speed',
        ],
        correctIndex: 1,
        explanation: 'At 1 AU distance, the gravitational field depends on mass and distance — replacing the Sun with an equal-mass black hole leaves Earth’s orbit unchanged.',
      },
    ],
  },
  {
    id: 'cosmology-big-bang',
    categoryNumber: '06',
    title: 'Cosmology and the Expanding Universe',
    difficulty: 'Advanced',
    estimatedMinutes: 12,
    introduction:
      'Trace the 13.8-billion-year history of the universe from cosmic inflation and primordial nucleosynthesis to dark energy acceleration.',
    objectives: [
      'Explain Hubble-Lemaître expansion and cosmological redshift',
      'Identify the three major observational pillars supporting the Big Bang model',
      'Summarize the Lambda-CDM energy budget (5% baryons, 27% dark matter, 68% dark energy)',
    ],
    sections: [
      {
        heading: 'Pillars of Big Bang Cosmology',
        content:
          'Three independent lines of evidence anchor modern cosmology: (1) Hubble-Lemaître metric expansion showing distant galaxies receding proportionally to distance; (2) the 2.725 K Cosmic Microwave Background radiation; and (3) Big Bang Nucleosynthesis accurately predicting the primordial ~75% hydrogen and ~25% helium abundance.',
      },
      {
        heading: 'Cosmic Inflation & Open Questions',
        content:
          'To explain why opposite sides of the observable universe share nearly identical CMB temperatures and spatially flat geometry, cosmologists developed Cosmic Inflation — a brief epoch of exponential early expansion. Meanwhile, refining the slight discrepancy in expansion rate measurements ("Hubble tension") remains active frontier research.',
      },
    ],
    terminology: [
      { term: 'Cosmological Redshift', definition: 'Lengthening of photon wavelengths caused by the expansion of space during light travel.' },
      { term: 'Recombination', definition: 'Epoch ~380,000 years post-Big Bang when neutral atoms formed and the universe became transparent.' },
    ],
    interestingFacts: [
      'The Big Bang did not explode from a single point inside pre-existing empty space — it was the rapid expansion of space itself everywhere.',
    ],
    checkpointPrompt: 'Why is the Observable Universe ~93 billion light-years wide when its age is only ~13.8 billion years?',
    checkpointAnswer: 'Space continued expanding while ancient photons traveled toward us, carrying the emitting regions far farther away than 13.8 billion light-years today.',
    linkedDestination: 'deep-space',
    linkedTargetId: 'cmb',
    quiz: [
      {
        question: 'Approximately what percentage of the universe’s total mass-energy budget is ordinary atomic matter?',
        options: ['~68%', '~50%', '~27%', '~5%'],
        correctIndex: 3,
        explanation: 'Observations from Planck and galaxy surveys indicate ~5% ordinary baryonic matter, ~27% dark matter, and ~68% dark energy.',
      },
    ],
  },
  {
    id: 'space-exploration-history',
    categoryNumber: '07',
    title: 'Space Exploration & Orbital Mechanics',
    difficulty: 'Beginner',
    estimatedMinutes: 10,
    introduction:
      'From Sputnik and Apollo 11 to Voyager, Perseverance, and Artemis — learn how rockets overcome gravity and navigate interplanetary trajectories.',
    objectives: [
      'Understand why orbiting spacecraft stay aloft through high horizontal velocity',
      'Explain Hohmann transfer orbits and gravity assists',
      'Review milestone robotic and human missions across the Solar System',
    ],
    sections: [
      {
        heading: 'How Orbits Actually Work',
        content:
          'Astronauts aboard the International Space Station experience ~89% of Earth’s surface gravity! They float because the station races sideways at ~7.66 km/s, continuously falling around Earth at the exact rate Earth’s curved horizon drops away.',
        realWorldExample: 'Low Earth Orbit completes one full revolution around Earth every ~92 minutes.',
      },
      {
        heading: 'Interplanetary Trajectories',
        content:
          'Rather than pointing straight at Mars, spacecraft execute fuel-efficient elliptical Hohmann transfer orbits during ~26-month planetary launch windows, and outer-planet probes like Voyager 2 used planetary gravity assists ("slingshots") to gain speed without burning propellant.',
      },
    ],
    terminology: [
      { term: 'Delta-v (Δv)', definition: 'Total change in velocity a spacecraft needs to complete orbital maneuvers.' },
      { term: 'Hohmann Transfer', definition: 'Two-impulse elliptical transfer orbit linking two circular coplanar orbits with minimal fuel.' },
    ],
    interestingFacts: [
      'Voyager 2 took advantage of a rare 175-year planetary alignment to visit Jupiter, Saturn, Uranus, and Neptune in a single mission.',
    ],
    checkpointPrompt: 'Why do astronauts float on the ISS if Earth’s gravity at 400 km altitude is still ~89% as strong as on the ground?',
    checkpointAnswer: 'Both the astronauts and the station are in perpetual free fall together as they speed horizontally around Earth.',
    linkedDestination: 'mission-designer',
    quiz: [
      {
        question: 'What is a gravity assist maneuver?',
        options: [
          'Turning off engines permanently',
          'Using a planet’s gravity and orbital motion to change a spacecraft’s speed and trajectory',
          'Landing on an asteroid to refuel',
          'Deploying solar sails inside Earth’s atmosphere',
        ],
        correctIndex: 1,
        explanation: 'A flyby steals an imperceptible fraction of a planet’s orbital momentum to accelerate or redirect a spacecraft.',
      },
    ],
  },
  {
    id: 'astrophysics-foundations',
    categoryNumber: '08',
    title: 'Astrophysics: Gravity, Light & Matter',
    difficulty: 'Advanced',
    estimatedMinutes: 12,
    introduction:
      'Connect laboratory physics to cosmic scales: blackbody radiation, the Doppler effect, inverse-square brightness law, and nuclear binding energy.',
    objectives: [
      'Apply the Inverse-Square Law to luminosity and apparent brightness',
      'Use Doppler shift to determine radial velocities of stars and galaxies',
      'Understand blackbody curves and Stefan-Boltzmann stellar luminosity scaling',
    ],
    sections: [
      {
        heading: 'Light as a Quantitative Probe',
        content:
          'A star’s luminosity follows the Stefan-Boltzmann Law: L = 4πR²σT⁴. Doubling a star’s surface temperature increases its power output sixteen-fold! Meanwhile, apparent brightness falls off with the square of distance (F = L / 4πd²).',
      },
      {
        heading: 'Doppler Shift & Radial Velocity',
        content:
          'When a light source approaches, its spectral lines compress toward shorter blue wavelengths (blueshift); when receding, they stretch redward (redshift). High-precision spectrographs detect stellar wobbles as subtle as 1 meter per second caused by orbiting exoplanets.',
      },
    ],
    terminology: [
      { term: 'Blackbody Radiation', definition: 'Thermal electromagnetic spectrum emitted by an idealized opaque body based solely on temperature.' },
      { term: 'Inverse-Square Law', definition: 'Intensity of light or gravity decreases proportionally to 1/distance².' },
    ],
    interestingFacts: [
      'Helium was discovered in the Sun’s optical spectrum in 1868 — 27 years before it was isolated on Earth.',
    ],
    checkpointPrompt: 'If Star A is twice as far away as an identical Star B, how much dimmer does Star A appear?',
    checkpointAnswer: 'Four times dimmer (1 / 2² = 1/4), by the Inverse-Square Law.',
    linkedDestination: 'deep-space',
    linkedTargetId: 'neutron-star',
    quiz: [
      {
        question: 'If a star’s surface temperature doubles while its radius stays constant, how does its luminosity change?',
        options: ['Doubles (2×)', 'Quadruples (4×)', 'Increases 8×', 'Increases 16×'],
        correctIndex: 3,
        explanation: 'By the Stefan-Boltzmann law (L ∝ T⁴), doubling temperature raises luminosity by 2⁴ = 16 times.',
      },
    ],
  },
  {
    id: 'exoplanets-astrobiology',
    categoryNumber: '09',
    title: 'Exoplanets & Astrobiology',
    difficulty: 'Intermediate',
    estimatedMinutes: 10,
    introduction:
      'Discover how astronomers hunt planets around distant stars, decode alien atmospheres, and search cautiously for potential biosignatures.',
    objectives: [
      'Compare Transit Photometry, Radial Velocity, and Direct Imaging detection methods',
      'Define the Circumstellar Habitable Zone and its atmospheric caveats',
      'Evaluate what would constitute credible scientific evidence of biosignatures',
    ],
    sections: [
      {
        heading: 'Finding Faint Worlds Beside Blazing Stars',
        content:
          'Spotting an Earth-like exoplanet directly is akin to seeing a firefly next to a lighthouse miles away. Transit surveys (Kepler, TESS) monitor hundreds of thousands of stars simultaneously for periodic dimming, while JWST inspects starlight filtered through planetary atmospheres during transits.',
        realWorldExample: 'The TRAPPIST-1 system hosts seven Earth-sized rocky planets tightly orbiting a cool ultra-dwarf star 40 light-years away.',
      },
      {
        heading: 'Habitability Beyond Distance Alone',
        content:
          'Sitting inside the habitable zone does not guarantee liquid water — Venus and Mars lie near Earth’s zone edges yet have drastically different climates. Atmospheric retention, stellar flare activity, magnetic shielding, and planetary geology all govern habitability.',
      },
    ],
    terminology: [
      { term: 'Transit Photometry', definition: 'Detecting an exoplanet from the slight periodic dip in starlight as it passes in front of its star.' },
      { term: 'Biosignature', definition: 'Chemical or physical indicator (such as simultaneous oxygen + methane disequilibrium) potentially suggesting biological activity, requiring rigorous abiotic false-positive checks.' },
    ],
    interestingFacts: [
      'The first confirmed exoplanet orbiting a Sun-like star, 51 Pegasi b (1995), is a "Hot Jupiter" whipping around its star every 4.2 days.',
    ],
    checkpointPrompt: 'Why is discovering oxygen alone in an exoplanet’s atmosphere not automatic proof of life?',
    checkpointAnswer: 'Ultraviolet photolysis of water or CO₂ can sometimes generate abiotic oxygen; scientists must analyze full atmospheric context to rule out non-biological chemistry.',
    linkedDestination: 'discovery',
    quiz: [
      {
        question: 'Which detection method has discovered the largest number of confirmed exoplanets so far?',
        options: ['Direct telescope photography', 'Transit photometry', 'Spacecraft landing probes', 'Gravitational waves'],
        correctIndex: 1,
        explanation: 'Space telescopes Kepler and TESS discovered thousands of worlds by measuring tiny transit brightness dips.',
      },
    ],
  },
  {
    id: 'future-space-tech',
    categoryNumber: '10',
    title: 'Future Space Technology',
    difficulty: 'Intermediate',
    estimatedMinutes: 9,
    introduction:
      'Examine next-generation propulsion, lunar habitats, space-based interferometers, and planetary defense systems moving from blueprint to reality.',
    objectives: [
      'Compare chemical rockets, solar-electric ion thrusters, and nuclear thermal propulsion',
      'Understand In-Situ Resource Utilization (ISRU) on the Moon and Mars',
      'Learn how planetary defense missions like NASA’s DART protect Earth',
    ],
    sections: [
      {
        heading: 'High-Efficiency Propulsion',
        content:
          'Chemical rockets deliver tremendous thrust for launch, while electric ion thrusters (used on Dawn, Psyche, and Starlink) accelerate xenon or krypton ions to huge exhaust velocities — achieving over 10× higher fuel efficiency for long deep-space cruises. Nuclear thermal propulsion is actively studied to halve crewed Mars transit times.',
        realWorldExample: 'NASA’s MOXIE experiment aboard Perseverance successfully generated breathable oxygen directly from Martian CO₂ atmosphere.',
      },
      {
        heading: 'Next-Gen Observatories & Planetary Defense',
        content:
          'In 2022, NASA’s DART spacecraft intentionally impacted asteroid moonlet Dimorphos, shortening its orbit by 33 minutes and proving kinetic deflection works. Upcoming flagship observatories like the Nancy Grace Roman Space Telescope and ESA’s LISA space gravitational-wave interferometer will open fresh cosmic windows.',
      },
    ],
    terminology: [
      { term: 'Specific Impulse (Isp)', definition: 'Measure of propulsion fuel efficiency (thrust produced per unit propellant weight flow rate).' },
      { term: 'ISRU', definition: 'In-Situ Resource Utilization — harvesting local water ice, regolith, or atmospheric gases on the Moon or Mars.' },
    ],
    interestingFacts: [
      'Solar sails require zero onboard propellant, harnessing continuous momentum transfer from sunlight photons.',
    ],
    checkpointPrompt: 'Why can’t an ion thruster be used to launch a rocket off Earth’s surface?',
    checkpointAnswer: 'Ion thrusters produce gentle thrust (comparable to the weight of a coin) — ideal for months-long vacuum acceleration, but far too weak to overcome Earth’s surface gravity.',
    linkedDestination: 'mission-designer',
    quiz: [
      {
        question: 'What did NASA’s DART mission demonstrate in 2022?',
        options: [
          'Faster-than-light propulsion',
          'Altering an asteroid’s orbit via kinetic impact',
          'Mining helium-3 on the Moon',
          'Landing humans on Mars',
        ],
        correctIndex: 1,
        explanation: 'DART successfully demonstrated kinetic impactor planetary defense by changing Dimorphos’s orbital period by 33 minutes.',
      },
    ],
  },
];

export const ASTRONOMY_GLOSSARY: { term: string; category: string; definition: string }[] = [
  { term: 'Accretion Disk', category: 'Astrophysics', definition: 'A rotating flattened disk of superheated gas and dust spiraling inward around a compact object like a black hole or young star.' },
  { term: 'Aphelion', category: 'Orbital Mechanics', definition: 'The point in an elliptical solar orbit farthest from the Sun.' },
  { term: 'Astronomical Unit (AU)', category: 'Measurement', definition: 'Mean distance from Earth to the Sun, defined as exactly 149,597,870.7 kilometers.' },
  { term: 'Baryonic Matter', category: 'Cosmology', definition: 'Ordinary atomic matter made of protons, neutrons, and electrons (~5% of cosmic energy density).' },
  { term: 'Cepheid Variable', category: 'Stars', definition: 'Pulsating star whose period directly correlates with true luminosity, vital for measuring intergalactic distances.' },
  { term: 'Cosmic Microwave Background', category: 'Cosmology', definition: 'Faint 2.725 K thermal microwave radiation filling all space — the oldest light from 380,000 years after the Big Bang.' },
  { term: 'Dark Energy', category: 'Cosmology', definition: 'Unexplained cosmic energy component driving the accelerating expansion of space (~68% of universe).' },
  { term: 'Dark Matter', category: 'Cosmology', definition: 'Non-luminous matter detected through gravity (~27% of universe) holding galaxies and clusters together.' },
  { term: 'Delta-v (Δv)', category: 'Spaceflight', definition: 'Total velocity change budget required for a spacecraft to execute orbital transfers, captures, or landings.' },
  { term: 'Ecliptic', category: 'Solar System', definition: 'The geometric plane of Earth’s orbit around the Sun, closely shared by the other major planets.' },
  { term: 'Event Horizon', category: 'Relativity', definition: 'Boundary around a black hole beyond which escape velocity exceeds the speed of light.' },
  { term: 'Exoplanet', category: 'Planetary Science', definition: 'Any planet orbiting a star outside our Solar System.' },
  { term: 'Goldilocks / Habitable Zone', category: 'Astrobiology', definition: 'Orbital distance range around a star where a rocky planet with sufficient atmosphere could maintain liquid surface water.' },
  { term: 'Gravitational Lensing', category: 'Relativity', definition: 'Bending of light rays around massive foreground objects (black holes, galaxies, clusters) acting like cosmic lenses.' },
  { term: 'Heliopause', category: 'Solar System', definition: 'Outer boundary of the Sun’s magnetic bubble where solar wind pressure balances the interstellar medium.' },
  { term: 'Hohmann Transfer', category: 'Orbital Mechanics', definition: 'Fuel-efficient elliptical trajectory tangent to both departure and target circular orbits.' },
  { term: 'Hydrostatic Equilibrium', category: 'Stars', definition: 'Balance between inward gravitational collapse and outward internal thermal/radiation pressure inside stars.' },
  { term: 'Kilonova', category: 'Deep Space', definition: 'Luminous transient triggered by the merger of two neutron stars, synthesizing heavy r-process elements like gold.' },
  { term: 'Lagrange Points', category: 'Orbital Mechanics', definition: 'Five positions (L1–L5) in a two-body orbital system where gravitational and centrifugal forces balance; JWST orbits Sun-Earth L2.' },
  { term: 'Light-Year', category: 'Measurement', definition: 'Distance light travels in a vacuum in one Julian year (~9.46 trillion kilometers).' },
  { term: 'Magnetar', category: 'Deep Space', definition: 'Neutron star possessing an extraordinarily intense magnetic field up to 10¹⁵ Gauss.' },
  { term: 'Nebula', category: 'Deep Space', definition: 'Interstellar cloud of ionized gas, molecular hydrogen, and cosmic dust.' },
  { term: 'Parsec', category: 'Measurement', definition: 'Distance at which 1 AU subtends an angle of one arcsecond (~3.26 light-years).' },
  { term: 'Pulsar', category: 'Deep Space', definition: 'Rapidly rotating magnetized neutron star emitting periodic beams of electromagnetic radiation.' },
  { term: 'Quasar', category: 'Galaxies', definition: 'Extremely luminous active galactic nucleus powered by a rapidly accreting supermassive black hole.' },
  { term: 'Redshift (z)', category: 'Cosmology', definition: 'Fractional increase in light wavelength caused by recessional Doppler motion or cosmic expansion.' },
  { term: 'Roche Limit', category: 'Planetary Science', definition: 'Closest distance a moon held together only by self-gravity can approach a planet before tidal forces shatter it into rings.' },
  { term: 'Schwarzschild Radius', category: 'Relativity', definition: 'Event horizon radius of a non-rotating spherical black hole (Rs = 2GM/c²).' },
  { term: 'Spectroscopy', category: 'Astrophysics', definition: 'Analysis of dispersed light wavelengths to identify temperature, composition, and radial velocity.' },
  { term: 'Supernova', category: 'Stars', definition: 'Explosive death of a massive star or accreting white dwarf, dispersing heavy elements into space.' },
];

export const SPACE_MISSIONS: SpaceMission[] = [
  {
    id: 'mission-001',
    code: 'MISSION 001',
    title: 'Explore the Solar System',
    difficulty: 'Cadet',
    xpReward: 150,
    briefing:
      'Command has cleared your vessel for a survey of our home planetary neighborhood. Inspect at least three distinct worlds in the 3D Solar System Explorer.',
    objective: 'Visit and inspect at least 3 celestial bodies in Solar System Explorer.',
    instructions: [
      'Open Solar System Explorer from the Command Bridge.',
      'Click any 3 planets (or the Sun) to inspect their planetary telemetry.',
      'Optional: Activate Travel to Planet to experience orbital transit.',
    ],
    targetDestination: 'solar-system',
    requirementKey: 'visit_3_planets',
    learningOutcomes: [
      'Compare rocky inner planets against outer gas and ice giants',
      'Distinguish compressed visualization scale from true AU distances',
    ],
    badgeName: 'Solar Navigator',
  },
  {
    id: 'mission-002',
    code: 'MISSION 002',
    title: 'Investigate Mars',
    difficulty: 'Cadet',
    xpReward: 180,
    briefing:
      'Mars preserves ancient river deltas and polar ice caps. Inspect Mars in orbit and deploy down to the Jezero Crater First-Person Surface Explorer.',
    objective: 'Inspect Mars in Solar System Explorer and explore the Martian surface in First-Person Surface Explorer.',
    instructions: [
      'Select Mars in Solar System Explorer and review its atmospheric and habitability profile.',
      'Launch Surface Explorer and select Mars (Jezero Crater) to traverse the terrain.',
    ],
    targetDestination: 'surface',
    requirementKey: 'investigate_mars',
    learningOutcomes: [
      'Understand Mars’s thin CO₂ atmosphere and low 0.38 g gravity',
      'Identify geological evidence of ancient surface water',
    ],
    badgeName: 'Red Planet Field Geologist',
  },
  {
    id: 'mission-003',
    code: 'MISSION 003',
    title: 'Discover a Black Hole',
    difficulty: 'Navigator',
    xpReward: 220,
    briefing:
      'Plot a deep-space course toward a relativistic singularity. Examine the Event Horizon, Accretion Disk, Gravitational Lensing, and Spacetime Curvature.',
    objective: 'Explore the interactive 3D Black Hole visualization in Deep Space.',
    instructions: [
      'Navigate to Deep Space Exploration.',
      'Inspect the Black Hole simulation and rotate the camera to examine lensing and curvature.',
    ],
    targetDestination: 'deep-space',
    requirementKey: 'visit_black_hole',
    learningOutcomes: [
      'Explain why light bends into a photon ring around a black hole shadow',
      'Distinguish artistic relativistic simulations from radio interferometry images',
    ],
    badgeName: 'Horizon Observer',
  },
  {
    id: 'mission-004',
    code: 'MISSION 004',
    title: 'Build Your First Solar System',
    difficulty: 'Specialist',
    xpReward: 260,
    briefing:
      'Step into the Cosmic Creation Studio and architect a custom planetary system — or use natural language with Gemini AI to synthesize a fictional world.',
    objective: 'Create and save at least 1 custom object (Star, Planet, Galaxy, or Solar System) in Cosmic Creation Studio.',
    instructions: [
      'Open Cosmic Creation Studio.',
      'Customize parameters manually or describe your creation with AI Studio Synthesis.',
      'Click Save to Library to archive your fictional world in My Universe.',
    ],
    targetDestination: 'studio',
    requirementKey: 'save_creation',
    learningOutcomes: [
      'Explore how stellar temperature, rings, moons, and orbital speed shape system architecture',
      'Clearly separate creative fictional worlds from verified astronomical discoveries',
    ],
    badgeName: 'Cosmic Architect',
  },
  {
    id: 'mission-005',
    code: 'MISSION 005',
    title: 'Explore a Distant Galaxy',
    difficulty: 'Navigator',
    xpReward: 200,
    briefing:
      'Leave the Milky Way behind and survey spiral, elliptical, and irregular galaxies across millions of light-years.',
    objective: 'Inspect at least 2 galaxies in Galaxy Explorer.',
    instructions: [
      'Open Galaxy Explorer.',
      'Select Andromeda (M31) or Whirlpool (M51) and another galaxy classification.',
      'Test the Cosmic Scale zoom-out to see where galaxies sit in the observable universe.',
    ],
    targetDestination: 'galaxies',
    requirementKey: 'visit_2_galaxies',
    learningOutcomes: [
      'Differentiate Spiral, Barred Spiral, Elliptical, Irregular, and Dwarf galaxies',
      'Grasp the logarithmic scale from Earth to the 93-billion-light-year observable universe',
    ],
    badgeName: 'Extragalactic Voyager',
  },
  {
    id: 'mission-006',
    code: 'MISSION 006',
    title: 'Become a Stellar Scientist',
    difficulty: 'Specialist',
    xpReward: 240,
    briefing:
      'Advance your astronomical mastery at Space Academy by completing a learning module and passing its interactive assessment.',
    objective: 'Complete at least 1 Space Academy lesson and pass a quiz.',
    instructions: [
      'Open Space Academy and choose any of the 10 astronomy modules.',
      'Study the briefing, complete the knowledge checkpoint, and submit the quiz.',
    ],
    targetDestination: 'academy',
    requirementKey: 'complete_lesson_and_quiz',
    learningOutcomes: [
      'Master core astrophysics concepts through active recall and checkpoint verification',
    ],
    badgeName: 'Academy Scholar',
  },
  {
    id: 'mission-007',
    code: 'MISSION 007',
    title: 'Discover an Exoplanet & Design a Mission',
    difficulty: 'Commander',
    xpReward: 300,
    briefing:
      'Examine confirmed real-world NASA exoplanets in the Space Discovery Center and launch your own engineered mission in the Mission Designer.',
    objective: 'Save a real discovery in Space Discovery Center or launch a custom simulated spacecraft in Mission Designer.',
    instructions: [
      'Open Space Discovery Center to browse live NASA Exoplanet Archive records and bookmark a discovery, OR',
      'Open Design Your Own Space Mission, configure propulsion & instruments, and launch your simulated mission.',
    ],
    targetDestination: 'mission-designer',
    requirementKey: 'exoplanet_or_custom_mission',
    learningOutcomes: [
      'Connect real observatory archives (NASA APOD, Image Library, Exoplanet Archive) with spacecraft mission engineering',
    ],
    badgeName: 'Mission Commander',
  },
];

export const ASTRONAUT_RANKS: { minXp: number; title: string; insignia: string }[] = [
  { minXp: 0, title: 'Cadet Explorer', insignia: 'Rank I' },
  { minXp: 200, title: 'Orbital Navigator', insignia: 'Rank II' },
  { minXp: 450, title: 'Planetary Geologist', insignia: 'Rank III' },
  { minXp: 750, title: 'Deep Space Specialist', insignia: 'Rank IV' },
  { minXp: 1100, title: 'Chief Astrophysicist', insignia: 'Rank V' },
  { minXp: 1550, title: 'Cosmic Architect', insignia: 'Rank VI' },
];

export function getAstronautRank(xp: number) {
  let current = ASTRONAUT_RANKS[0];
  let next: (typeof ASTRONAUT_RANKS)[number] | null = ASTRONAUT_RANKS[1];
  for (let i = 0; i < ASTRONAUT_RANKS.length; i++) {
    if (xp >= ASTRONAUT_RANKS[i].minXp) {
      current = ASTRONAUT_RANKS[i];
      next = ASTRONAUT_RANKS[i + 1] ?? null;
    }
  }
  return { current, next };
}
