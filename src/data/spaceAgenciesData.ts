export interface AgencyDiscovery {
  year: string;
  title: string;
  summary: string;
  category: 'Lunar' | 'Mars' | 'Venus' | 'Solar' | 'Deep Space' | 'Stations' | 'Human Spaceflight' | 'Asteroids' | 'Rockets' | 'Exoplanets';
}

export interface SpaceAgencyProfile {
  id: string;
  acronym: string;
  name: string;
  country: string;
  founded: string;
  headquarters: string;
  accentColor: string;
  badgeClass: string;
  tagline: string;
  overview: string;
  flagshipRockets: string[];
  activeMissions: string[];
  upcomingMissions: string[];
  majorDiscoveries: AgencyDiscovery[];
  liveArchiveQuery: string;
  wikiQuery: string;
}

export const SPACE_AGENCIES: SpaceAgencyProfile[] = [
  {
    id: 'isro',
    acronym: 'ISRO',
    name: 'Indian Space Research Organisation',
    country: 'India',
    founded: '1969',
    headquarters: 'Bengaluru, Karnataka',
    accentColor: '#f97316',
    badgeClass: 'border-orange-500/40 bg-orange-950/30 text-orange-300',
    tagline: 'Pioneering ultra-cost-effective lunar, Martian, and solar exploration.',
    overview:
      'Founded by Dr. Vikram Sarabhai, ISRO became the first agency to place a spacecraft near the lunar south pole (Chandrayaan-3), the first Asian nation to reach Mars orbit on its debut attempt (Mangalyaan), and a global leader in reliable multi-satellite launches.',
    flagshipRockets: ['PSLV', 'GSLV Mk II', 'LVM3 (Bahubali)', 'SSLV'],
    activeMissions: ['Chandrayaan-2 Orbiter', 'Aditya-L1 (Sun-Earth L1)', 'XPoSat (X-Ray Polarimetry)', 'AstroSat'],
    upcomingMissions: ['Gaganyaan (Crewed LEO)', 'NISAR (NASA–ISRO SAR)', 'Chandrayaan-4 (Lunar Sample Return)', 'Shukrayaan-1 (Venus Orbiter)', 'Bharatiya Antariksh Station'],
    majorDiscoveries: [
      {
        year: '2008',
        title: 'Chandrayaan-1 — Water Molecules on the Moon',
        summary: 'India’s first lunar probe carried the Moon Mineralogy Mapper (M3) and MIP impactor, helping confirm hydroxyl and water-ice signatures across lunar soil.',
        category: 'Lunar',
      },
      {
        year: '2014',
        title: 'Mangalyaan (Mars Orbiter Mission)',
        summary: 'Reached Mars orbit on its very first attempt for roughly $74 million, mapping Martian surface dust storms, atmosphere, and Phobos.',
        category: 'Mars',
      },
      {
        year: '2015',
        title: 'AstroSat — Multi-Wavelength Space Observatory',
        summary: 'India’s dedicated astronomy satellite observing UV, optical, and X-ray skies simultaneously, detecting extreme UV light from distant galaxies.',
        category: 'Deep Space',
      },
      {
        year: '2023',
        title: 'Chandrayaan-3 — Historic Lunar South Pole Landing',
        summary: 'Vikram lander and Pragyan rover touched down near 69.37°S, detecting sulfur, iron, titanium, and aluminum via LIBS and measuring lunar topsoil temperature drops.',
        category: 'Lunar',
      },
      {
        year: '2024',
        title: 'Aditya-L1 — Continuous Solar Corona Observatory',
        summary: 'Inserted into a halo orbit at Sun-Earth L1 (~1.5 million km away) to monitor solar flares, coronal mass ejections, and space weather.',
        category: 'Solar',
      },
    ],
    liveArchiveQuery: 'ISRO Chandrayaan',
    wikiQuery: 'ISRO Chandrayaan-3 Aditya-L1',
  },
  {
    id: 'roscosmos',
    acronym: 'Roscosmos',
    name: 'Roscosmos State Corporation for Space Activities',
    country: 'Russia (Soviet Space Heritage)',
    founded: '1992 (Heritage 1955)',
    headquarters: 'Moscow, Russia',
    accentColor: '#ef4444',
    badgeClass: 'border-red-500/40 bg-red-950/30 text-red-300',
    tagline: 'Architects of the first satellite, first human spaceflight, and Venus surface landings.',
    overview:
      'Building on the groundbreaking Soviet space program, Roscosmos operates the world’s longest-serving crewed spacecraft family (Soyuz), major modules of the International Space Station including Nauka, and high-energy space observatories.',
    flagshipRockets: ['Soyuz-2', 'Proton-M', 'Angara-A5'],
    activeMissions: ['ISS Russian Segment (Zvezda, Nauka)', 'Soyuz MS & Progress MS', 'Spektr-RG (X-Ray Sky Survey)'],
    upcomingMissions: ['Luna-26 Orbiter', 'Luna-27 South Pole Lander', 'Russian Orbital Station (ROS)', 'Venera-D (Venus Concept)'],
    majorDiscoveries: [
      {
        year: '1957',
        title: 'Sputnik 1 — Dawn of the Space Age',
        summary: 'First artificial Earth satellite, demonstrating orbital mechanics and enabling direct measurements of upper atmospheric density via radio signal drag.',
        category: 'Rockets',
      },
      {
        year: '1961',
        title: 'Vostok 1 — Yuri Gagarin First Human in Orbit',
        summary: 'Yuri Gagarin completed Earth orbit in 108 minutes, proving humans could survive launch acceleration, microgravity, and atmospheric re-entry.',
        category: 'Human Spaceflight',
      },
      {
        year: '1966–1976',
        title: 'Luna 9 & Luna 16 — First Soft Landing & Robotic Sample Return',
        summary: 'Luna 9 transmitted the first photographs from the lunar surface; Luna 16, 20, and 24 returned pristine regolith samples autonomously.',
        category: 'Lunar',
      },
      {
        year: '1970–1982',
        title: 'Venera 7, 13 & 14 — Only Surface Images of Venus',
        summary: 'Engineered titanium landers to withstand ~90 bar pressure and ~465°C heat, sending back the only color panoramas and audio ever recorded on Venus.',
        category: 'Venus',
      },
      {
        year: '1986–2001',
        title: 'Mir Space Station & Long-Duration Flight',
        summary: 'Pioneered modular space station assembly and biomedical research for multi-month human stays, including Valeri Polyakov’s 437-day single flight.',
        category: 'Stations',
      },
      {
        year: '2019–Present',
        title: 'Spektr-RG — All-Sky X-Ray Atlas',
        summary: 'Joint Russian–German observatory at Sun-Earth L2 mapping hundreds of thousands of galaxy clusters and supermassive black holes.',
        category: 'Deep Space',
      },
    ],
    liveArchiveQuery: 'Roscosmos Soyuz',
    wikiQuery: 'Roscosmos Venera Soyuz',
  },
  {
    id: 'esa',
    acronym: 'ESA',
    name: 'European Space Agency',
    country: 'Europe (22+ Member States)',
    founded: '1975',
    headquarters: 'Paris, France',
    accentColor: '#3b82f6',
    badgeClass: 'border-blue-500/40 bg-blue-950/30 text-blue-300',
    tagline: 'Precision astronomy, comet landings, and deep-space outer-moon exploration.',
    overview:
      'ESA unites European nations to lead flagship science missions including the Gaia billion-star catalog, Rosetta’s historic comet landing, the Euclid dark-universe telescope, and the European Service Module powering NASA’s Orion spacecraft.',
    flagshipRockets: ['Ariane 6', 'Vega-C', 'Ariane 5 (Historic)'],
    activeMissions: ['Gaia', 'Euclid', 'Juice (to Jupiter Moons)', 'Solar Orbiter', 'Mars Express', 'BepiColombo (w/ JAXA)'],
    upcomingMissions: ['Hera (Planetary Defense)', 'PLATO (Exoplanets)', 'Ariel (Exoplanet Atmospheres)', 'LISA (Space Gravitational Waves)'],
    majorDiscoveries: [
      {
        year: '2005',
        title: 'Huygens Landing on Titan',
        summary: 'Delivered by Cassini, ESA’s Huygens probe performed the farthest landing ever achieved, photographing methane river channels and rounded ice pebbles on Saturn’s moon Titan.',
        category: 'Deep Space',
      },
      {
        year: '2014',
        title: 'Rosetta & Philae — First Comet Landing',
        summary: 'Orbited Comet 67P/Churyumov–Gerasimenko and deployed Philae to its surface, revealing organic molecules and water ratios distinct from Earth’s oceans.',
        category: 'Asteroids',
      },
      {
        year: '2013–2025',
        title: 'Gaia — 3D Map of Nearly 2 Billion Stars',
        summary: 'Measured exact positions, motions, and brightness of ~1.8 billion Milky Way stars, uncovering ancient galactic mergers and thousands of binary systems.',
        category: 'Deep Space',
      },
      {
        year: '2023',
        title: 'Euclid & Juice Launches',
        summary: 'Euclid began charting billions of galaxies to investigate dark matter and dark energy; Juice launched toward Jupiter’s icy ocean moons Europa, Ganymede, and Callisto.',
        category: 'Deep Space',
      },
    ],
    liveArchiveQuery: 'ESA Rosetta Gaia',
    wikiQuery: 'European Space Agency Rosetta Gaia',
  },
  {
    id: 'cnsa',
    acronym: 'CNSA',
    name: 'China National Space Administration',
    country: 'China',
    founded: '1993',
    headquarters: 'Beijing, China',
    accentColor: '#eab308',
    badgeClass: 'border-amber-500/40 bg-amber-950/30 text-amber-300',
    tagline: 'First lunar far-side landing and sample return, plus a permanent orbital station.',
    overview:
      'CNSA achieved rapid end-to-end capabilities across crewed stations (Tiangong), robotic lunar sample returns (Chang’e), and Mars orbiter-lander-rover deployment (Tianwen-1) within two decades.',
    flagshipRockets: ['Long March 5 / 5B', 'Long March 2F', 'Long March 7', 'Long March 9 (Dev)'],
    activeMissions: ['Tiangong Space Station', 'Shenzhou Crewed Flights', 'Tianwen-1 Orbiter', 'Queqiao-2 Lunar Relay'],
    upcomingMissions: ['Tianwen-2 (Asteroid Sample Return)', 'Chang’e-7 & 8 (South Pole)', 'Tianwen-3 (Mars Sample Return)', 'Crewed Lunar Landing (~2030)'],
    majorDiscoveries: [
      {
        year: '2019',
        title: 'Chang’e-4 — First Landing on the Lunar Far Side',
        summary: 'Touchdown in Von Kármán crater inside the South Pole–Aitken Basin using the Queqiao relay satellite, uncovering mantle-derived olivine materials.',
        category: 'Lunar',
      },
      {
        year: '2020',
        title: 'Chang’e-5 — Youngest Lunar Basalt Samples',
        summary: 'Returned 1.73 kg of rock from Oceanus Procellarum revealing lunar volcanism persisted roughly 2 billion years ago — far more recently than previously believed.',
        category: 'Lunar',
      },
      {
        year: '2021',
        title: 'Tianwen-1 & Zhurong Mars Rover',
        summary: 'China became the second nation to successfully operate a rover on Mars, surveying Utopia Planitia’s subsurface layered water-ice signatures via ground radar.',
        category: 'Mars',
      },
      {
        year: '2022–Present',
        title: 'Tiangong Modular Space Station',
        summary: 'Permanent T-shaped orbital laboratory hosting rotating 3-astronaut Shenzhou crews conducting microgravity physics, combustion, and space biology research.',
        category: 'Stations',
      },
      {
        year: '2024',
        title: 'Chang’e-6 — Historic Far-Side Lunar Sample Return',
        summary: 'Collected and delivered ~1.935 kg of regolith from the Moon’s far side (Apollo basin) back to Earth for the first time in history.',
        category: 'Lunar',
      },
    ],
    liveArchiveQuery: 'China Tiangong lunar',
    wikiQuery: 'Chang-e 6 Tiangong space station',
  },
  {
    id: 'jaxa',
    acronym: 'JAXA',
    name: 'Japan Aerospace Exploration Agency',
    country: 'Japan',
    founded: '2003',
    headquarters: 'Chōfu, Tokyo',
    accentColor: '#06b6d4',
    badgeClass: 'border-cyan-500/40 bg-cyan-950/30 text-cyan-300',
    tagline: 'World leaders in asteroid sample return and pinpoint precision landings.',
    overview:
      'JAXA perfected deep-space ion propulsion and autonomous sample return across two Hayabusa missions, engineered the Kibo ISS science module, and demonstrated ultra-precise crater landing on the Moon with SLIM.',
    flagshipRockets: ['H3', 'H-IIA', 'Epsilon'],
    activeMissions: ['XRISM (X-Ray Spectroscopy)', 'BepiColombo (Mercury Cruise)', 'Kibo ISS Module', 'Hayabusa2 Extended'],
    upcomingMissions: ['MMX (Martian Moons Sample Return)', 'LUPEX (w/ ISRO)', 'Destiny+ (Phaethon Flyby)'],
    majorDiscoveries: [
      {
        year: '2010',
        title: 'Hayabusa — First Asteroid Surface Sample Return',
        summary: 'Overcame major ion engine and communication hurdles to return microscopic grains from S-type asteroid Itokawa, linking it directly to ordinary chondrite meteorites.',
        category: 'Asteroids',
      },
      {
        year: '2015–2024',
        title: 'Akatsuki — Venus Climate & Super-Rotation',
        summary: 'Recovered from an initial missed burn to orbit Venus for years, revealing giant stationary gravity waves across the planet’s upper sulfuric-acid clouds.',
        category: 'Venus',
      },
      {
        year: '2020',
        title: 'Hayabusa2 — Amino Acids & Water from Asteroid Ryugu',
        summary: 'Returned 5.4 g of pristine carbon-rich material from Ryugu containing amino acids and water-bearing minerals predating Earth.',
        category: 'Asteroids',
      },
      {
        year: '2024',
        title: 'SLIM — Pinpoint Lunar Landing ("Moon Sniper")',
        summary: 'Achieved a world-record ~55-meter landing precision near Shioli crater using optical crater-matching navigation, deploying hopping lunar micro-rovers.',
        category: 'Lunar',
      },
    ],
    liveArchiveQuery: 'JAXA Hayabusa',
    wikiQuery: 'JAXA Hayabusa2 SLIM',
  },
  {
    id: 'nasa',
    acronym: 'NASA',
    name: 'National Aeronautics and Space Administration',
    country: 'United States',
    founded: '1958',
    headquarters: 'Washington, D.C.',
    accentColor: '#38bdf8',
    badgeClass: 'border-sky-500/40 bg-sky-950/30 text-sky-300',
    tagline: 'Deep-space flagships, Martian rovers, human Moon landings, and open science archives.',
    overview:
      'NASA leads open planetary and astrophysics research through the James Webb and Hubble Space Telescopes, Voyager interstellar probes, Perseverance rover, Parker Solar Probe, and the international Artemis lunar program.',
    flagshipRockets: ['SLS (Space Launch System)', 'Commercial Partner Fleet (Falcon, Vulcan)'],
    activeMissions: ['James Webb Space Telescope', 'Voyager 1 & 2', 'Perseverance', 'Parker Solar Probe', 'Europa Clipper (Cruise)', 'Juno'],
    upcomingMissions: ['Artemis II & III', 'Nancy Grace Roman Telescope', 'Dragonfly (Titan)', 'NEO Surveyor'],
    majorDiscoveries: [
      {
        year: '1969–1972',
        title: 'Apollo Program — First Humans on the Moon',
        summary: 'Six crewed landings returned 382 kg of lunar rocks, confirming the giant-impact theory of the Moon’s origin and dating ancient Solar System bombardment.',
        category: 'Lunar',
      },
      {
        year: '1977–Present',
        title: 'Voyager 1 & 2 — Interstellar Space Entry',
        summary: 'Surveyed all four giant planets and crossed the heliopause into interstellar space, still transmitting particle and magnetic data billions of kilometers away.',
        category: 'Deep Space',
      },
      {
        year: '2021–Present',
        title: 'Perseverance, Ingenuity & JWST Era',
        summary: 'Ingenuity achieved 72 powered flights on Mars; MOXIE generated oxygen from CO₂; JWST resolved galaxies from the first ~300 million years after the Big Bang.',
        category: 'Exoplanets',
      },
      {
        year: '2022',
        title: 'DART — First Planetary Defense Orbit Shift',
        summary: 'Intentionally impacted asteroid moonlet Dimorphos, shortening its orbital period by 33 minutes and proving kinetic asteroid deflection works.',
        category: 'Asteroids',
      },
    ],
    liveArchiveQuery: 'James Webb nebula',
    wikiQuery: 'NASA James Webb Artemis',
  },
  {
    id: 'csa',
    acronym: 'CSA',
    name: 'Canadian Space Agency',
    country: 'Canada',
    founded: '1989',
    headquarters: 'Saint-Hubert, Quebec',
    accentColor: '#f43f5e',
    badgeClass: 'border-rose-500/40 bg-rose-950/30 text-rose-300',
    tagline: 'Essential space robotics, Earth observation radar, and JWST precision sensors.',
    overview:
      'CSA specializes in autonomous robotic arms (Canadarm2, Dextre), space optics, and deep-space instruments — contributing both the Fine Guidance Sensor and NIRISS spectrograph to JWST.',
    flagshipRockets: ['International Partner Launches'],
    activeMissions: ['Canadarm2 & Dextre (ISS)', 'RADARSAT Constellation', 'JWST NIRISS & FGS', 'OSIRIS-REx Instrument Partner'],
    upcomingMissions: ['Artemis II (Jeremy Hansen)', 'Canadarm3 (Lunar Gateway)', 'Canadian Lunar Rover'],
    majorDiscoveries: [
      {
        year: '2001–Present',
        title: 'Canadarm2 & Dextre Orbital Assembly',
        summary: 'Enabled construction and maintenance of the International Space Station and captured visiting uncrewed cargo spacecraft.',
        category: 'Stations',
      },
      {
        year: '2022–Present',
        title: 'JWST Fine Guidance Sensor & Exoplanet Spectra',
        summary: 'Locks JWST onto faint targets with extraordinary pointing accuracy while NIRISS characterizes exoplanet atmospheres and distant lensing galaxies.',
        category: 'Exoplanets',
      },
    ],
    liveArchiveQuery: 'Canadarm space station',
    wikiQuery: 'Canadian Space Agency Canadarm',
  },
  {
    id: 'mbrsc',
    acronym: 'MBRSC',
    name: 'Mohammed bin Rashid Space Centre',
    country: 'United Arab Emirates',
    founded: '2015',
    headquarters: 'Dubai, UAE',
    accentColor: '#14b8a6',
    badgeClass: 'border-teal-500/40 bg-teal-950/30 text-teal-300',
    tagline: 'First Arab interplanetary mission delivering global daily views of Mars weather.',
    overview:
      'MBRSC rapidly emerged as a dynamic planetary science agency with the Emirates Mars Mission (Hope Probe), long-duration astronaut flights, and ambitious asteroid belt exploration plans.',
    flagshipRockets: ['International Partner Launches'],
    activeMissions: ['Hope Mars Probe (EMM)', 'MBZ-SAT', 'KhalifaSat'],
    upcomingMissions: ['Emirates Mission to the Asteroid Belt (EMA)', 'Lunar Gateway Airlock Module', 'Rashid Rover Follow-on'],
    majorDiscoveries: [
      {
        year: '2021–Present',
        title: 'Hope Probe — First Full-Day Martian Weather Atlas',
        summary: 'Captured discrete aurora across Mars’s nightside and mapped how lower-atmosphere dust storms connect to upper-atmosphere hydrogen and oxygen escape.',
        category: 'Mars',
      },
      {
        year: '2023',
        title: 'First High-Resolution Deimos Flyby',
        summary: 'Passed within ~100 km of Mars’s small outer moon Deimos, revealing basaltic-like composition suggesting it likely formed alongside Mars rather than being a captured asteroid.',
        category: 'Mars',
      },
    ],
    liveArchiveQuery: 'Mars atmosphere orbiter',
    wikiQuery: 'Emirates Mars Mission Hope',
  },
  {
    id: 'kasa',
    acronym: 'KASA / KARI',
    name: 'Korea AeroSpace Administration',
    country: 'South Korea',
    founded: '2024 (KARI 1989)',
    headquarters: 'Sacheon & Daejeon, South Korea',
    accentColor: '#8b5cf6',
    badgeClass: 'border-violet-500/40 bg-violet-950/30 text-violet-300',
    tagline: 'Independent domestic launch capability and ShadowCam lunar south pole imaging.',
    overview:
      'Combining KARI’s engineering legacy with the newly established KASA, South Korea operates its indigenous Nuri rocket and the Danuri lunar orbiter mapping permanently shadowed craters for future astronauts.',
    flagshipRockets: ['Nuri (KSLV-II)', 'KSLV-III (Next-Gen Dev)'],
    activeMissions: ['Danuri (KPLO Lunar Orbiter)', 'Chollian Environmental Satellites'],
    upcomingMissions: ['Robotic Lunar Lander (~2032)', 'Solar L4 Space Weather Mission'],
    majorDiscoveries: [
      {
        year: '2022–Present',
        title: 'Danuri — Mapping Permanently Shadowed Lunar Craters',
        summary: 'Carries ShadowCam (200× more sensitive than LROC) to photograph dark south-pole craters where water ice may be trapped, plus a wide-angle polarimetric camera.',
        category: 'Lunar',
      },
      {
        year: '2022–2023',
        title: 'Indigenous Nuri Orbital Launch Vehicle',
        summary: 'Demonstrated full three-stage domestic launch capability, placing multiple CubeSats and test satellites into sun-synchronous orbit.',
        category: 'Rockets',
      },
    ],
    liveArchiveQuery: 'lunar south pole shadow',
    wikiQuery: 'Danuri KPLO Nuri rocket',
  },
  {
    id: 'commercial',
    acronym: 'Commercial',
    name: 'Global Commercial Space Pioneers',
    country: 'International (SpaceX, Rocket Lab, Blue Origin & More)',
    founded: '2000s–Present',
    headquarters: 'Global Launch Sites',
    accentColor: '#a855f7',
    badgeClass: 'border-purple-500/40 bg-purple-950/30 text-purple-300',
    tagline: 'Reusable orbital boosters slashing launch costs and accelerating global science.',
    overview:
      'Commercial launch providers revolutionized access to space through propulsive first-stage landings, rapid refurbishment, high-cadence constellations, and next-generation super-heavy vehicles supporting planetary science.',
    flagshipRockets: ['Falcon 9 & Falcon Heavy', 'Starship / Super Heavy', 'Electron', 'New Glenn'],
    activeMissions: ['Crew Dragon ISS Transport', 'CAPSTONE / Lunar Science Flights', 'Deep Space Payload Launches (Europa Clipper, Psyche)'],
    upcomingMissions: ['Starship Human Landing System (Artemis III)', 'Venus Life Finder (Rocket Lab)', 'Commercial LEO Stations'],
    majorDiscoveries: [
      {
        year: '2015–Present',
        title: 'Orbital-Class Booster Reusability',
        summary: 'Routine vertical landing and re-flight of Falcon 9 first stages (exceeding 20+ flights per booster) dramatically reduced per-kilogram cost to orbit.',
        category: 'Rockets',
      },
      {
        year: '2024',
        title: 'Super-Heavy Booster Mechazilla Catch',
        summary: 'First mid-air catch of a 71-meter returning Super Heavy booster by launch tower arms, paving the way for fully reusable deep-space architecture.',
        category: 'Rockets',
      },
    ],
    liveArchiveQuery: 'Falcon Heavy launch',
    wikiQuery: 'SpaceX Starship Rocket Lab Electron',
  },
];

