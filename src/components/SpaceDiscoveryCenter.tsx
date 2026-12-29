import React, { useEffect, useMemo, useState } from 'react';
import {
  Search,
  Bookmark,
  RefreshCw,
  AlertCircle,
  MessageSquare,
  Globe,
  Telescope,
  Sparkles,
  Building2,
  Rocket,
  ChevronDown,
  ChevronUp,
  BookOpen,
  Image as ImageIcon,
  Radio,
} from 'lucide-react';
import { useCosmoverse } from '../context/CosmoverseContext';
import { LiveSpaceTelemetry } from './LiveSpaceTelemetry';
import {
  AGENCY_CATEGORIES,
  SPACE_AGENCIES,
  SpaceAgencyProfile,
} from '../data/spaceAgenciesData';

interface ApodData {
  title: string;
  date: string;
  explanation: string;
  mediaType: string;
  url: string;
  hdurl?: string;
  copyright: string;
  source: string;
}

interface NasaMediaItem {
  nasaId: string;
  title: string;
  description: string;
  dateCreated: string;
  center: string;
  keywords: string[];
  imageUrl: string;
  source: string;
}

interface ExoplanetRecord {
  name: string;
  hostStar: string;
  discoveryMethod: string;
  discoveryYear: number | null;
  facility: string;
  orbitalPeriodDays: number | null;
  radiusEarth: number | null;
  distanceParsecs: number | null;
}

interface LiveAgencyArticle {
  pageId: number;
  title: string;
  summary: string;
  imageUrl: string;
  url: string;
  source: string;
}

const ARCHIVE_PRESETS = [
  'ISRO Chandrayaan',
  'Roscosmos Soyuz',
  'ESA Rosetta',
  'JAXA Hayabusa',
  'China Tiangong',
  'James Webb nebula',
  'Hubble galaxy',
  'Mars Perseverance',
  'Saturn Cassini',
  'Artemis Moon',
];

type DiscoveryTab = 'agencies' | 'live' | 'library' | 'exoplanets' | 'apod';

