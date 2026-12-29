import React, { useEffect, useMemo, useState } from 'react';
import { Rocket, RotateCcw, CheckCircle2, MessageSquare, Sparkles, AlertTriangle } from 'lucide-react';
import { useCosmoverse } from '../context/CosmoverseContext';
import { apiFetch } from '../utils/api';

interface MissionAnalysis {
  readinessScore: number;
  verdict: string;
  realMissionAnalogue: string;
  deltaVTip: string;
  risks: string[];
  recommendations: string[];
}

interface MissionDestinationSpec {
  id: string;
  name: string;
  distanceKm: number;
  baseDeltaVKms: number;
  baseTravelDays: number;
  lightDelayLabel: string;
  scienceSummary: string;
}

const DESTINATIONS: MissionDestinationSpec[] = [
  {
    id: 'moon',
    name: 'The Moon (Lunar South Pole)',
    distanceKm: 384400,
    baseDeltaVKms: 4.1,
    baseTravelDays: 3.5,
    lightDelayLabel: '1.3 seconds (one-way)',
    scienceSummary: 'Prospect permanently shadowed polar craters for water-ice volatiles and test lunar habitat power.',
  },
  {
    id: 'mars',
    name: 'Mars (Jezero Basin)',
    distanceKm: 225000000,
    baseDeltaVKms: 6.2,
    baseTravelDays: 210,
    lightDelayLabel: '4 – 22 minutes (one-way)',
    scienceSummary: 'Analyze sedimentary lakebed clay minerals, atmospheric dust cycles, and subsurface ice reserves.',
  },
  {
    id: 'europa',
    name: 'Europa (Jupiter System)',
    distanceKm: 628300000,
    baseDeltaVKms: 11.4,
    baseTravelDays: 1850,
    lightDelayLabel: '35 – 52 minutes (one-way)',
    scienceSummary: 'Measure ice-shell thickness and sample salty plumes venting from Europa’s global subsurface ocean.',
  },
  {
    id: 'titan',
    name: 'Titan (Saturn System)',
    distanceKm: 1275000000,
    baseDeltaVKms: 13.8,
    baseTravelDays: 2650,
    lightDelayLabel: '71 – 88 minutes (one-way)',
    scienceSummary: 'Investigate dense nitrogen skies, methane lakes, and complex prebiotic carbon chemistry.',
  },
];

const PROPULSION_OPTIONS = [
  { id: 'chemical', name: 'Liquid Chemical (Methalox)', speedFactor: 1.0, massBonusKg: 2600, isp: '360 s', note: 'High thrust for rapid orbital insertion and landings.' },
  { id: 'ion', name: 'Solar-Electric Ion Drive', speedFactor: 0.85, massBonusKg: 3400, isp: '3,200 s', note: 'Ultra-efficient continuous gentle thrust for deep-space cruises.' },
  { id: 'nuclear', name: 'Nuclear Thermal Propulsion', speedFactor: 0.58, massBonusKg: 4200, isp: '900 s', note: 'Experimental high-efficiency reactor concept reducing transit duration.' },
];

const INSTRUMENTS = [
  { id: 'spectrometer', name: 'Infrared Spectrometer', massKg: 45, powerW: 65, scienceYield: 24 },
  { id: 'lidar', name: 'Topographic LiDAR Scanner', massKg: 38, powerW: 80, scienceYield: 22 },
  { id: 'magnetometer', name: 'Fluxgate Magnetometer', massKg: 14, powerW: 25, scienceYield: 18 },
  { id: 'biolab', name: 'Organic Chemistry / Bio-Lab', massKg: 72, powerW: 110, scienceYield: 30 },
  { id: 'camera', name: 'High-Resolution Narrow-Angle Camera', massKg: 28, powerW: 40, scienceYield: 20 },
];

