import React, { createContext, useContext, useEffect, useState, useCallback, useMemo, useRef } from 'react';
import {
  AstronautProfileState,
  CosmoContext,
  CosmoMessage,
  GraphicsQuality,
  JournalEntry,
  LearningLevel,
  NavDestination,
  SavedCreation,
  SavedDiscovery,
} from '../types/cosmoverse';
import { SPACE_MISSIONS } from '../data/academyAndMissionsData';

const STORAGE_KEY = 'cosmoverse_astronaut_profile_v1';

const DEFAULT_CREATIONS: SavedCreation[] = [
  {
    id: 'starter-planet-aetheris',
    type: 'planet',
    name: 'Aetheris IX',
    createdAt: '2026-01-15T12:00:00.000Z',
    updatedAt: '2026-01-15T12:00:00.000Z',
    config: {
      name: 'Aetheris IX',
      size: 1.5,
      baseColor: '#1d4ed8',
      secondaryColor: '#06b6d4',
      surfaceStyle: 'ocean',
      atmosphereColor: '#38bdf8',
      atmosphereDensity: 0.65,
      cloudColor: '#c084fc',
      cloudCoverage: 0.48,
      hasRings: true,
      ringSize: 2.2,
      ringColor: '#cbd5e1',
      moonCount: 2,
      rotationSpeed: 0.55,
      waterCoverage: 0.72,
      mountainHeight: 0.52,
      craterDensity: 0.12,
      terrainRoughness: 0.45,
      scientificNotes:
        'Sample fictional ocean super-Earth with high-altitude violet aerosol clouds and icy silicate ring bands.',
    },
  },
];

const INITIAL_PROFILE: AstronautProfileState = {
  callsign: 'Explorer-01',
  avatarId: 'crest',
  xp: 50,
  visitedPlanets: [],
  visitedGalaxies: [],
  visitedDeepSpace: [],
  visitedSurfaces: [],
  completedLessons: [],
  quizScores: {},
  completedMissions: [],
  launchedCustomMissions: 0,
  dailyChallengeCompletedDate: null,
  badges: ['First Launch'],
  creations: DEFAULT_CREATIONS,
  savedDiscoveries: [],
  journal: [
    {
      id: 'journal-welcome',
      title: 'Bridge Flight Log — Departure',
      objectRef: 'Earth Orbit',
      category: 'Exploration Note',
      notes: 'Initialized COSMOVERSE flight telemetry. Ready to survey the Solar System, investigate deep-space phenomena, and build fictional planetary systems.',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
  ],
  cosmoHistory: [
    {
      id: 'cosmo-init',
      role: 'assistant',
      content:
        'Welcome aboard COSMOVERSE. I am COSMO, your onboard Science Officer and astronomy guide. Ask me anything about the cosmos — from how stars ignite to what happens near a black hole — and I will tailor explanations to your chosen learning level and whatever object you are inspecting.',
      timestamp: new Date().toISOString(),
      level: 'intermediate',
    },
  ],
  graphicsQuality: 'medium',
  learningLevel: 'intermediate',
};

function loadProfile(): AstronautProfileState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL_PROFILE;
    const parsed = JSON.parse(raw);
    return {
      ...INITIAL_PROFILE,
      ...parsed,
      creations: Array.isArray(parsed.creations) ? parsed.creations : DEFAULT_CREATIONS,
      journal: Array.isArray(parsed.journal) ? parsed.journal : INITIAL_PROFILE.journal,
      cosmoHistory: Array.isArray(parsed.cosmoHistory) && parsed.cosmoHistory.length > 0 ? parsed.cosmoHistory : INITIAL_PROFILE.cosmoHistory,
    };
  } catch {
    return INITIAL_PROFILE;
  }
}

interface TransitOverlayState {
  active: boolean;
  destination: NavDestination;
  destinationLabel: string;
  distanceLabel: string;
  fact: string;
  paused: boolean;
}

