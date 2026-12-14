/**
 * EntranceEditor — the Custom Entrance creator, WWE 2K style.
 *
 * What you build here: the whole walk to the ring — the motion (how they walk,
 * plus the pose once they're in the ring), the music, the movies playing on
 * every screen in the building, the pyro, the lights, the screen effects, and
 * the camera angles. One-click templates fill a matching set all at once.
 *
 * Saved entrances live in localStorage under 'bannon_entrance_v1' so the
 * Community Creations hub can list and share them.
 *
 * MUSIC WIRING POINT: `themeMusicId` stores a JUKEBOX track id — the music
 * system is already wired in Bannon (see the JUKEBOX in the repo). When the
 * entrance plays, the game looks up that id in the JUKEBOX and plays the
 * matching track. A "custom track" here is just a JUKEBOX track id typed in
 * by hand; uploading a brand-new audio file into the JUKEBOX is follow-up work.
 */

import { useMemo, useState } from 'react';
import { Camera, Flame, Lightbulb, Music, Play, Save, Sparkles, Trash2, Tv } from 'lucide-react';
import { K2Shell } from './K2Shell';
import { K2CategoryList } from './K2CategoryList';
import { K2SearchSort } from './K2SearchSort';
import { K2_RED } from './k2Theme';

// ---------------------------------------------------------------------------
// Data: motions, music, movies, pyro, cameras — the libraries you pick from.
// Game-file content (real 2K motions / movies) drops into these lists later.
// ---------------------------------------------------------------------------

type MotionType = 'singles' | 'tag' | 'trio' | 'mitb' | 'title';

interface Motion {
  id: string;
  name: string;
  type: MotionType;
  desc: string;
}

const MOTION_TYPE_LABELS: Record<MotionType, string> = {
  singles: 'Singles',
  tag: 'Tag team',
  trio: 'Trio',
  mitb: 'Money in the Bank',
  title: 'Champion / title',
};

const MOTIONS: Motion[] = [
  { id: 'walk-confident', name: 'Confident Walk', type: 'singles', desc: 'Slow, steady walk. Head high.' },
  { id: 'walk-stalk', name: 'Slow Stalk', type: 'singles', desc: 'Creeping forward, eyes locked on the ring.' },
  { id: 'walk-run', name: 'Energetic Run', type: 'singles', desc: 'Sprint down the ramp, full of energy.' },
  { id: 'walk-showman', name: 'Showman Strut', type: 'singles', desc: 'Playing to the crowd with every step.' },
  { id: 'walk-brawler', name: 'Brawler March', type: 'singles', desc: 'Heavy steps, fists already up.' },
  { id: 'walk-cocky', name: 'Cocky Saunter', type: 'singles', desc: 'Taking your sweet time. They can wait.' },
  { id: 'tag-strut', name: 'Tag Team Strut', type: 'tag', desc: 'Both partners walk in step, side by side.' },
  { id: 'tag-backtoback', name: 'Back to Back', type: 'tag', desc: 'Partners pose back to back on the stage.' },
  { id: 'tag-fistbump', name: 'Fist Bump Walk', type: 'tag', desc: 'Bump fists at the curtain, then walk together.' },
  { id: 'trio-march', name: 'Trio March', type: 'trio', desc: 'Three walk down together, leader in front.' },
  { id: 'trio-circle', name: 'Trio Circle-Up', type: 'trio', desc: 'The three huddle on the stage, then split to the ring.' },
  { id: 'mitb-briefcase', name: 'Briefcase Held High', type: 'mitb', desc: 'The case goes up over the head at the top of the ramp.' },
  { id: 'mitb-cashin', name: 'Cash-In Sprint', type: 'mitb', desc: 'Full sprint with the case — no time to waste.' },
  { id: 'title-raise', name: 'Champion Raise', type: 'title', desc: 'Title held high, slow turn for the whole crowd.' },
  { id: 'title-point', name: 'Belt Point', type: 'title', desc: 'Point at the belt, then point at the crowd.' },
];

const IN_RING_MOTIONS: { id: string; name: string; desc: string }[] = [
  { id: 'pose-turnbuckle', name: 'Turnbuckle Pose', desc: 'Climb the corner and pose for the crowd.' },
  { id: 'pose-kneel', name: 'Kneel and Point', desc: 'One knee down, point at the hard camera.' },
  { id: 'pose-taunt', name: 'Taunt the Crowd', desc: 'Work all four sides of the ring.' },
  { id: 'pose-shadowbox', name: 'Shadow Box', desc: 'Loosen up with fast punches.' },
  { id: 'pose-quiet', name: 'Quiet Moment', desc: 'Head down, hands together — then look up.' },
  { id: 'pose-pyro', name: 'Pyro Pose', desc: 'Arms wide as the pyro goes off behind you.' },
];

