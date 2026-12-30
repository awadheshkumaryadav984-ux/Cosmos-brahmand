export type NavDestination =
  | 'bridge'
  | 'journey'
  | 'solar-system'
  | 'galaxies'
  | 'deep-space'
  | 'studio'
  | 'academy'
  | 'missions'
  | 'cosmo'
  | 'discovery'
  | 'my-universe'
  | 'profile'
  | 'surface'
  | 'mission-designer';

export type GraphicsQuality = 'low' | 'medium' | 'high';
export type LearningLevel = 'beginner' | 'intermediate' | 'advanced';

export interface CelestialBodyData {
  id: string;
  name: string;
  type: 'Star' | 'Terrestrial Planet' | 'Gas Giant' | 'Ice Giant';
  tagline: string;
  diameterKm: number;
  diameterLabel: string;
  massLabel: string;
  gravityLabel: string;
  distanceFromSunAU: number;
  distanceFromSunLabel: string;
  surfaceTempLabel: string;
  atmosphere: string;
  rotationPeriod: string;
  orbitalPeriod: string;
  knownMoons: number;
  notableMoons: string[];
  surfaceConditions: string;
  discoveries: string[];
  missions: string[];
  facts: string[];
  possibilityOfLife: string;
  visualRadius: number;
  orbitRadius: number;
  orbitSpeed: number;
  rotationSpeed: number;
  axialTiltDeg: number;
  primaryColor: string;
  secondaryColor: string;
  atmosphereColor?: string;
  hasRings?: boolean;
  ringInner?: number;
  ringOuter?: number;
  ringColor?: string;
  surfaceExplorerId?: 'moon' | 'mars' | 'mercury' | 'titan';
}

export interface GalaxyData {
  id: string;
  name: string;
  catalogId: string;
  classification: 'Spiral' | 'Barred Spiral' | 'Elliptical' | 'Irregular' | 'Dwarf';
  diameterLy: string;
  distanceFromEarth: string;
  starPopulation: string;
  structure: string;
  characteristics: string[];
  notableObjects: string[];
  discoveries: string[];
  facts: string[];
  visualConfig: {
    arms: number;
    coreColor: string;
    outerColor: string;
    nebulaTint: string;
    spread: number;
    ellipticalRatio: number;
  };
}

export interface CosmicScaleStep {
  id: string;
  title: string;
  scaleLabel: string;
  diameterMeters: string;
  lightTravelTime: string;
  summary: string;
  scienceDetail: string;
  color: string;
  mode: 'earth' | 'solar' | 'milkyway' | 'localgroup' | 'clusters' | 'universe';
}

export interface DeepSpaceObjectData {
  id: string;
  name: string;
  category: string;
  visualType:
    | 'black-hole'
    | 'neutron-star'
    | 'supernova'
    | 'nebula'
    | 'pulsar'
    | 'quasar'
    | 'exoplanet'
    | 'dark-matter'
    | 'dark-energy'
    | 'cmb'
    | 'star-cluster'
    | 'interstellar';
  subtitle: string;
  keyMetricLabel: string;
  keyMetricValue: string;
  formation: string;
  physicsExplanation: string;
  observations: string;
  components: { name: string; description: string }[];
  facts: string[];
  accentColor: string;
}

export interface CustomStarConfig {
  name: string;
  color: string;
  coronaColor: string;
  temperatureK: number;
  size: number;
  brightness: number;
  massSolar: number;
  surfaceTurbulence: number;
  glowIntensity: number;
  stage: 'Protostar' | 'Main Sequence' | 'Red Giant' | 'Blue Supergiant' | 'White Dwarf';
  scientificNotes?: string;
}

export interface CustomPlanetConfig {
  name: string;
  size: number;
  baseColor: string;
  secondaryColor: string;
  surfaceStyle: 'rocky' | 'ocean' | 'desert' | 'volcanic' | 'ice' | 'gas' | 'lush';
  atmosphereColor: string;
  atmosphereDensity: number;
  cloudColor: string;
  cloudCoverage: number;
  hasRings: boolean;
  ringSize: number;
  ringColor: string;
  moonCount: number;
  rotationSpeed: number;
  waterCoverage: number;
  mountainHeight: number;
  craterDensity: number;
  terrainRoughness: number;
  customTextureDataUrl?: string;
  customRingTextureDataUrl?: string;
  scientificNotes?: string;
}

