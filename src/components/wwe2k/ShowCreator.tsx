/**
 * ShowCreator — the Custom Show creator, WWE 2K style.
 *
 * Plan your own weekly show: its name, its theme music, where it takes place,
 * the little movies that play between segments (bumpers), and the colors and
 * graphics that make it look like one show. Use it in Play and Universe modes.
 *
 * Saved shows live in localStorage under 'bannon_show_v1' so the Community
 * Creations hub can list and share them.
 *
 * MUSIC WIRING POINT: `themeMusicId` stores a JUKEBOX track id — see the note
 * at the top of EntranceEditor.tsx for how the JUKEBOX lookup works.
 */

import { useMemo, useState } from 'react';
import { MapPin, Music, Palette, Plus, Save, Trash2, Tv } from 'lucide-react';
import { K2Shell } from './K2Shell';
import { K2CategoryList } from './K2CategoryList';
import { K2SearchSort } from './K2SearchSort';
import { K2_RED } from './k2Theme';

export interface Show {
  kind: 'show';
  id: string;
  name: string;
  creator: string;
  tags: string[];
  updatedAt: number;
  themeMusicId: string;
  locations: string[];
  bumperMovies: string[];
  primaryColor: string;
  secondaryColor: string;
  logoGroupId: string;
  slogan: string;
}

const STORAGE_KEY = 'bannon_show_v1';

const THEME_MUSIC: { id: string; name: string }[] = [
  { id: 'bannon_theme_v2', name: 'Bannon Theme' },
  { id: 'kings_road_anthem', name: 'Kings Road Anthem' },
  { id: 'synth_noise', name: 'Synth Noise' },
  { id: 'hero_rise', name: 'Hero Rise' },
  { id: 'monster_stomp', name: 'Monster Stomp' },
  { id: 'showman_funk', name: 'Showman Funk' },
];

const BUMPER_MOVIES = [
  'Show Intro',
  'Coming Up Next',
  'Back From Break',
  'Main Event Hype',
  'Title Match Card',
  'Roster Roll Call',
];