export const SpaceDiscoveryCenter: React.FC = () => {
  const { profile, toggleSavedDiscovery, askCosmoAbout, setCosmoContext } = useCosmoverse();

  const [tab, setTab] = useState<DiscoveryTab>('agencies');

  // Global Space Agencies state
  const [selectedAgencyId, setSelectedAgencyId] = useState<string>('all');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [agencyFilterText, setAgencyFilterText] = useState('');
  const [expandedAgencyId, setExpandedAgencyId] = useState<string>('isro');

  // Live encyclopedia mission brief state
  const [wikiQuery, setWikiQuery] = useState('ISRO Chandrayaan-3');
  const [wikiItems, setWikiItems] = useState<LiveAgencyArticle[]>([]);
  const [wikiLoading, setWikiLoading] = useState(false);
  const [wikiError, setWikiError] = useState<string | null>(null);
  const [wikiFetchedOnce, setWikiFetchedOnce] = useState(false);

  // APOD state
  const [apod, setApod] = useState<ApodData | null>(null);
  const [apodLoading, setApodLoading] = useState(false);
  const [apodError, setApodError] = useState<string | null>(null);

  // NASA Image Library state
  const [searchQuery, setSearchQuery] = useState('James Webb nebula');
  const [mediaItems, setMediaItems] = useState<NasaMediaItem[]>([]);
  const [mediaLoading, setMediaLoading] = useState(false);
  const [mediaError, setMediaError] = useState<string | null>(null);

  // Exoplanets state
  const [exoplanets, setExoplanets] = useState<ExoplanetRecord[]>([]);
  const [exoLoading, setExoLoading] = useState(false);
  const [exoError, setExoError] = useState<string | null>(null);
  const [exoSource, setExoSource] = useState('NASA Exoplanet Archive');
  const [fetchedTabs, setFetchedTabs] = useState<Record<string, boolean>>({});

  useEffect(() => {
    setCosmoContext({
      section: 'Space Discovery Center',
      selectedObject:
        tab === 'agencies'
          ? selectedAgencyId === 'all'
            ? 'Global Space Agencies (ISRO, Roscosmos, ESA, CNSA, JAXA, NASA & More)'
            : SPACE_AGENCIES.find((a) => a.id === selectedAgencyId)?.acronym || 'World Space Agencies'
          : tab === 'live'
            ? 'Live ISS Telemetry & Near-Earth Asteroids'
            : tab === 'apod'
              ? apod?.title || 'NASA Astronomy Picture of the Day'
              : tab === 'exoplanets'
                ? 'NASA Exoplanet Archive'
                : `Public Space Image Library (${searchQuery})`,
    });
  }, [tab, selectedAgencyId, apod, searchQuery, setCosmoContext]);

  const fetchApod = async () => {
    setApodLoading(true);
    setApodError(null);
    try {
      const res = await fetch('/api/nasa/apod');
      const data = await res.json();
      if (!res.ok) {
        setApodError(data.error || 'NASA APOD could not be retrieved.');
        return;
      }
      setApod(data);
    } catch {
      setApodError('Unable to reach server proxy for NASA APOD.');
    } finally {
      setApodLoading(false);
    }
  };

  const fetchMedia = async (query: string) => {
    setMediaLoading(true);
    setMediaError(null);
    try {
      const res = await fetch(`/api/nasa/search?q=${encodeURIComponent(query)}`);
      const data = await res.json();
      if (!res.ok) {
        setMediaError(data.error || 'Public space image library could not be reached.');
        return;
      }
      setMediaItems(data.items || []);
    } catch {
      setMediaError('Unable to reach space image library proxy.');
    } finally {
      setMediaLoading(false);
    }
  };

  const fetchExoplanets = async () => {
    setExoLoading(true);
    setExoError(null);
    try {
      const res = await fetch('/api/nasa/exoplanets');
      const data = await res.json();
      if (!res.ok) {
        setExoError(data.error || 'NASA Exoplanet Archive is temporarily unavailable.');
        return;
      }
      setExoplanets(data.exoplanets || []);
      if (data.source) setExoSource(data.source);
    } catch {
      setExoError('Unable to reach NASA Exoplanet Archive proxy.');
    } finally {
      setExoLoading(false);
    }
  };

  const fetchWikiArticles = async (query: string) => {
    setWikiLoading(true);
    setWikiError(null);
    setWikiFetchedOnce(true);
    try {
      const res = await fetch(`/api/agencies/discover?q=${encodeURIComponent(query)}`);
      const data = await res.json();
      if (!res.ok) {
        setWikiError(data.error || 'Global mission archive could not be reached.');
        return;
      }
      setWikiItems(data.items || []);
    } catch {
      setWikiError('Unable to reach global mission encyclopedia proxy.');
    } finally {
      setWikiLoading(false);
    }
  };

  // Lazy-load remote NASA feeds only when user opens their tab
  useEffect(() => {
    if (tab === 'library' && !fetchedTabs.library) {
      setFetchedTabs((p) => ({ ...p, library: true }));
      void fetchMedia(searchQuery);
    } else if (tab === 'apod' && !fetchedTabs.apod) {
      setFetchedTabs((p) => ({ ...p, apod: true }));
      void fetchApod();
    } else if (tab === 'exoplanets' && !fetchedTabs.exoplanets) {
      setFetchedTabs((p) => ({ ...p, exoplanets: true }));
      void fetchExoplanets();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab]);

  const filteredAgencies = useMemo(() => {
    const q = agencyFilterText.trim().toLowerCase();
    return SPACE_AGENCIES.filter((agency) => {
      if (selectedAgencyId !== 'all' && agency.id !== selectedAgencyId) return false;
      if (
        selectedCategory !== 'All' &&
        !agency.majorDiscoveries.some((d) => d.category === selectedCategory)
      ) {
        return false;
      }
      if (!q) return true;
      const haystack = [
        agency.acronym,
        agency.name,
        agency.country,
        agency.tagline,
        agency.overview,
        ...agency.flagshipRockets,
        ...agency.activeMissions,
        ...agency.upcomingMissions,
        ...agency.majorDiscoveries.map((d) => `${d.title} ${d.summary} ${d.year} ${d.category}`),
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [selectedAgencyId, selectedCategory, agencyFilterText]);

  const isSaved = (id: string) => profile.savedDiscoveries.some((d) => d.id === id);

  const openArchiveForAgency = (agency: SpaceAgencyProfile) => {
    setSearchQuery(agency.liveArchiveQuery);
    setTab('library');
    void fetchMedia(agency.liveArchiveQuery);
  };

  const fetchLiveBriefForAgency = (agency: SpaceAgencyProfile) => {
    setWikiQuery(agency.wikiQuery);
    void fetchWikiArticles(agency.wikiQuery);
    const el = document.getElementById('live-agency-encyclopedia');
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="mx-auto max-w-[1280px] px-3.5 py-6 sm:px-6 sm:py-8">
      <div className="flex flex-col gap-4 border-b border-slate-800 pb-5">
        <div className="min-w-0">
          <p className="font-mono text-[11px] uppercase tracking-wider text-cyan-400 sm:text-xs">
            Global Space Archives · ISRO · Roscosmos · ESA · CNSA · JAXA · NASA &amp; More
          </p>
          <h1 className="mt-1 font-display text-2xl font-bold text-white sm:text-3xl">
            Space Discovery Center
          </h1>
          <p className="mt-1 max-w-3xl text-xs text-slate-400 sm:text-sm">
            Explore discoveries, flagship rockets, and live missions from space agencies worldwide alongside live ISS telemetry, Near-Earth Asteroids, public image libraries, exoplanet catalogs, and Astronomy Picture of the Day.
          </p>
        </div>

        <div className="max-w-full overflow-x-auto pb-0.5">
          <div className="inline-flex min-w-max rounded-md border border-slate-800 bg-[#080e1d] p-1 text-xs">
            <button
              type="button"
              onClick={() => setTab('agencies')}
              className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded px-3 py-2 font-medium transition-colors cursor-pointer sm:px-3.5 ${
                tab === 'agencies'
                  ? 'bg-cyan-400 text-slate-950 font-semibold'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Building2 className="h-3.5 w-3.5" />
              World Agencies
            </button>
            <button
              type="button"
              onClick={() => setTab('live')}
              className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded px-3 py-2 font-medium transition-colors cursor-pointer sm:px-3.5 ${
                tab === 'live'
                  ? 'bg-emerald-400 text-slate-950 font-semibold'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Radio className="h-3.5 w-3.5" />
              Live Telemetry
            </button>
            <button
              type="button"
              onClick={() => setTab('library')}
              className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded px-3 py-2 font-medium transition-colors cursor-pointer sm:px-3.5 ${
                tab === 'library'
                  ? 'bg-cyan-400 text-slate-950 font-semibold'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Telescope className="h-3.5 w-3.5" />
              Photo Archive
            </button>
            <button
              type="button"
              onClick={() => setTab('exoplanets')}
              className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded px-3 py-2 font-medium transition-colors cursor-pointer sm:px-3.5 ${
                tab === 'exoplanets'
                  ? 'bg-cyan-400 text-slate-950 font-semibold'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Globe className="h-3.5 w-3.5" />
              Exoplanets
            </button>
            <button
              type="button"
              onClick={() => setTab('apod')}
              className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded px-3 py-2 font-medium transition-colors cursor-pointer sm:px-3.5 ${
                tab === 'apod'
                  ? 'bg-cyan-400 text-slate-950 font-semibold'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Sparkles className="h-3.5 w-3.5" />
              NASA APOD
            </button>
          </div>
        </div>
      </div>

      {/* TAB 1: GLOBAL SPACE AGENCIES */}
      {tab === 'agencies' && (
        <div className="mt-6 space-y-6">
          {/* Search & filters */}
          <div className="space-y-3 rounded-xl border border-slate-800 bg-[#080e1d] p-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
                <input
                  type="text"
                  value={agencyFilterText}
                  onChange={(e) => setAgencyFilterText(e.target.value)}
                  placeholder="Filter by agency, mission, rocket, or discovery (e.g. Chandrayaan-3, Venera, Chang'e-6, Ariane 6)..."
                  className="w-full rounded-md border border-slate-700 bg-[#050811] py-2 pl-9 pr-3 text-sm text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none"
                />
              </div>
              {(selectedAgencyId !== 'all' || selectedCategory !== 'All' || agencyFilterText) && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedAgencyId('all');
                    setSelectedCategory('All');
                    setAgencyFilterText('');
                  }}
                  className="shrink-0 rounded-md border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-slate-200 hover:border-cyan-400/50 cursor-pointer"
                >
                  Reset Filters
                </button>
              )}
            </div>

            {/* Agency chips */}
            <div className="flex gap-1.5 overflow-x-auto pb-1">
              <button
                type="button"
                onClick={() => setSelectedAgencyId('all')}
                className={`shrink-0 rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                  selectedAgencyId === 'all'
                    ? 'border-cyan-400/70 bg-cyan-500/20 text-cyan-200'
                    : 'border-slate-800 bg-[#090f1e] text-slate-300 hover:text-white'
                }`}
              >
                All Agencies ({SPACE_AGENCIES.length})
              </button>
              {SPACE_AGENCIES.map((agency) => (
                <button
                  key={agency.id}
                  type="button"
                  onClick={() => {
                    setSelectedAgencyId(agency.id);
                    setExpandedAgencyId(agency.id);
                  }}
                  className={`shrink-0 rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                    selectedAgencyId === agency.id
                      ? 'border-cyan-400/70 bg-cyan-500/20 text-cyan-200'
                      : 'border-slate-800 bg-[#090f1e] text-slate-300 hover:text-white'
                  }`}
                >
                  {agency.acronym}
                </button>
              ))}
            </div>

            {/* Category chips */}
            <div className="flex gap-1.5 overflow-x-auto pb-1">
              {AGENCY_CATEGORIES.map((category) => (
                <button
                  key={category}
                  type="button"
                  onClick={() => setSelectedCategory(category)}
                  className={`shrink-0 rounded border px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                    selectedCategory === category
                      ? 'border-slate-500 bg-slate-800 text-white'
                      : 'border-slate-800/80 bg-[#050811] text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {category}
                </button>
              ))}
            </div>
          </div>

          {/* Agency cards */}
          {filteredAgencies.length === 0 ? (
            <div className="rounded-xl border border-slate-800 bg-[#090f1e] p-8 text-center text-sm text-slate-400">
              No space agencies or discoveries match that filter. Try clearing the search or choosing another topic.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              {filteredAgencies.map((agency) => {
                const isExpanded =
                  expandedAgencyId === agency.id || selectedAgencyId === agency.id || filteredAgencies.length <= 2;
                const matchingDiscoveries =
                  selectedCategory === 'All'
                    ? agency.majorDiscoveries
                    : agency.majorDiscoveries.filter((d) => d.category === selectedCategory);

                return (
                  <article
                    key={agency.id}
                    className={`flex flex-col rounded-xl border border-slate-800 bg-[#090f1e] overflow-hidden ${
                      isExpanded && filteredAgencies.length > 1 ? 'lg:col-span-2' : ''
                    }`}
                  >
                    <div className="p-4 sm:p-5">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className={`inline-flex items-center rounded border px-2 py-0.5 font-mono text-[11px] font-semibold ${agency.badgeClass}`}
                            >
                              {agency.acronym}
                            </span>
                            <span className="font-mono text-[11px] text-slate-400">
                              {agency.country} · Est. {agency.founded}
                            </span>
                          </div>
                          <h2 className="mt-2 font-display text-lg font-bold text-white sm:text-xl">
                            {agency.name}
                          </h2>
                          <p className="mt-1 text-xs font-medium text-slate-300 sm:text-sm">
                            {agency.tagline}
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() =>
                            setExpandedAgencyId((prev) => (prev === agency.id ? '' : agency.id))
                          }
                          className="inline-flex min-h-[36px] shrink-0 items-center gap-1 rounded-md border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-cyan-400/50 cursor-pointer"
                        >
                          {isExpanded ? (
                            <>
                              Collapse <ChevronUp className="h-3.5 w-3.5" />
                            </>
                          ) : (
                            <>
                              Explore <ChevronDown className="h-3.5 w-3.5" />
                            </>
                          )}
                        </button>
                      </div>

                      <p className="mt-3 text-xs leading-relaxed text-slate-400 sm:text-sm">
                        {agency.overview}
                      </p>

                      {/* Action bar */}
                      <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-800/80 pt-3">
                        <button
                          type="button"
                          onClick={() =>
                            askCosmoAbout(
                              `Summarize ${agency.acronym} (${agency.name})'s biggest space discoveries, flagship rockets, and upcoming missions.`,
                              { section: 'World Space Agencies', selectedObject: agency.acronym }
                            )
                          }
                          className="inline-flex items-center gap-1.5 rounded-md bg-cyan-400 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-cyan-300 cursor-pointer"
                        >
                          <MessageSquare className="h-3.5 w-3.5" />
                          Ask COSMO
                        </button>
                        <button
                          type="button"
                          onClick={() => fetchLiveBriefForAgency(agency)}
                          className="inline-flex items-center gap-1.5 rounded-md border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-cyan-400/50 cursor-pointer"
                        >
                          <BookOpen className="h-3.5 w-3.5 text-cyan-400" />
                          Live Mission Briefs
                        </button>
                        <button
                          type="button"
                          onClick={() => openArchiveForAgency(agency)}
                          className="inline-flex items-center gap-1.5 rounded-md border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-cyan-400/50 cursor-pointer"
                        >
                          <ImageIcon className="h-3.5 w-3.5 text-slate-300" />
                          Search Photos
                        </button>
                      </div>

                      {isExpanded && (
                        <div className="mt-5 grid grid-cols-1 gap-5 border-t border-slate-800 pt-5 lg:grid-cols-12">
                          {/* Milestones & Discoveries */}
                          <div className="space-y-3 lg:col-span-8">
                            <h3 className="font-mono text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                              Landmark Discoveries &amp; Missions ({matchingDiscoveries.length})
                            </h3>
                            <div className="space-y-2.5">
                              {matchingDiscoveries.map((disc) => {
                                const discId = `agency-${agency.id}-${disc.year}-${disc.title.slice(0, 18)}`;
                                const saved = isSaved(discId);
                                return (
                                  <div
                                    key={discId}
                                    className="rounded-lg border border-slate-800/90 bg-[#060b16] p-3.5"
                                  >
                                    <div className="flex flex-wrap items-start justify-between gap-2">
                                      <div className="min-w-0 flex-1">
                                        <div className="flex flex-wrap items-center gap-2">
                                          <span className="font-mono text-[11px] font-semibold text-cyan-400">
                                            {disc.year}
                                          </span>
                                          <span className="rounded border border-slate-700/80 bg-slate-900 px-1.5 py-0.5 font-mono text-[10px] text-slate-300">
                                            {disc.category}
                                          </span>
                                        </div>
                                        <p className="mt-1 font-display text-sm font-semibold text-white">
                                          {disc.title}
                                        </p>
                                      </div>
                                      <div className="flex shrink-0 items-center gap-2">
                                        <button
                                          type="button"
                                          onClick={() =>
                                            toggleSavedDiscovery({
                                              id: discId,
                                              title: `${agency.acronym}: ${disc.title}`,
                                              date: disc.year,
                                              source: `${agency.name} (${agency.country})`,
                                              summary: disc.summary,
                                            })
                                          }
                                          className={`inline-flex items-center gap-1 text-[11px] font-medium cursor-pointer ${
                                            saved ? 'text-cyan-300' : 'text-slate-400 hover:text-white'
                                          }`}
                                        >
                                          <Bookmark className="h-3.5 w-3.5" />
                                          {saved ? 'Saved' : 'Save'}
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() =>
                                            askCosmoAbout(
                                              `Explain the science and significance behind ${agency.acronym}'s "${disc.title}" (${disc.year}).`,
                                              {
                                                section: `${agency.acronym} Discovery`,
                                                selectedObject: disc.title,
                                              }
                                            )
                                          }
                                          className="text-[11px] text-cyan-400 hover:text-cyan-300 cursor-pointer"
                                        >
                                          Explain
                                        </button>
                                      </div>
                                    </div>
                                    <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
                                      {disc.summary}
                                    </p>
                                  </div>
                                );
                              })}
                            </div>
                          </div>

                          {/* Rockets & Active / Upcoming */}
                          <div className="space-y-4 lg:col-span-4">
                            <div className="rounded-lg border border-slate-800/90 bg-[#060b16] p-3.5">
                              <h3 className="flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                                <Rocket className="h-3.5 w-3.5 text-cyan-400" />
                                Flagship Launch Vehicles
                              </h3>
                              <ul className="mt-2 space-y-1 text-xs text-slate-200">
                                {agency.flagshipRockets.map((rocket) => (
                                  <li key={rocket} className="flex items-center gap-2">
                                    <span className="h-1 w-1 rounded-full bg-cyan-400 shrink-0" />
                                    {rocket}
                                  </li>
                                ))}
                              </ul>
                            </div>

                            <div className="rounded-lg border border-slate-800/90 bg-[#060b16] p-3.5">
                              <h3 className="font-mono text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                                Active Missions
                              </h3>
                              <ul className="mt-2 space-y-1 text-xs text-slate-300">
                                {agency.activeMissions.map((m) => (
                                  <li key={m} className="flex items-center gap-2">
                                    <span className="h-1 w-1 rounded-full bg-emerald-400 shrink-0" />
                                    {m}
                                  </li>
                                ))}
                              </ul>
                            </div>

                            <div className="rounded-lg border border-slate-800/90 bg-[#060b16] p-3.5">
                              <h3 className="font-mono text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                                Upcoming / Planned
                              </h3>
                              <ul className="mt-2 space-y-1 text-xs text-slate-300">
                                {agency.upcomingMissions.map((m) => (
                                  <li key={m} className="flex items-center gap-2">
                                    <span className="h-1 w-1 rounded-full bg-amber-400 shrink-0" />
                                    {m}
                                  </li>
                                ))}
                              </ul>
                              <p className="mt-3 border-t border-slate-800 pt-2 font-mono text-[10px] text-slate-500">
                                HQ: {agency.headquarters}
                              </p>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {/* Live Global Mission Encyclopedia Lookup */}
          <section
            id="live-agency-encyclopedia"
            className="rounded-xl border border-slate-800 bg-[#080e1d] p-4 sm:p-5"
          >
            <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="font-mono text-[11px] uppercase tracking-wider text-cyan-400">
                  Live Encyclopedia Lookup · Wikipedia Public Archive
                </p>
                <h2 className="mt-1 font-display text-lg font-bold text-white sm:text-xl">
                  Search Any Global Space Mission
                </h2>
                <p className="mt-0.5 text-xs text-slate-400">
                  Pull live mission briefs and photographs for ISRO, Roscosmos, ESA, CNSA, JAXA, CSA, MBRSC, KASA, and commercial missions.
                </p>
              </div>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                void fetchWikiArticles(wikiQuery);
              }}
              className="mt-4 flex flex-col gap-2.5 sm:flex-row"
            >
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
                <input
                  type="text"
                  value={wikiQuery}
                  onChange={(e) => setWikiQuery(e.target.value)}
                  placeholder="Try: Gaganyaan, Venera 13, Chang'e 6, SLIM lander, Juice spacecraft..."
                  className="w-full rounded-md border border-slate-700 bg-[#050811] py-2 pl-9 pr-3 text-sm text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={wikiLoading}
                className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-md bg-cyan-400 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-cyan-300 cursor-pointer disabled:opacity-50"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${wikiLoading ? 'animate-spin' : ''}`} />
                {wikiLoading ? 'Fetching...' : 'Fetch Live Briefs'}
              </button>
            </form>

            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {[
                'ISRO Chandrayaan-3',
                'Aditya-L1',
                'Roscosmos Venera',
                'Chang-e 6',
                'JAXA Hayabusa2',
                'ESA Euclid',
              ].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => {
                    setWikiQuery(preset);
                    void fetchWikiArticles(preset);
                  }}
                  className="rounded border border-slate-800 bg-[#050811] px-2.5 py-1 text-[11px] text-slate-300 hover:border-cyan-400/50 hover:text-white cursor-pointer"
                >
                  {preset}
                </button>
              ))}
            </div>

            {wikiError && (
              <div className="mt-4 flex items-center gap-2 rounded-lg border border-rose-500/40 bg-rose-950/30 p-3 text-xs text-rose-200">
                <AlertCircle className="h-4 w-4 shrink-0 text-rose-400" />
                <span>{wikiError}</span>
              </div>
            )}

            {wikiLoading && (
              <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {[1, 2, 3].map((n) => (
                  <div key={n} className="h-48 animate-pulse rounded-lg border border-slate-800 bg-[#090f1e]" />
                ))}
              </div>
            )}

            {!wikiLoading && wikiItems.length > 0 && (
              <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {wikiItems.map((item) => {
                  const discId = `wiki-${item.pageId}`;
                  const saved = isSaved(discId);
                  return (
                    <article
                      key={discId}
                      className="flex flex-col overflow-hidden rounded-lg border border-slate-800 bg-[#090f1e]"
                    >
                      {item.imageUrl ? (
                        <div className="h-40 w-full bg-[#050811]">
                          <img
                            src={item.imageUrl}
                            alt={item.title}
                            referrerPolicy="no-referrer"
                            loading="lazy"
                            className="h-full w-full object-cover"
                          />
                        </div>
                      ) : null}
                      <div className="flex flex-1 flex-col justify-between p-4">
                        <div>
                          <p className="font-mono text-[10px] text-slate-500">{item.source}</p>
                          <h3 className="mt-1 font-display text-sm font-semibold text-white">
                            {item.title}
                          </h3>
                          <p className="mt-1.5 line-clamp-4 text-xs leading-relaxed text-slate-400">
                            {item.summary}
                          </p>
                        </div>
                        <div className="mt-3 flex items-center justify-between gap-2 border-t border-slate-800/80 pt-2.5">
                          <button
                            type="button"
                            onClick={() =>
                              toggleSavedDiscovery({
                                id: discId,
                                title: item.title,
                                date: 'Archive',
                                source: item.source,
                                summary: item.summary,
                                imageUrl: item.imageUrl || undefined,
                              })
                            }
                            className={`inline-flex items-center gap-1 text-xs cursor-pointer ${
                              saved ? 'text-cyan-300' : 'text-slate-400 hover:text-white'
                            }`}
                          >
                            <Bookmark className="h-3.5 w-3.5" />
                            {saved ? 'Saved' : 'Save'}
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              askCosmoAbout(`Give me a deeper breakdown of "${item.title}" and its scientific discoveries.`, {
                                section: 'Global Mission Briefs',
                                selectedObject: item.title,
                              })
                            }
                            className="inline-flex items-center gap-1 text-xs text-cyan-400 hover:text-cyan-300 cursor-pointer"
                          >
                            <MessageSquare className="h-3.5 w-3.5" />
                            Ask COSMO
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}

            {!wikiLoading && wikiFetchedOnce && !wikiError && wikiItems.length === 0 && (
              <p className="mt-4 text-xs text-slate-400">
                No public encyclopedia briefs matched &ldquo;{wikiQuery}&rdquo;. Try a mission or spacecraft name.
              </p>
            )}
          </section>
        </div>
      )}

      {/* TAB 1B: LIVE ISS TELEMETRY & NEAR-EARTH ASTEROIDS */}
      {tab === 'live' && <LiveSpaceTelemetry />}

      {/* TAB 2: PUBLIC SPACE IMAGE & VIDEO LIBRARY */}
      {tab === 'library' && (
        <div className="mt-6">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void fetchMedia(searchQuery);
            }}
            className="flex flex-col gap-2.5 sm:flex-row sm:items-center"
          >
            <div className="relative flex-1 min-w-[200px]">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search public archive photos (e.g. ISRO Chandrayaan, Soyuz, ESA Rosetta, JWST)..."
                className="w-full rounded-md border border-slate-700 bg-[#080e1d] pl-9 pr-3 py-2 text-sm text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={mediaLoading}
              className="min-h-[38px] rounded-md bg-cyan-400 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-cyan-300 cursor-pointer"
            >
              {mediaLoading ? 'Searching...' : 'Search Archive'}
            </button>
          </form>

          <div className="mt-3 flex flex-wrap gap-1.5">
            {ARCHIVE_PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => {
                  setSearchQuery(preset);
                  void fetchMedia(preset);
                }}
                className="rounded border border-slate-800 bg-[#090f1e] px-2.5 py-1 text-xs text-slate-300 hover:border-cyan-400/50 hover:text-white cursor-pointer"
              >
                {preset}
              </button>
            ))}
          </div>

          {mediaError && (
            <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-rose-500/40 bg-rose-950/30 p-4 text-xs text-rose-200">
              <div className="flex items-center gap-2">
                <AlertCircle className="h-4 w-4 text-rose-400 shrink-0" />
                <span>{mediaError}</span>
              </div>
              <button
                type="button"
                onClick={() => void fetchMedia(searchQuery)}
                className="inline-flex items-center gap-1 rounded border border-rose-400/40 px-3 py-1.5 text-rose-100 hover:bg-rose-900/40 cursor-pointer"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Retry
              </button>
            </div>
          )}

          {mediaLoading ? (
            <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <div key={n} className="h-72 rounded-xl border border-slate-800 bg-[#090f1e] animate-pulse" />
              ))}
            </div>
          ) : (
            <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {mediaItems.map((item) => {
                const discId = `nasa-${item.nasaId}`;
                const saved = isSaved(discId);
                return (
                  <article
                    key={discId}
                    className="flex flex-col overflow-hidden rounded-xl border border-slate-800 bg-[#090f1e]"
                  >
                    <div className="relative h-48 w-full bg-[#050811]">
                      <img
                        src={item.imageUrl}
                        alt={item.title}
                        referrerPolicy="no-referrer"
                        loading="lazy"
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <div className="flex flex-1 flex-col justify-between p-4">
                      <div>
                        <div className="font-mono text-[11px] text-slate-400">
                          {item.center} · {item.dateCreated || 'Archive'}
                        </div>
                        <h2 className="mt-1 font-display text-base font-semibold text-white line-clamp-2">
                          {item.title}
                        </h2>
                        <p className="mt-1.5 text-xs leading-relaxed text-slate-400 line-clamp-3">
                          {item.description}
                        </p>
                      </div>
                      <div className="mt-4 flex items-center justify-between gap-2 border-t border-slate-800/80 pt-3">
                        <button
                          type="button"
                          onClick={() =>
                            toggleSavedDiscovery({
                              id: discId,
                              title: item.title,
                              date: item.dateCreated,
                              source: item.source,
                              summary: item.description,
                              imageUrl: item.imageUrl,
                            })
                          }
                          className={`inline-flex items-center gap-1.5 text-xs font-medium cursor-pointer ${
                            saved ? 'text-cyan-300' : 'text-slate-400 hover:text-white'
                          }`}
                        >
                          <Bookmark className="h-3.5 w-3.5" />
                          {saved ? 'Bookmarked' : 'Bookmark'}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            askCosmoAbout(`Explain the scientific significance of this space observation: "${item.title}".`, {
                              section: 'Space Discovery Center',
                              selectedObject: item.title,
                            })
                          }
                          className="inline-flex items-center gap-1 text-xs text-cyan-400 hover:text-cyan-300 cursor-pointer"
                        >
                          <MessageSquare className="h-3.5 w-3.5" />
                          Ask COSMO
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: NASA EXOPLANET ARCHIVE */}
      {tab === 'exoplanets' && (
        <div className="mt-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-slate-400">
              Source: <span className="text-slate-200">{exoSource}</span> (most recently cataloged confirmed worlds with radius &amp; distance data)
            </p>
            <button
              type="button"
              onClick={() => void fetchExoplanets()}
              disabled={exoLoading}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-slate-200 hover:border-cyan-400/50 cursor-pointer"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${exoLoading ? 'animate-spin' : ''}`} />
              Refresh Live TAP Feed
            </button>
          </div>

          {exoError && (
            <div className="mt-4 flex items-center gap-2 rounded-lg border border-rose-500/40 bg-rose-950/30 p-4 text-xs text-rose-200">
              <AlertCircle className="h-4 w-4 text-rose-400 shrink-0" />
              <span>{exoError}</span>
            </div>
          )}

          {exoLoading ? (
            <div className="mt-6 rounded-xl border border-slate-800 bg-[#090f1e] p-10 text-center font-mono text-xs text-cyan-300">
              Querying Caltech / NASA Exoplanet Archive TAP service...
            </div>
          ) : (
            <div className="mt-4 overflow-x-auto rounded-xl border border-slate-800 bg-[#090f1e]">
              <table className="w-full min-w-[780px] text-left text-xs">
                <thead className="border-b border-slate-800 bg-[#060b16] font-mono text-[11px] text-slate-400">
                  <tr>
                    <th className="px-4 py-3">Exoplanet</th>
                    <th className="px-4 py-3">Host Star</th>
                    <th className="px-4 py-3">Method</th>
                    <th className="px-4 py-3">Year</th>
                    <th className="px-4 py-3">Radius (R⊕)</th>
                    <th className="px-4 py-3">Orbit (Days)</th>
                    <th className="px-4 py-3">Distance (pc)</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {exoplanets.map((exo) => {
                    const discId = `exo-${exo.name}`;
                    const saved = isSaved(discId);
                    return (
                      <tr key={exo.name} className="hover:bg-slate-900/60">
                        <td className="px-4 py-3 font-semibold text-white">{exo.name}</td>
                        <td className="px-4 py-3 text-slate-300">{exo.hostStar}</td>
                        <td className="px-4 py-3 text-slate-400">{exo.discoveryMethod}</td>
                        <td className="px-4 py-3 font-mono text-slate-300">{exo.discoveryYear ?? '—'}</td>
                        <td className="px-4 py-3 font-mono text-cyan-300">{exo.radiusEarth ?? '—'}</td>
                        <td className="px-4 py-3 font-mono text-slate-300">{exo.orbitalPeriodDays ?? '—'}</td>
                        <td className="px-4 py-3 font-mono text-slate-300">{exo.distanceParsecs ?? '—'}</td>
                        <td className="px-4 py-3 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() =>
                              toggleSavedDiscovery({
                                id: discId,
                                title: `Exoplanet ${exo.name}`,
                                date: String(exo.discoveryYear || ''),
                                source: `${exo.facility} via NASA Exoplanet Archive`,
                                summary: `Orbits ${exo.hostStar}, discovered via ${exo.discoveryMethod}. Radius: ${exo.radiusEarth ?? 'N/A'} Earth radii.`,
                              })
                            }
                            className={`mr-3 text-xs cursor-pointer ${saved ? 'text-cyan-300' : 'text-slate-400 hover:text-white'}`}
                          >
                            {saved ? 'Saved' : 'Save'}
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              askCosmoAbout(
                                `Explain what we can infer about exoplanet ${exo.name} orbiting ${exo.hostStar} (radius ${exo.radiusEarth} Earth radii, orbital period ${exo.orbitalPeriodDays} days, discovered by ${exo.discoveryMethod}).`,
                                { section: 'NASA Exoplanet Archive', selectedObject: exo.name }
                              )
                            }
                            className="text-xs text-cyan-400 hover:text-cyan-300 cursor-pointer"
                          >
                            Ask COSMO
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB 4: NASA ASTRONOMY PICTURE OF THE DAY */}
      {tab === 'apod' && (
        <div className="mt-6">
          {apodLoading ? (
            <div className="rounded-xl border border-slate-800 bg-[#090f1e] p-10 text-center font-mono text-xs text-cyan-300">
              Loading NASA Astronomy Picture of the Day...
            </div>
          ) : apodError ? (
            <div className="rounded-xl border border-amber-500/40 bg-amber-950/20 p-6 text-sm text-amber-100">
              <div className="flex items-start gap-2.5">
                <AlertCircle className="h-5 w-5 text-amber-400 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold">NASA APOD Temporarily Unavailable</p>
                  <p className="mt-1 text-xs text-amber-200/80">{apodError}</p>
                  <p className="mt-2 text-xs text-slate-400">
                    The World Agencies, Photo Archive, and Exoplanet Archive tabs remain available right now.
                  </p>
                  <button
                    type="button"
                    onClick={() => void fetchApod()}
                    className="mt-4 inline-flex items-center gap-1.5 rounded-md border border-amber-400/50 px-3.5 py-2 text-xs font-medium text-amber-100 hover:bg-amber-900/40 cursor-pointer"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    Retry NASA APOD
                  </button>
                </div>
              </div>
            </div>
          ) : apod ? (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 rounded-xl border border-slate-800 bg-[#090f1e] overflow-hidden">
              <div className="lg:col-span-7 bg-[#040710] flex items-center justify-center">
                {apod.mediaType === 'image' ? (
                  <img
                    src={apod.url}
                    alt={apod.title}
                    referrerPolicy="no-referrer"
                    className="max-h-[520px] w-full object-cover"
                  />
                ) : (
                  <div className="p-8 text-center text-xs text-slate-400">
                    Today’s APOD is a video feature ({apod.title}).
                  </div>
                )}
              </div>
              <div className="lg:col-span-5 p-6 flex flex-col justify-between">
                <div>
                  <p className="font-mono text-xs text-cyan-400">
                    {apod.date} · {apod.source}
                  </p>
                  <h2 className="mt-2 font-display text-2xl font-bold text-white">{apod.title}</h2>
                  <p className="mt-3 text-sm leading-relaxed text-slate-300">{apod.explanation}</p>
                  <p className="mt-3 font-mono text-[11px] text-slate-500">Credit: {apod.copyright}</p>
                </div>
                <div className="mt-6 flex flex-wrap gap-2.5 border-t border-slate-800 pt-4">
                  <button
                    type="button"
                    onClick={() =>
                      toggleSavedDiscovery({
                        id: `apod-${apod.date}`,
                        title: apod.title,
                        date: apod.date,
                        source: apod.source,
                        summary: apod.explanation.slice(0, 260),
                        imageUrl: apod.mediaType === 'image' ? apod.url : undefined,
                      })
                    }
                    className="inline-flex items-center gap-1.5 rounded-md bg-cyan-400 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-cyan-300 cursor-pointer"
                  >
                    <Bookmark className="h-3.5 w-3.5" />
                    {isSaved(`apod-${apod.date}`) ? 'Bookmarked' : 'Save Discovery'}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      askCosmoAbout(`Explain the astrophysics shown in NASA's Picture of the Day "${apod.title}".`, {
                        section: 'NASA APOD',
                        selectedObject: apod.title,
                      })
                    }
                    className="inline-flex items-center gap-1.5 rounded-md border border-slate-700 bg-slate-900 px-4 py-2 text-xs font-medium text-slate-200 hover:border-cyan-400/60 cursor-pointer"
                  >
                    <MessageSquare className="h-3.5 w-3.5 text-cyan-400" />
                    Ask COSMO
                  </button>
                </div>
              </div>
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
};