export interface CustomGalaxyConfig {
  name: string;
  classification: 'Spiral' | 'Barred Spiral' | 'Elliptical' | 'Irregular' | 'Ring';
  starCount: number;
  spiralArms: number;
  radius: number;
  coreColor: string;
  outerColor: string;
  nebulaTint: string;
  nebulaDistribution: number;
  centralBrightness: number;
  starDensity: number;
  scientificNotes?: string;
}

export interface CustomSystemPlanet {
  id: string;
  name: string;
  color: string;
  size: number;
  orbitRadius: number;
  orbitSpeed: number;
  hasRings: boolean;
  ringColor: string;
  moonCount: number;
}

export interface CustomSolarSystemConfig {
  name: string;
  starName: string;
  starColor: string;
  starSize: number;
  planets: CustomSystemPlanet[];
  scientificNotes?: string;
}

export interface CustomUniverseConfig {
  name: string;
  description: string;
  memberCreationIds: string[];
  expansionFactor: number;
  backgroundTint: string;
}

export type CreationType = 'star' | 'planet' | 'galaxy' | 'solarSystem' | 'universe';

export interface SavedCreation {
  id: string;
  type: CreationType;
  name: string;
  createdAt: string;
  updatedAt: string;
  config:
    | CustomStarConfig
    | CustomPlanetConfig
    | CustomGalaxyConfig
    | CustomSolarSystemConfig
    | CustomUniverseConfig;
}

export interface QuizQuestion {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface AcademyModule {
  id: string;
  categoryNumber: string;
  title: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  estimatedMinutes: number;
  introduction: string;
  objectives: string[];
  sections: { heading: string; content: string; realWorldExample?: string }[];
  terminology: { term: string; definition: string }[];
  interestingFacts: string[];
  checkpointPrompt: string;
  checkpointAnswer: string;
  linkedDestination: NavDestination;
  linkedTargetId?: string;
  quiz: QuizQuestion[];
}

export interface SpaceMission {
  id: string;
  code: string;
  title: string;
  difficulty: 'Cadet' | 'Navigator' | 'Specialist' | 'Commander';
  xpReward: number;
  briefing: string;
  objective: string;
  instructions: string[];
  targetDestination: NavDestination;
  requirementKey: string;
  learningOutcomes: string[];
  badgeName: string;
}

export interface JournalEntry {
  id: string;
  title: string;
  objectRef: string;
  category: string;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface SavedDiscovery {
  id: string;
  title: string;
  date: string;
  source: string;
  summary: string;
  imageUrl?: string;
}

export interface CosmoAction {
  type: 'navigate';
  destination: NavDestination;
  targetId?: string;
  label: string;
}

export interface CosmoSource {
  title: string;
  url: string;
}

export interface CosmoMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  level?: LearningLevel;
  speedMode?: 'instant' | 'deep';
  grounded?: boolean;
  latencyMs?: number;
  actions?: CosmoAction[];
  sources?: CosmoSource[];
}

export interface CloudUser {
  id: string;
  email: string;
  callsign: string;
  createdAt: string;
  lastSyncedAt: string | null;
}

export interface CommunityCreationItem {
  id: string;
  authorCallsign: string;
  type: CreationType;
  name: string;
  description: string;
  config:
    | CustomStarConfig
    | CustomPlanetConfig
    | CustomGalaxyConfig
    | CustomSolarSystemConfig
    | CustomUniverseConfig;
  likes: number;
  liked: boolean;
  createdAt: string;
}

export interface CosmoContext {
  section: string;
  selectedObject?: string;
  details?: string;
}

export interface AstronautProfileState {
  callsign: string;
  avatarId: string;
  xp: number;
  visitedPlanets: string[];
  visitedGalaxies: string[];
  visitedDeepSpace: string[];
  visitedSurfaces: string[];
  completedLessons: string[];
  quizScores: Record<string, { score: number; total: number; completedAt: string }>;
  completedMissions: string[];
  launchedCustomMissions: number;
  dailyChallengeCompletedDate: string | null;
  badges: string[];
  creations: SavedCreation[];
  savedDiscoveries: SavedDiscovery[];
  journal: JournalEntry[];
  cosmoHistory: CosmoMessage[];
  graphicsQuality: GraphicsQuality;
  learningLevel: LearningLevel;
}
