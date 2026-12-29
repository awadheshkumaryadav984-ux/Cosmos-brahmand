import React, { useEffect, useState } from 'react';
import { Radio, RefreshCw, AlertTriangle, ShieldCheck, MessageSquare, Compass } from 'lucide-react';
import { apiFetch } from '../utils/api';
import { useCosmoverse } from '../context/CosmoverseContext';

interface IssTelemetry {
  name: string;
  latitude: number;
  longitude: number;
  altitudeKm: number;
  velocityKmh: number;
  visibility: string;
  footprintKm: number;
  timestamp: string;
  source: string;
  cacheStatus?: string;
}

interface NeoObject {
  id: string;
  name: string;
  hazardous: boolean;
  diameterMinM: number;
  diameterMaxM: number;
  closeApproachTime: string;
  missDistanceKm: number;
  missDistanceLunar: number;
  velocityKmh: number;
}

interface NeoResponse {
  date: string;
  count: number;
  objects: NeoObject[];
  source: string;
  cacheStatus?: string;
}

export const LiveSpaceTelemetry: React.FC = () => {
  const { askCosmoAbout } = useCosmoverse();

  const [iss, setIss] = useState<IssTelemetry | null>(null);
  const [issLoading, setIssLoading] = useState(false);
  const [issError, setIssError] = useState<string | null>(null);
  const [autoRefresh, setAutoRefresh] = useState(true);

  const [neo, setNeo] = useState<NeoResponse | null>(null);
  const [neoLoading, setNeoLoading] = useState(false);
  const [neoError, setNeoError] = useState<string | null>(null);

  const fetchIss = async () => {
    setIssLoading(true);
    setIssError(null);
    try {
      const data = await apiFetch<IssTelemetry>('/api/space/iss', { timeoutMs: 8000 });
      setIss(data);
    } catch (err) {
      setIssError(err instanceof Error ? err.message : 'Unable to reach ISS telemetry.');
    } finally {
      setIssLoading(false);
    }
  };

  const fetchNeo = async () => {
    setNeoLoading(true);
    setNeoError(null);
    try {
      const data = await apiFetch<NeoResponse>('/api/nasa/neo', { timeoutMs: 12000 });
      setNeo(data);
    } catch (err) {
      setNeoError(err instanceof Error ? err.message : 'Unable to load Near-Earth Objects.');
    } finally {
      setNeoLoading(false);
    }
  };

  useEffect(() => {
    void fetchIss();
    void fetchNeo();
  }, []);

  useEffect(() => {
    if (!autoRefresh) return;
    const timer = window.setInterval(() => {
      void fetchIss();
    }, 20000);
    return () => window.clearInterval(timer);
  }, [autoRefresh]);

  // Map lat/lon (-180..180, -90..90) to equirectangular percentage coords
  const issX = iss ? ((iss.longitude + 180) / 360) * 100 : 50;
  const issY = iss ? ((90 - iss.latitude) / 180) * 100 : 50;

  return (
    <div className="mt-6 space-y-6">
      {/* Live ISS Tracker */}
      <section className="rounded-xl border border-slate-800 bg-[#090f1e] p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-wider text-emerald-400">
              <Radio className="h-3.5 w-3.5 animate-pulse" />
              <span>Live Orbital Telemetry</span>
              {iss?.cacheStatus && (
                <span className="rounded border border-slate-700 bg-slate-900 px-1.5 py-0.5 text-[10px] text-slate-300">
                  Cache: {iss.cacheStatus}
                </span>
              )}
            </div>
            <h2 className="mt-1 font-display text-xl font-bold text-white">
              International Space Station (ISS)
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setAutoRefresh((v) => !v)}
              className={`rounded-md border px-3 py-1.5 text-xs font-medium cursor-pointer ${
                autoRefresh
                  ? 'border-emerald-500/40 bg-emerald-950/30 text-emerald-200'
                  : 'border-slate-700 bg-slate-900 text-slate-400'
              }`}
            >
              Auto-Track: {autoRefresh ? 'ON' : 'OFF'}
            </button>
            <button
              type="button"
              onClick={() => void fetchIss()}
              disabled={issLoading}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-slate-200 hover:border-cyan-400/50 cursor-pointer"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${issLoading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
          </div>
        </div>

        {issError && (
          <p className="mt-4 rounded-lg border border-amber-500/35 bg-amber-950/20 p-3 text-xs text-amber-200">
            {issError}
          </p>
        )}

        {iss && (
          <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-12">
            {/* Ground track radar grid */}
            <div className="relative h-56 overflow-hidden rounded-lg border border-slate-800 bg-[#050914] lg:col-span-7">
              <svg
                className="h-full w-full opacity-35"
                viewBox="0 0 360 180"
                preserveAspectRatio="none"
                aria-hidden="true"
              >
                {[30, 60, 90, 120, 150].map((y) => (
                  <line
                    key={`h-${y}`}
                    x1="0"
                    y1={y}
                    x2="360"
                    y2={y}
                    stroke={y === 90 ? '#22d3ee' : '#1e293b'}
                    strokeWidth={y === 90 ? '0.9' : '0.6'}
                    strokeDasharray={y === 90 ? '4 3' : undefined}
                  />
                ))}
                {[60, 120, 180, 240, 300].map((x) => (
                  <line
                    key={`v-${x}`}
                    x1={x}
                    y1="0"
                    x2={x}
                    y2="180"
                    stroke={x === 180 ? '#22d3ee' : '#1e293b'}
                    strokeWidth={x === 180 ? '0.8' : '0.6'}
                    strokeDasharray={x === 180 ? '4 3' : undefined}
                  />
                ))}
              </svg>

              {/* Horizon footprint halo & live marker */}
              <div
                className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2"
                style={{ left: `${issX}%`, top: `${issY}%` }}
              >
                <div className="h-14 w-14 rounded-full border border-cyan-400/50 bg-cyan-400/10" />
                <div className="absolute left-1/2 top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-emerald-400 shadow-[0_0_12px_rgba(52,211,153,0.9)]" />
              </div>

              <div className="absolute bottom-2 left-3 right-3 flex items-center justify-between font-mono text-[10px] text-slate-400">
                <span>Equirectangular Ground Track (90°N → 90°S)</span>
                <span>Updated {new Date(iss.timestamp).toLocaleTimeString()}</span>
              </div>
            </div>

            {/* Metrics */}
            <div className="grid grid-cols-2 gap-3 lg:col-span-5">
              <div className="rounded-lg border border-slate-800 bg-[#060b16] p-3.5">
                <div className="text-[11px] text-slate-400">Latitude / Longitude</div>
                <div className="mt-1 font-mono text-sm font-semibold text-white tabular-nums">
                  {iss.latitude.toFixed(2)}° , {iss.longitude.toFixed(2)}°
                </div>
              </div>
              <div className="rounded-lg border border-slate-800 bg-[#060b16] p-3.5">
                <div className="text-[11px] text-slate-400">Orbital Altitude</div>
                <div className="mt-1 font-mono text-base font-semibold text-cyan-300 tabular-nums">
                  {iss.altitudeKm} km
                </div>
              </div>
              <div className="rounded-lg border border-slate-800 bg-[#060b16] p-3.5">
                <div className="text-[11px] text-slate-400">Velocity</div>
                <div className="mt-1 font-mono text-base font-semibold text-white tabular-nums">
                  {iss.velocityKmh.toLocaleString()} km/h
                </div>
              </div>
              <div className="rounded-lg border border-slate-800 bg-[#060b16] p-3.5">
                <div className="text-[11px] text-slate-400">Solar Visibility</div>
                <div className="mt-1 font-mono text-sm font-semibold capitalize text-amber-300">
                  {iss.visibility}
                </div>
              </div>
              <div className="col-span-2 flex items-center justify-between gap-3 rounded-lg border border-slate-800 bg-[#060b16] p-3 text-xs">
                <span className="inline-flex items-center gap-1.5 text-slate-400">
                  <Compass className="h-3.5 w-3.5 text-cyan-400" />
                  Horizon footprint: <strong className="font-mono text-slate-200">{iss.footprintKm.toLocaleString()} km</strong>
                </span>
                <button
                  type="button"
                  onClick={() =>
                    askCosmoAbout(
                      `The ISS is currently at altitude ${iss.altitudeKm} km moving at ${iss.velocityKmh} km/h. Explain how orbital mechanics keeps it aloft and how Roscosmos, NASA, ESA, JAXA, and CSA collaborate aboard it.`,
                      { section: 'Live ISS Telemetry', selectedObject: 'ISS' }
                    )
                  }
                  className="inline-flex items-center gap-1 text-cyan-400 hover:text-cyan-300 cursor-pointer"
                >
                  <MessageSquare className="h-3.5 w-3.5" />
                  Ask
                </button>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Near-Earth Asteroids Tracker */}
      <section className="rounded-xl border border-slate-800 bg-[#090f1e] p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-wider text-amber-400">
              <span>Planetary Defense · NASA NeoWs</span>
              {neo?.cacheStatus && (
                <span className="rounded border border-slate-700 bg-slate-900 px-1.5 py-0.5 text-[10px] text-slate-300">
                  Cache: {neo.cacheStatus}
                </span>
              )}
            </div>
            <h2 className="mt-1 font-display text-xl font-bold text-white">
              Near-Earth Objects Passing Today
            </h2>
          </div>

          <button
            type="button"
            onClick={() => void fetchNeo()}
            disabled={neoLoading}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-slate-200 hover:border-cyan-400/50 cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${neoLoading ? 'animate-spin' : ''}`} />
            Refresh NEO Feed
          </button>
        </div>

        {neoError && (
          <p className="mt-4 rounded-lg border border-amber-500/35 bg-amber-950/20 p-3 text-xs text-amber-200">
            {neoError}
          </p>
        )}

        {neoLoading && !neo && (
          <div className="mt-4 rounded-lg border border-slate-800 bg-[#060b16] p-8 text-center font-mono text-xs text-cyan-300">
            Querying NASA Near-Earth Object Web Service...
          </div>
        )}

        {neo && neo.objects.length > 0 && (
          <div className="mt-4 overflow-x-auto rounded-lg border border-slate-800 bg-[#060b16]">
            <table className="w-full min-w-[700px] text-left text-xs">
              <thead className="border-b border-slate-800 font-mono text-[11px] text-slate-400">
                <tr>
                  <th className="px-4 py-2.5">Object Name</th>
                  <th className="px-4 py-2.5">Classification</th>
                  <th className="px-4 py-2.5">Est. Diameter (m)</th>
                  <th className="px-4 py-2.5">Miss Distance</th>
                  <th className="px-4 py-2.5">Rel. Velocity</th>
                  <th className="px-4 py-2.5 text-right">Brief</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {neo.objects.map((obj) => (
                  <tr key={obj.id} className="hover:bg-slate-900/60">
                    <td className="px-4 py-2.5 font-semibold text-white">{obj.name}</td>
                    <td className="px-4 py-2.5">
                      {obj.hazardous ? (
                        <span className="inline-flex items-center gap-1 rounded border border-amber-500/40 bg-amber-950/35 px-2 py-0.5 font-mono text-[10px] text-amber-300">
                          <AlertTriangle className="h-3 w-3" />
                          PHA Watch
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded border border-emerald-500/30 bg-emerald-950/25 px-2 py-0.5 font-mono text-[10px] text-emerald-300">
                          <ShieldCheck className="h-3 w-3" />
                          Safe Flyby
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-2.5 font-mono text-slate-300">
                      {obj.diameterMinM}–{obj.diameterMaxM} m
                    </td>
                    <td className="px-4 py-2.5 font-mono text-cyan-300">
                      {obj.missDistanceLunar} LD ({(obj.missDistanceKm / 1_000_000).toFixed(2)}M km)
                    </td>
                    <td className="px-4 py-2.5 font-mono text-slate-300">
                      {obj.velocityKmh.toLocaleString()} km/h
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      <button
                        type="button"
                        onClick={() =>
                          askCosmoAbout(
                            `Explain Near-Earth Asteroid ${obj.name} (~${obj.diameterMinM}-${obj.diameterMaxM}m wide, passing ${obj.missDistanceLunar} lunar distances away) and how missions like NASA DART and ESA Hera support planetary defense.`,
                            { section: 'Planetary Defense (NEO)', selectedObject: obj.name }
                          )
                        }
                        className="text-xs text-cyan-400 hover:text-cyan-300 cursor-pointer"
                      >
                        Ask COSMO
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};