const FLIGHT_PHASES = [
  'Launch & Low Earth Orbit Checkout',
  'Trans-Planetary Injection Burn (Hohmann Transfer)',
  'Deep-Space Cruise & Instrument Calibration',
  'Target Orbital Insertion & Gravity Capture',
  'Primary Scientific Operations Complete',
];

export const MissionDesigner: React.FC = () => {
  const { recordCustomMissionLaunch, askCosmoAbout, setCosmoContext } = useCosmoverse();

  const [missionName, setMissionName] = useState('Ares Horizon-1');
  const [destId, setDestId] = useState('mars');
  const [objective, setObjective] = useState('Robotic Surface Rover');
  const [propulsionId, setPropulsionId] = useState('nuclear');
  const [powerSource, setPowerSource] = useState<'solar' | 'rtg'>('rtg');
  const [selectedInstruments, setSelectedInstruments] = useState<string[]>(['spectrometer', 'lidar', 'camera']);

  const [launching, setLaunching] = useState(false);
  const [flightProgress, setFlightProgress] = useState(0);
  const [completed, setCompleted] = useState(false);
  const [analysis, setAnalysis] = useState<MissionAnalysis | null>(null);
  const [analysisLoading, setAnalysisLoading] = useState(false);
  const [analysisError, setAnalysisError] = useState<string | null>(null);

  const destination = DESTINATIONS.find((d) => d.id === destId) || DESTINATIONS[1];
  const propulsion = PROPULSION_OPTIONS.find((p) => p.id === propulsionId) || PROPULSION_OPTIONS[0];

  useEffect(() => {
    setCosmoContext({
      section: 'Mission Design Simulator',
      selectedObject: `${missionName} → ${destination.name}`,
      details: `${propulsion.name}, ${objective}`,
    });
  }, [missionName, destination.name, propulsion.name, objective, setCosmoContext]);

  const metrics = useMemo(() => {
    const payloadMass = INSTRUMENTS.filter((i) => selectedInstruments.includes(i.id)).reduce(
      (sum, i) => sum + i.massKg,
      0
    );
    const powerDraw = INSTRUMENTS.filter((i) => selectedInstruments.includes(i.id)).reduce(
      (sum, i) => sum + i.powerW,
      120
    );
    const scienceScore = INSTRUMENTS.filter((i) => selectedInstruments.includes(i.id)).reduce(
      (sum, i) => sum + i.scienceYield,
      0
    );
    const outerPenalty = (destId === 'europa' || destId === 'titan') && powerSource === 'solar' ? 0.45 : 1;
    const powerSupply = Math.round((powerSource === 'rtg' ? 420 : 540) * outerPenalty);
    const travelDays = Math.max(2, Math.round(destination.baseTravelDays * propulsion.speedFactor));
    const powerOk = powerSupply >= powerDraw;
    return { payloadMass, powerDraw, powerSupply, scienceScore, travelDays, powerOk };
  }, [selectedInstruments, destination, propulsion, powerSource, destId]);

  useEffect(() => {
    if (!launching) return;
    const timer = window.setInterval(() => {
      setFlightProgress((prev) => (prev >= 100 ? 100 : Math.min(100, prev + 4)));
    }, 120);
    return () => window.clearInterval(timer);
  }, [launching]);

  useEffect(() => {
    if (launching && flightProgress >= 100) {
      setLaunching(false);
      setCompleted(true);
      recordCustomMissionLaunch();
    }
  }, [launching, flightProgress, recordCustomMissionLaunch]);

  const currentPhaseIdx = Math.min(FLIGHT_PHASES.length - 1, Math.floor((flightProgress / 100) * FLIGHT_PHASES.length));

  const toggleInstrument = (id: string) => {
    setSelectedInstruments((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  return (
    <div className="mx-auto max-w-[1280px] px-4 py-8 sm:px-6">
      {/* Hero Blueprint Header */}
      <section className="relative overflow-hidden rounded-xl border border-slate-800 bg-[#080e1d]">
        <img
          src="/src/assets/images/mission_spacecraft_blueprint_1797045850997.jpg"
          alt="Deep space exploration spacecraft orbiting a ringed planet"
          referrerPolicy="no-referrer"
          className="h-52 sm:h-60 w-full object-cover opacity-50"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#050811]/95 via-[#050811]/75 to-transparent" />
        <div className="absolute inset-0 flex flex-col justify-center p-6 sm:p-8 max-w-2xl">
          <p className="font-mono text-xs uppercase tracking-wider text-amber-400">
            Educational Trajectory Model · Simplified Orbital Mechanics
          </p>
          <h1 className="mt-1.5 font-display text-3xl sm:text-4xl font-bold text-white">
            Design Your Own Space Mission
          </h1>
          <p className="mt-2 text-sm text-slate-300">
            Engineer a fictional exploration vessel, balance power and payload mass, estimate Hohmann transfer duration, and simulate orbital deployment.
          </p>
        </div>
      </section>

      <div className="mt-7 grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left Configuration Column */}
        <div className="lg:col-span-7 space-y-5">
          <div className="rounded-xl border border-slate-800 bg-[#090f1e] p-5 space-y-4">
            <h2 className="font-display text-lg font-semibold text-white">01. Mission Target & Profile</h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 text-xs">
              <div>
                <label className="block text-slate-400 mb-1">Spacecraft / Mission Name</label>
                <input
                  type="text"
                  value={missionName}
                  onChange={(e) => setMissionName(e.target.value)}
                  className="w-full rounded-md border border-slate-700 bg-[#050811] px-3 py-2 text-white"
                />
              </div>
              <div>
                <label className="block text-slate-400 mb-1">Mission Objective</label>
                <select
                  value={objective}
                  onChange={(e) => setObjective(e.target.value)}
                  className="w-full rounded-md border border-slate-700 bg-[#050811] px-3 py-2 text-white"
                >
                  {['Orbital Survey', 'Robotic Surface Rover', 'Sample Return', 'Atmospheric Probe'].map((o) => (
                    <option key={o} value={o}>{o}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {DESTINATIONS.map((d) => (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => {
                    setDestId(d.id);
                    setCompleted(false);
                    setFlightProgress(0);
                  }}
                  className={`rounded-lg border p-3.5 text-left text-xs transition-colors cursor-pointer ${
                    destId === d.id
                      ? 'border-cyan-400 bg-cyan-950/35 text-white'
                      : 'border-slate-800 bg-[#060b17] text-slate-300 hover:border-slate-600'
                  }`}
                >
                  <div className="font-display text-sm font-semibold">{d.name}</div>
                  <div className="mt-1 font-mono text-[11px] text-cyan-400">
                    Δv ~{d.baseDeltaVKms} km/s · Delay: {d.lightDelayLabel}
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-slate-800 bg-[#090f1e] p-5 space-y-4">
            <h2 className="font-display text-lg font-semibold text-white">02. Propulsion & Power Architecture</h2>
            <div className="space-y-2">
              {PROPULSION_OPTIONS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setPropulsionId(p.id)}
                  className={`flex w-full items-center justify-between gap-4 rounded-lg border p-3.5 text-left text-xs cursor-pointer ${
                    propulsionId === p.id
                      ? 'border-cyan-400 bg-cyan-950/35 text-white'
                      : 'border-slate-800 bg-[#060b17] text-slate-300 hover:border-slate-600'
                  }`}
                >
                  <div>
                    <div className="font-semibold text-sm">{p.name}</div>
                    <div className="mt-0.5 text-slate-400">{p.note}</div>
                  </div>
                  <span className="font-mono text-cyan-300 shrink-0">Isp {p.isp}</span>
                </button>
              ))}
            </div>

            <div className="pt-2 flex flex-wrap items-center justify-between gap-3 text-xs">
              <span className="text-slate-400">Electrical Power System</span>
              <div className="inline-flex rounded-md border border-slate-800 bg-[#050811] p-0.5">
                <button
                  type="button"
                  onClick={() => setPowerSource('solar')}
                  className={`rounded px-3 py-1.5 cursor-pointer ${
                    powerSource === 'solar' ? 'bg-cyan-400 text-slate-950 font-semibold' : 'text-slate-400'
                  }`}
                >
                  Solar Arrays
                </button>
                <button
                  type="button"
                  onClick={() => setPowerSource('rtg')}
                  className={`rounded px-3 py-1.5 cursor-pointer ${
                    powerSource === 'rtg' ? 'bg-cyan-400 text-slate-950 font-semibold' : 'text-slate-400'
                  }`}
                >
                  Radioisotope (RTG)
                </button>
              </div>
            </div>
            {(destId === 'europa' || destId === 'titan') && powerSource === 'solar' && (
              <p className="text-xs text-amber-300">
                Engineering Note: Sunlight at Jupiter/Saturn is 27× to 90× fainter than at Earth (Inverse-Square Law). RTG nuclear batteries are typically preferred in the outer Solar System.
              </p>
            )}
          </div>

          <div className="rounded-xl border border-slate-800 bg-[#090f1e] p-5 space-y-3">
            <h2 className="font-display text-lg font-semibold text-white">03. Scientific Instruments</h2>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 text-xs">
              {INSTRUMENTS.map((inst) => {
                const active = selectedInstruments.includes(inst.id);
                return (
                  <label
                    key={inst.id}
                    className={`flex items-center justify-between gap-2 rounded-lg border p-3 cursor-pointer ${
                      active ? 'border-cyan-500/60 bg-cyan-950/25 text-white' : 'border-slate-800 bg-[#060b17] text-slate-400'
                    }`}
                  >
                    <div>
                      <div className="font-medium text-slate-100">{inst.name}</div>
                      <div className="font-mono text-[10px] text-slate-400">
                        {inst.massKg} kg · {inst.powerW} W
                      </div>
                    </div>
                    <input
                      type="checkbox"
                      checked={active}
                      onChange={() => toggleInstrument(inst.id)}
                      className="accent-cyan-400"
                    />
                  </label>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right Trajectory Readout & Simulated Launch */}
        <div className="lg:col-span-5 space-y-5">
          <div className="rounded-xl border border-slate-800 bg-[#090f1e] p-5">
            <h2 className="font-display text-lg font-semibold text-white">Orbital Transfer & Telemetry Model</h2>

            {/* SVG Hohmann Transfer Arc Diagram */}
            <div className="mt-4 rounded-lg border border-slate-800 bg-[#050811] p-4">
              <svg viewBox="0 0 360 150" className="w-full h-36">
                <circle cx="52" cy="75" r="14" fill="#f59e0b" />
                <text x="52" y="106" textAnchor="middle" fill="#94a3b8" fontSize="10">Sun / Departure</text>
                <circle cx="115" cy="75" r="5" fill="#38bdf8" />
                <text x="115" y="96" textAnchor="middle" fill="#7dd3fc" fontSize="9">Earth</text>
                <circle cx="305" cy="75" r="8" fill="#fb7185" />
                <text x="305" y="100" textAnchor="middle" fill="#fda4af" fontSize="9">{destination.name.split(' ')[0]}</text>

                {/* Elliptical Hohmann transfer curve */}
                <path
                  d="M 115 75 Q 210 12 305 75"
                  fill="none"
                  stroke="#334155"
                  strokeDasharray="4 4"
                  strokeWidth="1.5"
                />
                <path
                  d="M 115 75 Q 210 12 305 75"
                  fill="none"
                  stroke="#22d3ee"
                  strokeWidth="2.5"
                  strokeDasharray="240"
                  strokeDashoffset={240 - (240 * flightProgress) / 100}
                />
              </svg>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3 text-xs">
              <div className="rounded-md border border-slate-800 bg-[#060b17] p-3">
                <div className="text-slate-500">Estimated Transit</div>
                <div className="mt-0.5 font-mono text-lg font-semibold text-white tabular-nums">
                  {metrics.travelDays} days
                </div>
              </div>
              <div className="rounded-md border border-slate-800 bg-[#060b17] p-3">
                <div className="text-slate-500">Required Delta-v</div>
                <div className="mt-0.5 font-mono text-lg font-semibold text-cyan-300 tabular-nums">
                  {destination.baseDeltaVKms} km/s
                </div>
              </div>
              <div className="rounded-md border border-slate-800 bg-[#060b17] p-3">
                <div className="text-slate-500">Instrument Mass</div>
                <div className="mt-0.5 font-mono text-base font-semibold text-white tabular-nums">
                  {metrics.payloadMass} kg
                </div>
              </div>
              <div className="rounded-md border border-slate-800 bg-[#060b17] p-3">
                <div className="text-slate-500">Power Margin</div>
                <div
                  className={`mt-0.5 font-mono text-base font-semibold tabular-nums ${
                    metrics.powerOk ? 'text-emerald-400' : 'text-rose-400'
                  }`}
                >
                  {metrics.powerDraw}W / {metrics.powerSupply}W
                </div>
              </div>
            </div>

            <p className="mt-4 text-xs leading-relaxed text-slate-400">{destination.scienceSummary}</p>

            {/* Launch Flight Progress */}
            {(launching || completed) && (
              <div className="mt-4 rounded-lg border border-cyan-500/35 bg-[#061124] p-4">
                <div className="flex items-center justify-between font-mono text-xs">
                  <span className="text-cyan-300">{FLIGHT_PHASES[currentPhaseIdx]}</span>
                  <span className="text-white tabular-nums">{flightProgress}%</span>
                </div>
                <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-800">
                  <div className="h-full bg-cyan-400 transition-all duration-150" style={{ width: `${flightProgress}%` }} />
                </div>
                {completed && (
                  <div className="mt-3 flex items-center gap-2 text-xs text-emerald-300">
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                    <span>
                      {missionName} completed simulated science operations at {destination.name} (+50 XP)!
                    </span>
                  </div>
                )}
              </div>
            )}

            <div className="mt-5 flex flex-wrap gap-2">
              <button
                type="button"
                disabled={launching || selectedInstruments.length === 0 || !metrics.powerOk}
                onClick={() => {
                  setFlightProgress(0);
                  setCompleted(false);
                  setLaunching(true);
                }}
                className="flex-1 inline-flex items-center justify-center gap-2 rounded-md bg-cyan-400 px-4 py-2.5 text-xs font-semibold text-slate-950 hover:bg-cyan-300 disabled:opacity-40 cursor-pointer"
              >
                <Rocket className="h-4 w-4" />
                {launching ? 'Mission In Flight...' : 'Launch Simulated Mission'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setLaunching(false);
                  setCompleted(false);
                  setFlightProgress(0);
                }}
                aria-label="Reset simulation"
                className="rounded-md border border-slate-700 bg-slate-900 p-2.5 text-slate-300 hover:text-white cursor-pointer"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
            </div>

            {!metrics.powerOk && (
              <p className="mt-2 text-xs text-rose-300">
                Power deficit: Switch to RTG nuclear power or reduce scientific instrument power draw before launch.
              </p>
            )}

            <button
              type="button"
              disabled={analysisLoading || selectedInstruments.length === 0}
              onClick={async () => {
                setAnalysisLoading(true);
                setAnalysisError(null);
                try {
                  const res = await apiFetch<{ analysis: MissionAnalysis }>('/api/mission/analyze', {
                    method: 'POST',
                    body: JSON.stringify({
                      missionName,
                      destination: destination.name,
                      objective,
                      propulsion: propulsion.name,
                      powerSource,
                      instruments: INSTRUMENTS.filter((i) => selectedInstruments.includes(i.id)).map(
                        (i) => i.name
                      ),
                      metrics,
                    }),
                  });
                  setAnalysis(res.analysis);
                } catch (err) {
                  setAnalysisError(
                    err instanceof Error ? err.message : 'Unable to run AI mission review right now.'
                  );
                } finally {
                  setAnalysisLoading(false);
                }
              }}
              className="mt-3 w-full inline-flex items-center justify-center gap-2 rounded-md border border-cyan-500/45 bg-cyan-950/35 px-4 py-2.5 text-xs font-semibold text-cyan-200 hover:bg-cyan-950/65 disabled:opacity-40 cursor-pointer"
            >
              <Sparkles className="h-3.5 w-3.5 text-cyan-300" />
              {analysisLoading ? 'Running AI Systems Review...' : 'Run AI Engineering Review'}
            </button>

            <button
              type="button"
              onClick={() =>
                askCosmoAbout(
                  `Evaluate my fictional space mission "${missionName}" heading to ${destination.name} using ${propulsion.name} and ${powerSource.toUpperCase()} power for a ${objective}. Explain the real orbital mechanics involved.`,
                  { section: 'Mission Designer', selectedObject: `${missionName} to ${destination.name}` }
                )
              }
              className="mt-2.5 w-full inline-flex items-center justify-center gap-2 rounded-md border border-slate-700 bg-slate-900 px-4 py-2 text-xs font-medium text-slate-200 hover:border-cyan-400/60 cursor-pointer"
            >
              <MessageSquare className="h-3.5 w-3.5 text-cyan-400" />
              Discuss Mission with COSMO AI
            </button>

            {analysisError && (
              <p className="mt-3 rounded-md border border-rose-500/40 bg-rose-950/30 p-2.5 text-xs text-rose-200">
                {analysisError}
              </p>
            )}

            {analysis && (
              <div className="mt-4 space-y-3 rounded-lg border border-cyan-500/35 bg-[#061020] p-4 text-xs">
                <div className="flex items-center justify-between gap-3">
                  <span className="font-mono uppercase tracking-wider text-cyan-400">
                    AI Readiness Score
                  </span>
                  <span
                    className={`font-mono text-lg font-bold tabular-nums ${
                      analysis.readinessScore >= 75
                        ? 'text-emerald-400'
                        : analysis.readinessScore >= 50
                          ? 'text-amber-400'
                          : 'text-rose-400'
                    }`}
                  >
                    {analysis.readinessScore}/100
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                  <div
                    className={`h-full transition-all duration-300 ${
                      analysis.readinessScore >= 75
                        ? 'bg-emerald-400'
                        : analysis.readinessScore >= 50
                          ? 'bg-amber-400'
                          : 'bg-rose-400'
                    }`}
                    style={{ width: `${analysis.readinessScore}%` }}
                  />
                </div>
                <p className="font-medium text-white">{analysis.verdict}</p>
                <div className="space-y-1 text-slate-300">
                  <p>
                    <strong className="text-cyan-300">Mission Analogue:</strong> {analysis.realMissionAnalogue}
                  </p>
                  <p>
                    <strong className="text-cyan-300">Delta-V Tip:</strong> {analysis.deltaVTip}
                  </p>
                </div>
                {analysis.risks.length > 0 && (
                  <div>
                    <p className="flex items-center gap-1 font-semibold text-amber-300">
                      <AlertTriangle className="h-3.5 w-3.5" /> Key Engineering Risks
                    </p>
                    <ul className="mt-1 list-disc space-y-0.5 pl-4 text-slate-300">
                      {analysis.risks.map((r) => (
                        <li key={r}>{r}</li>
                      ))}
                    </ul>
                  </div>
                )}
                {analysis.recommendations.length > 0 && (
                  <div>
                    <p className="font-semibold text-emerald-300">Recommendations</p>
                    <ul className="mt-1 list-disc space-y-0.5 pl-4 text-slate-300">
                      {analysis.recommendations.map((rec) => (
                        <li key={rec}>{rec}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
