import React, { createContext, useContext, useEffect, useState, useCallback, useMemo, useRef } from 'react';
import {
  AstronautProfileState,
  CloudUser,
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
import { apiFetch } from '../utils/api';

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
      notes:
        'Initialized COSMOVERSE flight telemetry. Ready to survey the Solar System, investigate deep-space phenomena, and build fictional planetary systems.',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
  ],
  cosmoHistory: [
    {
      id: 'cosmo-init',
      role: 'assistant',
      content:
        'Welcome aboard COSMOVERSE. I am COSMO, your onboard Science Officer and astronomy guide. Ask me anything about the cosmos — from ISRO, Roscosmos, ESA, CNSA, JAXA, and NASA missions to black holes — and I will tailor explanations to your learning level and include quick-warp links right into the 3D simulators.',
      timestamp: new Date().toISOString(),
      level: 'intermediate',
    },
  ],
  graphicsQuality: 'medium',
  learningLevel: 'intermediate',
};

function stringArray(val: unknown): string[] {
  return Array.isArray(val) ? val.filter((v): v is string => typeof v === 'string') : [];
}

/**
 * Strictly validates and normalizes profile objects from localStorage, JSON imports, or cloud sync.
 */
function sanitizeProfile(raw: unknown): AstronautProfileState {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return INITIAL_PROFILE;
  const p = raw as Partial<AstronautProfileState>;
  const validGraphics: GraphicsQuality[] = ['low', 'medium', 'high'];
  const validLevels: LearningLevel[] = ['beginner', 'intermediate', 'advanced'];

  const safeQuizScores: AstronautProfileState['quizScores'] = {};
  if (p.quizScores && typeof p.quizScores === 'object' && !Array.isArray(p.quizScores)) {
    for (const [k, v] of Object.entries(p.quizScores)) {
      if (v && typeof v === 'object' && typeof v.score === 'number' && typeof v.total === 'number') {
        safeQuizScores[k] = {
          score: v.score,
          total: v.total,
          completedAt: typeof v.completedAt === 'string' ? v.completedAt : new Date().toISOString(),
        };
      }
    }
  }

  return {
    callsign:
      typeof p.callsign === 'string' && p.callsign.trim()
        ? p.callsign.trim().slice(0, 28)
        : INITIAL_PROFILE.callsign,
    avatarId: typeof p.avatarId === 'string' ? p.avatarId : INITIAL_PROFILE.avatarId,
    xp: typeof p.xp === 'number' && Number.isFinite(p.xp) && p.xp >= 0 ? Math.round(p.xp) : INITIAL_PROFILE.xp,
    visitedPlanets: stringArray(p.visitedPlanets),
    visitedGalaxies: stringArray(p.visitedGalaxies),
    visitedDeepSpace: stringArray(p.visitedDeepSpace),
    visitedSurfaces: stringArray(p.visitedSurfaces),
    completedLessons: stringArray(p.completedLessons),
    quizScores: safeQuizScores,
    completedMissions: stringArray(p.completedMissions),
    launchedCustomMissions:
      typeof p.launchedCustomMissions === 'number' && p.launchedCustomMissions >= 0
        ? Math.floor(p.launchedCustomMissions)
        : 0,
    dailyChallengeCompletedDate:
      typeof p.dailyChallengeCompletedDate === 'string' ? p.dailyChallengeCompletedDate : null,
    badges: Array.isArray(p.badges) && p.badges.length > 0 ? stringArray(p.badges) : INITIAL_PROFILE.badges,
    creations: Array.isArray(p.creations) ? (p.creations as SavedCreation[]) : DEFAULT_CREATIONS,
    savedDiscoveries: Array.isArray(p.savedDiscoveries) ? (p.savedDiscoveries as SavedDiscovery[]) : [],
    journal: Array.isArray(p.journal) ? (p.journal as JournalEntry[]) : INITIAL_PROFILE.journal,
    cosmoHistory:
      Array.isArray(p.cosmoHistory) && p.cosmoHistory.length > 0
        ? (p.cosmoHistory.slice(-40) as CosmoMessage[])
        : INITIAL_PROFILE.cosmoHistory,
    graphicsQuality: validGraphics.includes(p.graphicsQuality as GraphicsQuality)
      ? (p.graphicsQuality as GraphicsQuality)
      : INITIAL_PROFILE.graphicsQuality,
    learningLevel: validLevels.includes(p.learningLevel as LearningLevel)
      ? (p.learningLevel as LearningLevel)
      : INITIAL_PROFILE.learningLevel,
  };
}

function loadProfile(): AstronautProfileState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL_PROFILE;
    return sanitizeProfile(JSON.parse(raw));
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

