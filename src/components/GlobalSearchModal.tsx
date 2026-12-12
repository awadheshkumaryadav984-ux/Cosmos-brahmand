import React, { useMemo, useState } from 'react';
import { Search, X, ArrowRight } from 'lucide-react';
import { useCosmoverse } from '../context/CosmoverseContext';
import { SOLAR_SYSTEM_BODIES } from '../data/solarSystemData';
import { DEEP_SPACE_OBJECTS, GALAXIES_DATA } from '../data/galaxiesAndDeepSpaceData';
import { ACADEMY_MODULES, ASTRONOMY_GLOSSARY } from '../data/academyAndMissionsData';
import { NavDestination } from '../types/cosmoverse';

interface SearchResultItem {
  id: string;
  title: string;
  category: string;
  subtitle: string;
  destination: NavDestination;
  targetId?: string;
}

export const GlobalSearchModal: React.FC = () => {
  const { searchOpen, setSearchOpen, navigateTo, profile } = useCosmoverse();
  const [query, setQuery] = useState('');

  const catalog = useMemo<SearchResultItem[]>(() => {
    const items: SearchResultItem[] = [];
    for (const p of SOLAR_SYSTEM_BODIES) {
      items.push({
        id: `planet-${p.id}`,
        title: p.name,
        category: `Solar System · ${p.type}`,
        subtitle: p.tagline,
        destination: 'solar-system',
        targetId: p.id,
      });
    }
    for (const g of GALAXIES_DATA) {
      items.push({
        id: `galaxy-${g.id}`,
        title: g.name,
        category: `Galaxy · ${g.classification}`,
        subtitle: `${g.catalogId} · ${g.distanceFromEarth}`,
        destination: 'galaxies',
        targetId: g.id,
      });
    }
    for (const d of DEEP_SPACE_OBJECTS) {
      items.push({
        id: `deep-${d.id}`,
        title: d.name,
        category: `Deep Space · ${d.category}`,
        subtitle: d.subtitle,
        destination: 'deep-space',
        targetId: d.id,
      });
    }
    for (const m of ACADEMY_MODULES) {
      items.push({
        id: `academy-${m.id}`,
        title: m.title,
        category: `Space Academy · ${m.difficulty}`,
        subtitle: m.introduction,
        destination: 'academy',
        targetId: m.id,
      });
    }
    for (const c of profile.creations) {
      items.push({
        id: `creation-${c.id}`,
        title: c.name,
        category: `My Universe · Fictional ${c.type}`,
        subtitle: `Saved custom ${c.type} simulation`,
        destination: 'my-universe',
        targetId: c.id,
      });
    }
    for (const g of ASTRONOMY_GLOSSARY) {
      items.push({
        id: `glossary-${g.term}`,
        title: g.term,
        category: `Glossary · ${g.category}`,
        subtitle: g.definition,
        destination: 'academy',
        targetId: 'glossary',
      });
    }
    return items;
  }, [profile.creations]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return catalog.slice(0, 10);
    return catalog
      .filter(
        (item) =>
          item.title.toLowerCase().includes(q) ||
          item.category.toLowerCase().includes(q) ||
          item.subtitle.toLowerCase().includes(q)
      )
      .slice(0, 14);
  }, [catalog, query]);

  if (!searchOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Search COSMOVERSE catalog"
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/75 px-4 pt-16 sm:pt-24"
      onClick={() => setSearchOpen(false)}
    >
      <div
        className="w-full max-w-2xl overflow-hidden rounded-xl border border-slate-700/80 bg-[#090f1e] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 border-b border-slate-800 px-4 py-3.5">
          <Search className="h-4 w-4 text-cyan-400 shrink-0" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search planets, galaxies, black holes, lessons, glossary, or your creations..."
            className="w-full bg-transparent text-sm text-white placeholder-slate-400 focus:outline-none"
          />
          <button
            type="button"
            onClick={() => setSearchOpen(false)}
            aria-label="Close search"
            className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[420px] overflow-y-auto divide-y divide-slate-800/70">
          {filtered.length === 0 ? (
            <div className="px-6 py-10 text-center text-sm text-slate-400">
              No cosmic objects matched "{query}". Try searching for Mars, Andromeda, Black Holes, or Redshift.
            </div>
          ) : (
            filtered.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setSearchOpen(false);
                  setQuery('');
                  navigateTo(item.destination, { targetId: item.targetId });
                }}
                className="flex w-full items-center justify-between gap-4 px-5 py-3.5 text-left hover:bg-slate-900/90 transition-colors cursor-pointer"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-xs text-cyan-400">
                    <span>{item.category}</span>
                  </div>
                  <p className="mt-0.5 font-medium text-slate-100 truncate">{item.title}</p>
                  <p className="mt-0.5 text-xs text-slate-400 line-clamp-1">{item.subtitle}</p>
                </div>
                <ArrowRight className="h-4 w-4 text-slate-500 shrink-0" />
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
