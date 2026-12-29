import React, { useMemo, useState } from 'react';
import { CheckCircle2, ArrowRight, Award, Compass, Rocket } from 'lucide-react';
import { getAstronautRank, SPACE_MISSIONS } from '../data/academyAndMissionsData';
import { useCosmoverse } from '../context/CosmoverseContext';

const DAILY_CHALLENGE_BANK = [
  {
    question: 'Which planet in our Solar System rotates on its side at an axial tilt of ~97.8 degrees, causing 42-year polar summers?',
    options: ['Saturn', 'Uranus', 'Neptune', 'Venus'],
    correctIndex: 1,
    explanation: 'Uranus is tilted 97.77° relative to its orbital plane, likely due to a giant proto-planetary collision early in Solar System history.',
  },
  {
    question: 'Which space agency achieved the first-ever soft landing near the Moon’s south pole with Chandrayaan-3 in August 2023?',
    options: ['NASA', 'ISRO', 'CNSA', 'JAXA'],
    correctIndex: 1,
    explanation: 'ISRO’s Vikram lander and Pragyan rover touched down near 69.37°S, detecting sulfur and steep lunar topsoil temperature drops.',
  },
  {
    question: 'Which historic spacecraft series returned the only surface photographs and audio recordings ever taken from the surface of Venus?',
    options: ['Mariner (NASA)', 'Venera (Soviet / Roscosmos heritage)', 'Akatsuki (JAXA)', 'Pioneer Venus'],
    correctIndex: 1,
    explanation: 'Venera 7–14 endured ~90 bar pressure and ~465°C heat on Venus to capture color panoramas and atmospheric audio.',
  },
  {
    question: 'Which mission brought back the first soil samples from the far side of the Moon in 2024?',
    options: ['Artemis I', 'Chang’e-6 (CNSA)', 'SLIM (JAXA)', 'Luna 24'],
    correctIndex: 1,
    explanation: 'China’s Chang’e-6 collected ~1.935 kg of samples from the South Pole–Aitken Basin using the Queqiao-2 relay satellite.',
  },
  {
    question: 'Where is ISRO’s Aditya-L1 solar observatory stationed to continuously monitor the Sun?',
    options: ['Geostationary Earth Orbit', 'Sun–Earth L1 Lagrange point', 'Low Lunar Orbit', 'Sun–Mars L2 point'],
    correctIndex: 1,
    explanation: 'Positioned ~1.5 million km from Earth at the Sun–Earth L1 halo orbit, Aditya-L1 observes the Sun without eclipses.',
  },
  {
    question: 'Which ESA mission achieved the first soft landing of a probe (Philae) onto a comet nucleus?',
    options: ['Gaia', 'Rosetta (67P/Churyumov–Gerasimenko)', 'Euclid', 'Solar Orbiter'],
    correctIndex: 1,
    explanation: 'In November 2014, ESA’s Rosetta spacecraft deployed the Philae lander onto comet 67P.',
  },
  {
    question: 'Which JAXA mission became famous as the "Moon Sniper" for achieving a ~55-meter pinpoint lunar landing in January 2024?',
    options: ['Hayabusa2', 'SLIM', 'Kaguya', 'XRISM'],
    correctIndex: 1,
    explanation: 'SLIM demonstrated vision-based precision navigation far tighter than traditional multi-kilometer landing ellipses.',
  },
  {
    question: 'What physical boundary around a black hole marks the point where escape velocity equals the speed of light?',
    options: ['Roche limit', 'Event horizon', 'Oort cloud', 'Chandrasekhar limit'],
    correctIndex: 1,
    explanation: 'Inside the event horizon (Schwarzschild radius for a non-rotating black hole), all future light cones point inward.',
  },
];

