/**
 * VideoCreator — the Custom Video creator, WWE 2K style.
 *
 * Make videos that play on the Titantron during entrances and victories.
 * You build a video out of clips in an order, set how long each clip runs,
 * and add text that pops up on screen at the right second.
 *
 * IMPORTANT — stored as a plan, not a video file: this creator saves a
 * recipe (which clips, in what order, for how long, with what text). It does
 * NOT encode or render a real video file — the game plays the plan back by
 * showing the clips in order. Real video rendering/export is follow-up work.
 *
 * Saved videos live in localStorage under 'bannon_video_v1'. The Entrance
 * Editor's movie picker reads this list, so a video you make here can play
 * on the Titantron, the stage, the ramp, and every other screen.
 */

import { useMemo, useState } from 'react';
import { ChevronDown, ChevronUp, Clapperboard, Film, Plus, Save, Trash2, Type } from 'lucide-react';
import { K2Shell } from './K2Shell';
import { K2CategoryList } from './K2CategoryList';
import { K2SearchSort } from './K2SearchSort';
import { K2_RED } from './k2Theme';

export interface VideoClip {
  id: string;
  name: string;
  source: string; // built-in clip id, or 'upload:<file name>'
  duration: number; // seconds this clip plays
}

export interface TextOverlay {
  id: string;
  text: string;
  atSecond: number;
  color: string;
  size: 'small' | 'medium' | 'large';
}

export interface CustomVideo {
  kind: 'video';
  id: string;
  name: string;
  creator: string;
  tags: string[];
  updatedAt: number;
  clips: VideoClip[];
  overlays: TextOverlay[];
  loop: boolean;
}

const STORAGE_KEY = 'bannon_video_v1';

// Built-in clips — the game-file content (real footage / renders) drops in here later.
const BUILTIN_CLIPS: { id: string; name: string; desc: string }[] = [
  { id: 'clip-fire', name: 'Fire Background', desc: 'Flames rolling across the screen.' },
  { id: 'clip-neon', name: 'Neon City', desc: 'City lights at night, fast cuts.' },
  { id: 'clip-crowd', name: 'Crowd Roar', desc: 'The crowd on its feet, hands up.' },
  { id: 'clip-spotlight', name: 'Spotlight Sweep', desc: 'A single light sweeping the dark.' },
  { id: 'clip-gold', name: 'Gold Shine', desc: 'Gold light washing over the screen.' },
  { id: 'clip-static', name: 'Static Storm', desc: 'TV static and glitch cuts.' },
  { id: 'clip-highlight', name: 'Highlight Reel', desc: 'Big moves, one after another.' },
  { id: 'clip-slowmo', name: 'Slow-Motion Walk', desc: 'The walk to the ring, slowed down.' },
];

