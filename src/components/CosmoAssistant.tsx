import React, { useEffect, useRef, useState } from 'react';
import { Send, Trash2, X, AlertCircle, Sparkles } from 'lucide-react';
import { useCosmoverse } from '../context/CosmoverseContext';
import { LearningLevel } from '../types/cosmoverse';

const STARTER_QUESTIONS = [
  'How was the universe formed?',
  'Why does Saturn have rings?',
  'What happens near a black hole event horizon?',
  'How are stars born inside nebulae?',
  'Can humans live on Mars?',
  'What is dark matter and how do we infer it?',
  'How do scientists discover exoplanets?',
];

interface CosmoAssistantProps {
  mode: 'page' | 'drawer';
}

export const CosmoAssistant: React.FC<CosmoAssistantProps> = ({ mode }) => {
  const {
    profile,
    setLearningLevel,
    cosmoContext,
    cosmoDrawerOpen,
    setCosmoDrawerOpen,
    cosmoQuickPrompt,
    clearCosmoQuickPrompt,
    appendCosmoMessages,
    clearCosmoHistory,
  } = useCosmoverse();

  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [profile.cosmoHistory, loading]);

  const sendMessage = async (textOverride?: string) => {
    const trimmed = (textOverride ?? input).trim();
    if (!trimmed || loading) return;

    setErrorMsg(null);
    if (!textOverride) setInput('');

    const userMsg = {
      id: `u-${Date.now()}`,
      role: 'user' as const,
      content: trimmed,
      timestamp: new Date().toISOString(),
      level: profile.learningLevel,
    };

    const recentHistory = profile.cosmoHistory.slice(-8).map((m) => ({
      role: m.role,
      content: m.content,
    }));

    appendCosmoMessages([userMsg]);
    setLoading(true);

    try {
      const res = await fetch('/api/cosmo/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: trimmed,
          level: profile.learningLevel,
          context: cosmoContext,
          history: recentHistory,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Unable to reach COSMO AI right now.');
        return;
      }

      appendCosmoMessages([
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          content: data.reply,
          timestamp: new Date().toISOString(),
          level: profile.learningLevel,
        },
      ]);
    } catch {
      setErrorMsg('Network error while contacting COSMO AI server. Please retry.');
    } finally {
      setLoading(false);
    }
  };

  // Auto-send queued context prompts (e.g., "Ask COSMO about Mars")
  useEffect(() => {
    if (cosmoQuickPrompt && (mode === 'page' || cosmoDrawerOpen)) {
      const prompt = cosmoQuickPrompt;
      clearCosmoQuickPrompt();
      void sendMessage(prompt);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cosmoQuickPrompt, cosmoDrawerOpen, mode]);

  const panelContent = (
    <div className="flex h-full flex-col bg-[#070c18]">
      {/* Header */}
      <div className="flex items-center justify-between gap-4 border-b border-slate-800 px-5 py-4">
        <div>
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-cyan-400" />
            <h2 className="font-display text-lg font-bold text-white">COSMO AI Science Officer</h2>
          </div>
          <p className="mt-0.5 text-xs text-slate-400">
            Active context: {cosmoContext.section}
            {cosmoContext.selectedObject ? ` · ${cosmoContext.selectedObject}` : ''}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={clearCosmoHistory}
            title="Clear conversation"
            className="rounded-md border border-slate-800 p-2 text-slate-400 hover:border-slate-700 hover:text-white cursor-pointer"
          >
            <Trash2 className="h-4 w-4" />
          </button>
          {mode === 'drawer' && (
            <button
              type="button"
              onClick={() => setCosmoDrawerOpen(false)}
              aria-label="Close COSMO drawer"
              className="rounded-md border border-slate-800 p-2 text-slate-400 hover:border-slate-700 hover:text-white cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {/* Learning Level Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/80 bg-[#091020] px-5 py-2.5">
        <span className="text-xs text-slate-400">Explanation Depth</span>
        <div className="inline-flex rounded-md border border-slate-800 bg-[#050811] p-0.5 text-xs">
          {(['beginner', 'intermediate', 'advanced'] as LearningLevel[]).map((lvl) => (
            <button
              key={lvl}
              type="button"
              onClick={() => setLearningLevel(lvl)}
              className={`rounded px-3 py-1 capitalize transition-colors cursor-pointer ${
                profile.learningLevel === lvl
                  ? 'bg-cyan-400 text-slate-950 font-semibold'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              {lvl}
            </button>
          ))}
        </div>
      </div>

      {/* Messages */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto space-y-4 px-5 py-5">
        {profile.cosmoHistory.map((msg) => (
          <div
            key={msg.id}
            className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
          >
            <div
              className={`max-w-[88%] rounded-lg px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                msg.role === 'user'
                  ? 'bg-cyan-500/20 border border-cyan-500/35 text-slate-100'
                  : 'bg-[#0e172c] border border-slate-800 text-slate-200'
              }`}
            >
              {msg.content}
            </div>
            <span className="mt-1 font-mono text-[10px] text-slate-500">
              {msg.role === 'user' ? profile.callsign : 'COSMO'}
              {msg.level ? ` · ${msg.level}` : ''}
            </span>
          </div>
        ))}

        {loading && (
          <div className="flex items-start">
            <div className="rounded-lg border border-slate-800 bg-[#0e172c] px-4 py-3 text-xs text-cyan-300 font-mono">
              COSMO is analyzing astrophysical data...
            </div>
          </div>
        )}

        {errorMsg && (
          <div className="flex items-start gap-2.5 rounded-lg border border-rose-500/40 bg-rose-950/35 px-4 py-3 text-xs text-rose-200">
            <AlertCircle className="h-4 w-4 text-rose-400 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}
      </div>

      {/* Starter Prompt Suggestions */}
      <div className="border-t border-slate-800/80 px-5 pt-3 pb-2">
        <div className="flex gap-2 overflow-x-auto pb-1">
          {STARTER_QUESTIONS.map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => void sendMessage(q)}
              disabled={loading}
              className="shrink-0 rounded-md border border-slate-800 bg-[#0b1325] px-3 py-1.5 text-xs text-slate-300 hover:border-cyan-400/50 hover:text-white transition-colors cursor-pointer disabled:opacity-50"
            >
              {q}
            </button>
          ))}
        </div>
      </div>

      {/* Input Bar */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void sendMessage();
        }}
        className="flex items-center gap-2 border-t border-slate-800 bg-[#060b16] p-4"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={`Ask COSMO about ${cosmoContext.selectedObject || 'astronomy, black holes, or planets'}...`}
          className="flex-1 rounded-md border border-slate-700/80 bg-[#0c1427] px-3.5 py-2.5 text-sm text-white placeholder-slate-400 focus:border-cyan-400 focus:outline-none"
        />
        <button
          type="submit"
          disabled={loading || !input.trim()}
          className="inline-flex items-center gap-2 rounded-md bg-cyan-400 px-4 py-2.5 text-sm font-semibold text-slate-950 hover:bg-cyan-300 transition-colors cursor-pointer disabled:opacity-40"
        >
          <Send className="h-4 w-4" />
          <span className="hidden sm:inline">Send</span>
        </button>
      </form>
    </div>
  );

  if (mode === 'drawer') {
    if (!cosmoDrawerOpen) return null;
    return (
      <div
        className="fixed inset-0 z-50 flex justify-end bg-black/60"
        onClick={() => setCosmoDrawerOpen(false)}
      >
        <div
          className="h-full w-full max-w-lg border-l border-slate-800 shadow-2xl"
          onClick={(e) => e.stopPropagation()}
        >
          {panelContent}
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1160px] px-4 py-6 sm:px-6">
      <div className="h-[calc(100vh-7.5rem)] overflow-hidden rounded-xl border border-slate-800">
        {panelContent}
      </div>
    </div>
  );
};
