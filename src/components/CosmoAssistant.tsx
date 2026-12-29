import React, { useEffect, useRef, useState } from 'react';
import { Send, Trash2, X, AlertCircle, Sparkles, Square, RotateCcw, Zap, Brain } from 'lucide-react';
import { useCosmoverse } from '../context/CosmoverseContext';
import { LearningLevel } from '../types/cosmoverse';

const STARTER_QUESTIONS = [
  'What did ISRO’s Chandrayaan-3 discover on the Moon?',
  'Why were Roscosmos’s Venera Venus landings so remarkable?',
  'Compare ESA’s Rosetta and JAXA’s Hayabusa2 missions',
  'Why was China’s Chang’e-6 sample return historic?',
  'How does ISRO’s Aditya-L1 study the Sun?',
  'What happens near a black hole event horizon?',
  'Compare ISRO, NASA, ESA, Roscosmos & CNSA Moon plans',
  'How do scientists discover exoplanets?',
];

type SpeedMode = 'instant' | 'deep';

function renderInlineFormatting(text: string): React.ReactNode[] {
  const tokens = text.split(/(\*\*[^*]+\*\*|`[^`]+`|\*[^*\n]+\*)/g);
  return tokens.map((tok, i) => {
    if (tok.startsWith('**') && tok.endsWith('**') && tok.length > 4) {
      return (
        <strong key={i} className="font-semibold text-white">
          {tok.slice(2, -2)}
        </strong>
      );
    }
    if (tok.startsWith('`') && tok.endsWith('`') && tok.length > 2) {
      return (
        <code key={i} className="rounded bg-slate-900/90 px-1 py-0.5 font-mono text-[12px] text-cyan-300">
          {tok.slice(1, -1)}
        </code>
      );
    }
    if (tok.startsWith('*') && tok.endsWith('*') && tok.length > 2) {
      return (
        <em key={i} className="italic text-slate-200">
          {tok.slice(1, -1)}
        </em>
      );
    }
    return <React.Fragment key={i}>{tok}</React.Fragment>;
  });
}

const FormattedCosmoText: React.FC<{ content: string; streaming?: boolean }> = ({ content, streaming }) => {
  const lines = content.split('\n');
  const blocks: React.ReactNode[] = [];
  let listItems: { ordered: boolean; text: string }[] = [];

  const flushList = (keyPrefix: string) => {
    if (listItems.length === 0) return;
    const isOrdered = listItems[0].ordered;
    const Tag = isOrdered ? 'ol' : 'ul';
    blocks.push(
      <Tag
        key={`${keyPrefix}-list-${blocks.length}`}
        className={`my-2 space-y-1 pl-5 ${isOrdered ? 'list-decimal' : 'list-disc'} marker:text-cyan-400`}
      >
        {listItems.map((item, idx) => (
          <li key={idx} className="leading-relaxed">
            {renderInlineFormatting(item.text)}
          </li>
        ))}
      </Tag>
    );
    listItems = [];
  };

  lines.forEach((rawLine, idx) => {
    const line = rawLine.trim();
    if (!line) {
      flushList(`empty-${idx}`);
      return;
    }

    const headingMatch = line.match(/^#{1,3}\s+(.+)$/);
    if (headingMatch) {
      flushList(`h-${idx}`);
      blocks.push(
        <p key={`h-${idx}`} className="mt-2.5 mb-1 font-display text-sm font-semibold text-cyan-200">
          {renderInlineFormatting(headingMatch[1])}
        </p>
      );
      return;
    }

    const bulletMatch = line.match(/^[-*•]\s+(.+)$/);
    if (bulletMatch) {
      if (listItems.length > 0 && listItems[0].ordered) flushList(`switch-${idx}`);
      listItems.push({ ordered: false, text: bulletMatch[1] });
      return;
    }

    const orderedMatch = line.match(/^\d+\.\s+(.+)$/);
    if (orderedMatch) {
      if (listItems.length > 0 && !listItems[0].ordered) flushList(`switch-o-${idx}`);
      listItems.push({ ordered: true, text: orderedMatch[1] });
      return;
    }

    flushList(`p-${idx}`);
    blocks.push(
      <p key={`p-${idx}`} className={blocks.length > 0 ? 'mt-2 leading-relaxed' : 'leading-relaxed'}>
        {renderInlineFormatting(line)}
      </p>
    );
  });

  flushList('end');

  return (
    <div className="space-y-0.5 break-words">
      {blocks}
      {streaming && (
        <span
          className="ml-0.5 inline-block h-3.5 w-1.5 animate-pulse rounded-xs bg-cyan-400 align-middle"
          aria-hidden="true"
        />
      )}
    </div>
  );
};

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
    updateCosmoMessage,
    clearCosmoHistory,
  } = useCosmoverse();

  const [input, setInput] = useState('');
  const [speedMode, setSpeedMode] = useState<SpeedMode>('instant');
  const [loading, setLoading] = useState(false);
  const [streamingId, setStreamingId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [lastPrompt, setLastPrompt] = useState<string | null>(null);

  const scrollRef = useRef<HTMLDivElement | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior: streamingId ? 'auto' : 'smooth' });
  }, [profile.cosmoHistory, loading, streamingId]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const stopStreaming = () => {
    abortRef.current?.abort();
    abortRef.current = null;
    setLoading(false);
    setStreamingId(null);
  };

  const sendMessage = async (textOverride?: string) => {
    const trimmed = (textOverride ?? input).trim();
    if (!trimmed || loading) return;

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setErrorMsg(null);
    setLastPrompt(trimmed);
    if (!textOverride) setInput('');

    const now = Date.now();
    const userMsg = {
      id: `u-${now}`,
      role: 'user' as const,
      content: trimmed,
      timestamp: new Date(now).toISOString(),
      level: profile.learningLevel,
    };

    const assistantId = `a-${now + 1}`;
    const placeholderAssistant = {
      id: assistantId,
      role: 'assistant' as const,
      content: '',
      timestamp: new Date(now + 1).toISOString(),
      level: profile.learningLevel,
    };

    const recentHistory = profile.cosmoHistory
      .slice(-8)
      .filter((m) => m.content.trim().length > 0)
      .map((m) => ({
        role: m.role,
        content: m.content,
      }));

    appendCosmoMessages([userMsg, placeholderAssistant]);
    setLoading(true);
    setStreamingId(assistantId);

    let accumulated = '';
    try {
      const res = await fetch('/api/cosmo/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          message: trimmed,
          level: profile.learningLevel,
          speedMode,
          stream: true,
          context: cosmoContext,
          history: recentHistory,
        }),
      });

      const contentType = res.headers.get('content-type') || '';
      if (!res.ok) {
        const data = contentType.includes('application/json') ? await res.json().catch(() => ({})) : {};
        throw new Error(data.error || 'Unable to reach COSMO AI right now.');
      }

      if (!res.body || !contentType.includes('text/event-stream')) {
        const data = await res.json();
        accumulated = data.reply || '';
        updateCosmoMessage(assistantId, accumulated);
        return;
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        const frames = buffer.split('\n\n');
        buffer = frames.pop() ?? '';

        for (const frame of frames) {
          const dataLines = frame
            .split('\n')
            .filter((l) => l.startsWith('data:'))
            .map((l) => l.slice(5).trim());

          for (const line of dataLines) {
            if (!line) continue;
            let parsed: { type?: string; text?: string; error?: string };
            try {
              parsed = JSON.parse(line);
            } catch {
              continue;
            }
            if (parsed.type === 'delta' && typeof parsed.text === 'string') {
              accumulated += parsed.text;
              updateCosmoMessage(assistantId, accumulated);
            } else if (parsed.type === 'error') {
              throw new Error(parsed.error || 'COSMO interrupted the transmission.');
            }
          }
        }
      }

      if (!accumulated.trim()) {
        throw new Error('COSMO returned an empty response. Please retry.');
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        if (!accumulated.trim()) {
          updateCosmoMessage(assistantId, 'Transmission stopped.');
        }
        return;
      }
      const message = err instanceof Error ? err.message : 'Network error while contacting COSMO AI server.';
      if (!accumulated.trim()) {
        updateCosmoMessage(assistantId, '');
      }
      setErrorMsg(message);
    } finally {
      if (abortRef.current === controller) {
        abortRef.current = null;
      }
      setLoading(false);
      setStreamingId(null);
    }
  };

  // Auto-send queued context prompts (e.g., "Ask COSMO about Chandrayaan-3")
  useEffect(() => {
    if (cosmoQuickPrompt && (mode === 'page' || cosmoDrawerOpen)) {
      const prompt = cosmoQuickPrompt;
      clearCosmoQuickPrompt();
      void sendMessage(prompt);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cosmoQuickPrompt, cosmoDrawerOpen, mode]);

  const panelContent = (
    <div className="flex h-full min-h-0 flex-col bg-[#070c18]">
      {/* Header */}
      <div className="flex items-center justify-between gap-3 border-b border-slate-800 px-4 py-3.5 sm:px-5 sm:py-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 shrink-0 text-cyan-400" />
            <h2 className="truncate font-display text-base font-bold text-white sm:text-lg">
              COSMO AI Science Officer
            </h2>
          </div>
          <p className="mt-0.5 truncate text-xs text-slate-400">
            Context: {cosmoContext.section}
            {cosmoContext.selectedObject ? ` · ${cosmoContext.selectedObject}` : ''}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={() => {
              stopStreaming();
              setErrorMsg(null);
              clearCosmoHistory();
            }}
            title="Clear conversation"
            className="inline-flex min-h-[38px] min-w-[38px] items-center justify-center rounded-md border border-slate-800 p-2 text-slate-400 hover:border-slate-700 hover:text-white cursor-pointer"
          >
            <Trash2 className="h-4 w-4" />
          </button>
          {mode === 'drawer' && (
            <button
              type="button"
              onClick={() => setCosmoDrawerOpen(false)}
              aria-label="Close COSMO drawer"
              className="inline-flex min-h-[38px] min-w-[38px] items-center justify-center rounded-md border border-slate-800 p-2 text-slate-400 hover:border-slate-700 hover:text-white cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {/* Controls: Learning Depth & Speed Mode */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-slate-800/80 bg-[#091020] px-4 py-2.5 sm:px-5">
        <div className="inline-flex rounded-md border border-slate-800 bg-[#050811] p-0.5 text-[11px] sm:text-xs">
          {(['beginner', 'intermediate', 'advanced'] as LearningLevel[]).map((lvl) => (
            <button
              key={lvl}
              type="button"
              onClick={() => setLearningLevel(lvl)}
              className={`rounded px-2.5 py-1 capitalize transition-colors cursor-pointer sm:px-3 ${
                profile.learningLevel === lvl
                  ? 'bg-cyan-400 text-slate-950 font-semibold'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              {lvl}
            </button>
          ))}
        </div>

        <div className="inline-flex rounded-md border border-slate-800 bg-[#050811] p-0.5 text-[11px] sm:text-xs">
          <button
            type="button"
            onClick={() => setSpeedMode('instant')}
            className={`inline-flex items-center gap-1 rounded px-2.5 py-1 transition-colors cursor-pointer ${
              speedMode === 'instant'
                ? 'bg-emerald-400 text-slate-950 font-semibold'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Zap className="h-3 w-3" />
            Instant
          </button>
          <button
            type="button"
            onClick={() => setSpeedMode('deep')}
            className={`inline-flex items-center gap-1 rounded px-2.5 py-1 transition-colors cursor-pointer ${
              speedMode === 'deep'
                ? 'bg-violet-400 text-slate-950 font-semibold'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Brain className="h-3 w-3" />
            Deep
          </button>
        </div>
      </div>

      {/* Messages */}
      <div ref={scrollRef} className="flex-1 min-h-0 overflow-y-auto space-y-4 px-4 py-4 sm:px-5 sm:py-5">
        {profile.cosmoHistory.map((msg) => {
          const isActiveStream = streamingId === msg.id;
          if (msg.role === 'assistant' && !msg.content && !isActiveStream) return null;

          return (
            <div
              key={msg.id}
              className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
            >
              <div
                className={`max-w-[92%] sm:max-w-[85%] rounded-xl px-3.5 py-2.5 text-sm leading-relaxed sm:px-4 sm:py-3 ${
                  msg.role === 'user'
                    ? 'bg-cyan-500/20 border border-cyan-500/35 text-slate-100 whitespace-pre-wrap break-words'
                    : 'bg-[#0e172c] border border-slate-800 text-slate-200'
                }`}
              >
                {msg.role === 'user' ? (
                  msg.content
                ) : msg.content ? (
                  <FormattedCosmoText content={msg.content} streaming={isActiveStream} />
                ) : (
                  <span className="inline-flex items-center gap-2 font-mono text-xs text-cyan-300">
                    <span className="h-2 w-2 animate-ping rounded-full bg-cyan-400" />
                    Thinking...
                  </span>
                )}
              </div>
              <span className="mt-1 font-mono text-[10px] text-slate-500">
                {msg.role === 'user' ? profile.callsign : 'COSMO'}
                {msg.level ? ` · ${msg.level}` : ''}
              </span>
            </div>
          );
        })}

        {errorMsg && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-rose-500/40 bg-rose-950/35 px-4 py-3 text-xs text-rose-200">
            <div className="flex items-start gap-2 min-w-0 flex-1">
              <AlertCircle className="h-4 w-4 text-rose-400 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
            {lastPrompt && (
              <button
                type="button"
                onClick={() => void sendMessage(lastPrompt)}
                className="inline-flex shrink-0 items-center gap-1 rounded border border-rose-400/50 px-2.5 py-1 text-rose-100 hover:bg-rose-900/40 cursor-pointer"
              >
                <RotateCcw className="h-3 w-3" />
                Retry
              </button>
            )}
          </div>
        )}
      </div>

      {/* Starter Prompt Suggestions */}
      <div className="border-t border-slate-800/80 px-4 pt-2.5 pb-2 sm:px-5">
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
        className="flex items-center gap-2 border-t border-slate-800 bg-[#060b16] p-3 sm:p-4"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={`Ask about ISRO, Roscosmos, ESA, CNSA, JAXA, NASA, or ${cosmoContext.selectedObject || 'astrophysics'}...`}
          className="min-w-0 flex-1 rounded-md border border-slate-700/80 bg-[#0c1427] px-3.5 py-2.5 text-sm text-white placeholder-slate-400 focus:border-cyan-400 focus:outline-none"
        />
        {loading ? (
          <button
            type="button"
            onClick={stopStreaming}
            className="inline-flex min-h-[42px] shrink-0 items-center gap-1.5 rounded-md border border-rose-500/50 bg-rose-950/60 px-3.5 py-2.5 text-xs font-semibold text-rose-100 hover:bg-rose-900/70 transition-colors cursor-pointer"
          >
            <Square className="h-3.5 w-3.5 fill-current" />
            <span className="hidden sm:inline">Stop</span>
          </button>
        ) : (
          <button
            type="submit"
            disabled={!input.trim()}
            className="inline-flex min-h-[42px] shrink-0 items-center gap-2 rounded-md bg-cyan-400 px-4 py-2.5 text-sm font-semibold text-slate-950 hover:bg-cyan-300 transition-colors cursor-pointer disabled:opacity-40"
          >
            <Send className="h-4 w-4" />
            <span className="hidden sm:inline">Send</span>
          </button>
        )}
      </form>
    </div>
  );

  if (mode === 'drawer') {
    if (!cosmoDrawerOpen) return null;
    return (
      <div
        className="fixed inset-0 z-50 flex justify-end bg-black/65"
        onClick={() => setCosmoDrawerOpen(false)}
      >
        <div
          className="h-[100dvh] w-full max-w-lg border-l border-slate-800 shadow-2xl"
          onClick={(e) => e.stopPropagation()}
        >
          {panelContent}
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1160px] px-3 py-3 sm:px-6 sm:py-5">
      <div className="h-[calc(100dvh-5.25rem)] overflow-hidden rounded-xl border border-slate-800 sm:h-[calc(100dvh-6.25rem)]">
        {panelContent}
      </div>
    </div>
  );
};