function newId(): string {
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

function loadAll(): CustomVideo[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveAll(items: CustomVideo[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  } catch {
    // Storage full — the save is lost.
  }
}

function creatorName(): string {
  return localStorage.getItem('bannon_creator_name') || 'You';
}

function blankVideo(): CustomVideo {
  return {
    kind: 'video',
    id: newId(),
    name: 'New Video',
    creator: creatorName(),
    tags: [],
    updatedAt: Date.now(),
    clips: [],
    overlays: [],
    loop: true,
  };
}

type Section = 'clips' | 'text' | 'settings' | 'saved';

const SECTIONS: { id: Section; label: string; sublabel: string }[] = [
  { id: 'clips', label: 'Clips', sublabel: 'What plays, in what order' },
  { id: 'text', label: 'Text', sublabel: 'Words on screen' },
  { id: 'settings', label: 'Settings', sublabel: 'Name + looping' },
  { id: 'saved', label: 'Saved', sublabel: 'Your videos' },
];

const SORT_OPTIONS = [
  { id: 'name-asc', label: 'Name A–Z' },
  { id: 'name-desc', label: 'Name Z–A' },
  { id: 'newest', label: 'Newest first' },
  { id: 'oldest', label: 'Oldest first' },
];

export function VideoCreator() {
  const [draft, setDraft] = useState<CustomVideo>(blankVideo);
  const [section, setSection] = useState<Section>('clips');
  const [saved, setSaved] = useState<CustomVideo[]>(loadAll);
  const [saveTags, setSaveTags] = useState('');
  const [search, setSearch] = useState('');
  const [sortId, setSortId] = useState('newest');
  const [clipSearch, setClipSearch] = useState('');
  const [notice, setNotice] = useState('');

  // New-overlay form state.
  const [overlayText, setOverlayText] = useState('');
  const [overlaySecond, setOverlaySecond] = useState(0);
  const [overlayColor, setOverlayColor] = useState('#ffffff');
  const [overlaySize, setOverlaySize] = useState<'small' | 'medium' | 'large'>('medium');

  const patch = (p: Partial<CustomVideo>) => setDraft((d) => ({ ...d, ...p }));
  const totalSeconds = draft.clips.reduce((sum, c) => sum + c.duration, 0);

  const saveCurrent = () => {
    const tags = saveTags.split(',').map((t) => t.trim()).filter(Boolean);
    const item: CustomVideo = { ...draft, creator: creatorName(), tags, updatedAt: Date.now() };
    const next = [...saved.filter((s) => s.id !== item.id), item];
    saveAll(next);
    setSaved(next);
    setDraft(item);
    setNotice(`Saved "${item.name}".`);
    setTimeout(() => setNotice(''), 3000);
  };

  const loadSaved = (item: CustomVideo) => {
    setDraft(item);
    setSaveTags(item.tags.join(', '));
    setSection('clips');
  };

  const deleteSaved = (id: string) => {
    const next = saved.filter((s) => s.id !== id);
    saveAll(next);
    setSaved(next);
  };

  const moveClip = (index: number, dir: -1 | 1) => {
    const next = [...draft.clips];
    const target = index + dir;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target], next[index]];
    patch({ clips: next });
  };

  const filteredClips = useMemo(() => {
    const q = clipSearch.trim().toLowerCase();
    if (!q) return BUILTIN_CLIPS;
    return BUILTIN_CLIPS.filter((c) => c.name.toLowerCase().includes(q) || c.desc.toLowerCase().includes(q));
  }, [clipSearch]);

  const filteredSaved = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = saved.filter((s) => {
      if (!q) return true;
      return (
        s.name.toLowerCase().includes(q) ||
        s.creator.toLowerCase().includes(q) ||
        s.tags.some((t) => t.toLowerCase().includes(q))
      );
    });
    const sorted = [...list];
    if (sortId === 'name-asc') sorted.sort((a, b) => a.name.localeCompare(b.name));
    if (sortId === 'name-desc') sorted.sort((a, b) => b.name.localeCompare(a.name));
    if (sortId === 'newest') sorted.sort((a, b) => b.updatedAt - a.updatedAt);
    if (sortId === 'oldest') sorted.sort((a, b) => a.updatedAt - b.updatedAt);
    return sorted;
  }, [saved, search, sortId]);

  const preview = (
    <div className="space-y-3">
      <div className="rounded-lg border border-neutral-800 bg-neutral-950 p-4">
        <div className="text-[10px] font-bold uppercase tracking-widest text-neutral-500">Video plan</div>
        <div className="mt-2 text-lg font-bold text-white">{draft.name}</div>
        <div className="mt-1 text-xs text-neutral-400">
          {draft.clips.length} clip{draft.clips.length === 1 ? '' : 's'} · {totalSeconds}s total ·{' '}
          {draft.loop ? 'loops' : 'plays once'}
        </div>
        {/* Tiny timeline: each clip is a block sized by its share of the total */}
        <div className="mt-3 flex h-6 w-full overflow-hidden rounded bg-neutral-800">
          {totalSeconds > 0 ? (
            draft.clips.map((c) => (
              <div
                key={c.id}
                className="h-full border-r border-black/50"
                style={{ width: `${(c.duration / totalSeconds) * 100}%`, background: K2_RED, opacity: 0.55 + (c.duration % 5) * 0.08 }}
                title={`${c.name} — ${c.duration}s`}
              />
            ))
          ) : (
            <div className="flex h-full w-full items-center justify-center text-[10px] font-bold uppercase tracking-wider text-neutral-500">
              No clips yet
            </div>
          )}
        </div>
        {draft.overlays.length > 0 && (
          <div className="mt-3 space-y-1">
            {draft.overlays.map((o) => (
              <div key={o.id} className="text-xs text-neutral-400">
                <span className="text-neutral-500">@{o.atSecond}s</span>{' '}
                <span style={{ color: o.color }}>“{o.text}”</span>
              </div>
            ))}
          </div>
        )}
      </div>
      <p className="text-[11px] leading-relaxed text-neutral-500">
        This is a plan, not a video file — the game plays the clips in order when
        the video is shown on a screen. Nothing here is encoded or rendered.
      </p>
    </div>
  );

  return (
    <K2Shell
      panelWidth={760}
      title="CUSTOM VIDEO"
      breadcrumb="Creations / Video"
      preview={preview}
      prompts={[
        { key: 'A', label: 'Save video', color: 'green', onClick: saveCurrent },
        { key: 'Y', label: 'New video', color: 'yellow', onClick: () => { setDraft(blankVideo()); setSaveTags(''); } },
        { key: 'B', label: 'Back', color: 'red' },
      ]}
    >
      <div className="flex gap-4">
        <div className="w-64 shrink-0">
          <K2CategoryList
            items={SECTIONS.map((s) => ({ id: s.id, label: s.label, sublabel: s.sublabel }))}
            activeId={section}
            onSelect={(id: string) => setSection(id as Section)}
          />
        </div>

        <div className="flex-1 min-w-0 space-y-4">
          {notice && (
            <div className="rounded bg-emerald-900/40 border border-emerald-700 px-3 py-2 text-xs font-bold text-emerald-200">
              {notice}
            </div>
          )}

          {section === 'clips' && (
            <div className="space-y-4">
              <div>
                <h3 className="text-xs font-bold uppercase tracking-widest text-neutral-400 mb-2">
                  Your video — {draft.clips.length} clips, {totalSeconds}s total
                </h3>
                <div className="space-y-1">
                  {draft.clips.map((clip, i) => (
                    <div key={clip.id} className="flex items-center gap-2 rounded border border-neutral-800 bg-neutral-950 px-3 py-2">
                      <span className="text-xs font-bold text-neutral-500 w-6">{i + 1}.</span>
                      <Film className="w-4 h-4 shrink-0" style={{ color: K2_RED }} />
                      <span className="flex-1 min-w-0">
                        <span className="block truncate text-sm font-bold text-white">{clip.name}</span>
                        <span className="block text-[11px] text-neutral-500">{clip.source}</span>
                      </span>
                      <label className="flex items-center gap-1 text-xs text-neutral-400">
                        <input
                          type="number"
                          min={1}
                          max={120}
                          value={clip.duration}
                          onChange={(e) =>
                            patch({
                              clips: draft.clips.map((c) =>
                                c.id === clip.id ? { ...c, duration: Math.max(1, Number(e.target.value) || 1) } : c,
                              ),
                            })
                          }
                          className="w-14 rounded border border-neutral-700 bg-neutral-900 px-1.5 py-1 text-sm text-white"
                        />
                        s
                      </label>
                      <button onClick={() => moveClip(i, -1)} disabled={i === 0} className="p-1 text-neutral-500 hover:text-white disabled:opacity-30" title="Move earlier">
                        <ChevronUp className="w-4 h-4" />
                      </button>
                      <button onClick={() => moveClip(i, 1)} disabled={i === draft.clips.length - 1} className="p-1 text-neutral-500 hover:text-white disabled:opacity-30" title="Move later">
                        <ChevronDown className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => patch({ clips: draft.clips.filter((c) => c.id !== clip.id) })}
                        className="p-1 text-neutral-500 hover:text-red-400"
                        title="Remove this clip"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                  {draft.clips.length === 0 && (
                    <p className="text-sm text-neutral-500 py-2">No clips yet — add one from the library below.</p>
                  )}
                </div>
              </div>

              <div>
                <h3 className="text-xs font-bold uppercase tracking-widest text-neutral-400 mb-2">Clip library</h3>
                <K2SearchSort
                  search={clipSearch}
                  onSearch={setClipSearch}
                  sortOptions={SORT_OPTIONS}
                  sortId={sortId}
                  onSort={setSortId}
                  placeholder="Search clips…"
                  filters={[]}
                />
                <div className="mt-2 space-y-1">
                  {filteredClips.map((c) => (
                    <div key={c.id} className="flex items-center justify-between rounded border border-neutral-800 bg-neutral-950 px-3 py-2">
                      <div>
                        <span className="flex items-center gap-2 text-sm font-bold text-white">
                          <Clapperboard className="w-4 h-4" style={{ color: K2_RED }} /> {c.name}
                        </span>
                        <span className="block text-xs text-neutral-400">{c.desc}</span>
                      </div>
                      <button
                        onClick={() =>
                          patch({
                            clips: [...draft.clips, { id: newId(), name: c.name, source: c.id, duration: 5 }],
                          })
                        }
                        className="ml-3 flex shrink-0 items-center gap-1 rounded bg-red-600 px-2.5 py-1.5 text-[11px] font-bold uppercase tracking-wider text-white hover:bg-red-500"
                      >
                        <Plus className="w-3.5 h-3.5" /> Add
                      </button>
                    </div>
                  ))}
                  {filteredClips.length === 0 && (
                    <p className="text-sm text-neutral-500 py-4">No clips match that search.</p>
                  )}
                </div>
              </div>
            </div>
          )}

          {section === 'text' && (
            <div className="space-y-4">
              <p className="text-sm text-neutral-400">
                Text pops up on screen at a moment you pick — a name, a catchphrase, a warning.
              </p>
              <div className="rounded-lg border border-neutral-800 bg-neutral-950 p-3 space-y-3">
                <label className="block">
                  <span className="text-xs font-bold uppercase tracking-widest text-neutral-400">Words on screen</span>
                  <input
                    value={overlayText}
                    onChange={(e) => setOverlayText(e.target.value)}
                    placeholder="e.g. THE KING IS HERE"
                    className="mt-1 w-full rounded border border-neutral-700 bg-neutral-900 px-3 py-2 text-sm text-white placeholder:text-neutral-500"
                  />
                </label>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <label className="block">
                    <span className="text-xs font-bold uppercase tracking-widest text-neutral-400">Shows at (seconds)</span>
                    <input
                      type="number"
                      min={0}
                      max={Math.max(totalSeconds, 0)}
                      value={overlaySecond}
                      onChange={(e) => setOverlaySecond(Math.max(0, Number(e.target.value) || 0))}
                      className="mt-1 w-full rounded border border-neutral-700 bg-neutral-900 px-3 py-2 text-sm text-white"
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs font-bold uppercase tracking-widest text-neutral-400">Color</span>
                    <input
                      type="color"
                      value={overlayColor}
                      onChange={(e) => setOverlayColor(e.target.value)}
                      className="mt-1 block h-9 w-full cursor-pointer rounded bg-transparent"
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs font-bold uppercase tracking-widest text-neutral-400">Size</span>
                    <select
                      value={overlaySize}
                      onChange={(e) => setOverlaySize(e.target.value as 'small' | 'medium' | 'large')}
                      className="mt-1 w-full rounded border border-neutral-700 bg-neutral-900 px-2 py-2 text-sm text-white"
                    >
                      <option value="small">Small</option>
                      <option value="medium">Medium</option>
                      <option value="large">Large</option>
                    </select>
                  </label>
                </div>
                <button
                  onClick={() => {
                    if (!overlayText.trim()) return;
                    patch({
                      overlays: [
                        ...draft.overlays,
                        { id: newId(), text: overlayText.trim(), atSecond: overlaySecond, color: overlayColor, size: overlaySize },
                      ],
                    });
                    setOverlayText('');
                  }}
                  className="flex items-center gap-2 rounded bg-red-600 px-4 py-2 text-xs font-bold uppercase tracking-widest text-white hover:bg-red-500"
                >
                  <Type className="w-4 h-4" /> Add text
                </button>
              </div>
              <div className="space-y-1">
                {[...draft.overlays].sort((a, b) => a.atSecond - b.atSecond).map((o) => (
                  <div key={o.id} className="flex items-center justify-between rounded border border-neutral-800 bg-neutral-950 px-3 py-2">
                    <span className="text-sm">
                      <span className="text-neutral-500">@{o.atSecond}s · {o.size} · </span>
                      <span className="font-bold" style={{ color: o.color }}>“{o.text}”</span>
                    </span>
                    <button
                      onClick={() => patch({ overlays: draft.overlays.filter((x) => x.id !== o.id) })}
                      className="p-1 text-neutral-500 hover:text-red-400"
                      title="Remove this text"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
                {draft.overlays.length === 0 && (
                  <p className="text-sm text-neutral-500 py-2">No text yet — add some above.</p>
                )}
              </div>
            </div>
          )}

          {section === 'settings' && (
            <div className="space-y-4">
              <label className="block">
                <span className="text-xs font-bold uppercase tracking-widest text-neutral-400">Video name</span>
                <input
                  value={draft.name}
                  onChange={(e) => patch({ name: e.target.value })}
                  placeholder="e.g. King Entrance Video"
                  className="mt-1 w-full rounded border border-neutral-700 bg-neutral-900 px-3 py-2 text-sm text-white placeholder:text-neutral-500"
                />
              </label>
              <label className="flex items-center gap-3 rounded-lg border border-neutral-800 bg-neutral-950 p-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={draft.loop}
                  onChange={(e) => patch({ loop: e.target.checked })}
                  className="h-4 w-4 accent-red-600"
                />
                <span>
                  <span className="block text-sm font-bold text-white">Loop the video</span>
                  <span className="block text-xs text-neutral-400">
                    When it ends, start again from the top. Turn off to play once and stop.
                  </span>
                </span>
              </label>
              <p className="text-xs leading-relaxed text-neutral-500">
                Total length: {totalSeconds} seconds. The Entrance Editor reads your saved
                videos — save this one and it shows up in the movie picker there.
              </p>
            </div>
          )}

          {section === 'saved' && (
            <div className="space-y-4">
              <div className="rounded-lg border border-neutral-800 bg-neutral-950 p-3 space-y-2">
                <div className="text-xs font-bold uppercase tracking-widest text-neutral-400">Save this video</div>
                <input
                  value={saveTags}
                  onChange={(e) => setSaveTags(e.target.value)}
                  placeholder="Tags, comma separated — e.g. tron, fire"
                  className="w-full rounded border border-neutral-700 bg-neutral-900 px-3 py-2 text-sm text-white placeholder:text-neutral-500"
                />
                <button
                  onClick={saveCurrent}
                  className="flex items-center gap-2 rounded bg-red-600 px-4 py-2 text-xs font-bold uppercase tracking-widest text-white hover:bg-red-500"
                >
                  <Save className="w-4 h-4" /> Save video
                </button>
              </div>
              <K2SearchSort
                search={search}
                onSearch={setSearch}
                sortOptions={SORT_OPTIONS}
                sortId={sortId}
                onSort={setSortId}
                placeholder="Search saved videos by name, creator, or tag…"
                filters={[]}
              />
              <div className="space-y-1">
                {filteredSaved.map((s) => (
                  <div key={s.id} className="flex items-center justify-between rounded border border-neutral-800 bg-neutral-950 px-3 py-2">
                    <button onClick={() => loadSaved(s)} className="text-left flex-1 min-w-0">
                      <span className="text-sm font-bold text-white">{s.name}</span>
                      <span className="ml-2 text-xs text-neutral-500">by {s.creator}</span>
                      <span className="block text-[11px] text-neutral-500">
                        {s.clips.length} clips · {s.clips.reduce((sum, c) => sum + c.duration, 0)}s
                        {s.tags.length > 0 && ` · ${s.tags.map((t) => `#${t}`).join(' ')}`}
                      </span>
                    </button>
                    <button
                      onClick={() => deleteSaved(s.id)}
                      className="ml-3 p-1 text-neutral-500 hover:text-red-400"
                      title="Delete this video"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
                {filteredSaved.length === 0 && (
                  <p className="text-sm text-neutral-500 py-4">
                    {saved.length === 0
                      ? 'No saved videos yet — build one and save it here.'
                      : 'No saved videos match that search.'}
                  </p>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </K2Shell>
  );
}