interface CosmoverseContextValue {
  profile: AstronautProfileState;
  activeDestination: NavDestination;
  navigateTo: (dest: NavDestination, options?: { skipTransit?: boolean; targetId?: string; label?: string; distance?: string; fact?: string }) => void;
  selectedTargetId: string | null;
  setSelectedTargetId: (id: string | null) => void;
  transit: TransitOverlayState | null;
  toggleTransitPause: () => void;
  skipTransit: () => void;
  cosmoContext: CosmoContext;
  setCosmoContext: (ctx: CosmoContext) => void;
  cosmoDrawerOpen: boolean;
  setCosmoDrawerOpen: (open: boolean) => void;
  cosmoQuickPrompt: string | null;
  askCosmoAbout: (prompt: string, context?: CosmoContext) => void;
  clearCosmoQuickPrompt: () => void;
  searchOpen: boolean;
  setSearchOpen: (open: boolean) => void;
  recentNotification: string | null;
  clearNotification: () => void;
  // Profile mutations
  updateCallsign: (name: string) => void;
  setGraphicsQuality: (q: GraphicsQuality) => void;
  setLearningLevel: (level: LearningLevel) => void;
  recordPlanetVisit: (planetId: string) => void;
  recordGalaxyVisit: (galaxyId: string) => void;
  recordDeepSpaceVisit: (objId: string) => void;
  recordSurfaceVisit: (surfaceId: string) => void;
  recordLessonComplete: (moduleId: string, quizScore?: { score: number; total: number }) => void;
  recordCustomMissionLaunch: () => void;
  completeDailyChallenge: () => void;
  saveCreation: (creation: SavedCreation) => void;
  deleteCreation: (id: string) => void;
  duplicateCreation: (id: string) => void;
  renameCreation: (id: string, newName: string) => void;
  toggleSavedDiscovery: (disc: SavedDiscovery) => void;
  addJournalEntry: (entry: Omit<JournalEntry, 'id' | 'createdAt' | 'updatedAt'>) => void;
  updateJournalEntry: (id: string, updates: Partial<Pick<JournalEntry, 'title' | 'notes' | 'objectRef' | 'category'>>) => void;
  deleteJournalEntry: (id: string) => void;
  appendCosmoMessages: (msgs: CosmoMessage[]) => void;
  updateCosmoMessage: (id: string, content: string) => void;
  clearCosmoHistory: () => void;
  importProfileJson: (jsonText: string) => { ok: boolean; error?: string };
  exportProfileJson: () => string;
}

const DESTINATION_META: Record<NavDestination, { label: string; distance: string; fact: string }> = {
  bridge: {
    label: 'Command Bridge',
    distance: 'Low Earth Orbit · 420 km altitude',
    fact: 'Orbital velocity in Low Earth Orbit is approximately 7.66 km/s — circling Earth every 92 minutes.',
  },
  journey: {
    label: 'Journey Mode',
    distance: 'Earth Orbit → Distant Galaxies',
    fact: 'Scroll, pinch, or swipe to fly continuously across cosmic scales with no loading screens.',
  },
  'solar-system': {
    label: 'Solar System Explorer',
    distance: '0 – 30.1 AU Heliocentric Span',
    fact: 'Sunlight takes 8.3 minutes to reach Earth and over 4 hours to reach Neptune.',
  },
  galaxies: {
    label: 'Galaxy Explorer',
    distance: '26,670 ly – 53.5 Million ly',
    fact: 'The Milky Way and Andromeda contain over a trillion combined stars within our Local Group.',
  },
  'deep-space': {
    label: 'Deep Space Observatory',
    distance: 'Interstellar & Extragalactic Frontier',
    fact: 'Gravitational waves from colliding black holes travel across billions of light-years at light speed.',
  },
  studio: {
    label: 'Cosmic Creation Studio',
    distance: 'Holographic Simulation Bay',
    fact: 'All worlds designed in Cosmic Creation Studio are interactive fictional simulations.',
  },
  academy: {
    label: 'Space Academy',
    distance: 'Orbital Research Deck',
    fact: 'Modern astrophysics combines quantum physics, general relativity, and multi-wavelength telescopes.',
  },
  missions: {
    label: 'Space Missions Control',
    distance: 'Active Exploration Directives',
    fact: 'Robotic explorers have visited every planet in the Solar System since Mariner 2 flew past Venus in 1962.',
  },
  cosmo: {
    label: 'COSMO AI Science Officer',
    distance: 'Onboard Knowledge Core',
    fact: 'COSMO adapts explanations from introductory astronomy to quantitative astrophysics.',
  },
  discovery: {
    label: 'Space Discovery Center',
    distance: 'NASA Open Observatory Feeds',
    fact: 'Real astronomical data is sourced from NASA Open APIs, NASA Image Library, and Caltech Exoplanet Archive.',
  },
  'my-universe': {
    label: 'My Universe Archive',
    distance: 'Personal Creation Vault',
    fact: 'Every custom star, planet, galaxy, and solar system you design is archived locally for instant reload.',
  },
  profile: {
    label: 'Astronaut Profile & Journal',
    distance: 'Crew Dossier & Field Log',
    fact: 'Export your explorer profile anytime as JSON to back up your discoveries and custom worlds.',
  },
  surface: {
    label: 'First-Person Surface Explorer',
    distance: 'Simulated Planetary Terrain',
    fact: 'Mars’s Jezero Crater preserves an ancient river delta explored by NASA’s Perseverance rover.',
  },
  'mission-designer': {
    label: 'Mission Design Simulator',
    distance: 'Trajectory & Spacecraft Lab',
    fact: 'Hohmann transfer orbits minimize fuel consumption when traveling between planetary orbits.',
  },
};

