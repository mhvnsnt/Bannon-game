/**
 * VictoryCreator — the Custom Victory creator, WWE 2K style.
 *
 * The celebration after winning: which scene plays (singles, tag team, or
 * trio), the victory motion, the music, and how the crowd reacts — cheering
 * for the hero or booing the villain.
 *
 * Saved victory scenes live in localStorage under 'bannon_victory_v1' so the
 * Community Creations hub can list and share them.
 *
 * MUSIC WIRING POINT: `victoryMusicId` stores a JUKEBOX track id — see the
 * note at the top of EntranceEditor.tsx for how the JUKEBOX lookup works.
 */

import { useMemo, useState } from 'react';
import { Flame, Music, Save, Trash2, Trophy, Users, Volume2 } from 'lucide-react';
import { K2Shell } from './K2Shell';
import { K2CategoryList } from './K2CategoryList';
import { K2SearchSort } from './K2SearchSort';
import { K2_RED } from './k2Theme';

export interface VictoryScene {
  kind: 'victory';
  id: string;
  name: string;
  creator: string;
  tags: string[];
  updatedAt: number;
  sceneType: 'singles' | 'tag' | 'trio';
  motion: string;
  victoryMusicId: string;
  crowd: 'cheer' | 'boo' | 'mixed';
  crowdIntensity: number; // 0-100
  pyroOnWin: boolean;
  titleRaise: boolean;
}

const STORAGE_KEY = 'bannon_victory_v1';

const SCENE_TYPES = [
  { id: 'singles', label: 'Singles', desc: 'One winner, alone in the ring.' },
  { id: 'tag', label: 'Tag team', desc: 'Both partners celebrate together.' },
  { id: 'trio', label: 'Trio', desc: 'All three celebrate together.' },
] as const;

const VICTORY_MOTIONS: { id: string; name: string; desc: string; scene: ('singles' | 'tag' | 'trio')[] }[] = [
  { id: 'arms-up', name: 'Arms Raised', desc: 'Both arms up, soaking it in.', scene: ['singles', 'tag', 'trio'] },
  { id: 'turnbuckle', name: 'Turnbuckle Stand', desc: 'Climb the corner and pose for the crowd.', scene: ['singles'] },
  { id: 'belt-kiss', name: 'Kiss the Belt', desc: 'Hold the title close. For champions only, really.', scene: ['singles', 'tag', 'trio'] },
  { id: 'fist-bump', name: 'Fist Bump', desc: 'Partners bump fists in the middle of the ring.', scene: ['tag', 'trio'] },
  { id: 'group-hug', name: 'Group Hug', desc: 'Everyone piles in for the hug.', scene: ['tag', 'trio'] },
  { id: 'triple-pose', name: 'Triple Pose', desc: 'All three strike a pose, back to back to back.', scene: ['trio'] },
  { id: 'mock-crowd', name: 'Mock the Crowd', desc: 'Cup the ear, laugh at the boos. For villains.', scene: ['singles', 'tag', 'trio'] },
  { id: 'kneel', name: 'Kneel in Disbelief', desc: 'On the knees, hands on the head — did that really happen?', scene: ['singles'] },
];

const VICTORY_MUSIC: { id: string; name: string; desc: string }[] = [
  { id: 'bannon_theme_v2', name: 'Bannon Theme', desc: 'The default anthem.' },
  { id: 'hero_rise', name: 'Hero Rise', desc: 'Uplifting — the crowd sings along.' },
  { id: 'kings_road_anthem', name: 'Kings Road Anthem', desc: 'Big, proud, main-event feel.' },
  { id: 'showman_funk', name: 'Showman Funk', desc: 'Flashy and fun.' },
  { id: 'monster_stomp', name: 'Monster Stomp', desc: 'Heavy drums for a dominant win.' },
];

const CROWD_REACTIONS = [
  { id: 'cheer', label: 'Cheer', desc: 'The crowd loves the winner — loud cheers.' },
  { id: 'boo', label: 'Boo', desc: 'The crowd hates the winner — loud boos.' },
  { id: 'mixed', label: 'Mixed', desc: 'Half cheers, half boos. The crowd is split.' },
] as const;

