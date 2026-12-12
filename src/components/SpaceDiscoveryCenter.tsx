import React, { useEffect, useState } from 'react';
import {
  Search,
  Bookmark,
  RefreshCw,
  AlertCircle,
  MessageSquare,
  Globe,
  Telescope,
  Sparkles,
} from 'lucide-react';
import { useCosmoverse } from '../context/CosmoverseContext';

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

const ARCHIVE_PRESETS = [
  'James Webb nebula',
  'Hubble galaxy',
  'Mars Perseverance',
  'Saturn Cassini',
  'Artemis Moon',
  'Black hole Chandra',
];

export const SpaceDiscoveryCenter: React.FC = () => {
  const { profile, toggleSavedDiscovery, askCosmoAbout, setCosmoContext } = useCosmoverse();

  const [tab, setTab] = useState<'apod' | 'library' | 'exoplanets'>('library');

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

  useEffect(() => {
    setCosmoContext({
      section: 'Space Discovery Center',
      selectedObject:
        tab === 'apod'
          ? apod?.title || 'NASA Astronomy Picture of the Day'
          : tab === 'exoplanets'
            ? 'NASA Exoplanet Archive'
            : `NASA Image Library (${searchQuery})`,
    });
  }, [tab, apod, searchQuery, setCosmoContext]);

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
        setMediaError(data.error || 'NASA Image Library could not be reached.');
        return;
      }
      setMediaItems(data.items || []);
    } catch {
      setMediaError('Unable to reach NASA Image Library proxy.');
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

  useEffect(() => {
    void fetchMedia(searchQuery);
    void fetchApod();
    void fetchExoplanets();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const isSaved = (id: string) => profile.savedDiscoveries.some((d) => d.id === id);

  return (
    <div className="mx-auto max-w-[1280px] px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-800 pb-5">
        <div>
          <p className="font-mono text-xs uppercase tracking-wider text-cyan-400">
            Live Official Public Archives · NASA & Caltech IPAC
          </p>
          <h1 className="mt-1 font-display text-3xl font-bold text-white">Space Discovery Center</h1>
          <p className="mt-1 text-sm text-slate-400">
            Real observatory imagery, Astronomy Picture of the Day, and verified exoplanet catalog records fetched directly from official public APIs.
          </p>
        </div>

        <div className="inline-flex rounded-md border border-slate-800 bg-[#080e1d] p-1 text-xs">
          <button
            type="button"
            onClick={() => setTab('library')}
            className={`inline-flex items-center gap-1.5 rounded px-3.5 py-2 font-medium cursor-pointer ${
              tab === 'library' ? 'bg-cyan-400 text-slate-950 font-semibold' : 'text-slate-300 hover:text-white'
            }`}
          >
            <Telescope className="h-3.5 w-3.5" />
            NASA Image Library
          </button>
          <button
            type="button"
            onClick={() => setTab('exoplanets')}
            className={`inline-flex items-center gap-1.5 rounded px-3.5 py-2 font-medium cursor-pointer ${
              tab === 'exoplanets' ? 'bg-cyan-400 text-slate-950 font-semibold' : 'text-slate-300 hover:text-white'
            }`}
          >
            <Globe className="h-3.5 w-3.5" />
            Exoplanet Archive
          </button>
          <button
            type="button"
            onClick={() => setTab('apod')}
            className={`inline-flex items-center gap-1.5 rounded px-3.5 py-2 font-medium cursor-pointer ${
              tab === 'apod' ? 'bg-cyan-400 text-slate-950 font-semibold' : 'text-slate-300 hover:text-white'
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" />
            NASA APOD
          </button>
        </div>
      </div>

      {/* TAB 1: NASA IMAGE & VIDEO LIBRARY */}
      {tab === 'library' && (
        <div className="mt-6">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void fetchMedia(searchQuery);
            }}
            className="flex flex-wrap items-center gap-2.5"
          >
            <div className="relative flex-1 min-w-[220px]">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search NASA observatory archives (e.g. Carina Nebula, Europa, Voyager)..."
                className="w-full rounded-md border border-slate-700 bg-[#080e1d] pl-9 pr-3 py-2 text-sm text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={mediaLoading}
              className="rounded-md bg-cyan-400 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-cyan-300 cursor-pointer"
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
            <div className="mt-6 flex items-center justify-between gap-4 rounded-xl border border-rose-500/40 bg-rose-950/30 p-4 text-xs text-rose-200">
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
                          {item.center} · {item.dateCreated || 'NASA Archive'}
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
                            askCosmoAbout(`Explain the scientific significance of this NASA observation: "${item.title}".`, {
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

      {/* TAB 2: NASA EXOPLANET ARCHIVE */}
      {tab === 'exoplanets' && (
        <div className="mt-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-slate-400">
              Source: <span className="text-slate-200">{exoSource}</span> (most recently cataloged confirmed worlds with radius & distance data)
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

      {/* TAB 3: NASA ASTRONOMY PICTURE OF THE DAY */}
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
                    The NASA Image Library and Exoplanet Archive tabs remain live without API key limits, or you can configure a free NASA_API_KEY in environment secrets.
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