const CosmoverseContext = createContext<CosmoverseContextValue | null>(null);

export const CosmoverseProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [profile, setProfile] = useState<AstronautProfileState>(loadProfile);
  const [activeDestination, setActiveDestination] = useState<NavDestination>('bridge');
  const [selectedTargetId, setSelectedTargetId] = useState<string | null>(null);
  const [transit, setTransit] = useState<TransitOverlayState | null>(null);
  const [cosmoContext, setCosmoContext] = useState<CosmoContext>({
    section: 'Command Bridge',
    selectedObject: 'Earth Orbit',
  });
  const [cosmoDrawerOpen, setCosmoDrawerOpen] = useState(false);
  const [cosmoQuickPrompt, setCosmoQuickPrompt] = useState<string | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [recentNotification, setRecentNotification] = useState<string | null>(null);
  const pendingNotificationRef = useRef<string | null>(null);

  // Persist profile cleanly to localStorage and flush any queued toast notification
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
    } catch {
      // Ignore storage quota errors gracefully
    }
    if (pendingNotificationRef.current) {
      const msg = pendingNotificationRef.current;
      pendingNotificationRef.current = null;
      setRecentNotification(msg);
    }
  }, [profile]);

  // Evaluate mission auto-completions whenever relevant progress updates
  const checkAndAwardMissions = useCallback((draft: AstronautProfileState): AstronautProfileState => {
    const newlyCompleted: { id: string; xp: number; badge: string; title: string }[] = [];

    for (const m of SPACE_MISSIONS) {
      if (draft.completedMissions.includes(m.id)) continue;
      let satisfied = false;
      switch (m.requirementKey) {
        case 'visit_3_planets':
          satisfied = draft.visitedPlanets.length >= 3;
          break;
        case 'investigate_mars':
          satisfied = draft.visitedPlanets.includes('mars') && draft.visitedSurfaces.includes('mars');
          break;
        case 'visit_black_hole':
          satisfied = draft.visitedDeepSpace.includes('black-hole');
          break;
        case 'save_creation':
          satisfied = draft.creations.some((c) => c.id !== 'starter-planet-aetheris');
          break;
        case 'visit_2_galaxies':
          satisfied = draft.visitedGalaxies.length >= 2;
          break;
        case 'complete_lesson_and_quiz':
          satisfied = draft.completedLessons.length >= 1 && Object.keys(draft.quizScores).length >= 1;
          break;
        case 'exoplanet_or_custom_mission':
          satisfied = draft.savedDiscoveries.length >= 1 || draft.launchedCustomMissions >= 1;
          break;
      }
      if (satisfied) {
        newlyCompleted.push({ id: m.id, xp: m.xpReward, badge: m.badgeName, title: m.title });
      }
    }

    if (newlyCompleted.length === 0) return draft;

    const addedXp = newlyCompleted.reduce((acc, item) => acc + item.xp, 0);
    const addedBadges = newlyCompleted.map((item) => item.badge).filter((b) => !draft.badges.includes(b));
    pendingNotificationRef.current = `Mission Complete: ${newlyCompleted[0].title} (+${newlyCompleted[0].xp} XP)`;

    return {
      ...draft,
      xp: draft.xp + addedXp,
      completedMissions: [...draft.completedMissions, ...newlyCompleted.map((i) => i.id)],
      badges: [...draft.badges, ...addedBadges],
    };
  }, []);

  // Auto-dismiss notifications
  useEffect(() => {
    if (!recentNotification) return;
    const t = setTimeout(() => setRecentNotification(null), 4800);
    return () => clearTimeout(t);
  }, [recentNotification]);

  // Transit animation timer
  useEffect(() => {
    if (!transit || !transit.active || transit.paused) return;
    const timer = setTimeout(() => {
      setActiveDestination(transit.destination);
      setTransit(null);
    }, 950);
    return () => clearTimeout(timer);
  }, [transit]);

  const navigateTo = useCallback(
    (
      dest: NavDestination,
      options?: { skipTransit?: boolean; targetId?: string; label?: string; distance?: string; fact?: string }
    ) => {
      if (options?.targetId !== undefined) {
        setSelectedTargetId(options.targetId);
      }
      const meta = DESTINATION_META[dest];
      setCosmoContext({ section: options?.label || meta.label });

      const prefersReducedMotion =
        typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      if (options?.skipTransit || prefersReducedMotion || dest === activeDestination || dest === 'journey') {
        setActiveDestination(dest);
        setTransit(null);
        return;
      }

      setTransit({
        active: true,
        destination: dest,
        destinationLabel: options?.label || meta.label,
        distanceLabel: options?.distance || meta.distance,
        fact: options?.fact || meta.fact,
        paused: false,
      });
    },
    [activeDestination]
  );

  const toggleTransitPause = useCallback(() => {
    setTransit((prev) => (prev ? { ...prev, paused: !prev.paused } : null));
  }, []);

  const skipTransit = useCallback(() => {
    setTransit((prev) => {
      if (prev) setActiveDestination(prev.destination);
      return null;
    });
  }, []);

  const askCosmoAbout = useCallback((prompt: string, context?: CosmoContext) => {
    if (context) setCosmoContext(context);
    setCosmoQuickPrompt(prompt);
    setCosmoDrawerOpen(true);
  }, []);

  const clearCosmoQuickPrompt = useCallback(() => setCosmoQuickPrompt(null), []);
  const clearNotification = useCallback(() => setRecentNotification(null), []);

  const updateCallsign = useCallback((name: string) => {
    const clean = name.trim().slice(0, 28);
    if (!clean) return;
    setProfile((p) => ({ ...p, callsign: clean }));
  }, []);

  const setGraphicsQuality = useCallback((q: GraphicsQuality) => {
    setProfile((p) => ({ ...p, graphicsQuality: q }));
  }, []);

  const setLearningLevel = useCallback((level: LearningLevel) => {
    setProfile((p) => ({ ...p, learningLevel: level }));
  }, []);

  const recordPlanetVisit = useCallback(
    (planetId: string) => {
      setProfile((prev) => {
        if (prev.visitedPlanets.includes(planetId)) return prev;
        return checkAndAwardMissions({
          ...prev,
          xp: prev.xp + 20,
          visitedPlanets: [...prev.visitedPlanets, planetId],
        });
      });
    },
    [checkAndAwardMissions]
  );

  const recordGalaxyVisit = useCallback(
    (galaxyId: string) => {
      setProfile((prev) => {
        if (prev.visitedGalaxies.includes(galaxyId)) return prev;
        return checkAndAwardMissions({
          ...prev,
          xp: prev.xp + 25,
          visitedGalaxies: [...prev.visitedGalaxies, galaxyId],
        });
      });
    },
    [checkAndAwardMissions]
  );

  const recordDeepSpaceVisit = useCallback(
    (objId: string) => {
      setProfile((prev) => {
        if (prev.visitedDeepSpace.includes(objId)) return prev;
        return checkAndAwardMissions({
          ...prev,
          xp: prev.xp + 25,
          visitedDeepSpace: [...prev.visitedDeepSpace, objId],
        });
      });
    },
    [checkAndAwardMissions]
  );

  const recordSurfaceVisit = useCallback(
    (surfaceId: string) => {
      setProfile((prev) => {
        if (prev.visitedSurfaces.includes(surfaceId)) return prev;
        return checkAndAwardMissions({
          ...prev,
          xp: prev.xp + 30,
          visitedSurfaces: [...prev.visitedSurfaces, surfaceId],
        });
      });
    },
    [checkAndAwardMissions]
  );

  const recordLessonComplete = useCallback(
    (moduleId: string, quizScore?: { score: number; total: number }) => {
      setProfile((prev) => {
        const alreadyDone = prev.completedLessons.includes(moduleId);
        const nextLessons = alreadyDone ? prev.completedLessons : [...prev.completedLessons, moduleId];
        const nextScores = quizScore
          ? {
              ...prev.quizScores,
              [moduleId]: { ...quizScore, completedAt: new Date().toISOString() },
            }
          : prev.quizScores;
        return checkAndAwardMissions({
          ...prev,
          xp: prev.xp + (alreadyDone ? 15 : 65),
          completedLessons: nextLessons,
          quizScores: nextScores,
        });
      });
    },
    [checkAndAwardMissions]
  );

  const recordCustomMissionLaunch = useCallback(() => {
    setProfile((prev) =>
      checkAndAwardMissions({
        ...prev,
        xp: prev.xp + 50,
        launchedCustomMissions: prev.launchedCustomMissions + 1,
      })
    );
  }, [checkAndAwardMissions]);

  const completeDailyChallenge = useCallback(() => {
    const today = new Date().toISOString().slice(0, 10);
    setProfile((prev) => {
      if (prev.dailyChallengeCompletedDate === today) return prev;
      pendingNotificationRef.current = 'Daily Exploration Challenge Completed (+75 XP)';
      return {
        ...prev,
        xp: prev.xp + 75,
        dailyChallengeCompletedDate: today,
      };
    });
  }, []);

  const saveCreation = useCallback(
    (creation: SavedCreation) => {
      setProfile((prev) => {
        const exists = prev.creations.some((c) => c.id === creation.id);
        const updatedList = exists
          ? prev.creations.map((c) => (c.id === creation.id ? { ...creation, updatedAt: new Date().toISOString() } : c))
          : [creation, ...prev.creations];
        pendingNotificationRef.current = exists ? `Updated "${creation.name}" in My Universe` : `Saved "${creation.name}" to My Universe (+40 XP)`;
        return checkAndAwardMissions({
          ...prev,
          xp: prev.xp + (exists ? 0 : 40),
          creations: updatedList,
        });
      });
    },
    [checkAndAwardMissions]
  );

  const deleteCreation = useCallback((id: string) => {
    setProfile((prev) => ({
      ...prev,
      creations: prev.creations.filter((c) => c.id !== id),
    }));
  }, []);

  const duplicateCreation = useCallback((id: string) => {
    setProfile((prev) => {
      const target = prev.creations.find((c) => c.id === id);
      if (!target) return prev;
      const now = new Date().toISOString();
      const copy: SavedCreation = {
        ...target,
        id: `creation-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: `${target.name} (Copy)`,
        createdAt: now,
        updatedAt: now,
        config: JSON.parse(JSON.stringify(target.config)),
      };
      return { ...prev, creations: [copy, ...prev.creations] };
    });
  }, []);

  const renameCreation = useCallback((id: string, newName: string) => {
    const clean = newName.trim().slice(0, 42);
    if (!clean) return;
    setProfile((prev) => ({
      ...prev,
      creations: prev.creations.map((c) =>
        c.id === id
          ? { ...c, name: clean, updatedAt: new Date().toISOString(), config: { ...c.config, name: clean } }
          : c
      ),
    }));
  }, []);

  const toggleSavedDiscovery = useCallback(
    (disc: SavedDiscovery) => {
      setProfile((prev) => {
        const exists = prev.savedDiscoveries.some((d) => d.id === disc.id);
        const nextList = exists
          ? prev.savedDiscoveries.filter((d) => d.id !== disc.id)
          : [disc, ...prev.savedDiscoveries];
        pendingNotificationRef.current = exists ? `Removed "${disc.title}" from Saved Discoveries` : `Bookmarked "${disc.title}" (+20 XP)`;
        return checkAndAwardMissions({
          ...prev,
          xp: prev.xp + (exists ? 0 : 20),
          savedDiscoveries: nextList,
        });
      });
    },
    [checkAndAwardMissions]
  );

  const addJournalEntry = useCallback((entry: Omit<JournalEntry, 'id' | 'createdAt' | 'updatedAt'>) => {
    const now = new Date().toISOString();
    const newItem: JournalEntry = {
      ...entry,
      id: `journal-${Date.now()}`,
      createdAt: now,
      updatedAt: now,
    };
    setProfile((prev) => ({
      ...prev,
      xp: prev.xp + 15,
      journal: [newItem, ...prev.journal],
    }));
    setRecentNotification('Field note saved to Discovery Journal (+15 XP)');
  }, []);

  const updateJournalEntry = useCallback(
    (id: string, updates: Partial<Pick<JournalEntry, 'title' | 'notes' | 'objectRef' | 'category'>>) => {
      setProfile((prev) => ({
        ...prev,
        journal: prev.journal.map((j) =>
          j.id === id ? { ...j, ...updates, updatedAt: new Date().toISOString() } : j
        ),
      }));
    },
    []
  );

  const deleteJournalEntry = useCallback((id: string) => {
    setProfile((prev) => ({
      ...prev,
      journal: prev.journal.filter((j) => j.id !== id),
    }));
  }, []);

  const appendCosmoMessages = useCallback((msgs: CosmoMessage[]) => {
    setProfile((prev) => ({
      ...prev,
      cosmoHistory: [...prev.cosmoHistory, ...msgs].slice(-40),
    }));
  }, []);

  const updateCosmoMessage = useCallback((id: string, content: string) => {
    setProfile((prev) => ({
      ...prev,
      cosmoHistory: prev.cosmoHistory.map((m) => (m.id === id ? { ...m, content } : m)),
    }));
  }, []);

  const clearCosmoHistory = useCallback(() => {
    setProfile((prev) => ({
      ...prev,
      cosmoHistory: INITIAL_PROFILE.cosmoHistory,
    }));
  }, []);

  const exportProfileJson = useCallback(() => JSON.stringify(profile, null, 2), [profile]);

  const importProfileJson = useCallback((jsonText: string) => {
    try {
      const parsed = JSON.parse(jsonText);
      if (!parsed || typeof parsed !== 'object' || typeof parsed.callsign !== 'string') {
        return { ok: false, error: 'Invalid COSMOVERSE profile backup file.' };
      }
      setProfile({ ...INITIAL_PROFILE, ...parsed });
      setRecentNotification('Astronaut profile backup restored');
      return { ok: true };
    } catch {
      return { ok: false, error: 'Could not parse JSON backup file.' };
    }
  }, []);

  // Global keyboard shortcut Cmd/Ctrl+K for search
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const value = useMemo<CosmoverseContextValue>(
    () => ({
      profile,
      activeDestination,
      navigateTo,
      selectedTargetId,
      setSelectedTargetId,
      transit,
      toggleTransitPause,
      skipTransit,
      cosmoContext,
      setCosmoContext,
      cosmoDrawerOpen,
      setCosmoDrawerOpen,
      cosmoQuickPrompt,
      askCosmoAbout,
      clearCosmoQuickPrompt,
      searchOpen,
      setSearchOpen,
      recentNotification,
      clearNotification,
      updateCallsign,
      setGraphicsQuality,
      setLearningLevel,
      recordPlanetVisit,
      recordGalaxyVisit,
      recordDeepSpaceVisit,
      recordSurfaceVisit,
      recordLessonComplete,
      recordCustomMissionLaunch,
      completeDailyChallenge,
      saveCreation,
      deleteCreation,
      duplicateCreation,
      renameCreation,
      toggleSavedDiscovery,
      addJournalEntry,
      updateJournalEntry,
      deleteJournalEntry,
      appendCosmoMessages,
      updateCosmoMessage,
      clearCosmoHistory,
      importProfileJson,
      exportProfileJson,
    }),
    [
      profile,
      activeDestination,
      navigateTo,
      selectedTargetId,
      transit,
      toggleTransitPause,
      skipTransit,
      cosmoContext,
      cosmoDrawerOpen,
      cosmoQuickPrompt,
      askCosmoAbout,
      clearCosmoQuickPrompt,
      searchOpen,
      recentNotification,
      clearNotification,
      updateCallsign,
      setGraphicsQuality,
      setLearningLevel,
      recordPlanetVisit,
      recordGalaxyVisit,
      recordDeepSpaceVisit,
      recordSurfaceVisit,
      recordLessonComplete,
      recordCustomMissionLaunch,
      completeDailyChallenge,
      saveCreation,
      deleteCreation,
      duplicateCreation,
      renameCreation,
      toggleSavedDiscovery,
      addJournalEntry,
      updateJournalEntry,
      deleteJournalEntry,
      appendCosmoMessages,
      updateCosmoMessage,
      clearCosmoHistory,
      importProfileJson,
      exportProfileJson,
    ]
  );

  return <CosmoverseContext.Provider value={value}>{children}</CosmoverseContext.Provider>;
};

export function useCosmoverse() {
  const ctx = useContext(CosmoverseContext);
  if (!ctx) throw new Error('useCosmoverse must be used inside CosmoverseProvider');
  return ctx;
}