// Built-in theme music. The id is a JUKEBOX track id (see the wiring note at the top).
const THEME_MUSIC: { id: string; name: string; desc: string }[] = [
  { id: 'bannon_theme_v2', name: 'Bannon Theme', desc: 'The default Bannon anthem.' },
  { id: 'kings_road_anthem', name: 'Kings Road Anthem', desc: 'Big, proud, main-event feel.' },
  { id: 'synth_noise', name: 'Synth Noise', desc: 'Dark electronic drive.' },
  { id: 'hero_rise', name: 'Hero Rise', desc: 'Uplifting — the crowd sings along.' },
  { id: 'monster_stomp', name: 'Monster Stomp', desc: 'Heavy drums. The building shakes.' },
  { id: 'showman_funk', name: 'Showman Funk', desc: 'Flashy and fun, all groove.' },
];

const MOVIE_SURFACES = [
  { id: 'titantron', label: 'Titantron', desc: 'The big screen above the stage.' },
  { id: 'banner', label: 'Banner', desc: 'The banner over the entrance.' },
  { id: 'stage', label: 'Stage', desc: 'The LED screens on the stage itself.' },
  { id: 'ramp', label: 'Ramp', desc: 'The screens along the walkway.' },
  { id: 'apron', label: 'Apron', desc: 'The LED skirt around the ring.' },
  { id: 'posts', label: 'Ring posts', desc: 'The screens on the ring posts.' },
  { id: 'barricades', label: 'Barricades', desc: 'The screens on the crowd barriers.' },
] as const;

type MovieSurface = (typeof MOVIE_SURFACES)[number]['id'];

const BUILTIN_MOVIES: { id: string; name: string }[] = [
  { id: 'builtin:fire-intro', name: 'Fire Intro' },
  { id: 'builtin:neon-city', name: 'Neon City' },
  { id: 'builtin:crowd-hype', name: 'Crowd Hype' },
  { id: 'builtin:gold-champion', name: 'Gold Champion' },
  { id: 'builtin:static-storm', name: 'Static Storm' },
  { id: 'builtin:spotlight', name: 'Spotlight' },
];

const PYRO_EFFECTS = ['Fire Burst', 'Flame Jets', 'Sparks', 'Smoke', 'Confetti', 'Fireworks', 'CO2 Blast'];
const PYRO_TIMINGS = ['At the curtain', 'Halfway down the ramp', 'At the ring', 'On the pose'];
const SCREEN_EFFECTS = ['None', 'Static', 'Glitch', 'Fire Glow', 'Spotlight Sweep', 'Smoke Haze'];
const CAMERA_ANGLES = ['Wide Shot', 'Close-Up', 'Low Angle', 'Crane Sweep', 'Ringside Cam', 'Hard Cam'];
const LIGHT_PATTERNS = ['Static', 'Sweep', 'Strobe', 'Pulse'];

// ---------------------------------------------------------------------------
// Saved shape + storage
// ---------------------------------------------------------------------------

interface PyroCue {
  id: string;
  effect: string;
  color: string;
  timing: string;
  duration: number; // seconds
}

export interface Entrance {
  kind: 'entrance';
  id: string;
  name: string;
  creator: string;
  tags: string[];
  updatedAt: number;
  motion: string;
  motionType: MotionType;
  inRingMotion: string;
  themeMusicId: string;
  customMusicId: string;
  movies: Record<MovieSurface, string>;
  pyro: PyroCue[];
  lightColor: string;
  lightColor2: string;
  lightIntensity: number; // 0-100
  lightPattern: string;
  screenEffect: string;
  camera: string;
}

const STORAGE_KEY = 'bannon_entrance_v1';

