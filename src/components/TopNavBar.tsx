import React, { useEffect, useRef, useState } from 'react';
import {
  Menu,
  X,
  Search,
  ChevronDown,
  Cloud,
  User,
  Compass,
  Telescope,
  Footprints,
  Flag,
  Rocket,
  Globe,
  FolderKanban,
  Sparkles,
} from 'lucide-react';
import { useCosmoverse } from '../context/CosmoverseContext';
import { NavDestination } from '../types/cosmoverse';
import { PWAInstallButton } from './PWAInstallButton';

const PRIMARY_NAV: { id: NavDestination; label: string }[] = [
  { id: 'bridge', label: 'Bridge' },
  { id: 'solar-system', label: 'Solar System' },
  { id: 'galaxies', label: 'Galaxies' },
  { id: 'studio', label: 'Studio' },
  { id: 'academy', label: 'Academy' },
];

const EXTRA_NAV: { id: NavDestination; label: string; desc: string; icon: React.FC<{ className?: string }> }[] = [
  { id: 'discovery', label: 'Discovery Center', desc: 'Agencies, ISS, NEOs & NASA', icon: Globe },
  { id: 'deep-space', label: 'Deep Space', desc: 'Black holes, pulsars & nebulae', icon: Telescope },
  { id: 'journey', label: 'Journey Mode', desc: 'Seamless cosmic zoom flight', icon: Compass },
  { id: 'surface', label: 'Surface Explorer', desc: 'Walk Moon, Mars & Titan', icon: Footprints },
  { id: 'missions', label: 'Space Missions', desc: 'Objectives & daily challenge', icon: Flag },
  { id: 'mission-designer', label: 'Mission Designer', desc: 'Engineer & AI-review probes', icon: Rocket },
  { id: 'my-universe', label: 'My Universe', desc: 'Saved & community worlds', icon: FolderKanban },
  { id: 'cosmo', label: 'COSMO AI Deck', desc: 'Full-screen science officer', icon: Sparkles },
  { id: 'profile', label: 'Astronaut Profile', desc: 'Rank, badges & field journal', icon: User },
];