function newId(): string {
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

function loadAll(): Show[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveAll(items: Show[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  } catch {
    // Storage full — the save is lost.
  }
}

function loadImageGroups(): { id: string; name: string }[] {
  try {
    const raw = localStorage.getItem('bannon_image_groups_v1');
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((x) => x && typeof x.id === 'string' && typeof x.name === 'string');
  } catch {
    return [];
  }
}

function creatorName(): string {
  return localStorage.getItem('bannon_creator_name') || 'You';
}

function blankShow(): Show {
  return {
    kind: 'show',
    id: newId(),
    name: 'New Show',
    creator: creatorName(),
    tags: [],
    updatedAt: Date.now(),
    themeMusicId: 'bannon_theme_v2',
    locations: [],
    bumperMovies: [],
    primaryColor: '#e31837',
    secondaryColor: '#111111',
    logoGroupId: 'none',
    slogan: '',
  };
}

type Section = 'details' | 'music' | 'locations' | 'bumpers' | 'graphics' | 'saved';

const SECTIONS: { id: Section; label: string; sublabel: string }[] = [
  { id: 'details', label: 'Details', sublabel: 'Name + slogan' },
  { id: 'music', label: 'Music', sublabel: 'Theme song' },
  { id: 'locations', label: 'Locations', sublabel: 'Where the show happens' },
  { id: 'bumpers', label: 'Bumpers', sublabel: 'Movies between segments' },
  { id: 'graphics', label: 'Graphics', sublabel: 'Colors + logo' },
  { id: 'saved', label: 'Saved', sublabel: 'Your shows' },
];

const SORT_OPTIONS = [
  { id: 'name-asc', label: 'Name A–Z' },
  { id: 'name-desc', label: 'Name Z–A' },
  { id: 'newest', label: 'Newest first' },
  { id: 'oldest', label: 'Oldest first' },
];

export function ShowCreator() {
  const [draft, setDraft] = useState<Show>(blankShow);
  const [section, setSection] = useState<Section>('details');
  const [saved, setSaved] = useState<Show[]>(loadAll);
  const [saveTags, setSaveTags] = useState('');
  const [search, setSearch] = useState('');
  const [sortId, setSortId] = useState('newest');
  const [newLocation, setNewLocation] = useState('');
  const [notice, setNotice] = useState('');

  const imageGroups = useMemo(() => loadImageGroups(), [section]);
  const patch = (p: Partial<Show>) => setDraft((d) => ({ ...d, ...p }));

  const saveCurrent = () => {
    const tags = saveTags.split(',').map((t) => t.trim()).filter(Boolean);
    const item: Show = { ...draft, creator: creatorName(), tags, updatedAt: Date.now() };
    const next = [...saved.filter((s) => s.id !== item.id), item];
    saveAll(next);
    setSaved(next);
    setDraft(item);
    setNotice(`Saved "${item.name}".`);
    setTimeout(() => setNotice(''), 3000);
  };

  const loadSaved = (item: Show) => {
    setDraft(item);
    setSaveTags(item.tags.join(', '));
    setSection('details');
  };

  const deleteSaved = (id: string) => {
    const next = saved.filter((s) => s.id !== id);
    saveAll(next);
    setSaved(next);
  };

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

  const logoGroup = imageGroups.find((g) => g.id === draft.logoGroupId);

  const preview = (
    <div className="space-y-3">
      <div
        className="rounded-lg border border-neutral-800 p-4"
        style={{ background: `linear-gradient(135deg, ${draft.primaryColor} 0%, ${draft.secondaryColor} 100%)` }}
      >
        <div className="text-[10px] font-bold uppercase tracking-widest text-white/70">Weekly show</div>
        <div className="mt-1 text-xl font-bold text-white drop-shadow">{draft.name || 'Untitled show'}</div>
        {draft.slogan && <div className="mt-1 text-xs text-white/80 italic">“{draft.slogan}”</div>}
        <div className="mt-3 space-y-1 text-xs text-white/80">
          <div className="flex items-center gap-2">
            <MapPin className="w-3.5 h-3.5" />
            {draft.locations.length === 0 ? 'No locations yet' : draft.locations.join(' · ')}
          </div>
          <div className="flex items-center gap-2">
            <Tv className="w-3.5 h-3.5" />
            {draft.bumperMovies.length} bumper{draft.bumperMovies.length === 1 ? '' : 's'}
          </div>
          <div className="flex items-center gap-2">
            <Palette className="w-3.5 h-3.5" />
            Logo: {logoGroup ? logoGroup.name : 'None picked'}
          </div>
        </div>
      </div>
      <p className="text-[11px] leading-relaxed text-neutral-500">
        This is the show card — the colors, name, and logo that brand every episode
        in Play and Universe modes.
      </p>
    </div>
  );

  return (
    <K2Shell
      panelWidth={760}
      title="CUSTOM SHOW"
      breadcrumb="Creations / Show"
      preview={preview}
      prompts={[
        { key: 'A', label: 'Save show', color: 'green', onClick: saveCurrent },
        { key: 'Y', label: 'New show', color: 'yellow', onClick: () => { setDraft(blankShow()); setSaveTags(''); } },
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

          {section === 'details' && (
            <div className="space-y-4">
              <label className="block">
                <span className="text-xs font-bold uppercase tracking-widest text-neutral-400">Show name</span>
                <input
                  value={draft.name}
                  onChange={(e) => patch({ name: e.target.value })}
                  placeholder="e.g. Friday Night Bannon"
                  className="mt-1 w-full rounded border border-neutral-700 bg-neutral-900 px-3 py-2 text-sm text-white placeholder:text-neutral-500"
                />
              </label>
              <label className="block">
                <span className="text-xs font-bold uppercase tracking-widest text-neutral-400">
                  Slogan — the line under the name (optional)
                </span>
                <input
                  value={draft.slogan}
                  onChange={(e) => patch({ slogan: e.target.value })}
                  placeholder="e.g. Where the kings come to fight"
                  className="mt-1 w-full rounded border border-neutral-700 bg-neutral-900 px-3 py-2 text-sm text-white placeholder:text-neutral-500"
                />
              </label>
            </div>
          )}

          {section === 'music' && (
            <div className="space-y-3">
              <p className="text-sm text-neutral-400">
                The theme song that opens every episode. Stored as a JUKEBOX track id.
              </p>
              <div className="space-y-1">
                {THEME_MUSIC.map((t) => (
                  <button
                    key={t.id}
                    onClick={() => patch({ themeMusicId: t.id })}
                    className={`w-full text-left px-3 py-2 rounded border transition-colors ${
                      draft.themeMusicId === t.id
                        ? 'bg-red-600/20 border-red-600 text-white'
                        : 'border-neutral-800 bg-neutral-950 text-neutral-300 hover:border-neutral-700'
                    }`}
                  >
                    <span className="flex items-center gap-2 text-sm font-bold">
                      <Music className="w-4 h-4" style={{ color: K2_RED }} /> {t.name}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {section === 'locations' && (
            <div className="space-y-4">
              <p className="text-sm text-neutral-400">
                Where the show takes place. Add as many towns and arenas as you like — the
                show tours between them.
              </p>
              <div className="flex gap-2">
                <input
                  value={newLocation}
                  onChange={(e) => setNewLocation(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && newLocation.trim()) {
                      patch({ locations: [...draft.locations, newLocation.trim()] });
                      setNewLocation('');
                    }
                  }}
                  placeholder="Add a location — e.g. Atlanta, GA"
                  className="flex-1 rounded border border-neutral-700 bg-neutral-900 px-3 py-2 text-sm text-white placeholder:text-neutral-500"
                />
                <button
                  onClick={() => {
                    if (!newLocation.trim()) return;
                    patch({ locations: [...draft.locations, newLocation.trim()] });
                    setNewLocation('');
                  }}
                  className="flex items-center gap-1 rounded bg-red-600 px-3 py-2 text-xs font-bold uppercase tracking-widest text-white hover:bg-red-500"
                >
                  <Plus className="w-4 h-4" /> Add
                </button>
              </div>
              <div className="space-y-1">
                {draft.locations.map((loc, i) => (
                  <div key={`${loc}-${i}`} className="flex items-center justify-between rounded border border-neutral-800 bg-neutral-950 px-3 py-2">
                    <span className="flex items-center gap-2 text-sm text-white">
                      <MapPin className="w-4 h-4" style={{ color: K2_RED }} /> {loc}
                    </span>
                    <button
                      onClick={() => patch({ locations: draft.locations.filter((_, j) => j !== i) })}
                      className="p-1 text-neutral-500 hover:text-red-400"
                      title="Remove this location"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
                {draft.locations.length === 0 && (
                  <p className="text-sm text-neutral-500 py-4">No locations yet — add one above.</p>
                )}
              </div>
            </div>
          )}

          {section === 'bumpers' && (
            <div className="space-y-3">
              <p className="text-sm text-neutral-400">
                Bumper movies are the short clips that play between segments — the intro,
                the "coming up next" card, the return from break. Tick the ones this show uses.
              </p>
              <div className="space-y-1">
                {BUMPER_MOVIES.map((b) => {
                  const on = draft.bumperMovies.includes(b);
                  return (
                    <button
                      key={b}
                      onClick={() =>
                        patch({
                          bumperMovies: on
                            ? draft.bumperMovies.filter((x) => x !== b)
                            : [...draft.bumperMovies, b],
                        })
                      }
                      className={`w-full text-left px-3 py-2 rounded border transition-colors ${
                        on
                          ? 'bg-red-600/20 border-red-600 text-white'
                          : 'border-neutral-800 bg-neutral-950 text-neutral-300 hover:border-neutral-700'
                      }`}
                    >
                      <span className="flex items-center gap-2 text-sm font-bold">
                        <Tv className="w-4 h-4" style={{ color: K2_RED }} /> {b}
                        {on && <span className="ml-auto text-[10px] font-bold uppercase tracking-wider text-red-400">In the show</span>}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {section === 'graphics' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <label className="block rounded-lg border border-neutral-800 bg-neutral-950 p-3">
                  <span className="text-xs font-bold uppercase tracking-widest text-neutral-400">Main color</span>
                  <input
                    type="color"
                    value={draft.primaryColor}
                    onChange={(e) => patch({ primaryColor: e.target.value })}
                    className="mt-2 block h-10 w-full cursor-pointer rounded bg-transparent"
                  />
                </label>
                <label className="block rounded-lg border border-neutral-800 bg-neutral-950 p-3">
                  <span className="text-xs font-bold uppercase tracking-widest text-neutral-400">Second color</span>
                  <input
                    type="color"
                    value={draft.secondaryColor}
                    onChange={(e) => patch({ secondaryColor: e.target.value })}
                    className="mt-2 block h-10 w-full cursor-pointer rounded bg-transparent"
                  />
                </label>
              </div>
              <div className="rounded-lg border border-neutral-800 bg-neutral-950 p-3 space-y-2">
                <label className="block text-xs font-bold uppercase tracking-widest text-neutral-400">
                  Show logo — from your image groups
                </label>
                <select
                  value={draft.logoGroupId}
                  onChange={(e) => patch({ logoGroupId: e.target.value })}
                  className="w-full rounded border border-neutral-700 bg-neutral-900 px-2 py-2 text-sm text-white"
                >
                  <option value="none">No logo</option>
                  {imageGroups.map((g) => (
                    <option key={g.id} value={g.id}>{g.name}</option>
                  ))}
                </select>
                <p className="text-[11px] text-neutral-500">
                  Logos come from the Image Creator — group your uploaded images there, then
                  pick the group here.
                </p>
              </div>
            </div>
          )}

          {section === 'saved' && (
            <div className="space-y-4">
              <div className="rounded-lg border border-neutral-800 bg-neutral-950 p-3 space-y-2">
                <div className="text-xs font-bold uppercase tracking-widest text-neutral-400">
                  Save this show
                </div>
                <input
                  value={saveTags}
                  onChange={(e) => setSaveTags(e.target.value)}
                  placeholder="Tags, comma separated — e.g. weekly, friday"
                  className="w-full rounded border border-neutral-700 bg-neutral-900 px-3 py-2 text-sm text-white placeholder:text-neutral-500"
                />
                <button
                  onClick={saveCurrent}
                  className="flex items-center gap-2 rounded bg-red-600 px-4 py-2 text-xs font-bold uppercase tracking-widest text-white hover:bg-red-500"
                >
                  <Save className="w-4 h-4" /> Save show
                </button>
              </div>
              <K2SearchSort
                search={search}
                onSearch={setSearch}
                sortOptions={SORT_OPTIONS}
                sortId={sortId}
                onSort={setSortId}
                placeholder="Search saved shows by name, creator, or tag…"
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
                      title="Delete this show"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
                {filteredSaved.length === 0 && (
                  <p className="text-sm text-neutral-500 py-4">
                    {saved.length === 0
                      ? 'No saved shows yet — build one and save it here.'
                      : 'No saved shows match that search.'}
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