export type SyncStatus = 'local' | 'syncing' | 'synced' | 'error';

interface CosmoverseContextValue {
  profile: AstronautProfileState;
  activeDestination: NavDestination;
  navigateTo: (
    dest: NavDestination,
    options?: { skipTransit?: boolean; targetId?: string; label?: string; distance?: string; fact?: string }
  ) => void;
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
  showNotification: (msg: string) => void;
  clearNotification: () => void;
  // Server capabilities & cloud auth/sync
  aiConfigured: boolean | null;
  cloudUser: CloudUser | null;
  authModalOpen: boolean;
  setAuthModalOpen: (open: boolean) => void;
  syncStatus: SyncStatus;
  loginAccount: (email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  registerAccount: (
    email: string,
    password: string,
    callsign: string
  ) => Promise<{ ok: boolean; error?: string }>;
  logoutAccount: () => Promise<void>;
  syncProfileNow: () => Promise<{ ok: boolean; error?: string }>;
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
  updateCosmoMessage: (
    id: string,
    content: string,
    meta?: Partial<Pick<CosmoMessage, 'actions' | 'sources' | 'latencyMs' | 'grounded' | 'speedMode'>>
  ) => void;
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
    distance: 'Global Agencies & Live Telemetry',
    fact: 'Real astronomical data is sourced from NASA Open APIs, WhereTheISS, Caltech Exoplanet Archive, and global agency records.',
  },
  'my-universe': {
    label: 'My Universe Archive',
    distance: 'Personal & Community Vault',
    fact: 'Every custom star, planet, galaxy, and solar system can be archived locally, synced to the cloud, or shared in the gallery.',
  },
  profile: {
    label: 'Astronaut Profile & Journal',
    distance: 'Crew Dossier & Field Log',
    fact: 'Sync your explorer profile across devices or export anytime as JSON or Markdown.',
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

  // Server health + Cloud auth & sync state
  const [aiConfigured, setAiConfigured] = useState<boolean | null>(null);
  const [cloudUser, setCloudUser] = useState<CloudUser | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('local');
  const skipNextCloudPushRef = useRef(false);
  const syncTimerRef = useRef<number | null>(null);

  // Check server health & existing session once on mount
  useEffect(() => {
    let mounted = true;
    apiFetch<{ aiConfigured?: boolean }>('/api/health', { timeoutMs: 8000 })
      .then((h) => {
        if (mounted) setAiConfigured(Boolean(h?.aiConfigured));
      })
      .catch(() => {
        if (mounted) setAiConfigured(false);
      });

    apiFetch<{ authenticated: boolean; user: CloudUser | null }>('/api/auth/me', { timeoutMs: 8000 })
      .then(async (auth) => {
        if (!mounted || !auth.authenticated || !auth.user) return;
        setCloudUser(auth.user);
        setSyncStatus('synced');
        // Pull synced cloud profile if newer/higher XP
        try {
          const synced = await apiFetch<{ profile: AstronautProfileState | null; user: CloudUser }>(
            '/api/profile/sync'
          );
          if (!mounted) return;
          if (synced.profile) {
            const safeCloud = sanitizeProfile(synced.profile);
            skipNextCloudPushRef.current = true;
            setProfile((local) => {
              // Preserve whichever has more progress when first restoring
              const cloudScore =
                safeCloud.xp + safeCloud.creations.length * 10 + safeCloud.journal.length * 5;
              const localScore = local.xp + local.creations.length * 10 + local.journal.length * 5;
              return cloudScore >= localScore ? safeCloud : local;
            });
          }
          setCloudUser(synced.user);
        } catch {
          if (mounted) setSyncStatus('error');
        }
      })
      .catch(() => {
        // Stay gracefully in guest local mode
      });

    return () => {
      mounted = false;
    };
  }, []);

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

    // Debounced auto-sync to backend when signed in
    if (!cloudUser) return;
    if (skipNextCloudPushRef.current) {
      skipNextCloudPushRef.current = false;
      return;
    }
    if (syncTimerRef.current) window.clearTimeout(syncTimerRef.current);
    setSyncStatus('syncing');
    syncTimerRef.current = window.setTimeout(() => {
      apiFetch<{ ok: boolean; user: CloudUser; lastSyncedAt: string }>('/api/profile/sync', {
        method: 'PUT',
        body: JSON.stringify({ profile }),
      })
        .then((res) => {
          setCloudUser(res.user);
          setSyncStatus('synced');
        })
        .catch(() => {
          setSyncStatus('error');
        });
    }, 2200);

    return () => {
      if (syncTimerRef.current) window.clearTimeout(syncTimerRef.current);
    };
  }, [profile, cloudUser]);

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
    }, 850);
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
  const showNotification = useCallback((msg: string) => setRecentNotification(msg), []);
  const clearNotification = useCallback(() => setRecentNotification(null), []);

  // Cloud auth actions
  const loginAccount = useCallback(async (email: string, password: string) => {
    try {
      const res = await apiFetch<{ user: CloudUser; profile: AstronautProfileState | null }>(
        '/api/auth/login',
        {
          method: 'POST',
          body: JSON.stringify({ email, password }),
        }
      );
      setCloudUser(res.user);
      setSyncStatus('synced');
      if (res.profile) {
        skipNextCloudPushRef.current = true;
        setProfile(sanitizeProfile(res.profile));
      }
      setRecentNotification(`Signed in as ${res.user.callsign} — cloud sync active`);
      return { ok: true };
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : 'Sign-in failed.' };
    }
  }, []);

  const registerAccount = useCallback(
    async (email: string, password: string, callsign: string) => {
      try {
        const res = await apiFetch<{ user: CloudUser; profile: AstronautProfileState | null }>(
          '/api/auth/register',
          {
            method: 'POST',
            body: JSON.stringify({
              email,
              password,
              callsign: callsign.trim() || profile.callsign,
              initialProfile: profile,
            }),
          }
        );
        setCloudUser(res.user);
        setSyncStatus('synced');
        if (callsign.trim()) {
          skipNextCloudPushRef.current = true;
          setProfile((p) => ({ ...p, callsign: callsign.trim().slice(0, 28) }));
        }
        setRecentNotification(`Account created — ${res.user.callsign} synced to cloud`);
        return { ok: true };
      } catch (err) {
        return { ok: false, error: err instanceof Error ? err.message : 'Registration failed.' };
      }
    },
    [profile]
  );

  const logoutAccount = useCallback(async () => {
    try {
      await apiFetch('/api/auth/logout', { method: 'POST' });
    } catch {
      // Clear local session state regardless
    }
    setCloudUser(null);
    setSyncStatus('local');
    setRecentNotification('Signed out — continuing in local storage mode');
  }, []);

  const syncProfileNow = useCallback(async () => {
    if (!cloudUser) return { ok: false, error: 'Sign in to sync your profile to the cloud.' };
    setSyncStatus('syncing');
    try {
      const res = await apiFetch<{ ok: boolean; user: CloudUser }>('/api/profile/sync', {
        method: 'PUT',
        body: JSON.stringify({ profile }),
      });
      setCloudUser(res.user);
      setSyncStatus('synced');
      setRecentNotification('Explorer profile synced to cloud');
      return { ok: true };
    } catch (err) {
      setSyncStatus('error');
      return { ok: false, error: err instanceof Error ? err.message : 'Sync failed.' };
    }
  }, [cloudUser, profile]);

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
        pendingNotificationRef.current = exists
          ? `Updated "${creation.name}" in My Universe`
          : `Saved "${creation.name}" to My Universe (+40 XP)`;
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
        pendingNotificationRef.current = exists
          ? `Removed "${disc.title}" from Saved Discoveries`
          : `Bookmarked "${disc.title}" (+20 XP)`;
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
      setRecentNotification('Journal entry updated');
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

  const updateCosmoMessage = useCallback(
    (
      id: string,
      content: string,
      meta?: Partial<Pick<CosmoMessage, 'actions' | 'sources' | 'latencyMs' | 'grounded' | 'speedMode'>>
    ) => {
      setProfile((prev) => ({
        ...prev,
        cosmoHistory: prev.cosmoHistory.map((m) =>
          m.id === id ? { ...m, content, ...(meta ?? {}) } : m
        ),
      }));
    },
    []
  );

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
      setProfile(sanitizeProfile(parsed));
      setRecentNotification('Astronaut profile backup restored');
      return { ok: true };
    } catch {
      return { ok: false, error: 'Could not parse JSON backup file.' };
    }
  }, []);

  // Global keyboard shortcuts: Cmd/Ctrl+K for search, Escape closes modals/drawers
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      } else if (e.key === 'Escape') {
        setSearchOpen(false);
        setAuthModalOpen(false);
        setCosmoDrawerOpen(false);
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
      showNotification,
      clearNotification,
      aiConfigured,
      cloudUser,
      authModalOpen,
      setAuthModalOpen,
      syncStatus,
      loginAccount,
      registerAccount,
      logoutAccount,
      syncProfileNow,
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
      showNotification,
      clearNotification,
      aiConfigured,
      cloudUser,
      authModalOpen,
      syncStatus,
      loginAccount,
      registerAccount,
      logoutAccount,
      syncProfileNow,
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