export const AGENCY_CATEGORIES = [
  'All',
  'Lunar',
  'Mars',
  'Venus',
  'Solar',
  'Deep Space',
  'Stations',
  'Human Spaceflight',
  'Asteroids',
  'Rockets',
  'Exoplanets',
] as const;

export const AGENCY_KNOWLEDGE_DIGEST = `Global Space Agencies Reference:
- ISRO (India, 1969): Chandrayaan-1 (2008, lunar water/hydroxyl with M3), Mangalyaan/MOM (2014, debut Mars orbit ~$74M), AstroSat (2015), Chandrayaan-3 (Aug 2023, first landing near lunar south pole 69.37°S, Vikram/Pragyan detected sulfur & regolith temps), Aditya-L1 (2024, Sun-Earth L1 halo orbit), XPoSat (X-ray polarimetry), rockets PSLV/GSLV/LVM3/SSLV. Upcoming: Gaganyaan crewed LEO, NISAR (with NASA), Chandrayaan-4 sample return, Shukrayaan-1 Venus orbiter, Bharatiya Antariksh Station.
- Roscosmos (Russia / Soviet Heritage): Sputnik 1 (1957), Yuri Gagarin/Vostok 1 (1961), Luna 9 soft landing & Luna 16/20/24 robotic sample returns, Venera 7–14 (only Venus surface panoramas & audio), Mir station (437-day record by Polyakov), Soyuz/Progress/Proton-M/Angara-A5, ISS modules Zvezda & Nauka, Spektr-RG X-ray sky survey. Upcoming: Luna-26/27, ROS, Venera-D concept.
- ESA (Europe, 1975): Huygens landing on Titan (2005), Rosetta/Philae first comet landing (67P, 2014), Gaia (~1.8B Milky Way star 3D map), Euclid (dark matter/energy), Juice (Jupiter icy moons), Solar Orbiter, Mars Express, BepiColombo (w/ JAXA), Ariane 6 & Vega-C, Orion Service Module. Upcoming: Hera, PLATO, Ariel, LISA.
- CNSA (China, 1993): Chang'e-4 first lunar far-side landing (2019, Queqiao relay), Chang'e-5 youngest lunar basalts (~2B yrs, 2020), Tianwen-1/Zhurong Mars rover (2021), Tiangong permanent space station (2022), Chang'e-6 FIRST lunar far-side sample return (~1.935 kg, 2024), Long March 5/2F/7/9. Upcoming: Tianwen-2 asteroid sample return, Chang'e-7/8, Tianwen-3.
- JAXA (Japan, 2003): Hayabusa (Itokawa samples, 2010), Akatsuki (Venus super-rotation waves), Hayabusa2 (Ryugu amino acids & water, 2020), XRISM X-ray observatory, SLIM "Moon Sniper" (~55m pinpoint landing, Jan 2024), Kibo ISS module, H3 rocket. Upcoming: MMX Martian moons sample return, LUPEX (w/ ISRO).
- NASA (USA, 1958): Apollo (1969–72, 382 kg lunar samples), Voyager 1 & 2 (interstellar space), Hubble, JWST (early galaxies & exoplanet spectra), Perseverance & Ingenuity (72 Mars flights, MOXIE O2), Parker Solar Probe, DART (33-min Dimorphos orbit shift, 2022), Europa Clipper, Artemis.
- CSA (Canada): Canadarm2, Dextre, RADARSAT, JWST NIRISS/FGS sensors, Canadarm3 & Artemis II crew.
- MBRSC (UAE): Hope Mars Probe (EMM, full-day Martian weather + Deimos 100 km flyby 2023), Emirates Asteroid Belt mission ahead.
- KASA / KARI (South Korea): Danuri (KPLO) lunar orbiter w/ ShadowCam, Nuri (KSLV-II) domestic launcher.
- Commercial Pioneers: SpaceX (Falcon 9/Heavy reuse, Crew Dragon, Starship/Super Heavy catch), Rocket Lab (Electron, Venus Life Finder), Blue Origin (New Glenn).`;
