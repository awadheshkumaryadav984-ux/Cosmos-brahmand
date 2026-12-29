import React, { useState } from 'react';
import { Menu, X } from 'lucide-react';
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

const MOBILE_EXTRA_NAV: { id: NavDestination; label: string }[] = [
  { id: 'journey', label: 'Journey Mode' },
  { id: 'deep-space', label: 'Deep Space' },
  { id: 'surface', label: 'Surface Explorer' },
  { id: 'missions', label: 'Space Missions' },
  { id: 'mission-designer', label: 'Mission Designer' },
  { id: 'discovery', label: 'Discovery Center' },
  { id: 'my-universe', label: 'My Universe' },
  { id: 'profile', label: 'Astronaut Profile' },
];

export const TopNavBar: React.FC = () => {
  const { activeDestination, navigateTo, setCosmoDrawerOpen } = useCosmoverse();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleNav = (id: NavDestination) => {
    setMobileMenuOpen(false);
    navigateTo(id);
  };

  return (
    <header className="sticky top-0 z-40 h-14 border-b border-slate-800/80 bg-[#050811]/95">
      <div className="mx-auto flex h-full max-w-[1440px] items-center justify-between gap-2 sm:gap-5 md:gap-8 px-3 sm:px-6">
        {/* Zone 1: Single-line brand wordmark */}
        <button
          type="button"
          onClick={() => handleNav('bridge')}
          className="font-display text-base sm:text-lg font-bold tracking-[0.14em] sm:tracking-[0.18em] text-slate-100 hover:text-cyan-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 rounded px-1"
        >
          COSMOVERSE
        </button>

        {/* Zone 2: 5 concise single-line text links */}
        <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-7 text-sm font-medium">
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
        </nav>

        {/* Zone 3: Install App (when installable) + Ask COSMO + mobile menu button */}
        <div className="flex items-center gap-2 shrink-0">
          <div className="hidden sm:block">
            <PWAInstallButton compact />
          </div>
          <button
            type="button"
            onClick={() => setCosmoDrawerOpen(true)}
            className="min-h-[38px] px-3 sm:px-4 py-2 text-xs font-semibold tracking-wide text-slate-950 bg-cyan-400 hover:bg-cyan-300 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
          >
            Ask COSMO
          </button>
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="md:hidden inline-flex items-center justify-center w-11 h-11 rounded-md border border-slate-800 text-slate-200 hover:bg-slate-900 cursor-pointer"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile full-destination drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden border-b border-slate-800 bg-[#080d1a] px-4 py-4">
          <div className="grid grid-cols-2 gap-2">
            {[...PRIMARY_NAV, ...MOBILE_EXTRA_NAV].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                className={`min-h-[44px] px-3 py-2 text-left text-sm font-medium rounded-md border transition-colors ${
                  activeDestination === item.id
                    ? 'border-cyan-500/50 bg-cyan-950/40 text-cyan-200'
                    : 'border-slate-800/80 bg-slate-900/50 text-slate-300 hover:text-white'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
          <div className="mt-3">
            <PWAInstallButton />
          </div>
        </div>
      )}
    </header>
  );
};