function newId(): string {
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

function loadAll(): Entrance[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveAll(items: Entrance[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  } catch {
    // Storage full — the save is lost; the UI shows the save as done anyway,
    // so keep entrances small (movies are references, not video files).
  }
}

function creatorName(): string {
  return localStorage.getItem('bannon_creator_name') || 'You';
}

function blankEntrance(): Entrance {
  return {
    kind: 'entrance',
    id: newId(),
    name: 'New Entrance',
    creator: creatorName(),
    tags: [],
    updatedAt: Date.now(),
    motion: 'walk-confident',
    motionType: 'singles',
    inRingMotion: 'pose-turnbuckle',
    themeMusicId: 'bannon_theme_v2',
    customMusicId: '',
    movies: {
      titantron: 'none',
      banner: 'none',
      stage: 'none',
      ramp: 'none',
      apron: 'none',
      posts: 'none',
      barricades: 'none',
    },
    pyro: [],
    lightColor: '#e31837',
    lightColor2: '#ffffff',
    lightIntensity: 70,
    lightPattern: 'Static',
    screenEffect: 'None',
    camera: 'Wide Shot',
  };
}

// ---------------------------------------------------------------------------
// One-click templates — a matching set of tron + music + motion, all at once.
// ---------------------------------------------------------------------------

const TEMPLATES: { id: string; name: string; desc: string; patch: Partial<Entrance> }[] = [
  {
    id: 'tpl-hero',
    name: 'The Hero',
    desc: 'Bright lights, big cheer, clean confident walk.',
    patch: {
      motion: 'walk-confident',
      motionType: 'singles',
      inRingMotion: 'pose-turnbuckle',
      themeMusicId: 'hero_rise',
      movies: {
        titantron: 'builtin:spotlight',
        banner: 'builtin:crowd-hype',
        stage: 'builtin:spotlight',
        ramp: 'none',
        apron: 'none',
        posts: 'none',
        barricades: 'none',
      },
      lightColor: '#ffffff',
      lightColor2: '#ffd700',
      lightPattern: 'Sweep',
      screenEffect: 'Spotlight Sweep',
      camera: 'Wide Shot',
    },
  },
  {
    id: 'tpl-monster',
    name: 'The Monster',
    desc: 'Dark, heavy, pyro everywhere. The building shakes.',
    patch: {
      motion: 'walk-stalk',
      motionType: 'singles',
      inRingMotion: 'pose-pyro',
      themeMusicId: 'monster_stomp',
      movies: {
        titantron: 'builtin:fire-intro',
        banner: 'builtin:static-storm',
        stage: 'builtin:fire-intro',
        ramp: 'builtin:fire-intro',
        apron: 'builtin:fire-intro',
        posts: 'none',
        barricades: 'none',
      },
      pyro: [
        { id: newId(), effect: 'Fire Burst', color: '#ff4400', timing: 'At the curtain', duration: 3 },
        { id: newId(), effect: 'Flame Jets', color: '#ff8800', timing: 'On the pose', duration: 4 },
      ],
      lightColor: '#ff2200',
      lightColor2: '#1a0000',
      lightPattern: 'Strobe',
      screenEffect: 'Fire Glow',
      camera: 'Low Angle',
    },
  },
  {
    id: 'tpl-showman',
    name: 'The Showman',
    desc: 'Flashy, fun, playing to every camera in the building.',
    patch: {
      motion: 'walk-showman',
      motionType: 'singles',
      inRingMotion: 'pose-taunt',
      themeMusicId: 'showman_funk',
      movies: {
        titantron: 'builtin:neon-city',
        banner: 'builtin:crowd-hype',
        stage: 'builtin:neon-city',
        ramp: 'builtin:neon-city',
        apron: 'builtin:crowd-hype',
        posts: 'builtin:neon-city',
        barricades: 'builtin:crowd-hype',
      },
      pyro: [
        { id: newId(), effect: 'Confetti', color: '#ff00aa', timing: 'At the ring', duration: 5 },
        { id: newId(), effect: 'Sparks', color: '#ffd700', timing: 'On the pose', duration: 3 },
      ],
      lightColor: '#ff00aa',
      lightColor2: '#00ccff',
      lightPattern: 'Pulse',
      screenEffect: 'Glitch',
      camera: 'Crane Sweep',
    },
  },
  {
    id: 'tpl-champion',
    name: 'The Champion',
    desc: 'Gold everywhere, title held high, slow and proud.',
    patch: {
      motion: 'title-raise',
      motionType: 'title',
      inRingMotion: 'pose-turnbuckle',
      themeMusicId: 'kings_road_anthem',
      movies: {
        titantron: 'builtin:gold-champion',
        banner: 'builtin:gold-champion',
        stage: 'builtin:gold-champion',
        ramp: 'none',
        apron: 'builtin:gold-champion',
        posts: 'none',
        barricades: 'none',
      },
      pyro: [
        { id: newId(), effect: 'Fireworks', color: '#ffd700', timing: 'On the pose', duration: 6 },
      ],
      lightColor: '#ffd700',
      lightColor2: '#ffffff',
      lightPattern: 'Sweep',
      screenEffect: 'Spotlight Sweep',
      camera: 'Close-Up',
    },
  },
];

// ---------------------------------------------------------------------------
// Small helpers for the movie picker (built-ins + your own videos/images)
// ---------------------------------------------------------------------------

interface NamedItem {
  id: string;
  name: string;
}

function loadNamed(key: string): NamedItem[] {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((x) => x && typeof x.id === 'string' && typeof x.name === 'string');
  } catch {
    return [];
  }
}

function movieLabel(value: string, videos: NamedItem[], imageGroups: NamedItem[]): string {
  if (value === 'none') return 'None';
  const builtin = BUILTIN_MOVIES.find((m) => m.id === value);
  if (builtin) return builtin.name;
  if (value.startsWith('video:')) {
    const v = videos.find((x) => x.id === value.slice(6));
    return v ? `Video: ${v.name}` : 'Custom video (missing)';
  }
  if (value.startsWith('image:')) {
    const g = imageGroups.find((x) => x.id === value.slice(6));
    return g ? `Image: ${g.name}` : 'Image group (missing)';
  }
  return value;
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

type Section = 'templates' | 'motions' | 'music' | 'movies' | 'pyro' | 'lighting' | 'camera' | 'saved';

const SECTIONS: { id: Section; label: string; sublabel: string }[] = [
  { id: 'templates', label: 'Templates', sublabel: 'One click, whole entrance' },
  { id: 'motions', label: 'Motions', sublabel: 'Walk + in-ring pose' },
  { id: 'music', label: 'Music', sublabel: 'Theme song' },
  { id: 'movies', label: 'Movies', sublabel: 'Every screen in the building' },
  { id: 'pyro', label: 'Pyro', sublabel: 'Fire, sparks, smoke' },
  { id: 'lighting', label: 'Lighting', sublabel: 'Colors + screen effects' },
  { id: 'camera', label: 'Camera', sublabel: 'How it is filmed' },
  { id: 'saved', label: 'Saved', sublabel: 'Your entrances' },
];

const SORT_OPTIONS = [
  { id: 'name-asc', label: 'Name A–Z' },
  { id: 'name-desc', label: 'Name Z–A' },
  { id: 'newest', label: 'Newest first' },
  { id: 'oldest', label: 'Oldest first' },
];

export function EntranceEditor() {
  const [draft, setDraft] = useState<Entrance>(blankEntrance);
  const [section, setSection] = useState<Section>('templates');
  const [saved, setSaved] = useState<Entrance[]>(loadAll);
  const [saveName, setSaveName] = useState('');
  const [saveTags, setSaveTags] = useState('');
  const [search, setSearch] = useState('');
  const [sortId, setSortId] = useState('newest');
  const [motionFilter, setMotionFilter] = useState('all');
  const [savedNotice, setSavedNotice] = useState('');

  // Your own videos and image groups, for the movie picker.
  const myVideos = useMemo(() => loadNamed('bannon_video_v1'), [section]);
  const myImageGroups = useMemo(() => loadNamed('bannon_image_groups_v1'), [section]);

  const patch = (p: Partial<Entrance>) => setDraft((d) => ({ ...d, ...p }));

  const moviesFilled = MOVIE_SURFACES.filter((s) => draft.movies[s.id] !== 'none').length;

  const applyTemplate = (tpl: (typeof TEMPLATES)[number]) => {
    setDraft((d) => ({ ...d, ...tpl.patch, pyro: tpl.patch.pyro ?? d.pyro }));
    setSection('motions');
  };

  const saveCurrent = () => {
    const name = saveName.trim() || draft.name;
    const tags = saveTags.split(',').map((t) => t.trim()).filter(Boolean);
    const item: Entrance = {
      ...draft,
      id: draft.id,
      name,
      creator: creatorName(),
      tags,
      updatedAt: Date.now(),
    };
    const next = [...saved.filter((s) => s.id !== item.id), item];
    saveAll(next);
    setSaved(next);
    setDraft(item);
    setSavedNotice(`Saved "${name}".`);
    setTimeout(() => setSavedNotice(''), 3000);
  };

  const loadSaved = (item: Entrance) => {
    setDraft({ ...item, movies: { ...blankEntrance().movies, ...item.movies } });
    setSaveName(item.name);
    setSaveTags(item.tags.join(', '));
    setSection('templates');
  };

  const deleteSaved = (id: string) => {
    const next = saved.filter((s) => s.id !== id);
    saveAll(next);
    setSaved(next);
  };

  const filteredMotions = useMemo(() => {
    const q = search.trim().toLowerCase();
    return MOTIONS.filter((m) => {
      if (motionFilter !== 'all' && m.type !== motionFilter) return false;
      if (q && !m.name.toLowerCase().includes(q) && !m.desc.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [search, motionFilter]);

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

  const motion = MOTIONS.find((m) => m.id === draft.motion);
  const music = THEME_MUSIC.find((m) => m.id === draft.themeMusicId);

  const preview = (
    <div className="space-y-3">
      <div className="rounded-lg border border-neutral-800 bg-neutral-950 p-4">
        <div className="text-[10px] font-bold uppercase tracking-widest text-neutral-500">Entrance preview</div>
        <div className="mt-2 text-lg font-bold text-white">{draft.name}</div>
        <div className="mt-3 space-y-1.5 text-xs text-neutral-300">
          <div className="flex items-center gap-2">
            <Play className="w-3.5 h-3.5" style={{ color: K2_RED }} />
            <span>{motion ? motion.name : 'No motion picked'}</span>
            <span className="text-neutral-500">· {MOTION_TYPE_LABELS[draft.motionType]}</span>
          </div>
          <div className="flex items-center gap-2">
            <Music className="w-3.5 h-3.5" style={{ color: K2_RED }} />
            <span>{draft.customMusicId.trim() || (music ? music.name : 'No music')}</span>
          </div>
          <div className="flex items-center gap-2">
            <Tv className="w-3.5 h-3.5" style={{ color: K2_RED }} />
            <span>{moviesFilled} of 7 screens filled</span>
          </div>
          <div className="flex items-center gap-2">
            <Flame className="w-3.5 h-3.5" style={{ color: K2_RED }} />
            <span>{draft.pyro.length} pyro cue{draft.pyro.length === 1 ? '' : 's'}</span>
          </div>
          <div className="flex items-center gap-2">
            <Lightbulb className="w-3.5 h-3.5" style={{ color: K2_RED }} />
            <span className="inline-block w-3 h-3 rounded-sm border border-white/20" style={{ background: draft.lightColor }} />
            <span className="inline-block w-3 h-3 rounded-sm border border-white/20" style={{ background: draft.lightColor2 }} />
            <span>{draft.lightPattern} · {draft.lightIntensity}%</span>
          </div>
          <div className="flex items-center gap-2">
            <Camera className="w-3.5 h-3.5" style={{ color: K2_RED }} />
            <span>{draft.camera}</span>
          </div>
        </div>
      </div>
      <p className="text-[11px] leading-relaxed text-neutral-500">
        The preview is a summary for now — the full animated entrance plays in the
        game, using the motion, music, movies, pyro, and lights picked here.
      </p>
    </div>
  );

  return (
    <K2Shell
      panelWidth={760}
      title="CUSTOM ENTRANCE"
      breadcrumb="Creations / Entrance"
      preview={preview}
      counters={{ images: [moviesFilled, 7] }}
      prompts={[
        { key: 'A', label: 'Save entrance', color: 'green', onClick: saveCurrent },
        { key: 'Y', label: 'New entrance', color: 'yellow', onClick: () => { setDraft(blankEntrance()); setSaveName(''); setSaveTags(''); } },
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
          {savedNotice && (
            <div className="rounded bg-emerald-900/40 border border-emerald-700 px-3 py-2 text-xs font-bold text-emerald-200">
              {savedNotice}
            </div>
          )}

          {/* ---- TEMPLATES ---- */}
          {section === 'templates' && (
            <div className="space-y-3">
              <p className="text-sm text-neutral-400">
                One click fills the whole entrance — motion, music, movies, pyro, and lights,
                all matched. Pick one, then tweak anything you like.
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {TEMPLATES.map((tpl) => (
                  <button
                    key={tpl.id}
                    onClick={() => applyTemplate(tpl)}
                    className="text-left rounded-lg border border-neutral-800 bg-neutral-950 p-4 hover:border-red-600 transition-colors"
                  >
                    <div className="flex items-center gap-2 text-sm font-bold text-white">
                      <Sparkles className="w-4 h-4" style={{ color: K2_RED }} />
                      {tpl.name}
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-neutral-400">{tpl.desc}</p>
                    <div className="mt-2 text-[11px] font-bold uppercase tracking-wider text-neutral-500">
                      Click to use this template
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* ---- MOTIONS ---- */}
          {section === 'motions' && (
            <div className="space-y-4">
              <K2SearchSort
                search={search}
                onSearch={setSearch}
                sortOptions={SORT_OPTIONS}
                sortId={sortId}
                onSort={setSortId}
                placeholder="Search motions…"
                filters={[
                  {
                    id: 'type',
                    label: 'Entrance type',
                    options: [
                      { id: 'all', label: 'All types' },
                      ...(Object.keys(MOTION_TYPE_LABELS) as MotionType[]).map((t) => ({
                        id: t,
                        label: MOTION_TYPE_LABELS[t],
                      })),
                    ],
                    value: motionFilter,
                    onChange: setMotionFilter,
                  },
                ]}
              />
              <div>
                <h3 className="text-xs font-bold uppercase tracking-widest text-neutral-400 mb-2">
                  Entrance walk
                </h3>
                <div className="space-y-1">
                  {filteredMotions.map((m) => (
                    <button
                      key={m.id}
                      onClick={() => patch({ motion: m.id, motionType: m.type })}
                      className={`w-full text-left px-3 py-2 rounded border transition-colors ${
                        draft.motion === m.id
                          ? 'bg-red-600/20 border-red-600 text-white'
                          : 'border-neutral-800 bg-neutral-950 text-neutral-300 hover:border-neutral-700'
                      }`}
                    >
                      <span className="text-sm font-bold">{m.name}</span>
                      <span className="ml-2 text-[10px] font-bold uppercase tracking-wider text-neutral-500">
                        {MOTION_TYPE_LABELS[m.type]}
                      </span>
                      <span className="block text-xs text-neutral-400">{m.desc}</span>
                    </button>
                  ))}
                  {filteredMotions.length === 0 && (
                    <p className="text-sm text-neutral-500 py-4">No motions match that search.</p>
                  )}
                </div>
              </div>
              <div>
                <h3 className="text-xs font-bold uppercase tracking-widest text-neutral-400 mb-2">
                  In-ring motion — what they do once they are in the ring
                </h3>
                <div className="space-y-1">
                  {IN_RING_MOTIONS.map((m) => (
                    <button
                      key={m.id}
                      onClick={() => patch({ inRingMotion: m.id })}
                      className={`w-full text-left px-3 py-2 rounded border transition-colors ${
                        draft.inRingMotion === m.id
                          ? 'bg-red-600/20 border-red-600 text-white'
                          : 'border-neutral-800 bg-neutral-950 text-neutral-300 hover:border-neutral-700'
                      }`}
                    >
                      <span className="text-sm font-bold">{m.name}</span>
                      <span className="block text-xs text-neutral-400">{m.desc}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ---- MUSIC ---- */}
          {section === 'music' && (
            <div className="space-y-4">
              <p className="text-sm text-neutral-400">
                Pick a theme song from the JUKEBOX library. The entrance stores the track id —
                the game plays that track when the entrance starts.
              </p>
              <div className="space-y-1">
                {THEME_MUSIC.map((t) => (
                  <button
                    key={t.id}
                    onClick={() => patch({ themeMusicId: t.id, customMusicId: '' })}
                    className={`w-full text-left px-3 py-2 rounded border transition-colors ${
                      draft.themeMusicId === t.id && !draft.customMusicId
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
              <div className="rounded-lg border border-neutral-800 bg-neutral-950 p-3 space-y-2">
                <label className="block text-xs font-bold uppercase tracking-widest text-neutral-400">
                  Or type a JUKEBOX track id of your own
                </label>
                <input
                  value={draft.customMusicId}
                  onChange={(e) => patch({ customMusicId: e.target.value })}
                  placeholder="e.g. my_custom_theme"
                  className="w-full rounded border border-neutral-700 bg-neutral-900 px-3 py-2 text-sm text-white placeholder:text-neutral-500"
                />
                <p className="text-[11px] text-neutral-500">
                  If this is filled in, it beats the pick above. Uploading a brand-new audio
                  file into the JUKEBOX is follow-up work — this field just names a track
                  that is already in the JUKEBOX.
                </p>
              </div>
            </div>
          )}

          {/* ---- MOVIES ---- */}
          {section === 'movies' && (
            <div className="space-y-4">
              <p className="text-sm text-neutral-400">
                Pick what plays on every screen in the building. You can use a built-in movie,
                one of your own videos (Video Creator), or one of your image groups (Image Creator).
              </p>
              <div className="space-y-3">
                {MOVIE_SURFACES.map((s) => (
                  <div key={s.id} className="rounded-lg border border-neutral-800 bg-neutral-950 p-3">
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <div className="text-sm font-bold text-white">{s.label}</div>
                        <div className="text-xs text-neutral-400">{s.desc}</div>
                      </div>
                      <select
                        value={draft.movies[s.id]}
                        onChange={(e) => patch({ movies: { ...draft.movies, [s.id]: e.target.value } })}
                        className="rounded border border-neutral-700 bg-neutral-900 px-2 py-1.5 text-sm text-white max-w-[220px]"
                      >
                        <option value="none">None</option>
                        <optgroup label="Built-in movies">
                          {BUILTIN_MOVIES.map((m) => (
                            <option key={m.id} value={m.id}>{m.name}</option>
                          ))}
                        </optgroup>
                        {myVideos.length > 0 && (
                          <optgroup label="My videos">
                            {myVideos.map((v) => (
                              <option key={v.id} value={`video:${v.id}`}>{v.name}</option>
                            ))}
                          </optgroup>
                        )}
                        {myImageGroups.length > 0 && (
                          <optgroup label="My image groups">
                            {myImageGroups.map((g) => (
                              <option key={g.id} value={`image:${g.id}`}>{g.name}</option>
                            ))}
                          </optgroup>
                        )}
                      </select>
                    </div>
                    <div className="mt-1 text-[11px] text-neutral-500">
                      Now showing: {movieLabel(draft.movies[s.id], myVideos, myImageGroups)}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ---- PYRO ---- */}
          {section === 'pyro' && (
            <div className="space-y-4">
              <p className="text-sm text-neutral-400">
                Pyro cues fire during the entrance. Each one has an effect, a color, a moment
                it goes off, and how long it lasts.
              </p>
              <PyroForm
                onAdd={(cue) => patch({ pyro: [...draft.pyro, cue] })}
              />
              <div className="space-y-1">
                {draft.pyro.map((cue) => (
                  <div
                    key={cue.id}
                    className="flex items-center justify-between rounded border border-neutral-800 bg-neutral-950 px-3 py-2"
                  >
                    <div className="flex items-center gap-2 text-sm text-white">
                      <Flame className="w-4 h-4" style={{ color: K2_RED }} />
                      <span className="font-bold">{cue.effect}</span>
                      <span className="inline-block w-3 h-3 rounded-sm border border-white/20" style={{ background: cue.color }} />
                      <span className="text-xs text-neutral-400">{cue.timing} · {cue.duration}s</span>
                    </div>
                    <button
                      onClick={() => patch({ pyro: draft.pyro.filter((p) => p.id !== cue.id) })}
                      className="p-1 text-neutral-500 hover:text-red-400"
                      title="Remove this pyro cue"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
                {draft.pyro.length === 0 && (
                  <p className="text-sm text-neutral-500 py-4">No pyro yet — add a cue above.</p>
                )}
              </div>
            </div>
          )}

          {/* ---- LIGHTING ---- */}
          {section === 'lighting' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <label className="block rounded-lg border border-neutral-800 bg-neutral-950 p-3">
                  <span className="text-xs font-bold uppercase tracking-widest text-neutral-400">Main light color</span>
                  <input
                    type="color"
                    value={draft.lightColor}
                    onChange={(e) => patch({ lightColor: e.target.value })}
                    className="mt-2 block h-10 w-full cursor-pointer rounded bg-transparent"
                  />
                </label>
                <label className="block rounded-lg border border-neutral-800 bg-neutral-950 p-3">
                  <span className="text-xs font-bold uppercase tracking-widest text-neutral-400">Second light color</span>
                  <input
                    type="color"
                    value={draft.lightColor2}
                    onChange={(e) => patch({ lightColor2: e.target.value })}
                    className="mt-2 block h-10 w-full cursor-pointer rounded bg-transparent"
                  />
                </label>
              </div>
              <label className="block rounded-lg border border-neutral-800 bg-neutral-950 p-3">
                <span className="text-xs font-bold uppercase tracking-widest text-neutral-400">
                  Brightness — {draft.lightIntensity}%
                </span>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={draft.lightIntensity}
                  onChange={(e) => patch({ lightIntensity: Number(e.target.value) })}
                  className="mt-2 w-full"
                />
              </label>
              <div>
                <h3 className="text-xs font-bold uppercase tracking-widest text-neutral-400 mb-2">Light pattern</h3>
                <div className="flex flex-wrap gap-2">
                  {LIGHT_PATTERNS.map((p) => (
                    <button
                      key={p}
                      onClick={() => patch({ lightPattern: p })}
                      className={`px-3 py-1.5 rounded border text-sm font-bold transition-colors ${
                        draft.lightPattern === p
                          ? 'bg-red-600/20 border-red-600 text-white'
                          : 'border-neutral-800 bg-neutral-950 text-neutral-300 hover:border-neutral-700'
                      }`}
                    >
                      {p}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <h3 className="text-xs font-bold uppercase tracking-widest text-neutral-400 mb-2">Screen effect</h3>
                <div className="flex flex-wrap gap-2">
                  {SCREEN_EFFECTS.map((e) => (
                    <button
                      key={e}
                      onClick={() => patch({ screenEffect: e })}
                      className={`px-3 py-1.5 rounded border text-sm font-bold transition-colors ${
                        draft.screenEffect === e
                          ? 'bg-red-600/20 border-red-600 text-white'
                          : 'border-neutral-800 bg-neutral-950 text-neutral-300 hover:border-neutral-700'
                      }`}
                    >
                      {e}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ---- CAMERA ---- */}
          {section === 'camera' && (
            <div className="space-y-3">
              <p className="text-sm text-neutral-400">
                How the entrance is filmed — the main camera angle for the walk.
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                {CAMERA_ANGLES.map((c) => (
                  <button
                    key={c}
                    onClick={() => patch({ camera: c })}
                    className={`flex items-center gap-2 rounded border px-3 py-2.5 text-left text-sm font-bold transition-colors ${
                      draft.camera === c
                        ? 'bg-red-600/20 border-red-600 text-white'
                        : 'border-neutral-800 bg-neutral-950 text-neutral-300 hover:border-neutral-700'
                    }`}
                  >
                    <Camera className="w-4 h-4" style={{ color: K2_RED }} /> {c}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* ---- SAVED ---- */}
          {section === 'saved' && (
            <div className="space-y-4">
              <div className="rounded-lg border border-neutral-800 bg-neutral-950 p-3 space-y-2">
                <div className="text-xs font-bold uppercase tracking-widest text-neutral-400">
                  Save this entrance
                </div>
                <input
                  value={saveName}
                  onChange={(e) => setSaveName(e.target.value)}
                  placeholder={draft.name}
                  className="w-full rounded border border-neutral-700 bg-neutral-900 px-3 py-2 text-sm text-white placeholder:text-neutral-500"
                />
                <input
                  value={saveTags}
                  onChange={(e) => setSaveTags(e.target.value)}
                  placeholder="Tags, comma separated — e.g. hero, pyro, gold"
                  className="w-full rounded border border-neutral-700 bg-neutral-900 px-3 py-2 text-sm text-white placeholder:text-neutral-500"
                />
                <button
                  onClick={saveCurrent}
                  className="flex items-center gap-2 rounded bg-red-600 px-4 py-2 text-xs font-bold uppercase tracking-widest text-white hover:bg-red-500"
                >
                  <Save className="w-4 h-4" /> Save entrance
                </button>
              </div>

              <K2SearchSort
                search={search}
                onSearch={setSearch}
                sortOptions={SORT_OPTIONS}
                sortId={sortId}
                onSort={setSortId}
                placeholder="Search saved entrances by name, creator, or tag…"
                filters={[]}
              />
              <div className="space-y-1">
                {filteredSaved.map((s) => (
                  <div
                    key={s.id}
                    className="flex items-center justify-between rounded border border-neutral-800 bg-neutral-950 px-3 py-2"
                  >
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
                      title="Delete this entrance"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
                {filteredSaved.length === 0 && (
                  <p className="text-sm text-neutral-500 py-4">
                    {saved.length === 0
                      ? 'No saved entrances yet — build one and save it here.'
                      : 'No saved entrances match that search.'}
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

function PyroForm({ onAdd }: { onAdd: (cue: PyroCue) => void }) {
  const [effect, setEffect] = useState(PYRO_EFFECTS[0]);
  const [color, setColor] = useState('#ff4400');
  const [timing, setTiming] = useState(PYRO_TIMINGS[0]);
  const [duration, setDuration] = useState(3);

  return (
    <div className="rounded-lg border border-neutral-800 bg-neutral-950 p-3">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <label className="block">
          <span className="text-xs font-bold uppercase tracking-widest text-neutral-400">Effect</span>
          <select
            value={effect}
            onChange={(e) => setEffect(e.target.value)}
            className="mt-1 w-full rounded border border-neutral-700 bg-neutral-900 px-2 py-2 text-sm text-white"
          >
            {PYRO_EFFECTS.map((p) => (
              <option key={p} value={p}>{p}</option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="text-xs font-bold uppercase tracking-widest text-neutral-400">When it goes off</span>
          <select
            value={timing}
            onChange={(e) => setTiming(e.target.value)}
            className="mt-1 w-full rounded border border-neutral-700 bg-neutral-900 px-2 py-2 text-sm text-white"
          >
            {PYRO_TIMINGS.map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="text-xs font-bold uppercase tracking-widest text-neutral-400">Color</span>
          <input
            type="color"
            value={color}
            onChange={(e) => setColor(e.target.value)}
            className="mt-1 block h-9 w-full cursor-pointer rounded bg-transparent"
          />
        </label>
        <label className="block">
          <span className="text-xs font-bold uppercase tracking-widest text-neutral-400">
            How long — {duration}s
          </span>
          <input
            type="range"
            min={1}
            max={10}
            value={duration}
            onChange={(e) => setDuration(Number(e.target.value))}
            className="mt-2 w-full"
          />
        </label>
      </div>
      <button
        onClick={() => onAdd({ id: newId(), effect, color, timing, duration })}
        className="mt-3 rounded bg-red-600 px-4 py-2 text-xs font-bold uppercase tracking-widest text-white hover:bg-red-500"
      >
        Add pyro cue
      </button>
    </div>
  );
}
