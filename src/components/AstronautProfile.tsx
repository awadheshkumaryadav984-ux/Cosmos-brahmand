import React, { useRef, useState } from 'react';
import {
  Award,
  Download,
  Upload,
  Plus,
  Trash2,
  Bookmark,
  Check,
  Pencil,
  Cloud,
  FileText,
  X,
} from 'lucide-react';
import { useCosmoverse } from '../context/CosmoverseContext';
import { ACADEMY_MODULES, getAstronautRank, SPACE_MISSIONS } from '../data/academyAndMissionsData';
import { GraphicsQuality, LearningLevel } from '../types/cosmoverse';
import { PWAInstallButton } from './PWAInstallButton';

export const AstronautProfile: React.FC = () => {
  const {
    profile,
    cloudUser,
    syncStatus,
    setAuthModalOpen,
    updateCallsign,
    setGraphicsQuality,
    setLearningLevel,
    addJournalEntry,
    updateJournalEntry,
    deleteJournalEntry,
    toggleSavedDiscovery,
    exportProfileJson,
    importProfileJson,
    navigateTo,
  } = useCosmoverse();

  const { current: rank, next: nextRank } = getAstronautRank(profile.xp);

  const [editingCallsign, setEditingCallsign] = useState(false);
  const [callsignDraft, setCallsignDraft] = useState(profile.callsign);

  // New Journal Entry Form
  const [noteTitle, setNoteTitle] = useState('');
  const [noteObject, setNoteObject] = useState('');
  const [noteBody, setNoteBody] = useState('');
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [editTitleDraft, setEditTitleDraft] = useState('');
  const [editBodyDraft, setEditBodyDraft] = useState('');
  const [importMsg, setImportMsg] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleAddNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteTitle.trim() || !noteBody.trim()) return;
    addJournalEntry({
      title: noteTitle.trim(),
      objectRef: noteObject.trim() || 'General Observation',
      category: 'Field Note',
      notes: noteBody.trim(),
    });
    setNoteTitle('');
    setNoteObject('');
    setNoteBody('');
  };

  const handleDownloadBackup = () => {
    const json = exportProfileJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `cosmoverse-profile-${profile.callsign.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const result = importProfileJson(String(reader.result || ''));
      setImportMsg(result.ok ? 'Backup successfully restored.' : result.error || 'Import failed.');
    };
    reader.readAsText(file);
  };

  const handleExportJournalMarkdown = () => {
    const md = [
      `# COSMOVERSE Discovery Journal — ${profile.callsign}`,
      `> Exported ${new Date().toISOString().slice(0, 10)} · ${profile.journal.length} entries`,
      '',
      ...profile.journal.flatMap((entry) => [
        `## ${entry.title}`,
        `- **Object:** ${entry.objectRef}`,
        `- **Category:** ${entry.category}`,
        `- **Date:** ${entry.createdAt.slice(0, 10)}`,
        '',
        entry.notes,
        '',
        '---',
        '',
      ]),
    ].join('\n');
    const blob = new Blob([md], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `cosmoverse-journal-${profile.callsign.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="mx-auto max-w-[1280px] px-4 py-8 sm:px-6 space-y-8">
      {/* Top Astronaut Dossier Banner */}
      <section className="flex flex-wrap items-center justify-between gap-6 rounded-xl border border-slate-800 bg-[#090f1e] p-6">
        <div className="flex items-center gap-5">
          <img
            src="/src/assets/images/astronaut_emblem_crest_1797045849936.jpg"
            alt="Astronaut Mission Crest"
            referrerPolicy="no-referrer"
            className="h-20 w-20 rounded-full border-2 border-cyan-500/50 object-cover"
          />
          <div>
            <p className="font-mono text-xs text-cyan-400">
              {rank.insignia} · {rank.title}
            </p>
            {editingCallsign ? (
              <div className="mt-1 flex items-center gap-2">
                <input
                  type="text"
                  value={callsignDraft}
                  onChange={(e) => setCallsignDraft(e.target.value)}
                  className="rounded border border-cyan-400 bg-[#050811] px-2.5 py-1 font-display text-xl text-white focus:outline-none"
                  autoFocus
                />
                <button
                  type="button"
                  onClick={() => {
                    updateCallsign(callsignDraft);
                    setEditingCallsign(false);
                  }}
                  className="rounded bg-cyan-400 p-1.5 text-slate-950 cursor-pointer"
                >
                  <Check className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <div className="mt-0.5 flex items-center gap-2">
                <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">{profile.callsign}</h1>
                <button
                  type="button"
                  onClick={() => {
                    setCallsignDraft(profile.callsign);
                    setEditingCallsign(true);
                  }}
                  aria-label="Edit astronaut callsign"
                  className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer"
                >
                  <Pencil className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
            <p className="mt-1 font-mono text-xs text-slate-400 tabular-nums">
              {profile.xp} XP {nextRank ? `· Next Rank (${nextRank.title}) at ${nextRank.minXp} XP` : '· Maximum Rank'}
            </p>
          </div>
        </div>

        {/* Cloud Sync & Backup Export/Import */}
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setAuthModalOpen(true)}
            className={`inline-flex items-center gap-1.5 rounded-md border px-3.5 py-2 text-xs font-medium cursor-pointer ${
              cloudUser
                ? 'border-emerald-500/45 bg-emerald-950/30 text-emerald-200'
                : 'border-cyan-500/45 bg-cyan-950/30 text-cyan-200 hover:bg-cyan-950/55'
            }`}
          >
            <Cloud className="h-3.5 w-3.5" />
            {cloudUser ? `Cloud: ${syncStatus}` : 'Sign In & Sync'}
          </button>
          <button
            type="button"
            onClick={handleDownloadBackup}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-700 bg-slate-900 px-3.5 py-2 text-xs font-medium text-slate-200 hover:border-cyan-400/60 cursor-pointer"
          >
            <Download className="h-3.5 w-3.5 text-cyan-400" />
            Export JSON
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-700 bg-slate-900 px-3.5 py-2 text-xs font-medium text-slate-200 hover:border-cyan-400/60 cursor-pointer"
          >
            <Upload className="h-3.5 w-3.5 text-slate-300" />
            Import Backup
          </button>
          <input ref={fileInputRef} type="file" accept="application/json" onChange={handleFileUpload} className="hidden" />
        </div>
      </section>

      {importMsg && <p className="text-xs text-cyan-300">{importMsg}</p>}

      {/* Exploration Metrics & Settings */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-800 bg-[#090f1e] p-4">
          <div className="text-xs text-slate-400">Missions Completed</div>
          <div className="mt-1 font-mono text-2xl font-bold text-white tabular-nums">
            {profile.completedMissions.length} / {SPACE_MISSIONS.length}
          </div>
        </div>
        <div className="rounded-xl border border-slate-800 bg-[#090f1e] p-4">
          <div className="text-xs text-slate-400">Academy Modules</div>
          <div className="mt-1 font-mono text-2xl font-bold text-white tabular-nums">
            {profile.completedLessons.length} / {ACADEMY_MODULES.length}
          </div>
        </div>
        <div className="rounded-xl border border-slate-800 bg-[#090f1e] p-4">
          <div className="text-xs text-slate-400">Custom Creations</div>
          <div className="mt-1 font-mono text-2xl font-bold text-cyan-300 tabular-nums">
            {profile.creations.length}
          </div>
        </div>
        <div className="rounded-xl border border-slate-800 bg-[#090f1e] p-4">
          <div className="text-xs text-slate-400">Journal Entries</div>
          <div className="mt-1 font-mono text-2xl font-bold text-white tabular-nums">
            {profile.journal.length}
          </div>
        </div>
      </div>

      {/* Preferences + Badges */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="rounded-xl border border-slate-800 bg-[#090f1e] p-5 space-y-4">
          <h2 className="font-display text-lg font-semibold text-white">Ship Systems & Preferences</h2>
          <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
            <span className="text-slate-400">3D Graphics Performance</span>
            <div className="inline-flex rounded-md border border-slate-800 bg-[#050811] p-0.5">
              {(['low', 'medium', 'high'] as GraphicsQuality[]).map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => setGraphicsQuality(q)}
                  className={`rounded px-3 py-1.5 capitalize cursor-pointer ${
                    profile.graphicsQuality === q ? 'bg-cyan-400 text-slate-950 font-semibold' : 'text-slate-400'
                  }`}
                >
                  {q}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
            <span className="text-slate-400">COSMO Default Learning Level</span>
            <div className="inline-flex rounded-md border border-slate-800 bg-[#050811] p-0.5">
              {(['beginner', 'intermediate', 'advanced'] as LearningLevel[]).map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setLearningLevel(lvl)}
                  className={`rounded px-3 py-1.5 capitalize cursor-pointer ${
                    profile.learningLevel === lvl ? 'bg-cyan-400 text-slate-950 font-semibold' : 'text-slate-400'
                  }`}
                >
                  {lvl}
                </button>
              ))}
            </div>
          </div>
          <p className="text-[11px] text-slate-500">
            Progress, creations, and discovery journal entries are automatically persisted in browser storage on this device. Use Export Local Backup anytime to transfer data across devices.
          </p>
          <div className="pt-1">
            <PWAInstallButton />
          </div>
        </section>

        <section className="rounded-xl border border-slate-800 bg-[#090f1e] p-5">
          <h2 className="font-display text-lg font-semibold text-white">Achievement Badges & Quiz Scores</h2>
          <div className="mt-3 flex flex-wrap gap-3 text-xs">
            {profile.badges.map((b) => (
              <span key={b} className="inline-flex items-center gap-1.5 text-cyan-300">
                <Award className="h-4 w-4 text-amber-400" />
                {b}
              </span>
            ))}
          </div>
          <div className="mt-4 border-t border-slate-800 pt-3">
            <div className="text-xs font-semibold text-slate-300">Recorded Quiz Results</div>
            {Object.keys(profile.quizScores).length === 0 ? (
              <p className="mt-1 text-xs text-slate-500">
                No quizzes submitted yet. Visit Space Academy to complete your first assessment.
              </p>
            ) : (
              <div className="mt-2 space-y-1.5 text-xs">
                {Object.entries(profile.quizScores).map(([modId, rec]) => {
                  const mod = ACADEMY_MODULES.find((m) => m.id === modId);
                  return (
                    <div key={modId} className="flex justify-between font-mono text-slate-300">
                      <span>{mod?.title || modId}</span>
                      <span className="text-emerald-400">
                        {rec.score}/{rec.total}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Personal Discovery Journal */}
      <section className="rounded-xl border border-slate-800 bg-[#090f1e] p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-2xl font-bold text-white">Personal Discovery Journal</h2>
            <p className="mt-1 text-xs text-slate-400">
              Record, edit, and export field notes, hypotheses, and COSMO AI science briefs.
            </p>
          </div>
          {profile.journal.length > 0 && (
            <button
              type="button"
              onClick={handleExportJournalMarkdown}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-cyan-400/60 cursor-pointer"
            >
              <FileText className="h-3.5 w-3.5 text-cyan-400" />
              Export Markdown
            </button>
          )}
        </div>

        <form onSubmit={handleAddNote} className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 text-xs">
          <input
            type="text"
            value={noteTitle}
            onChange={(e) => setNoteTitle(e.target.value)}
            placeholder="Entry title (e.g. Observations on Saturn's Ring Gaps)"
            className="rounded-md border border-slate-700 bg-[#050811] px-3 py-2 text-white placeholder-slate-500"
          />
          <input
            type="text"
            value={noteObject}
            onChange={(e) => setNoteObject(e.target.value)}
            placeholder="Astronomical object (e.g. Saturn, M87*, Mars)"
            className="rounded-md border border-slate-700 bg-[#050811] px-3 py-2 text-white placeholder-slate-500"
          />
          <textarea
            rows={3}
            value={noteBody}
            onChange={(e) => setNoteBody(e.target.value)}
            placeholder="Write your astronomical notes and questions..."
            className="sm:col-span-2 rounded-md border border-slate-700 bg-[#050811] px-3 py-2 text-white placeholder-slate-500"
          />
          <div className="sm:col-span-2">
            <button
              type="submit"
              disabled={!noteTitle.trim() || !noteBody.trim()}
              className="inline-flex items-center gap-1.5 rounded-md bg-cyan-400 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-cyan-300 disabled:opacity-40 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Journal Entry
            </button>
          </div>
        </form>

        <div className="mt-6 space-y-3">
          {profile.journal.map((entry) => {
            const isEditing = editingNoteId === entry.id;
            return (
              <div key={entry.id} className="rounded-lg border border-slate-800 bg-[#060b17] p-4">
                {isEditing ? (
                  <div className="space-y-2.5 text-xs">
                    <input
                      type="text"
                      value={editTitleDraft}
                      onChange={(e) => setEditTitleDraft(e.target.value)}
                      className="w-full rounded border border-cyan-400 bg-[#050811] px-2.5 py-1.5 font-display text-sm text-white focus:outline-none"
                    />
                    <textarea
                      rows={3}
                      value={editBodyDraft}
                      onChange={(e) => setEditBodyDraft(e.target.value)}
                      className="w-full rounded border border-slate-700 bg-[#050811] px-2.5 py-1.5 text-white focus:border-cyan-400 focus:outline-none"
                    />
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          if (editTitleDraft.trim() && editBodyDraft.trim()) {
                            updateJournalEntry(entry.id, {
                              title: editTitleDraft.trim(),
                              notes: editBodyDraft.trim(),
                            });
                          }
                          setEditingNoteId(null);
                        }}
                        className="inline-flex items-center gap-1 rounded bg-cyan-400 px-3 py-1 font-semibold text-slate-950 cursor-pointer"
                      >
                        <Check className="h-3.5 w-3.5" /> Save
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingNoteId(null)}
                        className="inline-flex items-center gap-1 rounded border border-slate-700 px-3 py-1 text-slate-300 cursor-pointer"
                      >
                        <X className="h-3.5 w-3.5" /> Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="font-mono text-[11px] text-cyan-400">
                          {entry.objectRef} · {entry.category} · {entry.createdAt.slice(0, 10)}
                        </div>
                        <h3 className="mt-0.5 font-display text-base font-semibold text-white">{entry.title}</h3>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingNoteId(entry.id);
                            setEditTitleDraft(entry.title);
                            setEditBodyDraft(entry.notes);
                          }}
                          aria-label="Edit journal entry"
                          className="rounded p-1 text-slate-500 hover:text-cyan-300 cursor-pointer"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteJournalEntry(entry.id)}
                          aria-label="Delete journal entry"
                          className="rounded p-1 text-slate-500 hover:text-rose-400 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                    <p className="mt-2 text-xs leading-relaxed text-slate-300 whitespace-pre-wrap">{entry.notes}</p>
                  </>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Bookmarked Real Discoveries */}
      <section className="rounded-xl border border-slate-800 bg-[#090f1e] p-6">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-xl font-bold text-white">
              Saved NASA Discoveries ({profile.savedDiscoveries.length})
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">
              Bookmarked APOD observations, telescope imagery, and confirmed exoplanets.
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigateTo('discovery')}
            className="text-xs font-medium text-cyan-400 hover:text-cyan-300 cursor-pointer"
          >
            Browse Discovery Center
          </button>
        </div>

        {profile.savedDiscoveries.length === 0 ? (
          <p className="mt-4 text-xs text-slate-500">
            No discoveries bookmarked yet. Explore Space Discovery Center to save real NASA data here.
          </p>
        ) : (
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {profile.savedDiscoveries.map((d) => (
              <div key={d.id} className="flex items-start justify-between gap-3 rounded-lg border border-slate-800 bg-[#060b17] p-4">
                <div className="min-w-0">
                  <div className="font-mono text-[10px] text-cyan-400">
                    {d.source} {d.date ? `· ${d.date}` : ''}
                  </div>
                  <h3 className="mt-0.5 font-semibold text-sm text-white">{d.title}</h3>
                  <p className="mt-1 text-xs text-slate-400 line-clamp-2">{d.summary}</p>
                </div>
                <button
                  type="button"
                  onClick={() => toggleSavedDiscovery(d)}
                  title="Remove bookmark"
                  className="text-slate-500 hover:text-rose-400 cursor-pointer shrink-0"
                >
                  <Bookmark className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