export const SpaceMissions: React.FC = () => {
  const { profile, navigateTo, completeDailyChallenge } = useCosmoverse();
  const { current: rank, next: nextRank } = getAstronautRank(profile.xp);

  const today = new Date().toISOString().slice(0, 10);
  const dailyChallenge = useMemo(() => {
    const start = new Date(new Date().getFullYear(), 0, 0);
    const dayOfYear = Math.floor((Date.now() - start.getTime()) / 86_400_000);
    return DAILY_CHALLENGE_BANK[Math.abs(dayOfYear) % DAILY_CHALLENGE_BANK.length];
  }, []);

  const dailyDone = profile.dailyChallengeCompletedDate === today;
  const [dailyChoice, setDailyChoice] = useState<number | null>(null);
  const [dailyFeedback, setDailyFeedback] = useState<string | null>(null);

  const progressPct = nextRank
    ? Math.min(100, Math.round(((profile.xp - rank.minXp) / (nextRank.minXp - rank.minXp)) * 100))
    : 100;

  const handleDailySubmit = () => {
    if (dailyChoice === null) return;
    if (dailyChoice === dailyChallenge.correctIndex) {
      completeDailyChallenge();
      setDailyFeedback(`Correct! ${dailyChallenge.explanation}`);
    } else {
      setDailyFeedback('Not quite — check the Space Discovery Center or ask COSMO for a hint and try again!');
    }
  };

  return (
    <div className="mx-auto max-w-[1280px] px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-800 pb-6">
        <div>
          <p className="font-mono text-xs uppercase tracking-wider text-cyan-400">
            Active Exploration Directives
          </p>
          <h1 className="mt-1 font-display text-3xl font-bold text-white">Space Missions</h1>
          <p className="mt-1 text-sm text-slate-400">
            Complete guided scientific objectives across COSMOVERSE to earn XP, advance astronaut rank, and unlock badges.
          </p>
        </div>

        <button
          type="button"
          onClick={() => navigateTo('mission-designer')}
          className="inline-flex items-center gap-2 rounded-md bg-cyan-400 px-4 py-2.5 text-xs font-semibold text-slate-950 hover:bg-cyan-300 cursor-pointer"
        >
          <Rocket className="h-4 w-4" />
          Design Your Own Space Mission
        </button>
      </div>

      {/* Rank Progress & Daily Challenge Split */}
      <div className="mt-6 grid grid-cols-1 gap-5 lg:grid-cols-2">
        <section className="rounded-xl border border-slate-800 bg-[#090f1e] p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>{rank.insignia}</span>
              <span className="font-mono text-cyan-400 tabular-nums">{profile.xp} Total XP</span>
            </div>
            <h2 className="mt-1 font-display text-2xl font-bold text-white">{rank.title}</h2>
            <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-slate-800">
              <div className="h-full bg-cyan-400 transition-all duration-300" style={{ width: `${progressPct}%` }} />
            </div>
            <p className="mt-2 font-mono text-xs text-slate-400">
              {nextRank ? `${nextRank.minXp - profile.xp} XP needed for ${nextRank.title}` : 'Highest Astronaut Rank Achieved'}
            </p>
          </div>

          <div className="mt-5 border-t border-slate-800 pt-4">
            <div className="text-xs font-semibold text-slate-300">Unlocked Achievement Badges ({profile.badges.length})</div>
            <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-cyan-300">
              {profile.badges.map((b) => (
                <span key={b} className="inline-flex items-center gap-1.5">
                  <Award className="h-3.5 w-3.5 text-amber-400" />
                  {b}
                </span>
              ))}
            </div>
          </div>
        </section>

        <section className="rounded-xl border border-slate-800 bg-[#090f1e] p-5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-mono uppercase tracking-wider text-amber-400">
              Daily Exploration Challenge · {today}
            </span>
            <span className="font-mono text-slate-400">{dailyDone ? 'Completed Today' : '+75 XP'}</span>
          </div>
          <p className="mt-2.5 text-sm font-medium text-white">{dailyChallenge.question}</p>

          <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
            {dailyChallenge.options.map((opt, idx) => (
              <button
                key={opt}
                type="button"
                disabled={dailyDone}
                onClick={() => setDailyChoice(idx)}
                className={`rounded-md border px-3 py-2 text-left text-xs cursor-pointer disabled:opacity-60 ${
                  dailyChoice === idx
                    ? 'border-cyan-400 bg-cyan-950/40 text-white font-semibold'
                    : 'border-slate-800 bg-[#050811] text-slate-300 hover:border-slate-600'
                }`}
              >
                {opt}
              </button>
            ))}
          </div>

          <div className="mt-3.5 flex items-center justify-between gap-3">
            {dailyDone ? (
              <p className="text-xs text-emerald-300">
                Daily challenge complete. {dailyChallenge.explanation}
              </p>
            ) : (
              <button
                type="button"
                onClick={handleDailySubmit}
                disabled={dailyChoice === null}
                className="rounded-md bg-cyan-400 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-cyan-300 disabled:opacity-40 cursor-pointer"
              >
                Verify Answer
              </button>
            )}
          </div>
          {dailyFeedback && !dailyDone && (
            <p className="mt-2 text-xs text-amber-300">{dailyFeedback}</p>
          )}
        </section>
      </div>

      {/* Mission Roster */}
      <div className="mt-8 space-y-4">
        {SPACE_MISSIONS.map((m) => {
          const completed = profile.completedMissions.includes(m.id);
          return (
            <div
              key={m.id}
              className={`rounded-xl border p-5 transition-colors ${
                completed ? 'border-emerald-500/35 bg-[#08131a]' : 'border-slate-800 bg-[#090f1e]'
              }`}
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="max-w-3xl">
                  <div className="flex flex-wrap items-center gap-2 font-mono text-xs text-slate-400">
                    <span className="text-cyan-400 font-semibold">{m.code}</span>
                    <span aria-hidden="true">·</span>
                    <span>{m.difficulty}</span>
                    <span aria-hidden="true">·</span>
                    <span className="text-amber-400">+{m.xpReward} XP</span>
                    <span aria-hidden="true">·</span>
                    <span>Badge: {m.badgeName}</span>
                  </div>
                  <h3 className="mt-1.5 font-display text-xl font-bold text-white flex items-center gap-2">
                    {m.title}
                    {completed && <CheckCircle2 className="h-5 w-5 text-emerald-400 shrink-0" />}
                  </h3>
                  <p className="mt-1.5 text-sm text-slate-300">{m.briefing}</p>

                  <div className="mt-3 grid grid-cols-1 gap-4 md:grid-cols-2 text-xs">
                    <div>
                      <div className="font-semibold text-slate-200">Mission Instructions</div>
                      <ol className="mt-1.5 space-y-1 text-slate-400 list-decimal pl-4">
                        {m.instructions.map((ins) => (
                          <li key={ins}>{ins}</li>
                        ))}
                      </ol>
                    </div>
                    <div>
                      <div className="font-semibold text-slate-200">Learning Outcomes</div>
                      <ul className="mt-1.5 space-y-1 text-slate-400 list-disc pl-4">
                        {m.learningOutcomes.map((lo) => (
                          <li key={lo}>{lo}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>

                <div className="shrink-0">
                  <button
                    type="button"
                    onClick={() => navigateTo(m.targetDestination)}
                    className={`inline-flex items-center gap-1.5 rounded-md px-4 py-2.5 text-xs font-semibold cursor-pointer ${
                      completed
                        ? 'border border-emerald-500/40 bg-emerald-950/40 text-emerald-200 hover:bg-emerald-950/70'
                        : 'bg-cyan-400 text-slate-950 hover:bg-cyan-300'
                    }`}
                  >
                    <Compass className="h-3.5 w-3.5" />
                    {completed ? 'Revisit Mission' : 'Launch Objective'}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