export const TopNavBar: React.FC = () => {
  const {
    activeDestination,
    navigateTo,
    setCosmoDrawerOpen,
    setSearchOpen,
    setAuthModalOpen,
    cloudUser,
    syncStatus,
    aiConfigured,
  } = useCosmoverse();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [decksOpen, setDecksOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement | null>(null);

  const isExtraActive = EXTRA_NAV.some((item) => item.id === activeDestination);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDecksOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDecksOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      window.removeEventListener('keydown', onKey);
    };
  }, []);

  const handleNav = (id: NavDestination) => {
    setMobileMenuOpen(false);
    setDecksOpen(false);
    navigateTo(id);
  };

  return (
    <header className="sticky top-0 z-40 h-14 border-b border-slate-800/80 bg-[#050811]/95 backdrop-blur-md">
      <div className="mx-auto flex h-full max-w-[1440px] items-center justify-between gap-2 px-3 sm:gap-4 sm:px-6">
        {/* Zone 1: Brand wordmark */}
        <button
          type="button"
          onClick={() => handleNav('bridge')}
          className="font-display text-base font-bold tracking-[0.14em] text-slate-100 hover:text-cyan-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 rounded px-1 sm:text-lg sm:tracking-[0.18em]"
        >
          COSMOVERSE
        </button>

        {/* Zone 2: Primary links + All Decks dropdown */}
        <nav aria-label="Primary navigation" className="hidden lg:flex items-center gap-6 text-sm font-medium">
          {PRIMARY_NAV.map((item) => {
            const active = activeDestination === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                className={`relative py-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 rounded ${
                  active ? 'text-cyan-300' : 'text-slate-300 hover:text-white'
                }`}
              >
                {item.label}
                {active && (
                  <span className="absolute inset-x-0 -bottom-[13px] h-[2px] bg-cyan-400" aria-hidden="true" />
                )}
              </button>
            );
          })}

          <div ref={dropdownRef} className="relative">
            <button
              type="button"
              onClick={() => setDecksOpen((v) => !v)}
              aria-expanded={decksOpen}
              className={`relative inline-flex items-center gap-1 py-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${
                isExtraActive || decksOpen ? 'text-cyan-300' : 'text-slate-300 hover:text-white'
              }`}
            >
              More Decks
              <ChevronDown className={`h-3.5 w-3.5 transition-transform ${decksOpen ? 'rotate-180' : ''}`} />
              {isExtraActive && (
                <span className="absolute inset-x-0 -bottom-[13px] h-[2px] bg-cyan-400" aria-hidden="true" />
              )}
            </button>

            {decksOpen && (
              <div className="absolute left-1/2 top-[calc(100%+12px)] w-[540px] -translate-x-1/2 rounded-xl border border-slate-700/90 bg-[#080f1f]/98 p-2.5 shadow-2xl backdrop-blur-xl">
                <div className="grid grid-cols-2 gap-1.5">
                  {EXTRA_NAV.map((item) => {
                    const Icon = item.icon;
                    const active = activeDestination === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleNav(item.id)}
                        className={`flex items-start gap-2.5 rounded-lg p-2.5 text-left transition-colors cursor-pointer ${
                          active
                            ? 'bg-cyan-500/15 text-cyan-200 border border-cyan-500/40'
                            : 'border border-transparent hover:bg-slate-800/70 text-slate-200'
                        }`}
                      >
                        <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${active ? 'text-cyan-300' : 'text-cyan-400/80'}`} />
                        <div className="min-w-0">
                          <div className="text-xs font-semibold">{item.label}</div>
                          <div className="text-[11px] text-slate-400 line-clamp-1">{item.desc}</div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </nav>

        {/* Zone 3: Search + Sync + Install + Ask COSMO + mobile toggle */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            title="Search cosmos (Ctrl+K)"
            aria-label="Search cosmos"
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-md border border-slate-800 bg-[#091022] px-2.5 py-1.5 text-xs text-slate-300 hover:border-cyan-400/50 hover:text-white transition-colors cursor-pointer"
          >
            <Search className="h-3.5 w-3.5 text-cyan-400" />
            <span className="hidden xl:inline font-mono text-[10px] text-slate-500">Ctrl K</span>
          </button>

          <button
            type="button"
            onClick={() => setAuthModalOpen(true)}
            title={cloudUser ? `Synced as ${cloudUser.callsign} (${syncStatus})` : 'Cloud Sync & Account'}
            aria-label="Cloud Sync and Account"
            className={`hidden sm:inline-flex min-h-[36px] items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs transition-colors cursor-pointer ${
              cloudUser
                ? 'border-emerald-500/40 bg-emerald-950/30 text-emerald-200 hover:border-emerald-400/60'
                : 'border-slate-800 bg-[#091022] text-slate-300 hover:border-cyan-400/50 hover:text-white'
            }`}
          >
            <Cloud className="h-3.5 w-3.5" />
            <span className="hidden xl:inline max-w-[90px] truncate">
              {cloudUser ? cloudUser.callsign : 'Sync'}
            </span>
          </button>

          <div className="hidden md:block">
            <PWAInstallButton compact />
          </div>

          <button
            type="button"
            onClick={() => setCosmoDrawerOpen(true)}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-md bg-cyan-400 px-3 py-1.5 text-xs font-semibold tracking-wide text-slate-950 hover:bg-cyan-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 sm:px-3.5"
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                aiConfigured === true
                  ? 'bg-emerald-700'
                  : aiConfigured === false
                    ? 'bg-amber-700'
                    : 'bg-slate-700'
              }`}
              aria-hidden="true"
            />
            Ask COSMO
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-md border border-slate-800 text-slate-200 hover:bg-slate-900 cursor-pointer"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile & Tablet full-destination drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-b border-slate-800 bg-[#080d1a] px-4 py-4 shadow-2xl max-h-[calc(100dvh-3.5rem)] overflow-y-auto">
          <div className="grid grid-cols-2 gap-2">
            {[...PRIMARY_NAV, ...EXTRA_NAV.map((e) => ({ id: e.id, label: e.label }))].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                className={`min-h-[42px] px-3 py-2 text-left text-xs sm:text-sm font-medium rounded-md border transition-colors cursor-pointer ${
                  activeDestination === item.id
                    ? 'border-cyan-500/50 bg-cyan-950/40 text-cyan-200'
                    : 'border-slate-800/80 bg-slate-900/50 text-slate-300 hover:text-white'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                setAuthModalOpen(true);
              }}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-md border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-medium text-slate-200 cursor-pointer"
            >
              <Cloud className="h-3.5 w-3.5 text-cyan-400" />
              {cloudUser ? `Synced: ${cloudUser.callsign}` : 'Cloud Sync & Account'}
            </button>
            <PWAInstallButton />
          </div>
        </div>
      )}
    </header>
  );
};
