import React, { useState } from 'react';
import { Pencil, Copy, Trash2, ExternalLink, Plus, Check, X } from 'lucide-react';
import { useCosmoverse } from '../context/CosmoverseContext';
import { CreationType, CustomPlanetConfig, CustomStarConfig, CustomGalaxyConfig } from '../types/cosmoverse';

const FILTER_TABS: { id: 'all' | CreationType; label: string }[] = [
  { id: 'all', label: 'All Creations' },
  { id: 'star', label: 'Stars' },
  { id: 'planet', label: 'Planets' },
  { id: 'galaxy', label: 'Galaxies' },
  { id: 'solarSystem', label: 'Solar Systems' },
  { id: 'universe', label: 'Universes' },
];

export const MyUniverseLibrary: React.FC = () => {
  const { profile, navigateTo, deleteCreation, duplicateCreation, renameCreation } = useCosmoverse();
  const [filter, setFilter] = useState<'all' | CreationType>('all');
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState('');

  const items =
    filter === 'all' ? profile.creations : profile.creations.filter((c) => c.type === filter);

  const getSwatchColor = (c: (typeof profile.creations)[number]) => {
    if (c.type === 'star') return (c.config as CustomStarConfig).color;
    if (c.type === 'planet') return (c.config as CustomPlanetConfig).baseColor;
    if (c.type === 'galaxy') return (c.config as CustomGalaxyConfig).outerColor;
    return '#38bdf8';
  };

  return (
    <div className="mx-auto max-w-[1280px] px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-800 pb-5">
        <div>
          <p className="font-mono text-xs uppercase tracking-wider text-amber-400">
            Personal Fictional Archive
          </p>
          <h1 className="mt-1 font-display text-3xl font-bold text-white">My Universe</h1>
          <p className="mt-1 text-sm text-slate-400">
            All user-created stars, planets, galaxies, and solar systems are clearly archived as fictional 3D simulations.
          </p>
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

      {/* Category Filter Tabs */}
      <div className="mt-5 flex flex-wrap gap-1.5">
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

      {/* Creations Grid */}
      {items.length === 0 ? (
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
            const swatch = getSwatchColor(item);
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

                  {/* Stylized procedural cosmic preview header */}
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
                    Open in 3D Studio
                  </button>

                  <div className="flex items-center gap-1">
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
      )}
    </div>
  );
};
