/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { Component, Suspense, lazy, useEffect } from 'react';
import { CheckCircle2, RotateCcw, X } from 'lucide-react';
import { CosmoverseProvider, useCosmoverse } from './context/CosmoverseContext';
import { TopNavBar } from './components/TopNavBar';
import { WarpTransitOverlay } from './components/WarpTransitOverlay';
import { GlobalSearchModal } from './components/GlobalSearchModal';
import { AuthSyncModal } from './components/AuthSyncModal';
import { SpaceshipBridge } from './components/SpaceshipBridge';
import { CosmoAssistant } from './components/CosmoAssistant';
import { OfflineIndicator } from './components/PWAInstallButton';

// Code-split heavy 3D & data decks so initial load stays fast and responsive
const JourneyMode = lazy(() =>
  import('./components/JourneyMode').then((m) => ({ default: m.JourneyMode }))
);
const SolarSystemExplorer = lazy(() =>
  import('./components/SolarSystemExplorer').then((m) => ({ default: m.SolarSystemExplorer }))
);
const GalaxyExplorer = lazy(() =>
  import('./components/GalaxyExplorer').then((m) => ({ default: m.GalaxyExplorer }))
);
const DeepSpaceExplorer = lazy(() =>
  import('./components/DeepSpaceExplorer').then((m) => ({ default: m.DeepSpaceExplorer }))
);
const CosmicCreationStudio = lazy(() =>
  import('./components/CosmicCreationStudio').then((m) => ({ default: m.CosmicCreationStudio }))
);
const SurfaceExplorer = lazy(() =>
  import('./components/SurfaceExplorer').then((m) => ({ default: m.SurfaceExplorer }))
);
const SpaceAcademy = lazy(() =>
  import('./components/SpaceAcademy').then((m) => ({ default: m.SpaceAcademy }))
);
const SpaceMissions = lazy(() =>
  import('./components/SpaceMissions').then((m) => ({ default: m.SpaceMissions }))
);
const MissionDesigner = lazy(() =>
  import('./components/MissionDesigner').then((m) => ({ default: m.MissionDesigner }))
);
const SpaceDiscoveryCenter = lazy(() =>
  import('./components/SpaceDiscoveryCenter').then((m) => ({ default: m.SpaceDiscoveryCenter }))
);
const MyUniverseLibrary = lazy(() =>
  import('./components/MyUniverseLibrary').then((m) => ({ default: m.MyUniverseLibrary }))
);
const AstronautProfile = lazy(() =>
  import('./components/AstronautProfile').then((m) => ({ default: m.AstronautProfile }))
);

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

class ModuleErrorBoundary extends Component<
  { children: React.ReactNode; onReset?: () => void },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode; onReset?: () => void }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'An unexpected rendering issue occurred in this deck.',
    };
  }

  handleRecover = () => {
    this.setState({ hasError: false, message: '' });
    this.props.onReset?.();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-[calc(100dvh-3.5rem)] items-center justify-center bg-[#050811] px-6 py-12">
          <div className="w-full max-w-md rounded-xl border border-slate-800 bg-[#0b1222] p-6 text-center shadow-2xl">
            <p className="font-mono text-xs tracking-[0.2em] text-amber-400 uppercase">
              Deck Recovery Mode
            </p>
            <h2 className="mt-2 font-display text-2xl font-bold text-white">
              Simulation Interrupted
            </h2>
            <p className="mt-2 text-sm text-slate-400">{this.state.message}</p>
            <button
              type="button"
              onClick={this.handleRecover}
              className="mt-5 inline-flex items-center gap-2 rounded-lg bg-cyan-500 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-cyan-400 transition-colors cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" />
              Return to Command Bridge
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

const DeckFallback: React.FC = () => (
  <div className="flex min-h-[calc(100dvh-3.5rem)] flex-col items-center justify-center bg-[#050811] px-4 text-center">
    <div className="h-9 w-9 animate-spin rounded-full border-2 border-slate-800 border-t-cyan-400" />
    <p className="mt-4 font-display text-sm tracking-[0.16em] text-slate-300 uppercase">
      Initializing Simulation Deck
    </p>
  </div>
);

const CosmoverseShell: React.FC = () => {
  const { activeDestination, navigateTo, recentNotification, clearNotification } = useCosmoverse();

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [activeDestination]);

  const renderActiveDeck = () => {
    switch (activeDestination) {
      case 'bridge':
        return <SpaceshipBridge />;
      case 'journey':
        return <JourneyMode />;
      case 'solar-system':
        return <SolarSystemExplorer />;
      case 'galaxies':
        return <GalaxyExplorer />;
      case 'deep-space':
        return <DeepSpaceExplorer />;
      case 'studio':
        return <CosmicCreationStudio />;
      case 'surface':
        return <SurfaceExplorer />;
      case 'academy':
        return <SpaceAcademy />;
      case 'missions':
        return <SpaceMissions />;
      case 'mission-designer':
        return <MissionDesigner />;
      case 'cosmo':
        return <CosmoAssistant mode="page" />;
      case 'discovery':
        return <SpaceDiscoveryCenter />;
      case 'my-universe':
        return <MyUniverseLibrary />;
      case 'profile':
        return <AstronautProfile />;
      default:
        return <SpaceshipBridge />;
    }
  };

  const isImmersiveJourney = activeDestination === 'journey';

  return (
    <div className="min-h-[100dvh] overflow-x-clip bg-[#050811] text-slate-100 selection:bg-cyan-500/30 selection:text-cyan-100">
      {!isImmersiveJourney && <TopNavBar />}

      <main className="relative">
        <ModuleErrorBoundary
          key={activeDestination}
          onReset={() => navigateTo('bridge', { skipTransit: true })}
        >
          <Suspense fallback={<DeckFallback />}>{renderActiveDeck()}</Suspense>
        </ModuleErrorBoundary>
      </main>

      <WarpTransitOverlay />
      <GlobalSearchModal />
      <AuthSyncModal />
      <OfflineIndicator />
      {activeDestination !== 'cosmo' && <CosmoAssistant mode="drawer" />}

      {recentNotification && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 flex max-w-sm items-center gap-3 rounded-lg border border-cyan-500/40 bg-[#081020]/96 px-4 py-3 text-sm text-slate-100 shadow-2xl"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0 text-cyan-400" />
          <span className="leading-snug">{recentNotification}</span>
          <button
            type="button"
            onClick={clearNotification}
            aria-label="Dismiss notification"
            className="ml-1 rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </div>
  );
};

export default function App() {
  return (
    <CosmoverseProvider>
      <CosmoverseShell />
    </CosmoverseProvider>
  );
}