function newId(): string {
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

function loadAll(): VictoryScene[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveAll(items: VictoryScene[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  } catch {
    // Storage full — the save is lost.
  }
}

function creatorName(): string {
  return localStorage.getItem('bannon_creator_name') || 'You';
}

function blankVictory(): VictoryScene {
  return {
    kind: 'victory',
    id: newId(),
    name: 'New Victory Scene',
    creator: creatorName(),
    tags: [],
    updatedAt: Date.now(),
    sceneType: 'singles',
    motion: 'arms-up',
    victoryMusicId: 'hero_rise',
    crowd: 'cheer',
    crowdIntensity: 80,
    pyroOnWin: true,
    titleRaise: false,
  };
}

type Section = 'scene' | 'motions' | 'music' | 'crowd' | 'saved';

const SECTIONS: { id: Section; label: string; sublabel: string }[] = [
  { id: 'scene', label: 'Scene', sublabel: 'Singles, tag, or trio' },
  { id: 'motions', label: 'Motions', sublabel: 'How they celebrate' },
  { id: 'music', label: 'Music', sublabel: 'Victory song' },
  { id: 'crowd', label: 'Crowd', sublabel: 'Cheer or boo' },
  { id: 'saved', label: 'Saved', sublabel: 'Your victory scenes' },
];

const SORT_OPTIONS = [
  { id: 'name-asc', label: 'Name A–Z' },
  { id: 'name-desc', label: 'Name Z–A' },
  { id: 'newest', label: 'Newest first' },
  { id: 'oldest', label: 'Oldest first' },
];

export function VictoryCreator() {
  const [draft, setDraft] = useState<VictoryScene>(blankVictory);
  const [section, setSection] = useState<Section>('scene');
  const [saved, setSaved] = useState<VictoryScene[]>(loadAll);
  const [saveTags, setSaveTags] = useState('');
  const [search, setSearch] = useState('');
  const [sortId, setSortId] = useState('newest');
  const [notice, setNotice] = useState('');

  const patch = (p: Partial<VictoryScene>) => setDraft((d) => ({ ...d, ...p }));

  const saveCurrent = () => {
    const tags = saveTags.split(',').map((t) => t.trim()).filter(Boolean);
    const item: VictoryScene = { ...draft, creator: creatorName(), tags, updatedAt: Date.now() };
    const next = [...saved.filter((s) => s.id !== item.id), item];
    saveAll(next);
    setSaved(next);
    setDraft(item);
    setNotice(`Saved "${item.name}".`);
    setTimeout(() => setNotice(''), 3000);
  };

  const loadSaved = (item: VictoryScene) => {
    setDraft(item);
    setSaveTags(item.tags.join(', '));
    setSection('scene');
  };

  const deleteSaved = (id: string) => {
    const next = saved.filter((s) => s.id !== id);
    saveAll(next);
    setSaved(next);
  };

  const motionsForScene = VICTORY_MOTIONS.filter((m) => m.scene.includes(draft.sceneType));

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

  const motion = VICTORY_MOTIONS.find((m) => m.id === draft.motion);
  const music = VICTORY_MUSIC.find((m) => m.id === draft.victoryMusicId);
  const crowd = CROWD_REACTIONS.find((c) => c.id === draft.crowd);

  const preview = (
    <div className="space-y-3">
      <div className="rounded-lg border border-neutral-800 bg-neutral-950 p-4">
        <div className="text-[10px] font-bold uppercase tracking-widest text-neutral-500">Victory preview</div>
        <div className="mt-2 text-lg font-bold text-white">{draft.name}</div>
        <div className="mt-3 space-y-1.5 text-xs text-neutral-300">
          <div className="flex items-center gap-2">
            <Users className="w-3.5 h-3.5" style={{ color: K2_RED }} />
            {SCENE_TYPES.find((s) => s.id === draft.sceneType)?.label} scene
          </div>
          <div className="flex items-center gap-2">
            <Trophy className="w-3.5 h-3.5" style={{ color: K2_RED }} />
            {motion ? motion.name : 'No motion picked'}
            {draft.titleRaise ? ' · Title raised high' : ''}
          </div>
          <div className="flex items-center gap-2">
            <Music className="w-3.5 h-3.5" style={{ color: K2_RED }} />
            {music ? music.name : 'No music'}
          </div>
          <div className="flex items-center gap-2">
            <Volume2 className="w-3.5 h-3.5" style={{ color: K2_RED }} />
            Crowd: {crowd ? crowd.label : ''} · {draft.crowdIntensity}% loud
          </div>
          <div className="flex items-center gap-2">
            <Flame className="w-3.5 h-3.5" style={{ color: K2_RED }} />
            {draft.pyroOnWin ? 'Pyro goes off' : 'No pyro'}
          </div>
        </div>
      </div>
      <p className="text-[11px] leading-relaxed text-neutral-500">
        The celebration plays right after the bell — the winner's music hits,
        the motion plays, and the crowd reacts the way you set it.
      </p>
    </div>
  );

  return (
    <K2Shell
      panelWidth={760}
      title="CUSTOM VICTORY"
      breadcrumb="Creations / Victory"
      preview={preview}
      prompts={[
        { key: 'A', label: 'Save victory scene', color: 'green', onClick: saveCurrent },
        { key: 'Y', label: 'New victory scene', color: 'yellow', onClick: () => { setDraft(blankVictory()); setSaveTags(''); } },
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

          {section === 'scene' && (
            <div className="space-y-4">
              <label className="block">
                <span className="text-xs font-bold uppercase tracking-widest text-neutral-400">Victory scene name</span>
                <input
                  value={draft.name}
                  onChange={(e) => patch({ name: e.target.value })}
                  placeholder="e.g. King's Celebration"
                  className="mt-1 w-full rounded border border-neutral-700 bg-neutral-900 px-3 py-2 text-sm text-white placeholder:text-neutral-500"
                />
              </label>
              <div>
                <h3 className="text-xs font-bold uppercase tracking-widest text-neutral-400 mb-2">
                  Who is celebrating?
                </h3>
                <div className="space-y-1">
                  {SCENE_TYPES.map((t) => (
                    <button
                      key={t.id}
                      onClick={() => {
                        // Keep the current motion only if it works for the NEW scene type.
                        const motionFitsNewScene = VICTORY_MOTIONS.some(
                          (m) => m.id === draft.motion && m.scene.includes(t.id),
                        );
                        const fallback = VICTORY_MOTIONS.find((m) => m.scene.includes(t.id));
                        patch({
                          sceneType: t.id,
                          motion: motionFitsNewScene ? draft.motion : fallback?.id ?? 'arms-up',
                        });
                      }}
                      className={`w-full text-left px-3 py-2 rounded border transition-colors ${
                        draft.sceneType === t.id
                          ? 'bg-red-600/20 border-red-600 text-white'
                          : 'border-neutral-800 bg-neutral-950 text-neutral-300 hover:border-neutral-700'
                      }`}
                    >
                      <span className="flex items-center gap-2 text-sm font-bold">
                        <Users className="w-4 h-4" style={{ color: K2_RED }} /> {t.label}
                      </span>
                      <span className="block text-xs text-neutral-400">{t.desc}</span>
                    </button>
                  ))}
                </div>
              </div>
              <label className="flex items-start gap-3 rounded-lg border border-neutral-800 bg-neutral-950 p-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={draft.titleRaise}
                  onChange={(e) => patch({ titleRaise: e.target.checked })}
                  className="mt-0.5 h-4 w-4 accent-red-600"
                />
                <span>
                  <span className="block text-sm font-bold text-white">Raise the title</span>
                  <span className="block text-xs text-neutral-400">
                    The winner holds the championship high during the celebration. Only
                    shows when a title is on the line.
                  </span>
                </span>
              </label>
              <label className="flex items-start gap-3 rounded-lg border border-neutral-800 bg-neutral-950 p-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={draft.pyroOnWin}
                  onChange={(e) => patch({ pyroOnWin: e.target.checked })}
                  className="mt-0.5 h-4 w-4 accent-red-600"
                />
                <span>
                  <span className="block text-sm font-bold text-white">Pyro on the win</span>
                  <span className="block text-xs text-neutral-400">
                    Fireworks go off as the winner celebrates.
                  </span>
                </span>
              </label>
            </div>
          )}

          {section === 'motions' && (
            <div className="space-y-3">
              <p className="text-sm text-neutral-400">
                How the winner celebrates — only motions that work for a{' '}
                {SCENE_TYPES.find((s) => s.id === draft.sceneType)?.label.toLowerCase()} scene are shown.
              </p>
              <div className="space-y-1">
                {motionsForScene.map((m) => (
                  <button
                    key={m.id}
                    onClick={() => patch({ motion: m.id })}
                    className={`w-full text-left px-3 py-2 rounded border transition-colors ${
                      draft.motion === m.id
                        ? 'bg-red-600/20 border-red-600 text-white'
                        : 'border-neutral-800 bg-neutral-950 text-neutral-300 hover:border-neutral-700'
                    }`}
                  >
                    <span className="flex items-center gap-2 text-sm font-bold">
                      <Trophy className="w-4 h-4" style={{ color: K2_RED }} /> {m.name}
                    </span>
                    <span className="block text-xs text-neutral-400">{m.desc}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {section === 'music' && (
            <div className="space-y-3">
              <p className="text-sm text-neutral-400">
                The song that plays as the winner celebrates. Stored as a JUKEBOX track id.
              </p>
              <div className="space-y-1">
                {VICTORY_MUSIC.map((t) => (
                  <button
                    key={t.id}
                    onClick={() => patch({ victoryMusicId: t.id })}
                    className={`w-full text-left px-3 py-2 rounded border transition-colors ${
                      draft.victoryMusicId === t.id
                        ? 'bg-red-600/20 border-red-600 text-white'
                        : 'border-neutral-800 bg-neutral-950 text-neutral-300 hover:border-neutral-700'
                    }`}
                  >
                    <span className="flex items-center gap-2 text-sm font-bold">
                      <Music className="w-4 h-4" style={{ color: K2_RED }} /> {t.name}
                    </span>
                    <span className="block text-xs text-neutral-400">{t.desc}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {section === 'crowd' && (
            <div className="space-y-4">
              <p className="text-sm text-neutral-400">
                How the crowd reacts to the win — heroes get cheers, villains get boos.
              </p>
              <div className="space-y-1">
                {CROWD_REACTIONS.map((c) => (
                  <button
                    key={c.id}
                    onClick={() => patch({ crowd: c.id })}
                    className={`w-full text-left px-3 py-2 rounded border transition-colors ${
                      draft.crowd === c.id
                        ? 'bg-red-600/20 border-red-600 text-white'
                        : 'border-neutral-800 bg-neutral-950 text-neutral-300 hover:border-neutral-700'
                    }`}
                  >
                    <span className="flex items-center gap-2 text-sm font-bold">
                      <Volume2 className="w-4 h-4" style={{ color: K2_RED }} /> {c.label}
                    </span>
                    <span className="block text-xs text-neutral-400">{c.desc}</span>
                  </button>
                ))}
              </div>
              <label className="block rounded-lg border border-neutral-800 bg-neutral-950 p-3">
                <span className="text-xs font-bold uppercase tracking-widest text-neutral-400">
                  How loud — {draft.crowdIntensity}%
                </span>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={draft.crowdIntensity}
                  onChange={(e) => patch({ crowdIntensity: Number(e.target.value) })}
                  className="mt-2 w-full"
                />
                <span className="mt-1 block text-[11px] text-neutral-500">
                  Low is a polite reaction. High is the roof coming off.
                </span>
              </label>
            </div>
          )}

          {section === 'saved' && (
            <div className="space-y-4">
              <div className="rounded-lg border border-neutral-800 bg-neutral-950 p-3 space-y-2">
                <div className="text-xs font-bold uppercase tracking-widest text-neutral-400">Save this victory scene</div>
                <input
                  value={saveTags}
                  onChange={(e) => setSaveTags(e.target.value)}
                  placeholder="Tags, comma separated — e.g. champion, heel"
                  className="w-full rounded border border-neutral-700 bg-neutral-900 px-3 py-2 text-sm text-white placeholder:text-neutral-500"
                />
                <button
                  onClick={saveCurrent}
                  className="flex items-center gap-2 rounded bg-red-600 px-4 py-2 text-xs font-bold uppercase tracking-widest text-white hover:bg-red-500"
                >
                  <Save className="w-4 h-4" /> Save victory scene
                </button>
              </div>
              <K2SearchSort
                search={search}
                onSearch={setSearch}
                sortOptions={SORT_OPTIONS}
                sortId={sortId}
                onSort={setSortId}
                placeholder="Search saved victory scenes by name, creator, or tag…"
                filters={[]}
              />
              <div className="space-y-1">
                {filteredSaved.map((s) => (
                  <div key={s.id} className="flex items-center justify-between rounded border border-neutral-800 bg-neutral-950 px-3 py-2">
                    <button onClick={() => loadSaved(s)} className="text-left flex-1 min-w-0">
                      <span className="text-sm font-bold text-white">{s.name}</span>
                      <span className="ml-2 text-xs text-neutral-500">by {s.creator}</span>
                      {s.tags.length > 0 && (
                        <span className="block text-[11px] text-neutral-500 truncate">
                          {s.tags.map((t) => `#${t}`).join(' ')}
                        </span>
                      )}
                    </button>
                    <button
                      onClick={() => deleteSaved(s.id)}
                      className="ml-3 p-1 text-neutral-500 hover:text-red-400"
                      title="Delete this victory scene"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
                {filteredSaved.length === 0 && (
                  <p className="text-sm text-neutral-500 py-4">
                    {saved.length === 0
                      ? 'No saved victory scenes yet — build one and save it here.'
                      : 'No saved victory scenes match that search.'}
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
