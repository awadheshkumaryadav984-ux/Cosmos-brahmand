import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  BookOpen,
  Sparkles,
  ArrowRight,
  Search,
  ChevronLeft,
  AlertCircle,
  MessageSquare,
  RotateCw,
  Layers,
} from 'lucide-react';
import { ACADEMY_MODULES, ASTRONOMY_GLOSSARY } from '../data/academyAndMissionsData';
import { useCosmoverse } from '../context/CosmoverseContext';
import { AcademyModule, QuizQuestion } from '../types/cosmoverse';
import { apiFetch } from '../utils/api';

interface Flashcard {
  front: string;
  back: string;
  tag?: string;
}

export const SpaceAcademy: React.FC = () => {
  const {
    profile,
    selectedTargetId,
    setSelectedTargetId,
    recordLessonComplete,
    navigateTo,
    askCosmoAbout,
    setCosmoContext,
  } = useCosmoverse();

  const [view, setView] = useState<'modules' | 'glossary'>('modules');
  const [difficultyFilter, setDifficultyFilter] = useState<string>('All');
  const [activeModule, setActiveModule] = useState<AcademyModule | null>(null);
  const [glossarySearch, setGlossarySearch] = useState('');

  // Lesson interaction state
  const [checkpointRevealed, setCheckpointRevealed] = useState(false);
  const [quizQuestions, setQuizQuestions] = useState<QuizQuestion[]>([]);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<number, number>>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);
  const [aiQuizLoading, setAiQuizLoading] = useState(false);
  const [aiQuizError, setAiQuizError] = useState<string | null>(null);

  // Active-recall flashcards state
  const [flashcards, setFlashcards] = useState<Flashcard[]>([]);
  const [cardIndex, setCardIndex] = useState(0);
  const [cardFlipped, setCardFlipped] = useState(false);
  const [flashcardsLoading, setFlashcardsLoading] = useState(false);
  const [flashcardsError, setFlashcardsError] = useState<string | null>(null);

  useEffect(() => {
    if (!selectedTargetId) return;
    if (selectedTargetId === 'glossary') {
      setView('glossary');
      setActiveModule(null);
      setSelectedTargetId(null);
      return;
    }
    const found = ACADEMY_MODULES.find((m) => m.id === selectedTargetId);
    if (found) {
      openModule(found);
      setSelectedTargetId(null);
    }
  }, [selectedTargetId, setSelectedTargetId]);

  const openModule = (mod: AcademyModule) => {
    setActiveModule(mod);
    setView('modules');
    setCheckpointRevealed(false);
    setQuizQuestions(mod.quiz);
    setSelectedAnswers({});
    setQuizSubmitted(false);
    setAiQuizError(null);
    setFlashcards(
      mod.terminology.map((t) => ({
        front: `What is ${t.term}?`,
        back: t.definition,
        tag: 'Core Term',
      }))
    );
    setCardIndex(0);
    setCardFlipped(false);
    setFlashcardsError(null);
    setCosmoContext({
      section: 'Space Academy',
      selectedObject: mod.title,
      details: `${mod.difficulty} lesson · ${mod.introduction}`,
    });
  };

  const handleGenerateFlashcards = async () => {
    if (!activeModule || flashcardsLoading) return;
    setFlashcardsLoading(true);
    setFlashcardsError(null);
    try {
      const data = await apiFetch<{ cards: Flashcard[] }>('/api/academy/flashcards', {
        method: 'POST',
        body: JSON.stringify({ topic: activeModule.title, difficulty: activeModule.difficulty }),
      });
      if (data.cards?.length) {
        setFlashcards(data.cards);
        setCardIndex(0);
        setCardFlipped(false);
      }
    } catch (err) {
      setFlashcardsError(err instanceof Error ? err.message : 'Could not generate AI flashcards.');
    } finally {
      setFlashcardsLoading(false);
    }
  };

  const filteredModules = useMemo(() => {
    if (difficultyFilter === 'All') return ACADEMY_MODULES;
    return ACADEMY_MODULES.filter((m) => m.difficulty === difficultyFilter);
  }, [difficultyFilter]);

  const recommendedModule = useMemo(
    () => ACADEMY_MODULES.find((m) => !profile.completedLessons.includes(m.id)) || ACADEMY_MODULES[0],
    [profile.completedLessons]
  );

  const filteredGlossary = useMemo(() => {
    const q = glossarySearch.trim().toLowerCase();
    if (!q) return ASTRONOMY_GLOSSARY;
    return ASTRONOMY_GLOSSARY.filter(
      (g) =>
        g.term.toLowerCase().includes(q) ||
        g.category.toLowerCase().includes(q) ||
        g.definition.toLowerCase().includes(q)
    );
  }, [glossarySearch]);

  const handleSubmitQuiz = () => {
    if (!activeModule) return;
    let score = 0;
    quizQuestions.forEach((q, idx) => {
      if (selectedAnswers[idx] === q.correctIndex) score++;
    });
    setQuizSubmitted(true);
    recordLessonComplete(activeModule.id, { score, total: quizQuestions.length });
  };

  const handleGenerateAiQuiz = async () => {
    if (!activeModule || aiQuizLoading) return;
    setAiQuizLoading(true);
    setAiQuizError(null);
    try {
      const res = await fetch('/api/academy/quiz', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ topic: activeModule.title, difficulty: activeModule.difficulty }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAiQuizError(data.error || 'Could not generate AI quiz.');
        return;
      }
      setQuizQuestions(data.questions);
      setSelectedAnswers({});
      setQuizSubmitted(false);
    } catch {
      setAiQuizError('Network error while generating AI quiz.');
    } finally {
      setAiQuizLoading(false);
    }
  };

  // Detailed Module Reader View
  if (activeModule) {
    const correctCount = quizQuestions.reduce(
      (acc, q, idx) => acc + (selectedAnswers[idx] === q.correctIndex ? 1 : 0),
      0
    );

    return (
      <div className="mx-auto max-w-[1040px] px-4 py-8 sm:px-6">
        <button
          type="button"
          onClick={() => setActiveModule(null)}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-cyan-400 hover:text-cyan-300 cursor-pointer"
        >
          <ChevronLeft className="h-4 w-4" />
          Back to Space Academy Curriculum
        </button>

        <header className="mt-4 border-b border-slate-800 pb-6">
          <div className="flex flex-wrap items-center gap-2 font-mono text-xs text-slate-400">
            <span className="text-cyan-400">Module {activeModule.categoryNumber}</span>
            <span aria-hidden="true">·</span>
            <span>{activeModule.difficulty}</span>
            <span aria-hidden="true">·</span>
            <span>{activeModule.estimatedMinutes} min study</span>
            {profile.completedLessons.includes(activeModule.id) && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-emerald-400">Completed</span>
              </>
            )}
          </div>
          <h1 className="mt-2 font-display text-3xl sm:text-4xl font-bold text-white">
            {activeModule.title}
          </h1>
          <p className="mt-3 max-w-3xl text-sm sm:text-base leading-relaxed text-slate-300">
            {activeModule.introduction}
          </p>

          <div className="mt-5 flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={() =>
                navigateTo(activeModule.linkedDestination, {
                  targetId: activeModule.linkedTargetId,
                })
              }
              className="inline-flex items-center gap-2 rounded-md bg-cyan-400 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-cyan-300 cursor-pointer"
            >
              Open Interactive 3D Lab
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() =>
                askCosmoAbout(`Walk me step-by-step through the core concepts of ${activeModule.title}.`, {
                  section: 'Space Academy',
                  selectedObject: activeModule.title,
                })
              }
              className="inline-flex items-center gap-2 rounded-md border border-slate-700 bg-slate-900 px-4 py-2 text-xs font-medium text-slate-200 hover:border-cyan-400/60 cursor-pointer"
            >
              <MessageSquare className="h-3.5 w-3.5 text-cyan-400" />
              Ask COSMO to Tutor This Topic
            </button>
          </div>
        </header>

        {/* Learning Objectives */}
        <section className="mt-7 rounded-xl border border-slate-800 bg-[#090f1e] p-5">
          <h2 className="font-display text-base font-semibold text-white">Learning Objectives</h2>
          <ul className="mt-3 space-y-2 text-sm text-slate-300 list-disc pl-5">
            {activeModule.objectives.map((obj) => (
              <li key={obj}>{obj}</li>
            ))}
          </ul>
        </section>

        {/* Core Lesson Sections */}
        <div className="mt-7 space-y-6">
          {activeModule.sections.map((sec, idx) => (
            <article key={sec.heading} className="rounded-xl border border-slate-800/80 bg-[#080d1b] p-6">
              <h2 className="font-display text-xl font-semibold text-white">
                0{idx + 1}. {sec.heading}
              </h2>
              <p className="mt-3 text-sm sm:text-[15px] leading-relaxed text-slate-300">{sec.content}</p>
              {sec.realWorldExample && (
                <div className="mt-4 rounded-lg border border-cyan-500/25 bg-cyan-950/20 px-4 py-3 text-xs leading-relaxed text-cyan-100">
                  <span className="font-semibold text-cyan-300">Real-World Observatory Example: </span>
                  {sec.realWorldExample}
                </div>
              )}
            </article>
          ))}
        </div>

        {/* Key Terminology & Facts */}
        <div className="mt-7 grid grid-cols-1 gap-5 md:grid-cols-2">
          <section className="rounded-xl border border-slate-800 bg-[#090f1e] p-5">
            <h2 className="font-display text-base font-semibold text-white">Key Terminology</h2>
            <dl className="mt-3 space-y-3 text-xs">
              {activeModule.terminology.map((t) => (
                <div key={t.term} className="border-b border-slate-800/70 pb-2.5 last:border-b-0 last:pb-0">
                  <dt className="font-semibold text-cyan-300">{t.term}</dt>
                  <dd className="mt-0.5 leading-relaxed text-slate-400">{t.definition}</dd>
                </div>
              ))}
            </dl>
          </section>

          <section className="rounded-xl border border-slate-800 bg-[#090f1e] p-5 flex flex-col justify-between gap-4">
            <div>
              <h2 className="font-display text-base font-semibold text-white">Knowledge Checkpoint</h2>
              <p className="mt-2 text-sm text-slate-200">{activeModule.checkpointPrompt}</p>
              {checkpointRevealed ? (
                <div className="mt-3 rounded-lg border border-emerald-500/35 bg-emerald-950/25 p-3.5 text-xs leading-relaxed text-emerald-100">
                  {activeModule.checkpointAnswer}
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setCheckpointRevealed(true)}
                  className="mt-3 rounded-md border border-slate-700 bg-slate-900 px-3.5 py-2 text-xs font-medium text-cyan-300 hover:border-cyan-400 cursor-pointer"
                >
                  Reveal Scientific Answer
                </button>
              )}
            </div>

            <div className="border-t border-slate-800 pt-3">
              <div className="text-xs font-semibold text-slate-300">Did You Know?</div>
              <p className="mt-1 text-xs leading-relaxed text-slate-400">{activeModule.interestingFacts[0]}</p>
            </div>
          </section>
        </div>

        {/* Active-Recall Flashcards Deck */}
        {flashcards.length > 0 && (
          <section className="mt-8 rounded-xl border border-slate-800 bg-[#090f1e] p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
              <div>
                <h2 className="flex items-center gap-2 font-display text-xl font-bold text-white">
                  <Layers className="h-5 w-5 text-cyan-400" />
                  Active-Recall Flashcards
                </h2>
                <p className="mt-0.5 text-xs text-slate-400">
                  Tap the card to flip between prompt and scientific explanation.
                </p>
              </div>
              <button
                type="button"
                onClick={() => void handleGenerateFlashcards()}
                disabled={flashcardsLoading}
                className="inline-flex items-center gap-1.5 rounded-md border border-cyan-500/40 bg-cyan-950/35 px-3.5 py-2 text-xs font-semibold text-cyan-200 hover:bg-cyan-950/70 disabled:opacity-40 cursor-pointer"
              >
                <Sparkles className="h-3.5 w-3.5" />
                {flashcardsLoading ? 'Generating Cards...' : 'Generate AI Flashcards'}
              </button>
            </div>

            {flashcardsError && (
              <p className="mt-3 rounded-md border border-rose-500/40 bg-rose-950/30 px-3 py-2 text-xs text-rose-200">
                {flashcardsError}
              </p>
            )}

            <button
              type="button"
              onClick={() => setCardFlipped((f) => !f)}
              className="mt-4 flex min-h-[150px] w-full flex-col items-center justify-center rounded-xl border border-slate-700/80 bg-[#060b17] p-6 text-center transition-colors hover:border-cyan-400/60 cursor-pointer"
            >
              <span className="font-mono text-[10px] uppercase tracking-wider text-cyan-400">
                Card {cardIndex + 1} / {flashcards.length} ·{' '}
                {cardFlipped ? 'Answer' : flashcards[cardIndex]?.tag || 'Question'}
              </span>
              <p className="mt-3 max-w-2xl text-sm sm:text-base font-medium leading-relaxed text-white">
                {cardFlipped ? flashcards[cardIndex]?.back : flashcards[cardIndex]?.front}
              </p>
              <span className="mt-4 inline-flex items-center gap-1 text-[11px] text-slate-400">
                <RotateCw className="h-3 w-3" />
                Click to flip
              </span>
            </button>

            <div className="mt-3 flex items-center justify-between text-xs">
              <button
                type="button"
                onClick={() => {
                  setCardFlipped(false);
                  setCardIndex((prev) => (prev - 1 + flashcards.length) % flashcards.length);
                }}
                className="rounded-md border border-slate-700 bg-slate-900 px-3.5 py-1.5 text-slate-200 hover:border-cyan-400/50 cursor-pointer"
              >
                Previous
              </button>
              <span className="font-mono text-slate-500">
                {cardIndex + 1} of {flashcards.length}
              </span>
              <button
                type="button"
                onClick={() => {
                  setCardFlipped(false);
                  setCardIndex((prev) => (prev + 1) % flashcards.length);
                }}
                className="rounded-md border border-slate-700 bg-slate-900 px-3.5 py-1.5 text-slate-200 hover:border-cyan-400/50 cursor-pointer"
              >
                Next Card
              </button>
            </div>
          </section>
        )}

        {/* Interactive Assessment & Gemini Bonus Quiz */}
        <section className="mt-8 rounded-xl border border-slate-800 bg-[#090f1e] p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
            <div>
              <h2 className="font-display text-xl font-bold text-white">Module Assessment</h2>
              <p className="mt-0.5 text-xs text-slate-400">
                Complete the assessment to record module mastery and earn Space Academy XP.
              </p>
            </div>
            <button
              type="button"
              onClick={handleGenerateAiQuiz}
              disabled={aiQuizLoading}
              className="inline-flex items-center gap-1.5 rounded-md border border-cyan-500/40 bg-cyan-950/35 px-3.5 py-2 text-xs font-semibold text-cyan-200 hover:bg-cyan-950/70 disabled:opacity-40 cursor-pointer"
            >
              <Sparkles className="h-3.5 w-3.5" />
              {aiQuizLoading ? 'Generating AI Quiz...' : 'Generate Fresh AI Quiz'}
            </button>
          </div>

          {aiQuizError && (
            <div className="mt-4 flex items-center gap-2 rounded-md border border-rose-500/40 bg-rose-950/30 px-4 py-3 text-xs text-rose-200">
              <AlertCircle className="h-4 w-4 text-rose-400 shrink-0" />
              <span>{aiQuizError}</span>
            </div>
          )}

          <div className="mt-5 space-y-5">
            {quizQuestions.map((q, qIdx) => (
              <div key={`${qIdx}-${q.question}`} className="rounded-lg border border-slate-800 bg-[#060b17] p-4">
                <p className="text-sm font-medium text-white">
                  {qIdx + 1}. {q.question}
                </p>
                <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {q.options.map((opt, optIdx) => {
                    const isSelected = selectedAnswers[qIdx] === optIdx;
                    const isCorrect = q.correctIndex === optIdx;
                    let styleClass = 'border-slate-800 bg-[#0a1224] text-slate-300 hover:border-slate-600';
                    if (quizSubmitted) {
                      if (isCorrect) styleClass = 'border-emerald-500/70 bg-emerald-950/40 text-emerald-100';
                      else if (isSelected) styleClass = 'border-rose-500/70 bg-rose-950/40 text-rose-100';
                    } else if (isSelected) {
                      styleClass = 'border-cyan-400 bg-cyan-950/40 text-white';
                    }

                    return (
                      <button
                        key={opt}
                        type="button"
                        disabled={quizSubmitted}
                        onClick={() => setSelectedAnswers((prev) => ({ ...prev, [qIdx]: optIdx }))}
                        className={`rounded-md border px-3.5 py-2.5 text-left text-xs transition-colors cursor-pointer disabled:cursor-default ${styleClass}`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>
                {quizSubmitted && (
                  <p className="mt-3 text-xs leading-relaxed text-slate-300">
                    <span className="font-semibold text-cyan-300">Explanation: </span>
                    {q.explanation}
                  </p>
                )}
              </div>
            ))}
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
            {quizSubmitted ? (
              <div className="font-mono text-sm text-emerald-300 tabular-nums">
                Score Recorded: {correctCount} / {quizQuestions.length} ({Math.round((correctCount / Math.max(1, quizQuestions.length)) * 100)}%)
              </div>
            ) : (
              <button
                type="button"
                onClick={handleSubmitQuiz}
                disabled={Object.keys(selectedAnswers).length < quizQuestions.length}
                className="rounded-md bg-cyan-400 px-5 py-2.5 text-xs font-semibold text-slate-950 hover:bg-cyan-300 disabled:opacity-40 cursor-pointer"
              >
                Submit Assessment
              </button>
            )}
            <button
              type="button"
              onClick={() => recordLessonComplete(activeModule.id)}
              className="text-xs text-slate-400 hover:text-cyan-300 cursor-pointer"
            >
              Mark Lesson Studied
            </button>
          </div>
        </section>
      </div>
    );
  }

  // Main Space Academy Curriculum & Glossary View
  return (
    <div className="mx-auto max-w-[1280px] px-4 py-8 sm:px-6">
      {/* Observatory Hero */}
      <section className="relative overflow-hidden rounded-xl border border-slate-800 bg-[#080e1d]">
        <img
          src="/src/assets/images/academy_observatory_hero_1797045851632.jpg"
          alt="Orbital astronomy observatory overlooking Earth"
          referrerPolicy="no-referrer"
          className="h-56 sm:h-64 w-full object-cover opacity-50"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#050811]/95 via-[#050811]/75 to-transparent" />
        <div className="absolute inset-0 flex flex-col justify-center p-6 sm:p-8 max-w-2xl">
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-cyan-400">
            Space Academy · {profile.completedLessons.length} / {ACADEMY_MODULES.length} Modules Completed
          </p>
          <h1 className="mt-1.5 font-display text-3xl sm:text-4xl font-bold text-white">
            Astronomy & Astrophysics Curriculum
          </h1>
          <p className="mt-2 text-sm text-slate-300">
            Master orbital mechanics, stellar evolution, general relativity, exoplanets, and cosmology through structured lessons, interactive checkpoints, and 3D lab connections.
          </p>
          <div className="mt-4 flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={() => openModule(recommendedModule)}
              className="inline-flex items-center gap-1.5 rounded-md bg-cyan-400 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-cyan-300 cursor-pointer"
            >
              Continue Recommended: {recommendedModule.title}
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </section>

      {/* Sub-Navigation & Filters */}
      <div className="mt-7 flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
        <div className="inline-flex rounded-md border border-slate-800 bg-[#080e1d] p-1 text-xs">
          <button
            type="button"
            onClick={() => setView('modules')}
            className={`rounded px-4 py-1.5 font-medium cursor-pointer ${
              view === 'modules' ? 'bg-cyan-400 text-slate-950 font-semibold' : 'text-slate-400 hover:text-white'
            }`}
          >
            10 Learning Modules
          </button>
          <button
            type="button"
            onClick={() => setView('glossary')}
            className={`rounded px-4 py-1.5 font-medium cursor-pointer ${
              view === 'glossary' ? 'bg-cyan-400 text-slate-950 font-semibold' : 'text-slate-400 hover:text-white'
            }`}
          >
            Astronomy Glossary ({ASTRONOMY_GLOSSARY.length})
          </button>
        </div>

        {view === 'modules' ? (
          <div className="flex flex-wrap gap-1.5 text-xs">
            {['All', 'Beginner', 'Intermediate', 'Advanced'].map((diff) => (
              <button
                key={diff}
                type="button"
                onClick={() => setDifficultyFilter(diff)}
                className={`rounded-md px-3 py-1.5 cursor-pointer ${
                  difficultyFilter === diff
                    ? 'bg-slate-700 text-white font-semibold'
                    : 'border border-slate-800 text-slate-400 hover:text-white'
                }`}
              >
                {diff}
              </button>
            ))}
          </div>
        ) : (
          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
            <input
              type="text"
              value={glossarySearch}
              onChange={(e) => setGlossarySearch(e.target.value)}
              placeholder="Filter glossary terms..."
              className="w-full rounded-md border border-slate-700 bg-[#080e1d] pl-9 pr-3 py-2 text-xs text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none"
            />
          </div>
        )}
      </div>

      {/* Curriculum Grid OR Glossary */}
      {view === 'modules' ? (
        <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
          {filteredModules.map((mod) => {
            const done = profile.completedLessons.includes(mod.id);
            const scoreRec = profile.quizScores[mod.id];
            return (
              <button
                key={mod.id}
                type="button"
                onClick={() => openModule(mod)}
                className="group flex flex-col justify-between rounded-xl border border-slate-800 bg-[#090f1e] p-5 text-left transition-colors hover:border-cyan-400/60 hover:bg-[#0d162c] cursor-pointer"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 font-mono text-xs text-slate-400">
                    <span>
                      {mod.categoryNumber} · {mod.difficulty} · {mod.estimatedMinutes} min
                    </span>
                    {done && (
                      <span className="inline-flex items-center gap-1 text-emerald-400">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Mastered
                      </span>
                    )}
                  </div>
                  <h2 className="mt-2 font-display text-xl font-semibold text-white group-hover:text-cyan-200">
                    {mod.title}
                  </h2>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-400">{mod.introduction}</p>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-slate-800/70 pt-3 text-xs">
                  <span className="font-mono text-slate-500">
                    {scoreRec ? `Best Quiz: ${scoreRec.score}/${scoreRec.total}` : `${mod.sections.length} sections · Quiz included`}
                  </span>
                  <span className="inline-flex items-center gap-1 font-medium text-cyan-400">
                    <BookOpen className="h-3.5 w-3.5" />
                    Study Module
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-1 gap-3.5 md:grid-cols-2">
          {filteredGlossary.map((g) => (
            <div key={g.term} className="rounded-lg border border-slate-800 bg-[#090f1e] p-4">
              <div className="flex items-baseline justify-between gap-2">
                <h3 className="font-display text-base font-semibold text-white">{g.term}</h3>
                <span className="font-mono text-[11px] text-cyan-400">{g.category}</span>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-400">{g.definition}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
