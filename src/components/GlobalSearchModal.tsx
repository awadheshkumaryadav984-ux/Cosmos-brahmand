import React, { useEffect, useMemo, useState } from 'react';
import { Search, X, ArrowRight, Sparkles } from 'lucide-react';
import { useCosmoverse } from '../context/CosmoverseContext';
import { SOLAR_SYSTEM_BODIES } from '../data/solarSystemData';
import { DEEP_SPACE_OBJECTS, GALAXIES_DATA } from '../data/galaxiesAndDeepSpaceData';
import { ACADEMY_MODULES, ASTRONOMY_GLOSSARY } from '../data/academyAndMissionsData';
import { SPACE_AGENCIES } from '../data/spaceAgenciesData';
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
  const { searchOpen, setSearchOpen, navigateTo, askCosmoAbout, profile } = useCosmoverse();
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);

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
    for (const a of SPACE_AGENCIES) {
      items.push({
        id: `agency-${a.id}`,
        title: `${a.acronym} — ${a.name}`,
        category: `Space Agency · ${a.country}`,
        subtitle: a.tagline,
        destination: 'discovery',
      });
      for (const disc of a.majorDiscoveries) {
        items.push({
          id: `disc-${a.id}-${disc.year}-${disc.title}`,
          title: `${disc.title} (${a.acronym})`,
          category: `Mission Discovery · ${disc.year}`,
          subtitle: disc.summary,
          destination: 'discovery',
        });
      }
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

  useEffect(() => {
    setActiveIndex(0);
  }, [query, searchOpen]);

  if (!searchOpen) return null;

  const hasAskOption = query.trim().length >= 2;
  const totalOptions = filtered.length + (hasAskOption ? 1 : 0);

  const selectItem = (idx: number) => {
    if (idx < filtered.length) {
      const item = filtered[idx];
      setSearchOpen(false);
      setQuery('');
      navigateTo(item.destination, { targetId: item.targetId });
    } else if (hasAskOption) {
      const q = query.trim();
      setSearchOpen(false);
      setQuery('');
      askCosmoAbout(q, { section: 'Global Search' });
    }
  };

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
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown') {
                e.preventDefault();
                setActiveIndex((prev) => (totalOptions > 0 ? (prev + 1) % totalOptions : 0));
              } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                setActiveIndex((prev) => (totalOptions > 0 ? (prev - 1 + totalOptions) % totalOptions : 0));
              } else if (e.key === 'Enter' && totalOptions > 0) {
                e.preventDefault();
                selectItem(activeIndex);
              }
            }}
            placeholder="Search planets, agencies, Chandrayaan-3, galaxies, black holes, lessons..."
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
          {filtered.length === 0 && !hasAskOption ? (
            <div className="px-6 py-10 text-center text-sm text-slate-400">
              No cosmic objects matched &ldquo;{query}&rdquo;. Try Mars, ISRO, Andromeda, Black Holes, or Redshift.
            </div>
          ) : (
            <>
              {filtered.map((item, idx) => (
                <button
                  key={item.id}
                  type="button"
                  onMouseEnter={() => setActiveIndex(idx)}
                  onClick={() => selectItem(idx)}
                  className={`flex w-full items-center justify-between gap-4 px-5 py-3 text-left transition-colors cursor-pointer ${
                    activeIndex === idx ? 'bg-cyan-500/12' : 'hover:bg-slate-900/90'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-[11px] font-mono text-cyan-400">
                      <span>{item.category}</span>
                    </div>
                    <p className="mt-0.5 font-medium text-slate-100 truncate">{item.title}</p>
                    <p className="mt-0.5 text-xs text-slate-400 line-clamp-1">{item.subtitle}</p>
                  </div>
                  <ArrowRight className="h-4 w-4 text-slate-500 shrink-0" />
                </button>
              ))}
              {hasAskOption && (
                <button
                  type="button"
                  onMouseEnter={() => setActiveIndex(filtered.length)}
                  onClick={() => selectItem(filtered.length)}
                  className={`flex w-full items-center justify-between gap-4 px-5 py-3.5 text-left transition-colors cursor-pointer ${
                    activeIndex === filtered.length ? 'bg-cyan-500/15' : 'bg-[#070d1c] hover:bg-slate-900'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Sparkles className="h-4 w-4 text-cyan-400 shrink-0" />
                    <span className="truncate text-sm font-medium text-cyan-200">
                      Ask COSMO AI: &ldquo;{query.trim()}&rdquo;
                    </span>
                  </div>
                  <ArrowRight className="h-4 w-4 text-cyan-400 shrink-0" />
                </button>
              )}
            </>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-slate-800/80 bg-[#060b16] px-4 py-2 font-mono text-[10px] text-slate-500">
          <span>↑↓ Navigate · Enter Select · Esc Close</span>
          <span>{catalog.length} indexed records</span>
        </div>
      </div>
    </div>
  );
};
