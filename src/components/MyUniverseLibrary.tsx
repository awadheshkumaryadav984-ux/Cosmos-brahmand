import React, { useEffect, useState } from 'react';
import {
  Pencil,
  Copy,
  Trash2,
  ExternalLink,
  Plus,
  Check,
  X,
  Globe,
  Heart,
  Share2,
  Download,
  RefreshCw,
} from 'lucide-react';
import { useCosmoverse } from '../context/CosmoverseContext';
import { apiFetch } from '../utils/api';
import {
  CommunityCreationItem,
  CreationType,
  CustomGalaxyConfig,
  CustomPlanetConfig,
  CustomStarConfig,
  SavedCreation,
} from '../types/cosmoverse';

const FILTER_TABS: { id: 'all' | CreationType; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'star', label: 'Stars' },
  { id: 'planet', label: 'Planets' },
  { id: 'galaxy', label: 'Galaxies' },
  { id: 'solarSystem', label: 'Solar Systems' },
  { id: 'universe', label: 'Universes' },
];

export const MyUniverseLibrary: React.FC = () => {
  const {
    profile,
    navigateTo,
    saveCreation,
    deleteCreation,
    duplicateCreation,
    renameCreation,
    showNotification,
  } = useCosmoverse();

  const [view, setView] = useState<'mine' | 'community'>('mine');
  const [filter, setFilter] = useState<'all' | CreationType>('all');
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState('');
  const [publishingId, setPublishingId] = useState<string | null>(null);

  const [community, setCommunity] = useState<CommunityCreationItem[]>([]);
  const [commLoading, setCommLoading] = useState(false);
  const [commError, setCommError] = useState<string | null>(null);

  const fetchCommunity = async (typeFilter: 'all' | CreationType = filter) => {
    setCommLoading(true);
    setCommError(null);
    try {
      const data = await apiFetch<{ creations: CommunityCreationItem[] }>(
        `/api/community/creations?type=${encodeURIComponent(typeFilter)}`
      );
      setCommunity(data.creations || []);
    } catch (err) {
      setCommError(err instanceof Error ? err.message : 'Unable to load Community Gallery.');
    } finally {
      setCommLoading(false);
    }
  };

  useEffect(() => {
    if (view === 'community') {
      void fetchCommunity(filter);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view, filter]);

  const items =
    filter === 'all' ? profile.creations : profile.creations.filter((c) => c.type === filter);

  const getSwatchColor = (type: CreationType, config: SavedCreation['config']) => {
    if (type === 'star') return (config as CustomStarConfig).color;
    if (type === 'planet') return (config as CustomPlanetConfig).baseColor;
    if (type === 'galaxy') return (config as CustomGalaxyConfig).outerColor;
    return '#38bdf8';
  };

  const handlePublish = async (item: SavedCreation) => {
    setPublishingId(item.id);
    try {
      const description =
        'scientificNotes' in item.config && item.config.scientificNotes
          ? String(item.config.scientificNotes)
          : `Fictional ${item.type} created by ${profile.callsign} in COSMOVERSE.`;
      await apiFetch('/api/community/creations', {
        method: 'POST',
        body: JSON.stringify({
          type: item.type,
          name: item.name,
          description,
          config: item.config,
          authorCallsign: profile.callsign,
        }),
      });
      showNotification(`Published "${item.name}" to the Community Gallery!`);
      if (view === 'community') void fetchCommunity(filter);
    } catch (err) {
      showNotification(err instanceof Error ? err.message : 'Failed to publish creation.');
    } finally {
      setPublishingId(null);
    }
  };

  const handleToggleLike = async (id: string) => {
    try {
      const res = await apiFetch<{ id: string; likes: number; liked: boolean }>(
        `/api/community/creations/${encodeURIComponent(id)}/like`,
        { method: 'POST' }
      );
      setCommunity((prev) =>
        prev.map((c) => (c.id === res.id ? { ...c, likes: res.likes, liked: res.liked } : c))
      );
    } catch {
      showNotification('Could not update like right now.');
    }
  };

  const handleCloneCommunity = (item: CommunityCreationItem) => {
    const now = new Date().toISOString();
    const cloned: SavedCreation = {
      id: `clone-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      type: item.type,
      name: item.name,
      createdAt: now,
      updatedAt: now,
      config: JSON.parse(JSON.stringify(item.config)),
    };
    saveCreation(cloned);
    navigateTo('studio', { targetId: cloned.id });
  };

  return (
    <div className="mx-auto max-w-[1280px] px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-800 pb-5">
        <div>
          <p className="font-mono text-xs uppercase tracking-wider text-amber-400">
            Personal Vault &amp; Community Showcase
          </p>
          <h1 className="mt-1 font-display text-3xl font-bold text-white">My Universe</h1>
          <p className="mt-1 text-sm text-slate-400">
            Manage your fictional 3D worlds, publish creations to the gallery, or clone worlds built by other explorers.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex rounded-md border border-slate-800 bg-[#080e1d] p-1 text-xs">
            <button
              type="button"
              onClick={() => setView('mine')}
              className={`rounded px-3 py-1.5 font-medium cursor-pointer transition-colors ${
                view === 'mine' ? 'bg-cyan-400 text-slate-950 font-semibold' : 'text-slate-300 hover:text-white'
              }`}
            >
              My Vault ({profile.creations.length})
            </button>
            <button
              type="button"
              onClick={() => setView('community')}
              className={`inline-flex items-center gap-1.5 rounded px-3 py-1.5 font-medium cursor-pointer transition-colors ${
                view === 'community' ? 'bg-cyan-400 text-slate-950 font-semibold' : 'text-slate-300 hover:text-white'
              }`}
            >
              <Globe className="h-3.5 w-3.5" />
              Community Gallery
            </button>
          </div>
          <button
            type="button"
            onClick={() => navigateTo('studio')}
            className="inline-flex items-center gap-2 rounded-md bg-cyan-400 px-4 py-2.5 text-xs font-semibold text-slate-950 hover:bg-cyan-300 cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            Create New World
          </button>
        </div>
      </div>

      {/* Category Filter Tabs */}
      <div className="mt-5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1.5">
          {FILTER_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`rounded-md px-3.5 py-2 text-xs font-medium cursor-pointer transition-colors ${
                filter === tab.id
                  ? 'bg-cyan-400 text-slate-950 font-semibold'
                  : 'border border-slate-800 bg-[#090f1d] text-slate-300 hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {view === 'community' && (
          <button
            type="button"
            onClick={() => void fetchCommunity(filter)}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-slate-200 hover:border-cyan-400/50 cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${commLoading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        )}
      </div>

      {/* MY VAULT VIEW */}
      {view === 'mine' &&
        (items.length === 0 ? (
          <div className="mt-10 rounded-xl border border-slate-800 bg-[#080e1d] p-12 text-center">
            <p className="font-display text-lg font-semibold text-white">No creations in this category yet</p>
            <p className="mt-1 text-sm text-slate-400">
              Open the Cosmic Creation Studio to build a custom world manually or using Gemini AI.
            </p>
            <button
              type="button"
              onClick={() => navigateTo('studio')}
              className="mt-5 rounded-md bg-cyan-400 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-cyan-300 cursor-pointer"
            >
              Launch Creation Studio
            </button>
          </div>
        ) : (
          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((item) => {
              const swatch = getSwatchColor(item.type, item.config);
              const isRenaming = renamingId === item.id;

              return (
                <div
                  key={item.id}
                  className="flex flex-col justify-between rounded-xl border border-slate-800 bg-[#090f1e] p-5"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs text-slate-400">
                      <span className="capitalize font-mono text-cyan-400">
                        Fictional {item.type === 'solarSystem' ? 'Solar System' : item.type}
                      </span>
                      <span className="font-mono text-[11px] text-slate-500">
                        {item.updatedAt.slice(0, 10)}
                      </span>
                    </div>

                    <div className="mt-3 flex items-center gap-3.5">
                      <div
                        className="h-12 w-12 shrink-0 rounded-full border border-white/15"
                        style={{
                          background: `radial-gradient(circle at 32% 32%, #ffffffaa, ${swatch} 55%, #050811 100%)`,
                        }}
                      />
                      <div className="min-w-0 flex-1">
                        {isRenaming ? (
                          <div className="flex items-center gap-1.5">
                            <input
                              type="text"
                              value={renameDraft}
                              onChange={(e) => setRenameDraft(e.target.value)}
                              className="w-full rounded border border-cyan-400 bg-[#050811] px-2 py-1 text-sm text-white focus:outline-none"
                              autoFocus
                            />
                            <button
                              type="button"
                              onClick={() => {
                                renameCreation(item.id, renameDraft);
                                setRenamingId(null);
                              }}
                              aria-label="Confirm rename"
                              className="rounded bg-cyan-400 p-1.5 text-slate-950 cursor-pointer"
                            >
                              <Check className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setRenamingId(null)}
                              aria-label="Cancel rename"
                              className="rounded border border-slate-700 p-1.5 text-slate-400 cursor-pointer"
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ) : (
                          <h2 className="font-display text-lg font-semibold text-white truncate">{item.name}</h2>
                        )}
                        <p className="mt-0.5 text-xs text-slate-400 line-clamp-2">
                          {'scientificNotes' in item.config && item.config.scientificNotes
                            ? item.config.scientificNotes
                            : `Saved interactive 3D ${item.type} model ready for editing.`}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-800/80 pt-3.5">
                    <button
                      type="button"
                      onClick={() => navigateTo('studio', { targetId: item.id })}
                      className="inline-flex items-center gap-1.5 rounded-md bg-cyan-400/15 border border-cyan-500/40 px-3 py-1.5 text-xs font-semibold text-cyan-200 hover:bg-cyan-400/25 cursor-pointer"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      Open in 3D
                    </button>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        title="Publish to Community Gallery"
                        disabled={publishingId === item.id}
                        onClick={() => void handlePublish(item)}
                        className="rounded p-1.5 text-slate-400 hover:bg-slate-800 hover:text-emerald-300 cursor-pointer disabled:opacity-50"
                      >
                        <Share2 className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        title="Rename"
                        onClick={() => {
                          setRenamingId(item.id);
                          setRenameDraft(item.name);
                        }}
                        className="rounded p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        title="Duplicate"
                        onClick={() => duplicateCreation(item.id)}
                        className="rounded p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer"
                      >
                        <Copy className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        title="Delete"
                        onClick={() => deleteCreation(item.id)}
                        className="rounded p-1.5 text-slate-400 hover:bg-rose-950/60 hover:text-rose-300 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ))}

      {/* COMMUNITY GALLERY VIEW */}
      {view === 'community' && (
        <div className="mt-6">
          {commError && (
            <div className="rounded-lg border border-rose-500/40 bg-rose-950/30 p-4 text-xs text-rose-200">
              {commError}
            </div>
          )}

          {commLoading ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3].map((n) => (
                <div key={n} className="h-44 animate-pulse rounded-xl border border-slate-800 bg-[#090f1e]" />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {community.map((item) => {
                const swatch = getSwatchColor(item.type, item.config);
                return (
                  <div
                    key={item.id}
                    className="flex flex-col justify-between rounded-xl border border-slate-800 bg-[#090f1e] p-5"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 font-mono text-[11px]">
                        <span className="capitalize text-cyan-400">
                          {item.type === 'solarSystem' ? 'Solar System' : item.type}
                        </span>
                        <span className="text-slate-400">by {item.authorCallsign}</span>
                      </div>

                      <div className="mt-3 flex items-center gap-3.5">
                        <div
                          className="h-12 w-12 shrink-0 rounded-full border border-white/15"
                          style={{
                            background: `radial-gradient(circle at 32% 32%, #ffffffaa, ${swatch} 55%, #050811 100%)`,
                          }}
                        />
                        <div className="min-w-0">
                          <h2 className="font-display text-lg font-semibold text-white truncate">
                            {item.name}
                          </h2>
                          <p className="mt-0.5 text-xs text-slate-400 line-clamp-2">{item.description}</p>
                        </div>
                      </div>
                    </div>

                    <div className="mt-5 flex items-center justify-between border-t border-slate-800/80 pt-3.5">
                      <button
                        type="button"
                        onClick={() => void handleToggleLike(item.id)}
                        className={`inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-medium cursor-pointer transition-colors ${
                          item.liked
                            ? 'border-rose-500/50 bg-rose-950/35 text-rose-200'
                            : 'border-slate-700 bg-slate-900 text-slate-300 hover:text-white'
                        }`}
                      >
                        <Heart className={`h-3.5 w-3.5 ${item.liked ? 'fill-current' : ''}`} />
                        {item.likes}
                      </button>

                      <button
                        type="button"
                        onClick={() => handleCloneCommunity(item)}
                        className="inline-flex items-center gap-1.5 rounded-md bg-cyan-400/15 border border-cyan-500/40 px-3 py-1.5 text-xs font-semibold text-cyan-200 hover:bg-cyan-400/25 cursor-pointer"
                      >
                        <Download className="h-3.5 w-3.5" />
                        Clone to Studio
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
