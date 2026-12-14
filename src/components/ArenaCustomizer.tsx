import { useState, useEffect } from 'react';
import { Layers, Flame, Activity, Info, Volume2, LayoutTemplate, Table, Lightbulb, Megaphone, Image, Upload, Trash2, Plus, Palette, Eye, Check } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { K2Shell } from './wwe2k/K2Shell';
import { K2CategoryList } from './wwe2k/K2CategoryList';
import { K2SearchSort } from './wwe2k/K2SearchSort';
import { K2_RED } from './wwe2k/k2Theme';
import {
  createReskinPlan,
  applyReskinPlan,
  describeReskinPlan,
  WWE_ARENA_SLOTS,
  BANNON_ARENA_TARGETS,
  BANNON_HOUSE_PALETTE,
  type ReskinPlan,
  type ReskinnableArenaSettings,
  type LogoSwap,
} from '../data/arena_reskin';

// ---------------------------------------------------------------------------
// Arena settings — the original 9 fields are unchanged (old saved arenas
// keep working). Everything new is optional and added on top, so a save from
// before this change loads with the new fields filled from DEFAULT_SETTINGS.
// ---------------------------------------------------------------------------

export type StagePartKind = 'tron_screen' | 'led_pillar' | 'pyro_rig' | 'banner' | 'ramp_panel' | 'spotlight';

export interface StagePart {
  id: string;
  kind: StagePartKind;
  label: string;
  /** Left position on the stage, 0-100 (percent across). */
  x: number;
  /** Height position, 0-100 (percent up). */
  y: number;
  /** Optional uploaded-logo image shown on this part. */
  imageUrl?: string;
}

export interface UploadedLogo {
  id: string;
  name: string;
  url: string;
}

export interface AnnouncerTableSettings {
  /** How many announcer tables (1-3). */
  count: number;
  /** The cloth cover color. */
  coverColor: string;
  /** Optional logo printed on the cover. */
  coverLogoUrl?: string;
  /** The table base / skirt color. */
  baseColor: string;
}

export interface VenueFeatures {
  crowdSigns: boolean;
  ledWristbands: boolean;
  tronVideoLoop: boolean;
  rampLights: boolean;
  smokeMachines: boolean;
  confettiCannons: boolean;
}

export interface ArenaSettings extends ReskinnableArenaSettings {
  // --- Original fields (unchanged) ---
  matTexture: string;      // 'canvas_dark' | 'classic_blue' | 'industrial_grid' | 'kings_road'
  barricadeStyle: string;  // 'steel_barrier' | 'protective_padding' | 'classic_wooden'
  rampLength: string;      // 'no_ramp' | 'standard' | 'extended_runway'
  titantronScale: number;  // 0.8 to 1.5
  sideTronCount: number;   // 0 | 2 | 4 | 6
  lightingRig: string;     // 'neon_grid' | 'concert_spotlights' | 'classic_ambient'
  pyroLaunchers: boolean;  // true | false
  ropeColor: string;       // hex color code
  soundtrack: string;      // 'bannon_theme_v2' | 'kings_road_anthem' | 'synth_noise'

  // --- 2K Custom Arena additions (all optional) ---
  /** Which template this arena started from (a template id, or 'custom'). */
  templateId?: string;
  /** The arena's display name. */
  arenaName?: string;
  /** Stage pieces placed by hand (tron screens, LED pillars, pyro rigs...). */
  stageParts?: StagePart[];
  /** Ring apron design: 'plain' | 'branded' | 'logo'. */
  apronDesign?: string;
  /** Apron skirt color. */
  apronColor?: string;
  /** LED color of each ring post, in corner order [NE, SE, NW, SW]. */
  ringPostColors?: [string, string, string, string];
  /** Which ring model the game loads: 'glb' (the real Bannon ring GLB, default) or 'procedural' (the legacy Classic procedural ring). Read by the game's BANNON_RING_GLB brick from localStorage 'customArena'. */
  ringModel?: 'glb' | 'procedural';
  /** Ring shape: 'FourSided' (square, default) | 'SixSided' (hexagon) |
   *  'Octagon' (eight-sided) | 'None'. Mirrors EBannonRingShape and the
   *  bridge's ArenaSuite2KFields.ringShape. Read by BANNON_RING_NSIDED
   *  from localStorage 'customArena'. */
  ringShape?: 'FourSided' | 'SixSided' | 'Octagon' | 'None';
  /** Ring size id from RING_SIZES ('20ft' | '18ft' | '18ft-hex' | '16ft' |
   *  'octagon' | 'octagon-rope'). The size follows the shape: SixSided
   *  forces '18ft-hex', Octagon forces 'octagon' / 'octagon-rope'. */
  ringSizeId?: string;
  /** Ring GLB variant id from RING_VARIANTS ('six_bannon' | 'six_aaa' |
   *  'six_impact' | 'eight_ring' | 'eight_cage'). Only applies when
   *  ringShape is SixSided or Octagon. */
  ringVariantId?: string;
  /** Real rope physics (Rapier rope chains) on/off. Off falls back to the verlet ropes. Read by BANNON_ROPES_RAPIER from localStorage 'customArena'. */
  ropePhysics?: boolean;
  /** Announcer tables: covers and bases set separately. */
  announcerTables?: AnnouncerTableSettings;
  /** Images on the four barricade corners, in corner order [NE, SE, NW, SW]. */
  barricadeCornerImages?: [string | undefined, string | undefined, string | undefined, string | undefined];
  /** Lighting rig color. */
  lightingColor?: string;
  /** Lighting rig intensity, 0-100. */
  lightingIntensity?: number;
  /** Venue dressing toggles (crowd signs, wristbands, smoke...). */
  venueFeatures?: VenueFeatures;
  /** Logos uploaded for this arena (used on the mat, apron, tron, barricades). */
  logos?: UploadedLogo[];
}

const DEFAULT_VENUE_FEATURES: VenueFeatures = {
  crowdSigns: false,
  ledWristbands: false,
  tronVideoLoop: true,
  rampLights: true,
  smokeMachines: false,
  confettiCannons: false,
};

const DEFAULT_SETTINGS: ArenaSettings = {
  matTexture: 'canvas_dark',
  barricadeStyle: 'steel_barrier',
  rampLength: 'extended_runway',
  titantronScale: 1.25,
  sideTronCount: 4,
  lightingRig: 'neon_grid',
  pyroLaunchers: true,
  ropeColor: '#4f46e5', // indigo
  ringModel: 'glb',
  ringShape: 'FourSided',
  ringSizeId: '20ft',
  ringVariantId: '',
  ropePhysics: true,
  soundtrack: 'bannon_theme_v2',
  templateId: 'fire',
  arenaName: 'Bannon Home Arena',
  stageParts: [],
  apronDesign: 'plain',
  apronColor: '#14161a',
  ringPostColors: ['#ff4500', '#ff4500', '#ff4500', '#ff4500'],
  announcerTables: { count: 2, coverColor: '#14161a', baseColor: '#23262c' },
  barricadeCornerImages: [undefined, undefined, undefined, undefined],
  lightingColor: '#ff4500',
  lightingIntensity: 80,
  venueFeatures: { ...DEFAULT_VENUE_FEATURES },
  logos: [],
};

// ---------------------------------------------------------------------------
// Templates — start from a preset arena, then change it (the 2K way).
// The three Bannon ring themes (Fire / Cold / Void) come from the game's own
// arena themes (unreal/Source/BannonCore/Public/BannonArena.h); the rest are
// Bannon looks built from the existing mat/ramp/barricade options.
// ---------------------------------------------------------------------------

interface ArenaTemplate {
  id: string;
  name: string;
  kind: 'weekly' | 'ppv' | 'backyard' | 'entrance';
  desc: string;
  settings: Partial<ArenaSettings>;
}

const ARENA_TEMPLATES: ArenaTemplate[] = [
  {
    id: 'fire', name: 'Fire — Bannon Home Arena', kind: 'weekly',
    desc: 'The default Bannon arena. Orange-red fire accent, BANNON center mat logo, full stage.',
    settings: { arenaName: 'Bannon Home Arena', matTexture: 'canvas_dark', matColor: '#2c2420', barricadeStyle: 'steel_barrier', rampLength: 'extended_runway', titantronScale: 1.25, sideTronCount: 4, lightingRig: 'neon_grid', lightingColor: '#ff4500', lightingIntensity: 80, pyroLaunchers: true, ropeColor: '#ff4500', ringPostColors: ['#ff4500', '#ff4500', '#ff4500', '#ff4500'], soundtrack: 'bannon_theme_v2' },
  },
  {
    id: 'cold', name: 'Cold', kind: 'weekly',
    desc: 'The same ring in cold blue. Calmer, sharper, night-show feel.',
    settings: { arenaName: 'Cold', matTexture: 'classic_blue', matColor: '#1e2830', barricadeStyle: 'steel_barrier', rampLength: 'standard', titantronScale: 1.1, sideTronCount: 4, lightingRig: 'concert_spotlights', lightingColor: '#00bbff', lightingIntensity: 75, pyroLaunchers: false, ropeColor: '#00bbff', ringPostColors: ['#00bbff', '#00bbff', '#00bbff', '#00bbff'], soundtrack: 'synth_noise' },
  },
  {
    id: 'void', name: 'Void', kind: 'ppv',
    desc: 'The big-event look. Deep purple, dark floor, full pyro.',
    settings: { arenaName: 'Void', matTexture: 'canvas_dark', matColor: '#0c0a18', barricadeStyle: 'steel_barrier', rampLength: 'extended_runway', titantronScale: 1.5, sideTronCount: 6, lightingRig: 'concert_spotlights', lightingColor: '#9966ff', lightingIntensity: 90, pyroLaunchers: true, ropeColor: '#9966ff', ringPostColors: ['#9966ff', '#9966ff', '#9966ff', '#9966ff'], soundtrack: 'bannon_theme_v2' },
  },
  {
    id: 'kings_road', name: "King's Road Gold", kind: 'ppv',
    desc: 'Warm golden mat, legendary-legacy feel. The prestige event arena.',
    settings: { arenaName: "King's Road", matTexture: 'kings_road', matColor: '#78350f', barricadeStyle: 'steel_barrier', rampLength: 'extended_runway', titantronScale: 1.25, sideTronCount: 4, lightingRig: 'classic_ambient', lightingColor: '#d4af37', lightingIntensity: 85, pyroLaunchers: true, ropeColor: '#d4af37', ringPostColors: ['#d4af37', '#d4af37', '#d4af37', '#d4af37'], soundtrack: 'kings_road_anthem' },
  },
  {
    id: 'backyard', name: 'Backyard Brawl', kind: 'backyard',
    desc: 'No ramp, wooden fence barricades, no pyro. Bare bones, loud crowd.',
    settings: { arenaName: 'Backyard Brawl', matTexture: 'industrial_grid', matColor: '#171717', barricadeStyle: 'classic_wooden', rampLength: 'no_ramp', titantronScale: 0.8, sideTronCount: 0, lightingRig: 'classic_ambient', lightingColor: '#ffb000', lightingIntensity: 60, pyroLaunchers: false, ropeColor: '#c8ccd2', ringPostColors: ['#c8ccd2', '#c8ccd2', '#c8ccd2', '#c8ccd2'], soundtrack: 'synth_noise' },
  },
  {
    id: 'stickup', name: 'Stick Up Stage', kind: 'entrance',
    desc: 'The Stick Up entrance look: hot pink LED, long runway, big tron.',
    settings: { arenaName: 'Stick Up Stage', matTexture: 'canvas_dark', matColor: '#141218', barricadeStyle: 'steel_barrier', rampLength: 'extended_runway', titantronScale: 1.5, sideTronCount: 6, lightingRig: 'neon_grid', lightingColor: '#ff2d95', lightingIntensity: 95, pyroLaunchers: true, ropeColor: '#ff2d95', ringPostColors: ['#ff2d95', '#ff2d95', '#ff2d95', '#ff2d95'], soundtrack: 'bannon_theme_v2' },
  },
];

const STAGE_PART_KINDS: { id: StagePartKind; label: string; desc: string }[] = [
  { id: 'tron_screen', label: 'Tron screen', desc: 'A video screen on the stage' },
  { id: 'led_pillar', label: 'LED pillar', desc: 'A tall glowing pillar' },
  { id: 'pyro_rig', label: 'Pyro rig', desc: 'A spark/fire launcher' },
  { id: 'banner', label: 'Banner', desc: 'A hanging banner (put a logo on it)' },
  { id: 'ramp_panel', label: 'Ramp panel', desc: 'A lit panel along the ramp' },
  { id: 'spotlight', label: 'Spotlight', desc: 'A moving stage light' },
];

const CORNER_NAMES = ['NE corner', 'SE corner', 'NW corner', 'SW corner'];
const MAX_STAGE_PARTS = 20;
const MAX_LOGOS = 20;

type TabId = 'templates' | 'visuals' | 'ring' | 'tables' | 'barricades' | 'stage' | 'lighting' | 'venue' | 'logos' | 'reskin' | 'effects';

interface ArenaCustomizerProps {
  settings?: ArenaSettings;
  onChange?: (newSettings: ArenaSettings) => void;
}

// Small helpers used by several panels.

function LogoPicker({ label, value, logos, onChange }: { label: string; value?: string; logos: UploadedLogo[]; onChange: (url: string | undefined) => void }) {
  return (
    <div className="space-y-1">
      <label className="block text-xs font-bold text-neutral-400 uppercase">{label}</label>
      <select
        value={value || ''}
        onChange={(e) => onChange(e.target.value || undefined)}
        className="w-full bg-neutral-900 border border-neutral-800 p-2.5 rounded-lg text-xs text-white"
      >
        <option value="">No logo</option>
        {logos.map((l) => (
          <option key={l.id} value={l.url}>{l.name}</option>
        ))}
      </select>
      {logos.length === 0 && (
        <span className="block text-[9px] text-neutral-500">No logos yet — upload some in the Logos section first.</span>
      )}
    </div>
  );
}

function FeatureToggle({ label, desc, checked, onChange }: { label: string; desc: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="flex items-center justify-between p-3 bg-neutral-900 rounded-lg border border-neutral-800">
      <div>
        <span className="block text-xs font-bold text-white uppercase">{label}</span>
        <span className="block text-[9px] text-neutral-400 mt-0.5">{desc}</span>
      </div>
      <label className="relative inline-flex items-center cursor-pointer">
        <input
          type="checkbox"
          checked={checked}
          onChange={(e) => onChange(e.target.checked)}
          className="sr-only peer"
        />
        <div className="w-9 h-5 bg-neutral-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-neutral-400 after:border-neutral-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-indigo-600 peer-checked:after:bg-white" />
      </label>
    </div>
  );
}

function ColorRow({ label, value, onChange, hint }: { label: string; value: string; onChange: (v: string) => void; hint?: string }) {
  return (
    <div className="space-y-1">
      <label className="block text-xs font-bold text-neutral-400 uppercase">{label}</label>
      <div className="flex items-center gap-3">
        <input
          type="color"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-12 h-10 rounded cursor-pointer bg-neutral-900 border border-neutral-800 p-1"
        />
        <div>
          <span className="block text-xs text-white font-mono">{value}</span>
          {hint && <span className="block text-[9px] text-neutral-500">{hint}</span>}
        </div>
      </div>
    </div>
  );
}

export function ArenaCustomizer({ settings, onChange }: ArenaCustomizerProps) {
  // Merge over the defaults so old saved arenas (which lack the new fields)
  // still load fine — the new fields just fall back to their defaults.
  const [localSettings, setLocalSettings] = useState<ArenaSettings>({ ...DEFAULT_SETTINGS, ...(settings || {}) });
  const [activeTab, setActiveTab] = useState<TabId>('templates');
  const [saveNotice, setSaveNotice] = useState('');

  // Template search / sort / filter state.
  const [templateSearch, setTemplateSearch] = useState('');
  const [templateSort, setTemplateSort] = useState('name_asc');
  const [templateKind, setTemplateKind] = useState('all');

  // Logo upload state.
  const [logoName, setLogoName] = useState('');
  const [logoUrl, setLogoUrl] = useState('');

  // Reskin draft state (the plan is only built when "Preview plan" is hit).
  const [reskinSource, setReskinSource] = useState('raw');
  const [reskinTarget, setReskinTarget] = useState('fire');
  const [reskinPalette, setReskinPalette] = useState({ ...BANNON_HOUSE_PALETTE });
  const [reskinNameFrom, setReskinNameFrom] = useState('');
  const [reskinNameTo, setReskinNameTo] = useState('');
  const [reskinLogoSlot, setReskinLogoSlot] = useState<LogoSwap['slot']>('apron');
  const [reskinLogoUrl, setReskinLogoUrl] = useState('');
  const [reskinTrimSlot, setReskinTrimSlot] = useState<'trim' | 'decal' | 'banner' | 'ringpost'>('trim');
  const [reskinTrimFrom, setReskinTrimFrom] = useState('');
  const [reskinTrimTo, setReskinTrimTo] = useState('');
  const [reskinNotes, setReskinNotes] = useState('');
  const [reskinPreview, setReskinPreview] = useState<ReskinPlan | null>(null);

  useEffect(() => {
    if (settings) {
      setLocalSettings({ ...DEFAULT_SETTINGS, ...settings });
    }
  }, [settings]);

  const updateSetting = (key: keyof ArenaSettings, value: any) => {
    const updated = { ...localSettings, [key]: value };
    setLocalSettings(updated);
    if (onChange) {
      onChange(updated);
    } else {
      // If used standalone, save to localStorage
      localStorage.setItem('customArena', JSON.stringify(updated));
    }
  };

  const commitSettings = (updated: ArenaSettings) => {
    setLocalSettings(updated);
    if (onChange) {
      onChange(updated);
    } else {
      localStorage.setItem('customArena', JSON.stringify(updated));
    }
  };

  const saveArena = () => {
    localStorage.setItem('customArena', JSON.stringify(localSettings));
    if (onChange) onChange(localSettings);
    setSaveNotice('Arena saved.');
    setTimeout(() => setSaveNotice(''), 3000);
  };

  const resetArena = () => {
    commitSettings({ ...DEFAULT_SETTINGS });
    setSaveNotice('Back to the default Fire arena.');
    setTimeout(() => setSaveNotice(''), 3000);
  };

  const applyTemplate = (t: ArenaTemplate) => {
    const updated: ArenaSettings = { ...localSettings, ...t.settings, templateId: t.id };
    commitSettings(updated);
    setSaveNotice(`Started from "${t.name}" — change anything from here.`);
    setTimeout(() => setSaveNotice(''), 3000);
  };

  // Live Modifiers calculations based on current selection
  const getEntranceTimeModifier = () => {
    if (localSettings.rampLength === 'no_ramp') return 15;
    if (localSettings.rampLength === 'standard') return 30;
    return 45; // extended runway
  };

  const getBarricadeDamageModifier = () => {
    if (localSettings.barricadeStyle === 'steel_barrier') return 1.25; // +25% damage
    if (localSettings.barricadeStyle === 'protective_padding') return 0.85; // -15% damage
    return 1.05; // Wooden
  };

  const getCrowdBuzzModifier = () => {
    let buzz = 100;
    if (localSettings.pyroLaunchers) buzz += 15;
    if (localSettings.sideTronCount > 2) buzz += 10;
    if (localSettings.lightingRig === 'concert_spotlights') buzz += 10;
    if (localSettings.matTexture === 'kings_road') buzz += 20;
    return buzz;
  };

  const getShowmanshipMultiplier = () => {
    return 1.0 + (localSettings.titantronScale - 1.0) * 0.4 + (localSettings.sideTronCount * 0.05);
  };

  const stageParts = localSettings.stageParts || [];
  const logos = localSettings.logos || [];
  const postColors = localSettings.ringPostColors || ['#ff4500', '#ff4500', '#ff4500', '#ff4500'];
  const cornerImages = localSettings.barricadeCornerImages || [undefined, undefined, undefined, undefined];
  const venueFeatures = localSettings.venueFeatures || { ...DEFAULT_VENUE_FEATURES };
  const tables = localSettings.announcerTables || { count: 2, coverColor: '#14161a', baseColor: '#23262c' };
  const matColor =
    localSettings.matColor ||
    (localSettings.matTexture === 'canvas_dark' ? '#0a0a0a' :
     localSettings.matTexture === 'classic_blue' ? '#1e3a8a' :
     localSettings.matTexture === 'kings_road' ? '#78350f' : '#171717');

  const visibleTemplates = ARENA_TEMPLATES
    .filter((t) => templateKind === 'all' || t.kind === templateKind)
    .filter((t) => {
      const q = templateSearch.trim().toLowerCase();
      if (!q) return true;
      return t.name.toLowerCase().includes(q) || t.desc.toLowerCase().includes(q);
    })
    .sort((a, b) => {
      if (templateSort === 'name_desc') return b.name.localeCompare(a.name);
      if (templateSort === 'kind') return a.kind.localeCompare(b.kind) || a.name.localeCompare(b.name);
      return a.name.localeCompare(b.name);
    });

  const categories = [
    { id: 'templates', label: 'Templates', sublabel: `${ARENA_TEMPLATES.length} presets`, icon: 'none' as const },
    { id: 'visuals', label: 'Overview Map', sublabel: 'Blueprint + live stats', icon: 'none' as const },
    { id: 'ring', label: 'Ring & Mat', sublabel: 'Mat, apron, LED posts', icon: 'wrench' as const },
    { id: 'tables', label: 'Announcer Tables', sublabel: `${tables.count} table(s)`, icon: 'wrench' as const },
    { id: 'barricades', label: 'Barricades', sublabel: 'Style + corner images', icon: 'wrench' as const },
    { id: 'stage', label: 'Stage & Ramp', sublabel: `${stageParts.length} part(s) placed`, icon: stageParts.length > 0 ? 'wrench' as const : 'plus' as const },
    { id: 'lighting', label: 'Lighting Rig', sublabel: `${localSettings.lightingIntensity ?? 80}% intensity`, icon: 'wrench' as const },
    { id: 'venue', label: 'Venue Features', sublabel: 'Toggles', icon: 'none' as const },
    { id: 'logos', label: 'Uploaded Logos', sublabel: `${logos.length} logo(s)`, icon: logos.length > 0 ? 'wrench' as const : 'plus' as const },
    { id: 'reskin', label: 'Reskin', sublabel: localSettings.reskin ? `From ${localSettings.reskin.sourceWweArenaName}` : 'WWE arena -> Bannon arena', icon: 'none' as const },
    { id: 'effects', label: 'FX & Sound', sublabel: 'Pyro + soundtrack', icon: 'none' as const },
  ];

  const buildReskinDraft = (): ReskinPlan => {
    const sourceName = WWE_ARENA_SLOTS.find((s) => s.id === reskinSource)?.name || reskinSource;
    return createReskinPlan({
      sourceWweArenaId: reskinSource,
      targetBannonArenaId: reskinTarget,
      palette: reskinPalette,
      logoSwaps: reskinLogoUrl ? [{ slot: reskinLogoSlot, wweLogo: `${sourceName} logo`, bannonLogoUrl: reskinLogoUrl }] : [],
      nameSwaps: reskinNameTo.trim() ? [{ from: reskinNameFrom.trim() || sourceName, to: reskinNameTo.trim() }] : [],
      trimSwaps: reskinTrimTo.trim() ? [{ slot: reskinTrimSlot, from: reskinTrimFrom.trim() || 'WWE trim', to: reskinTrimTo.trim() }] : [],
      notes: reskinNotes.trim() || undefined,
    });
  };

  const addLogo = (name: string, url: string) => {
    if (!url.trim() || logos.length >= MAX_LOGOS) return;
    const logo: UploadedLogo = { id: 'logo_' + Math.random().toString(36).slice(2, 10), name: name.trim() || 'Untitled logo', url: url.trim() };
    updateSetting('logos', [...logos, logo]);
  };

  const removeLogo = (id: string) => {
    updateSetting('logos', logos.filter((l) => l.id !== id));
  };

  const addStagePart = (kind: StagePartKind) => {
    if (stageParts.length >= MAX_STAGE_PARTS) return;
    const kindLabel = STAGE_PART_KINDS.find((k) => k.id === kind)?.label || kind;
    const part: StagePart = { id: 'part_' + Math.random().toString(36).slice(2, 10), kind, label: kindLabel, x: 50, y: 50 };
    updateSetting('stageParts', [...stageParts, part]);
  };

  const updateStagePart = (id: string, patch: Partial<StagePart>) => {
    updateSetting('stageParts', stageParts.map((p) => (p.id === id ? { ...p, ...patch } : p)));
  };

  const removeStagePart = (id: string) => {
    updateSetting('stageParts', stageParts.filter((p) => p.id !== id));
  };

  // Live blueprint preview — the schematic map, shown on the right of the
  // 2K shell. Clicking a part of it jumps to that section.
  const preview = (
    <div className="bg-neutral-950 border border-neutral-800 rounded-xl p-4 flex flex-col justify-between min-h-[420px] relative overflow-hidden">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-indigo-950/20 via-transparent to-transparent pointer-events-none" />

      <div className="flex justify-between items-center z-10 border-b border-neutral-900 pb-2 mb-4">
        <span className="text-[10px] font-mono text-indigo-400 font-bold uppercase tracking-widest flex items-center gap-1.5">
          <Activity className="w-3.5 h-3.5 animate-pulse" /> Live Blueprint Assembler
        </span>
        <span className="text-[9px] font-mono text-neutral-500 uppercase">
          {localSettings.arenaName || 'Custom Arena'}
        </span>
      </div>

      {/* Interactive Schematic Drawing */}
      <div className="flex-1 flex items-center justify-center py-4 relative">
        <div className="w-full max-w-sm aspect-square flex flex-col items-center justify-center relative">

          {/* STAGE & TRONS */}
          <motion.div
            layout
            onClick={() => setActiveTab('stage')}
            className={`w-4/5 h-16 rounded-lg bg-neutral-900 border-2 flex flex-col justify-center items-center cursor-pointer transition-colors ${
              activeTab === 'stage' ? 'border-indigo-500 bg-indigo-950/20' : 'border-neutral-800 hover:border-neutral-700'
            }`}
            title="Stage and Screens"
          >
            <div className="flex gap-1 mb-1">
              {Array.from({ length: localSettings.sideTronCount / 2 }).map((_, i) => (
                <div key={`left-tron-${i}`} className="w-2.5 h-4 bg-neutral-800 border border-neutral-700 rounded-sm" />
              ))}
              <div
                className="bg-indigo-950 border border-indigo-400 rounded-md flex items-center justify-center text-center px-2"
                style={{
                  width: `${60 * localSettings.titantronScale}px`,
                  height: `${24 * localSettings.titantronScale}px`
                }}
              >
                <span className="text-[7px] font-mono font-bold text-indigo-300">TRON</span>
              </div>
              {Array.from({ length: localSettings.sideTronCount / 2 }).map((_, i) => (
                <div key={`right-tron-${i}`} className="w-2.5 h-4 bg-neutral-800 border border-neutral-700 rounded-sm" />
              ))}
            </div>
            <span className="text-[8px] font-bold text-neutral-500 uppercase tracking-widest">
              Entrance Stage{stageParts.length > 0 ? ` — ${stageParts.length} part(s)` : ''}
            </span>
          </motion.div>

          {/* ENTRANCE RAMP CONNECTOR */}
          {localSettings.rampLength !== 'no_ramp' && (
            <motion.div
              layout
              onClick={() => setActiveTab('stage')}
              className={`w-12 border-x-2 border-dashed bg-gradient-to-b from-neutral-900 to-neutral-950 flex justify-center items-center cursor-pointer transition-all ${
                localSettings.rampLength === 'extended_runway' ? 'h-24' : 'h-12'
              } ${
                activeTab === 'stage' ? 'border-indigo-500/50 bg-indigo-950/10' : 'border-neutral-800 hover:border-neutral-700'
              }`}
              title="Entrance Ramp"
            >
              <span className="text-[7px] font-mono font-bold text-neutral-600 rotate-90 whitespace-nowrap tracking-wider">
                {localSettings.rampLength === 'extended_runway' ? 'RUNWAY (45m)' : 'RAMP (25m)'}
              </span>
            </motion.div>
          )}

          {/* RINGSIDE BARRICADES (CONTAINER) */}
          <motion.div
            layout
            onClick={() => setActiveTab('barricades')}
            className={`w-72 h-72 rounded-xl border-2 flex items-center justify-center cursor-pointer transition-colors ${
              activeTab === 'barricades' ? 'border-indigo-500 bg-indigo-950/5' : 'border-neutral-800 hover:border-neutral-700'
            }`}
            style={{
              borderStyle: localSettings.barricadeStyle === 'steel_barrier' ? 'solid' : 'dashed',
              borderColor: localSettings.barricadeStyle === 'protective_padding' ? '#10b981' : undefined
            }}
            title="Ringside Barricade"
          >

            {/* INNER RING */}
            <motion.div
              layout
              onClick={(e) => {
                e.stopPropagation();
                setActiveTab('ring');
              }}
              className={`w-44 h-44 rounded-md border-4 flex flex-col items-center justify-center cursor-pointer relative shadow-2xl transition-all ${
                activeTab === 'ring' ? 'border-indigo-500 scale-105' : 'border-neutral-700 hover:border-neutral-600'
              }`}
              style={{ backgroundColor: matColor }}
            >
              {/* Ropes lines representing ring boundaries */}
              <div className="absolute inset-1.5 border border-dashed rounded-sm" style={{ borderColor: localSettings.ropeColor }} />
              <div className="absolute inset-3 border border-double rounded-sm" style={{ borderColor: localSettings.ropeColor, opacity: 0.8 }} />

              {/* Mat texture name label */}
              <div className="text-center z-10 p-2">
                <span className="block text-[9px] font-bold text-neutral-200 uppercase tracking-widest drop-shadow-md">
                  {localSettings.matTexture.replace('_', ' ')}
                </span>
                <span className="block text-[6px] font-mono text-neutral-400 mt-0.5">
                  Ropes: {localSettings.ropeColor}
                </span>
                {localSettings.apronDesign && localSettings.apronDesign !== 'plain' && (
                  <span className="block text-[6px] font-mono text-neutral-400 mt-0.5">
                    Apron: {localSettings.apronDesign}
                  </span>
                )}
              </div>

              {/* Corner LED posts — each post its own color */}
              <div className="absolute top-0.5 left-0.5 w-2 h-2 rounded-full shadow" style={{ backgroundColor: postColors[2] }} />
              <div className="absolute top-0.5 right-0.5 w-2 h-2 rounded-full shadow" style={{ backgroundColor: postColors[0] }} />
              <div className="absolute bottom-0.5 left-0.5 w-2 h-2 rounded-full shadow" style={{ backgroundColor: postColors[3] }} />
              <div className="absolute bottom-0.5 right-0.5 w-2 h-2 rounded-full shadow" style={{ backgroundColor: postColors[1] }} />
            </motion.div>

          </motion.div>

          {/* Pyro cues visual indication */}
          {localSettings.pyroLaunchers && (
            <>
              <div className="absolute top-0 left-4 flex gap-1 animate-pulse">
                <Flame className="w-4 h-4 text-orange-500" />
              </div>
              <div className="absolute top-0 right-4 flex gap-1 animate-pulse">
                <Flame className="w-4 h-4 text-orange-500" />
              </div>
            </>
          )}

        </div>
      </div>

      {/* Quick HUD readout */}
      <div className="grid grid-cols-3 gap-2 bg-neutral-900 border border-neutral-800 p-2.5 rounded-lg text-center z-10">
        <div>
          <span className="block text-[8px] text-neutral-400 font-bold uppercase tracking-wider">Soundtrack</span>
          <span className="text-[10px] font-bold text-indigo-400 font-mono block mt-0.5 truncate uppercase">
            {localSettings.soundtrack.replace(/_/g, ' ')}
          </span>
        </div>
        <div>
          <span className="block text-[8px] text-neutral-400 font-bold uppercase tracking-wider">Lighting Rig</span>
          <span className="text-[10px] font-bold text-indigo-400 font-mono block mt-0.5 truncate uppercase">
            {localSettings.lightingRig.replace(/_/g, ' ')}
          </span>
        </div>
        <div>
          <span className="block text-[8px] text-neutral-400 font-bold uppercase tracking-wider">Pyro Launchers</span>
          <span className={`text-[10px] font-bold font-mono block mt-0.5 uppercase ${localSettings.pyroLaunchers ? 'text-green-400' : 'text-neutral-500'}`}>
            {localSettings.pyroLaunchers ? 'ENABLED (ARMED)' : 'DISABLED'}
          </span>
        </div>
      </div>

    </div>
  );

  return (
    <div id="arena-construction-suite-root" className="h-full">
      <K2Shell
        panelWidth={760}
        title="CUSTOM ARENA"
        breadcrumb="Creations / Arena"
        preview={preview}
        counters={{ parts: [stageParts.length, MAX_STAGE_PARTS], images: [logos.length, MAX_LOGOS] }}
        prompts={[
          { key: 'A', label: 'Save arena', color: 'green', onClick: saveArena },
          { key: 'Y', label: 'Reset to defaults', color: 'yellow', onClick: resetArena },
          { key: 'B', label: 'Back', color: 'red' },
        ]}
      >
        <div className="flex gap-4">
          <div className="w-64 shrink-0">
            <K2CategoryList
              items={categories}
              activeId={activeTab}
              onSelect={(id: string) => setActiveTab(id as TabId)}
            />
          </div>

          <div className="flex-1 min-w-0 space-y-4">
            {saveNotice && (
              <div className="rounded bg-emerald-900/40 border border-emerald-700 px-3 py-2 text-xs font-bold text-emerald-200">
                {saveNotice}
              </div>
            )}

            <AnimatePresence mode="wait">

              {/* TAB: TEMPLATES */}
              {activeTab === 'templates' && (
                <motion.div
                  key="tab-templates"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  className="space-y-4"
                >
                  <div className="bg-neutral-950 border border-neutral-800 p-4 rounded-xl space-y-4">
                    <h4 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
                      <LayoutTemplate className="w-4 h-4" style={{ color: K2_RED }} /> Start from a preset arena
                    </h4>
                    <p className="text-xs text-neutral-400 leading-relaxed">
                      Pick a template and it fills in the whole arena for you — mat, ropes, lighting,
                      ramp, everything. Change anything after; the template is a starting point, not a lock.
                    </p>
                    <K2SearchSort
                      search={templateSearch}
                      onSearch={setTemplateSearch}
                      sortOptions={[
                        { id: 'name_asc', label: 'Name A-Z' },
                        { id: 'name_desc', label: 'Name Z-A' },
                        { id: 'kind', label: 'Type' },
                      ]}
                      sortId={templateSort}
                      onSort={setTemplateSort}
                      filters={[
                        {
                          id: 'kind', label: 'Type',
                          options: [
                            { id: 'all', label: 'All types' },
                            { id: 'weekly', label: 'Weekly show' },
                            { id: 'ppv', label: 'Big event' },
                            { id: 'backyard', label: 'Backyard' },
                            { id: 'entrance', label: 'Entrance' },
                          ],
                          value: templateKind,
                          onChange: setTemplateKind,
                        },
                      ]}
                      placeholder="Search templates..."
                    />
                    <div className="grid grid-cols-1 gap-2">
                      {visibleTemplates.map((t) => (
                        <button
                          key={t.id}
                          onClick={() => applyTemplate(t)}
                          className={`w-full p-3 rounded-lg border text-left transition-all ${
                            localSettings.templateId === t.id
                              ? 'bg-indigo-600/10 border-indigo-500'
                              : 'bg-neutral-900 border-neutral-800 hover:border-neutral-700'
                          }`}
                        >
                          <div className="flex justify-between items-center">
                            <span className="text-xs font-bold text-white uppercase">{t.name}</span>
                            {localSettings.templateId === t.id && (
                              <span className="text-[9px] font-mono font-bold px-1.5 py-0.5 bg-neutral-950 border border-neutral-800 text-indigo-400 rounded">
                                CURRENT
                              </span>
                            )}
                          </div>
                          <span className="block text-[10px] text-neutral-400 mt-1">{t.desc}</span>
                        </button>
                      ))}
                      {visibleTemplates.length === 0 && (
                        <p className="text-xs text-neutral-500">No templates match that search.</p>
                      )}
                    </div>
                  </div>

                  <div className="bg-neutral-950 border border-neutral-800 p-4 rounded-xl space-y-2">
                    <label className="block text-xs font-bold text-neutral-400 uppercase">Arena name</label>
                    <input
                      type="text"
                      value={localSettings.arenaName || ''}
                      onChange={(e) => updateSetting('arenaName', e.target.value)}
                      placeholder="Bannon Home Arena"
                      className="w-full bg-neutral-900 border border-neutral-800 p-2.5 rounded-lg text-xs text-white"
                    />
                    <span className="block text-[9px] text-neutral-500">The name shown on the blueprint and in match setup.</span>
                  </div>
                </motion.div>
              )}

              {/* TAB: VISUALS OVERVIEW */}
              {activeTab === 'visuals' && (
                <motion.div
                  key="tab-visuals"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  className="space-y-4"
                >
                  <div className="bg-neutral-950 border border-neutral-800 p-4 rounded-xl space-y-3">
                    <h4 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
                      <Info className="w-4 h-4 text-indigo-400" /> Arena Blueprint Overview
                    </h4>
                    <p className="text-xs text-neutral-400 leading-relaxed">
                      This interactive constructor links configuration parameters directly to real-time Unreal Engine actor properties. Swap materials, adjust geometry scales, and configure timing structures easily.
                    </p>
                    <div className="border-t border-neutral-900 pt-3 space-y-1.5">
                      <div className="text-[11px] text-neutral-300 flex justify-between">
                        <span>Arena name:</span>
                        <strong className="text-white uppercase font-mono">{localSettings.arenaName || 'Custom Arena'}</strong>
                      </div>
                      <div className="text-[11px] text-neutral-300 flex justify-between">
                        <span>Ring Mat style:</span>
                        <strong className="text-white uppercase font-mono">{localSettings.matTexture}</strong>
                      </div>
                      <div className="text-[11px] text-neutral-300 flex justify-between">
                        <span>Barricade structure:</span>
                        <strong className="text-white uppercase font-mono">{localSettings.barricadeStyle}</strong>
                      </div>
                      <div className="text-[11px] text-neutral-300 flex justify-between">
                        <span>Stage length:</span>
                        <strong className="text-white uppercase font-mono">{localSettings.rampLength}</strong>
                      </div>
                      <div className="text-[11px] text-neutral-300 flex justify-between">
                        <span>Stage parts placed:</span>
                        <strong className="text-white uppercase font-mono">{stageParts.length} / {MAX_STAGE_PARTS}</strong>
                      </div>
                      <div className="text-[11px] text-neutral-300 flex justify-between">
                        <span>Uploaded logos:</span>
                        <strong className="text-white uppercase font-mono">{logos.length} / {MAX_LOGOS}</strong>
                      </div>
                      {localSettings.reskin && (
                        <div className="text-[11px] text-neutral-300 flex justify-between">
                          <span>Reskinned from:</span>
                          <strong className="text-white uppercase font-mono">{localSettings.reskin.sourceWweArenaName}</strong>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* GAMEPLAY INFLUENCE STAT CARD */}
                  <div className="bg-neutral-950 border border-neutral-800 p-4 rounded-xl space-y-3">
                    <h4 className="text-xs font-bold text-indigo-400 uppercase tracking-widest flex items-center gap-1.5">
                      <Activity className="w-4 h-4" /> presentation & physics influence
                    </h4>
                    <div className="space-y-2">
                      <div className="flex justify-between items-center bg-neutral-900 p-2 rounded border border-neutral-800">
                        <div>
                          <span className="block text-[9px] text-neutral-400 uppercase font-bold">Entrance Walk Duration</span>
                          <span className="text-[8px] text-neutral-500">Determined by Ramp Structure</span>
                        </div>
                        <span className="text-sm font-bold font-mono text-indigo-300">+{getEntranceTimeModifier()}s</span>
                      </div>

                      <div className="flex justify-between items-center bg-neutral-900 p-2 rounded border border-neutral-800">
                        <div>
                          <span className="block text-[9px] text-neutral-400 uppercase font-bold">Barricade Damage Ratio</span>
                          <span className="text-[8px] text-neutral-500">Throws onto ringside barriers</span>
                        </div>
                        <span className={`text-sm font-bold font-mono ${getBarricadeDamageModifier() > 1.0 ? 'text-red-400' : 'text-green-400'}`}>
                          {getBarricadeDamageModifier().toFixed(2)}x
                        </span>
                      </div>

                      <div className="flex justify-between items-center bg-neutral-900 p-2 rounded border border-neutral-800">
                        <div>
                          <span className="block text-[9px] text-neutral-400 uppercase font-bold">Crowd Excitement Buzz</span>
                          <span className="text-[8px] text-neutral-500">Effects, lighting & special mats</span>
                        </div>
                        <span className="text-sm font-bold font-mono text-green-400">+{getCrowdBuzzModifier() - 100}%</span>
                      </div>

                      <div className="flex justify-between items-center bg-neutral-900 p-2 rounded border border-neutral-800">
                        <div>
                          <span className="block text-[9px] text-neutral-400 uppercase font-bold">Showmanship Buff Scale</span>
                          <span className="text-[8px] text-neutral-500">Titantron geometry scaling</span>
                        </div>
                        <span className="text-sm font-bold font-mono text-indigo-400">{getShowmanshipMultiplier().toFixed(2)}x</span>
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}

              {/* TAB: RING & MAT */}
              {activeTab === 'ring' && (
                <motion.div
                  key="tab-ring"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  className="space-y-4"
                >
                  <div className="bg-neutral-950 border border-neutral-800 p-4 rounded-xl space-y-4">
                    <h4 className="text-xs font-bold text-white uppercase tracking-wider">Ring Canvas & Rope parameters</h4>

                    {/* Ring model — the real GLB ring is the default; the legacy procedural ring stays as an option */}
                    <div className="space-y-2">
                      <label className="block text-xs font-bold text-neutral-400 uppercase">Ring Model</label>
                      <div className="grid grid-cols-1 gap-2">
                        {[
                          { id: 'glb', label: 'Bannon ring (GLB)', desc: 'The real 3D ring — posts, apron, mat, ropes and steel steps as a model. Default.' },
                          { id: 'procedural', label: 'Classic procedural ring', desc: 'The legacy procedural ring, built from shapes. Same ring, old look.' }
                        ].map(opt => (
                          <button
                            key={opt.id}
                            onClick={() => updateSetting('ringModel', opt.id)}
                            className={`w-full p-3 rounded-lg border text-left transition-all ${
                              (localSettings.ringModel || 'glb') === opt.id
                                ? 'bg-indigo-600/10 border-indigo-500'
                                : 'bg-neutral-900 border-neutral-800 hover:border-neutral-700'
                            }`}
                          >
                            <span className="block text-xs font-bold text-white uppercase">{opt.label}</span>
                            <span className="block text-[10px] text-neutral-400 mt-1">{opt.desc}</span>
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Ring size + shape — ARENA_SUITE_UI_FLOW.md §1.7.
                        Size follows the shape: SixSided forces 18ft-hex,
                        Octagon forces octagon / octagon-rope. The GLB
                        variant row only shows for six/eight-sided rings.
                        Scale 14–20 ft for the hexagon is the variant's
                        scaleFt (BANNON_RING_NSIDED.setScaleFt); the
                        octagon stays 30 ft. */}
                    <div className="space-y-2 border-t border-neutral-900 pt-3">
                      <label className="block text-xs font-bold text-neutral-400 uppercase">Ring Size</label>
                      <div className="grid grid-cols-4 gap-2">
                        {[
                          { id: '20ft', label: '20ft' },
                          { id: '18ft', label: '18ft' },
                          { id: '16ft', label: '16ft' },
                          { id: 'octagon', label: 'Octagon 30ft' },
                        ].map(opt => (
                          <button
                            key={opt.id}
                            onClick={() => {
                              updateSetting('ringSizeId', opt.id);
                              if (opt.id === 'octagon') updateSetting('ringShape', 'Octagon');
                              else if ((localSettings.ringShape || 'FourSided') === 'Octagon') updateSetting('ringShape', 'FourSided');
                            }}
                            className={`p-2 rounded text-xs font-bold uppercase border transition-colors ${
                              (localSettings.ringSizeId || '20ft') === opt.id
                                ? 'bg-indigo-600 border-indigo-500 text-white'
                                : 'bg-neutral-900 border-neutral-800 text-neutral-400 hover:border-neutral-700'
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-2 border-t border-neutral-900 pt-3">
                      <label className="block text-xs font-bold text-neutral-400 uppercase">Ring Shape</label>
                      <div className="grid grid-cols-4 gap-2">
                        {[
                          { id: 'FourSided', label: 'Four-sided' },
                          { id: 'SixSided', label: 'Six-sided' },
                          { id: 'Octagon', label: 'Eight-sided' },
                          { id: 'None', label: 'No ring' },
                        ].map(opt => (
                          <button
                            key={opt.id}
                            onClick={() => {
                              updateSetting('ringShape', opt.id);
                              if (opt.id === 'SixSided') { updateSetting('ringSizeId', '18ft-hex'); if (!localSettings.ringVariantId) updateSetting('ringVariantId', 'six_bannon'); }
                              else if (opt.id === 'Octagon') { updateSetting('ringSizeId', 'octagon'); if (!localSettings.ringVariantId || (localSettings.ringVariantId as string).startsWith('six_')) updateSetting('ringVariantId', 'eight_cage'); }
                              else if (opt.id === 'FourSided') updateSetting('ringSizeId', '20ft');
                            }}
                            className={`p-2 rounded text-xs font-bold uppercase border transition-colors ${
                              (localSettings.ringShape || 'FourSided') === opt.id
                                ? 'bg-indigo-600 border-indigo-500 text-white'
                                : 'bg-neutral-900 border-neutral-800 text-neutral-400 hover:border-neutral-700'
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                      {(localSettings.ringShape === 'SixSided' || localSettings.ringShape === 'Octagon') && (
                        <div className="pt-2">
                          <label className="block text-xs font-bold text-neutral-400 uppercase pb-2">Ring Look (GLB variant)</label>
                          <div className="grid grid-cols-1 gap-2">
                            {(localSettings.ringShape === 'SixSided'
                              ? [
                                  { id: 'six_bannon', label: 'Six-sided — Bannon', desc: 'Bannon orange. True 18 ft. Default.' },
                                  { id: 'six_aaa', label: 'Six-sided — AAA', desc: 'Yellow mat, turquoise ropes. Mod replica — rebrand pending.' },
                                  { id: 'six_impact', label: 'Six-sided — IMPACT', desc: 'Dark mat, blue ropes. Mod replica — rebrand pending.' },
                                ]
                              : [
                                  { id: 'eight_ring', label: 'Eight-sided — roped', desc: 'Roped octagon, red ropes.' },
                                  { id: 'eight_cage', label: 'Eight-sided — cage', desc: 'UFC-style fence cage. OCTAGON house form.' },
                                ]
                            ).map(opt => (
                              <button
                                key={opt.id}
                                onClick={() => {
                                  updateSetting('ringVariantId', opt.id);
                                  if (opt.id === 'eight_ring') updateSetting('ringSizeId', 'octagon-rope');
                                  else if (opt.id === 'eight_cage') updateSetting('ringSizeId', 'octagon');
                                }}
                                className={`w-full p-3 rounded-lg border text-left transition-all ${
                                  (localSettings.ringVariantId || '') === opt.id
                                    ? 'bg-indigo-600/10 border-indigo-500'
                                    : 'bg-neutral-900 border-neutral-800 hover:border-neutral-700'
                                }`}
                              >
                                <span className="block text-xs font-bold text-white uppercase">{opt.label}</span>
                                <span className="block text-[10px] text-neutral-400 mt-1">{opt.desc}</span>
                              </button>
                            ))}
                          </div>
                          {localSettings.ringShape === 'SixSided' && (
                            <p className="text-[10px] text-neutral-500 leading-relaxed pt-2">
                              Hexagon scale 14–20 ft is set on the match setup screen (BANNON_RING_NSIDED.setScaleFt) — true 18 ft by default.
                              Owner decision: true scale only — the gameplay rect shrinks to the hex bbox (5.486 × 4.752 m) for hex matches, no 31.5 ft inflation.
                            </p>
                          )}
                        </div>
                      )}
                    </div>

                    <div className="space-y-2 border-t border-neutral-900 pt-3">
                      <FeatureToggle
                        label="Real rope physics"
                        desc="Ropes are Rapier physics bodies — fighters bounce off them, lean on them, get thrown into them. Off: the older spring ropes."
                        checked={localSettings.ropePhysics ?? true}
                        onChange={(v) => updateSetting('ropePhysics', v)}
                      />
                    </div>

                    <div className="space-y-2 border-t border-neutral-900 pt-3">
                      <label className="block text-xs font-bold text-neutral-400 uppercase">Mat Surface Material</label>
                      <div className="grid grid-cols-1 gap-2">
                        {[
                          { id: 'canvas_dark', label: 'Canvas Noir (Soft Slate)', desc: 'Standard non-distracting dark textured fabric' },
                          { id: 'classic_blue', label: 'Madison Square Blue', desc: 'Saturated classic federation canvas' },
                          { id: 'industrial_grid', label: 'Metallic Mech Grid', desc: 'Steel mesh plating with high impact reverb' },
                          { id: 'kings_road', label: 'King\'s Road Gold', desc: 'Warm golden mat representing legendary legacy (+20% Excitement)' }
                        ].map(mat => (
                          <button
                            key={mat.id}
                            onClick={() => updateSetting('matTexture', mat.id)}
                            className={`w-full p-3 rounded-lg border text-left transition-all ${
                              localSettings.matTexture === mat.id
                                ? 'bg-indigo-600/10 border-indigo-500'
                                : 'bg-neutral-900 border-neutral-800 hover:border-neutral-700'
                            }`}
                          >
                            <span className="block text-xs font-bold text-white uppercase">{mat.label}</span>
                            <span className="block text-[10px] text-neutral-400 mt-1">{mat.desc}</span>
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-2 border-t border-neutral-900 pt-3">
                      <ColorRow
                        label="Mat color (overrides the material tint)"
                        value={matColor}
                        onChange={(v) => updateSetting('matColor', v)}
                        hint="Set by templates and reskins — change it freely."
                      />
                    </div>

                    <div className="space-y-2 border-t border-neutral-900 pt-3">
                      <label className="block text-xs font-bold text-neutral-400 uppercase">Ring Rope Color</label>
                      <div className="flex items-center gap-3">
                        <input
                          type="color"
                          value={localSettings.ropeColor}
                          onChange={(e) => updateSetting('ropeColor', e.target.value)}
                          className="w-12 h-10 rounded cursor-pointer bg-neutral-900 border border-neutral-800 p-1"
                        />
                        <div>
                          <span className="block text-xs text-white font-mono">{localSettings.ropeColor}</span>
                          <span className="block text-[9px] text-neutral-500">Click color block to customize corner cables</span>
                        </div>
                      </div>
                    </div>

                    {/* Apron — its own piece, like 2K's apron slot */}
                    <div className="space-y-2 border-t border-neutral-900 pt-3">
                      <label className="block text-xs font-bold text-neutral-400 uppercase">Ring Apron</label>
                      <div className="grid grid-cols-3 gap-2">
                        {[
                          { id: 'plain', label: 'Plain' },
                          { id: 'branded', label: 'Branded' },
                          { id: 'logo', label: 'Logo' },
                        ].map(opt => (
                          <button
                            key={opt.id}
                            onClick={() => updateSetting('apronDesign', opt.id)}
                            className={`p-2 rounded text-xs font-bold uppercase border transition-colors ${
                              localSettings.apronDesign === opt.id
                                ? 'bg-indigo-600 border-indigo-500 text-white'
                                : 'bg-neutral-900 border-neutral-800 text-neutral-400 hover:border-neutral-700'
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                      <ColorRow
                        label="Apron skirt color"
                        value={localSettings.apronColor || '#14161a'}
                        onChange={(v) => updateSetting('apronColor', v)}
                      />
                      <LogoPicker
                        label="Apron logo"
                        value={localSettings.apronLogoUrl}
                        logos={logos}
                        onChange={(url) => updateSetting('apronLogoUrl', url)}
                      />
                    </div>

                    {/* LED ring posts — each corner its own color */}
                    <div className="space-y-2 border-t border-neutral-900 pt-3">
                      <label className="block text-xs font-bold text-neutral-400 uppercase">LED Ring Posts (each corner)</label>
                      <div className="grid grid-cols-2 gap-3">
                        {CORNER_NAMES.map((name, i) => (
                          <div key={name} className="flex items-center gap-2 bg-neutral-900 border border-neutral-800 p-2 rounded-lg">
                            <input
                              type="color"
                              value={postColors[i]}
                              onChange={(e) => {
                                const next = [...postColors] as [string, string, string, string];
                                next[i] = e.target.value;
                                updateSetting('ringPostColors', next);
                              }}
                              className="w-9 h-8 rounded cursor-pointer bg-neutral-900 border border-neutral-800 p-0.5"
                            />
                            <div>
                              <span className="block text-[10px] font-bold text-white uppercase">{name}</span>
                              <span className="block text-[9px] text-neutral-500 font-mono">{postColors[i]}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                      <button
                        onClick={() => updateSetting('ringPostColors', [localSettings.ropeColor, localSettings.ropeColor, localSettings.ropeColor, localSettings.ropeColor])}
                        className="text-[10px] font-bold uppercase text-indigo-400 hover:text-indigo-300"
                      >
                        Match all posts to the rope color
                      </button>
                    </div>

                    {/* Ring parts — Bannon's own pieces fill these slots today; the 2K ring pieces
                        drop into the same slots when the 2K full-pull lane delivers them. */}
                    <div className="space-y-2 border-t border-neutral-900 pt-3">
                      <label className="block text-xs font-bold text-neutral-400 uppercase">Ring Parts (drop-in slots)</label>
                      <p className="text-[10px] text-neutral-500 leading-relaxed">
                        Each ring piece has a slot, like the 2K creation suite. Bannon&apos;s own
                        pieces fill them today; 2K parts drop into the same slots when they land.
                      </p>
                      <div className="space-y-1">
                        {[
                          { part: 'Ring posts', source: 'Bannon GLB' },
                          { part: 'Ropes', source: 'Bannon GLB + Rapier physics' },
                          { part: 'Turnbuckle pads', source: 'Bannon GLB' },
                          { part: 'Mat', source: 'Bannon GLB' },
                          { part: 'Apron', source: 'Bannon GLB' },
                          { part: 'Steel steps', source: 'Bannon GLB' },
                        ].map(row => (
                          <div key={row.part} className="flex justify-between items-center bg-neutral-900 p-2 rounded border border-neutral-800">
                            <span className="text-[10px] font-bold text-white uppercase">{row.part}</span>
                            <span className="text-[10px] text-neutral-400">{row.source}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}

              {/* TAB: ANNOUNCER TABLES */}
              {activeTab === 'tables' && (
                <motion.div
                  key="tab-tables"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  className="space-y-4"
                >
                  <div className="bg-neutral-950 border border-neutral-800 p-4 rounded-xl space-y-4">
                    <h4 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
                      <Table className="w-4 h-4 text-indigo-400" /> Announcer Tables
                    </h4>
                    <p className="text-xs text-neutral-400 leading-relaxed">
                      The tables at ringside. Covers and bases are set separately, like 2K —
                      the cloth on top and the table underneath are different pieces.
                    </p>

                    <div className="space-y-2">
                      <label className="block text-xs font-bold text-neutral-400 uppercase">How many tables</label>
                      <div className="grid grid-cols-3 gap-2">
                        {[1, 2, 3].map(n => (
                          <button
                            key={n}
                            onClick={() => updateSetting('announcerTables', { ...tables, count: n })}
                            className={`p-2 rounded text-xs font-mono font-bold border transition-colors ${
                              tables.count === n
                                ? 'bg-indigo-600 border-indigo-500 text-white'
                                : 'bg-neutral-900 border-neutral-800 text-neutral-400 hover:border-neutral-700'
                            }`}
                          >
                            {n} {n === 1 ? 'TABLE' : 'TABLES'}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-2 border-t border-neutral-900 pt-3">
                      <ColorRow
                        label="Cover (cloth) color"
                        value={tables.coverColor}
                        onChange={(v) => updateSetting('announcerTables', { ...tables, coverColor: v })}
                        hint="The cloth draped over the table."
                      />
                      <LogoPicker
                        label="Cover logo"
                        value={tables.coverLogoUrl}
                        logos={logos}
                        onChange={(url) => updateSetting('announcerTables', { ...tables, coverLogoUrl: url })}
                      />
                    </div>

                    <div className="space-y-2 border-t border-neutral-900 pt-3">
                      <ColorRow
                        label="Base color"
                        value={tables.baseColor}
                        onChange={(v) => updateSetting('announcerTables', { ...tables, baseColor: v })}
                        hint="The table itself, under the cloth."
                      />
                    </div>
                  </div>
                </motion.div>
              )}

              {/* TAB: BARRICADES */}
              {activeTab === 'barricades' && (
                <motion.div
                  key="tab-barricades"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  className="space-y-4"
                >
                  <div className="bg-neutral-950 border border-neutral-800 p-4 rounded-xl space-y-4">
                    <h4 className="text-xs font-bold text-white uppercase tracking-wider">Ringside Guardrail options</h4>

                    <div className="space-y-2">
                      <label className="block text-xs font-bold text-neutral-400 uppercase">Barricade Material & Rigidity</label>
                      <div className="grid grid-cols-1 gap-2">
                        {[
                          { id: 'steel_barrier', label: 'Heavy Steel Railing', damage: '+25% impact damage', desc: 'Stiff steel panels. Throws onto barricades cause higher stun values.' },
                          { id: 'protective_padding', label: 'High-Impact Foam', damage: '-15% impact damage', desc: 'Thick modern foam protective padding. Maximizes safe wrestling.' },
                          { id: 'classic_wooden', label: 'Classic Wooden Fence', damage: '+5% impact damage', desc: 'Vintage timber boundaries. Breaks on high-intensity falls.' }
                        ].map(barr => (
                          <button
                            key={barr.id}
                            onClick={() => updateSetting('barricadeStyle', barr.id)}
                            className={`w-full p-3 rounded-lg border text-left transition-all ${
                              localSettings.barricadeStyle === barr.id
                                ? 'bg-indigo-600/10 border-indigo-500'
                                : 'bg-neutral-900 border-neutral-800 hover:border-neutral-700'
                            }`}
                          >
                            <div className="flex justify-between items-center">
                              <span className="text-xs font-bold text-white uppercase">{barr.label}</span>
                              <span className="text-[9px] font-mono font-bold px-1.5 py-0.5 bg-neutral-950 border border-neutral-800 text-indigo-400 rounded">
                                {barr.damage}
                              </span>
                            </div>
                            <span className="block text-[10px] text-neutral-400 mt-1.5 leading-relaxed">{barr.desc}</span>
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Barricade corner images — one per corner, like 2K */}
                    <div className="space-y-2 border-t border-neutral-900 pt-3">
                      <label className="block text-xs font-bold text-neutral-400 uppercase">Barricade corner images</label>
                      <p className="text-[10px] text-neutral-500 leading-relaxed">
                        Put an image on each barricade corner — a logo, a sponsor board, a show
                        graphic. Pick from your uploaded logos.
                      </p>
                      <div className="grid grid-cols-1 gap-3">
                        {CORNER_NAMES.map((name, i) => (
                          <LogoPicker
                            key={name}
                            label={name}
                            value={cornerImages[i]}
                            logos={logos}
                            onChange={(url) => {
                              const next = [...cornerImages] as [string | undefined, string | undefined, string | undefined, string | undefined];
                              next[i] = url;
                              updateSetting('barricadeCornerImages', next);
                            }}
                          />
                        ))}
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}

              {/* TAB: STAGE & RAMP */}
              {activeTab === 'stage' && (
                <motion.div
                  key="tab-stage"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  className="space-y-4"
                >
                  <div className="bg-neutral-950 border border-neutral-800 p-4 rounded-xl space-y-4">
                    <h4 className="text-xs font-bold text-white uppercase tracking-wider">Ramp geometry & Trons</h4>

                    {/* RAMP LENGTH */}
                    <div className="space-y-2">
                      <label className="block text-xs font-bold text-neutral-400 uppercase">Entrance Ramp Length</label>
                      <select
                        value={localSettings.rampLength}
                        onChange={(e) => updateSetting('rampLength', e.target.value)}
                        className="w-full bg-neutral-900 border border-neutral-800 p-2.5 rounded-lg text-xs text-white"
                      >
                        <option value="no_ramp">No Runway / Direct Ingress (+15s Entrance)</option>
                        <option value="standard">Standard Level Approach Stage (+30s Entrance)</option>
                        <option value="extended_runway">Extended Elevated Runway (+45s Entrance)</option>
                      </select>
                    </div>

                    {/* TITANTRON SCALE */}
                    <div className="space-y-2 border-t border-neutral-900 pt-3">
                      <div className="flex justify-between">
                        <label className="text-xs font-bold text-neutral-400 uppercase">Titantron Display Scale</label>
                        <span className="text-xs font-mono font-bold text-indigo-400">{localSettings.titantronScale}x</span>
                      </div>
                      <input
                        type="range"
                        min="0.8"
                        max="1.5"
                        step="0.05"
                        value={localSettings.titantronScale}
                        onChange={(e) => updateSetting('titantronScale', parseFloat(e.target.value))}
                        className="w-full accent-indigo-500 h-1 bg-neutral-800 rounded cursor-pointer"
                      />
                      <span className="block text-[9px] text-neutral-500">Alters the vertical camera bounds and showmanship scoring multipliers.</span>
                    </div>

                    {/* SIDE TRON COUNT */}
                    <div className="space-y-2 border-t border-neutral-900 pt-3">
                      <label className="block text-xs font-bold text-neutral-400 uppercase">Side Screen Panels</label>
                      <div className="grid grid-cols-4 gap-2">
                        {[0, 2, 4, 6].map(count => (
                          <button
                            key={count}
                            onClick={() => updateSetting('sideTronCount', count)}
                            className={`p-2 rounded text-xs font-mono font-bold border transition-colors ${
                              localSettings.sideTronCount === count
                                ? 'bg-indigo-600 border-indigo-500 text-white'
                                : 'bg-neutral-900 border-neutral-800 text-neutral-400 hover:border-neutral-700'
                            }`}
                          >
                            {count} SCR
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-2 border-t border-neutral-900 pt-3">
                      <LogoPicker
                        label="Titantron logo"
                        value={localSettings.tronLogoUrl}
                        logos={logos}
                        onChange={(url) => updateSetting('tronLogoUrl', url)}
                      />
                    </div>
                  </div>

                  {/* STAGE PARTS — place pieces + images on the stage, like 2K */}
                  <div className="bg-neutral-950 border border-neutral-800 p-4 rounded-xl space-y-4">
                    <h4 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
                      <Layers className="w-4 h-4 text-indigo-400" /> Stage parts ({stageParts.length} / {MAX_STAGE_PARTS})
                    </h4>
                    <p className="text-xs text-neutral-400 leading-relaxed">
                      Place stage pieces wherever you like — screens, pillars, pyro rigs, banners.
                      Each part gets a position on the stage and can carry one of your logos.
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {STAGE_PART_KINDS.map((k) => (
                        <button
                          key={k.id}
                          onClick={() => addStagePart(k.id)}
                          disabled={stageParts.length >= MAX_STAGE_PARTS}
                          title={k.desc}
                          className="flex items-center gap-1 px-2.5 py-1.5 rounded-md text-[10px] font-bold uppercase tracking-wider bg-neutral-900 border border-neutral-800 text-neutral-300 hover:border-indigo-500 hover:text-white transition-colors disabled:opacity-40"
                        >
                          <Plus className="w-3 h-3" /> {k.label}
                        </button>
                      ))}
                    </div>
                    <div className="space-y-3">
                      {stageParts.map((part) => (
                        <div key={part.id} className="bg-neutral-900 border border-neutral-800 p-3 rounded-lg space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <input
                              type="text"
                              value={part.label}
                              onChange={(e) => updateStagePart(part.id, { label: e.target.value })}
                              className="flex-1 min-w-0 bg-neutral-950 border border-neutral-800 p-2 rounded text-xs text-white font-bold uppercase"
                            />
                            <button
                              onClick={() => removeStagePart(part.id)}
                              className="p-2 rounded bg-neutral-950 border border-neutral-800 text-neutral-400 hover:text-red-400 hover:border-red-500 transition-colors"
                              title="Remove this part"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          <div className="grid grid-cols-2 gap-3">
                            <div>
                              <div className="flex justify-between">
                                <label className="text-[10px] font-bold text-neutral-400 uppercase">Across</label>
                                <span className="text-[10px] font-mono font-bold text-indigo-400">{part.x}%</span>
                              </div>
                              <input
                                type="range" min="0" max="100" step="1" value={part.x}
                                onChange={(e) => updateStagePart(part.id, { x: parseInt(e.target.value, 10) })}
                                className="w-full accent-indigo-500 h-1 bg-neutral-800 rounded cursor-pointer"
                              />
                            </div>
                            <div>
                              <div className="flex justify-between">
                                <label className="text-[10px] font-bold text-neutral-400 uppercase">Up</label>
                                <span className="text-[10px] font-mono font-bold text-indigo-400">{part.y}%</span>
                              </div>
                              <input
                                type="range" min="0" max="100" step="1" value={part.y}
                                onChange={(e) => updateStagePart(part.id, { y: parseInt(e.target.value, 10) })}
                                className="w-full accent-indigo-500 h-1 bg-neutral-800 rounded cursor-pointer"
                              />
                            </div>
                          </div>
                          <LogoPicker
                            label="Image on this part"
                            value={part.imageUrl}
                            logos={logos}
                            onChange={(url) => updateStagePart(part.id, { imageUrl: url })}
                          />
                        </div>
                      ))}
                      {stageParts.length === 0 && (
                        <p className="text-xs text-neutral-500">No stage parts yet — add one above.</p>
                      )}
                    </div>
                  </div>
                </motion.div>
              )}

              {/* TAB: LIGHTING RIG */}
              {activeTab === 'lighting' && (
                <motion.div
                  key="tab-lighting"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  className="space-y-4"
                >
                  <div className="bg-neutral-950 border border-neutral-800 p-4 rounded-xl space-y-4">
                    <h4 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
                      <Lightbulb className="w-4 h-4 text-indigo-400" /> Arena lighting & the lighting rig
                    </h4>

                    <div className="space-y-2">
                      <label className="block text-xs font-bold text-neutral-400 uppercase">Stage Lighting Array</label>
                      <select
                        value={localSettings.lightingRig}
                        onChange={(e) => updateSetting('lightingRig', e.target.value)}
                        className="w-full bg-neutral-900 border border-neutral-800 p-2.5 rounded-lg text-xs text-white"
                      >
                        <option value="neon_grid">Neon Tech Grid (Vapor Purple)</option>
                        <option value="concert_spotlights">Moving Halogen Concert Spotlights</option>
                        <option value="classic_ambient">Warm Incandescent Classic Ambiance</option>
                      </select>
                    </div>

                    <div className="space-y-2 border-t border-neutral-900 pt-3">
                      <ColorRow
                        label="Lighting color"
                        value={localSettings.lightingColor || '#ff4500'}
                        onChange={(v) => updateSetting('lightingColor', v)}
                        hint="The main color the rig throws across the arena."
                      />
                    </div>

                    <div className="space-y-2 border-t border-neutral-900 pt-3">
                      <div className="flex justify-between">
                        <label className="text-xs font-bold text-neutral-400 uppercase">Lighting intensity</label>
                        <span className="text-xs font-mono font-bold text-indigo-400">{localSettings.lightingIntensity ?? 80}%</span>
                      </div>
                      <input
                        type="range"
                        min="0"
                        max="100"
                        step="5"
                        value={localSettings.lightingIntensity ?? 80}
                        onChange={(e) => updateSetting('lightingIntensity', parseInt(e.target.value, 10))}
                        className="w-full accent-indigo-500 h-1 bg-neutral-800 rounded cursor-pointer"
                      />
                      <span className="block text-[9px] text-neutral-500">Low feels like a dark indie hall; high feels like a stadium show.</span>
                    </div>
                  </div>
                </motion.div>
              )}

              {/* TAB: VENUE FEATURES */}
              {activeTab === 'venue' && (
                <motion.div
                  key="tab-venue"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  className="space-y-4"
                >
                  <div className="bg-neutral-950 border border-neutral-800 p-4 rounded-xl space-y-4">
                    <h4 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
                      <Megaphone className="w-4 h-4 text-indigo-400" /> Venue features
                    </h4>
                    <p className="text-xs text-neutral-400 leading-relaxed">
                      Extra venue dressing you can switch on or off — the little things that make
                      a show feel like a show.
                    </p>
                    <div className="space-y-2">
                      <FeatureToggle
                        label="Crowd signs"
                        desc="Fans hold up signs in the crowd"
                        checked={venueFeatures.crowdSigns}
                        onChange={(v) => updateSetting('venueFeatures', { ...venueFeatures, crowdSigns: v })}
                      />
                      <FeatureToggle
                        label="LED wristbands"
                        desc="The crowd lights up in the arena colors"
                        checked={venueFeatures.ledWristbands}
                        onChange={(v) => updateSetting('venueFeatures', { ...venueFeatures, ledWristbands: v })}
                      />
                      <FeatureToggle
                        label="Titantron video loop"
                        desc="The big screen plays video between matches"
                        checked={venueFeatures.tronVideoLoop}
                        onChange={(v) => updateSetting('venueFeatures', { ...venueFeatures, tronVideoLoop: v })}
                      />
                      <FeatureToggle
                        label="Ramp lights"
                        desc="Lit strips along the entrance ramp"
                        checked={venueFeatures.rampLights}
                        onChange={(v) => updateSetting('venueFeatures', { ...venueFeatures, rampLights: v })}
                      />
                      <FeatureToggle
                        label="Smoke machines"
                        desc="Low smoke across the stage for entrances"
                        checked={venueFeatures.smokeMachines}
                        onChange={(v) => updateSetting('venueFeatures', { ...venueFeatures, smokeMachines: v })}
                      />
                      <FeatureToggle
                        label="Confetti cannons"
                        desc="Confetti falls after the main event"
                        checked={venueFeatures.confettiCannons}
                        onChange={(v) => updateSetting('venueFeatures', { ...venueFeatures, confettiCannons: v })}
                      />
                    </div>
                  </div>
                </motion.div>
              )}

              {/* TAB: UPLOADED LOGOS */}
              {activeTab === 'logos' && (
                <motion.div
                  key="tab-logos"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  className="space-y-4"
                >
                  <div className="bg-neutral-950 border border-neutral-800 p-4 rounded-xl space-y-4">
                    <h4 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
                      <Image className="w-4 h-4 text-indigo-400" /> Uploaded logos ({logos.length} / {MAX_LOGOS})
                    </h4>
                    <p className="text-xs text-neutral-400 leading-relaxed">
                      Your own logos and graphics for the stage, mat, apron, and screens. Upload
                      from your device or paste an image link — then pick them anywhere a logo
                      slot appears (apron, tron, barricade corners, stage parts, reskins).
                    </p>

                    <div className="space-y-2 border-t border-neutral-900 pt-3">
                      <label className="block text-xs font-bold text-neutral-400 uppercase">Upload from your device</label>
                      <label className="flex items-center justify-center gap-2 w-full p-3 rounded-lg border border-dashed border-neutral-700 bg-neutral-900 text-xs font-bold uppercase text-neutral-300 hover:border-indigo-500 hover:text-white transition-colors cursor-pointer">
                        <Upload className="w-4 h-4" /> Choose an image file
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => {
                            const f = e.target.files && e.target.files[0];
                            if (f) {
                              addLogo(f.name.replace(/\.[^.]+$/, ''), URL.createObjectURL(f));
                              e.target.value = '';
                            }
                          }}
                        />
                      </label>
                      <span className="block text-[9px] text-neutral-500">Device uploads live in this browser session — paste a link below for a logo that sticks around.</span>
                    </div>

                    <div className="space-y-2 border-t border-neutral-900 pt-3">
                      <label className="block text-xs font-bold text-neutral-400 uppercase">Or paste an image link</label>
                      <input
                        type="text"
                        value={logoName}
                        onChange={(e) => setLogoName(e.target.value)}
                        placeholder="Logo name (e.g. Bannon logo)"
                        className="w-full bg-neutral-900 border border-neutral-800 p-2.5 rounded-lg text-xs text-white"
                      />
                      <input
                        type="text"
                        value={logoUrl}
                        onChange={(e) => setLogoUrl(e.target.value)}
                        placeholder="https://.../logo.png"
                        className="w-full bg-neutral-900 border border-neutral-800 p-2.5 rounded-lg text-xs text-white"
                      />
                      <button
                        onClick={() => {
                          addLogo(logoName, logoUrl);
                          setLogoName('');
                          setLogoUrl('');
                        }}
                        disabled={!logoUrl.trim() || logos.length >= MAX_LOGOS}
                        className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold uppercase bg-indigo-600 text-white hover:bg-indigo-500 transition-colors disabled:opacity-40"
                      >
                        <Plus className="w-3.5 h-3.5" /> Add logo
                      </button>
                    </div>

                    <div className="space-y-2 border-t border-neutral-900 pt-3">
                      {logos.map((l) => (
                        <div key={l.id} className="flex items-center gap-3 bg-neutral-900 border border-neutral-800 p-2 rounded-lg">
                          <img src={l.url} alt={l.name} className="w-10 h-10 object-contain bg-neutral-950 rounded border border-neutral-800" />
                          <div className="flex-1 min-w-0">
                            <span className="block text-xs font-bold text-white truncate">{l.name}</span>
                            <span className="block text-[9px] text-neutral-500 truncate font-mono">{l.url}</span>
                          </div>
                          <button
                            onClick={() => removeLogo(l.id)}
                            className="p-2 rounded bg-neutral-950 border border-neutral-800 text-neutral-400 hover:text-red-400 hover:border-red-500 transition-colors"
                            title="Remove this logo"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                      {logos.length === 0 && (
                        <p className="text-xs text-neutral-500">No logos yet.</p>
                      )}
                    </div>
                  </div>
                </motion.div>
              )}

              {/* TAB: RESKIN */}
              {activeTab === 'reskin' && (
                <motion.div
                  key="tab-reskin"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  className="space-y-4"
                >
                  <div className="bg-neutral-950 border border-neutral-800 p-4 rounded-xl space-y-4">
                    <h4 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
                      <Palette className="w-4 h-4" style={{ color: K2_RED }} /> Reskin — make a WWE arena Bannon's
                    </h4>
                    <p className="text-xs text-neutral-400 leading-relaxed">
                      Reskinning is a step in the creator, not an afterthought. Pick the WWE arena
                      this one started from, set the Bannon palette, logos, and name, preview the
                      plan, then apply it. The arena keeps a record of what it was reskinned from.
                    </p>

                    <div className="space-y-2">
                      <label className="block text-xs font-bold text-neutral-400 uppercase">1. The WWE arena it started from</label>
                      <select
                        value={reskinSource}
                        onChange={(e) => setReskinSource(e.target.value)}
                        className="w-full bg-neutral-900 border border-neutral-800 p-2.5 rounded-lg text-xs text-white"
                      >
                        {WWE_ARENA_SLOTS.map((s) => (
                          <option key={s.id} value={s.id}>{s.name} — {s.notes}</option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-2 border-t border-neutral-900 pt-3">
                      <label className="block text-xs font-bold text-neutral-400 uppercase">2. The Bannon arena it becomes</label>
                      <select
                        value={reskinTarget}
                        onChange={(e) => setReskinTarget(e.target.value)}
                        className="w-full bg-neutral-900 border border-neutral-800 p-2.5 rounded-lg text-xs text-white"
                      >
                        {BANNON_ARENA_TARGETS.map((t) => (
                          <option key={t.id} value={t.id}>{t.name}</option>
                        ))}
                      </select>
                      <span className="block text-[9px] text-neutral-500">
                        {BANNON_ARENA_TARGETS.find((t) => t.id === reskinTarget)?.notes}
                      </span>
                    </div>

                    <div className="space-y-3 border-t border-neutral-900 pt-3">
                      <label className="block text-xs font-bold text-neutral-400 uppercase">3. The Bannon palette</label>
                      <div className="grid grid-cols-1 gap-3">
                        <ColorRow label="Main color" value={reskinPalette.primary} onChange={(v) => setReskinPalette({ ...reskinPalette, primary: v })} />
                        <ColorRow label="Accent color" value={reskinPalette.accent} onChange={(v) => setReskinPalette({ ...reskinPalette, accent: v })} />
                        <ColorRow label="Mat color" value={reskinPalette.mat} onChange={(v) => setReskinPalette({ ...reskinPalette, mat: v })} />
                        <ColorRow label="Rope color" value={reskinPalette.ropes} onChange={(v) => setReskinPalette({ ...reskinPalette, ropes: v })} />
                        <ColorRow label="Trim color" value={reskinPalette.trim} onChange={(v) => setReskinPalette({ ...reskinPalette, trim: v })} />
                      </div>
                    </div>

                    <div className="space-y-2 border-t border-neutral-900 pt-3">
                      <label className="block text-xs font-bold text-neutral-400 uppercase">4. Name swap (optional)</label>
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          type="text"
                          value={reskinNameFrom}
                          onChange={(e) => setReskinNameFrom(e.target.value)}
                          placeholder="WWE name (e.g. RAW)"
                          className="w-full bg-neutral-900 border border-neutral-800 p-2.5 rounded-lg text-xs text-white"
                        />
                        <input
                          type="text"
                          value={reskinNameTo}
                          onChange={(e) => setReskinNameTo(e.target.value)}
                          placeholder="Bannon name (e.g. Bannon Championship)"
                          className="w-full bg-neutral-900 border border-neutral-800 p-2.5 rounded-lg text-xs text-white"
                        />
                      </div>
                    </div>

                    <div className="space-y-2 border-t border-neutral-900 pt-3">
                      <label className="block text-xs font-bold text-neutral-400 uppercase">5. Logo swap (optional)</label>
                      <div className="grid grid-cols-2 gap-2">
                        <select
                          value={reskinLogoSlot}
                          onChange={(e) => setReskinLogoSlot(e.target.value as LogoSwap['slot'])}
                          className="w-full bg-neutral-900 border border-neutral-800 p-2.5 rounded-lg text-xs text-white"
                        >
                          <option value="mat">On the mat</option>
                          <option value="apron">On the apron</option>
                          <option value="tron">On the tron</option>
                          <option value="barricade">On the barricade</option>
                          <option value="stage">On the stage</option>
                        </select>
                        <select
                          value={reskinLogoUrl}
                          onChange={(e) => setReskinLogoUrl(e.target.value)}
                          className="w-full bg-neutral-900 border border-neutral-800 p-2.5 rounded-lg text-xs text-white"
                        >
                          <option value="">No logo swap</option>
                          {logos.map((l) => (
                            <option key={l.id} value={l.url}>{l.name}</option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="space-y-2 border-t border-neutral-900 pt-3">
                      <label className="block text-xs font-bold text-neutral-400 uppercase">6. Trim / decal swap (optional)</label>
                      <div className="grid grid-cols-3 gap-2">
                        <select
                          value={reskinTrimSlot}
                          onChange={(e) => setReskinTrimSlot(e.target.value as 'trim' | 'decal' | 'banner' | 'ringpost')}
                          className="w-full bg-neutral-900 border border-neutral-800 p-2.5 rounded-lg text-xs text-white"
                        >
                          <option value="trim">Trim</option>
                          <option value="decal">Decal</option>
                          <option value="banner">Banner</option>
                          <option value="ringpost">Ring post</option>
                        </select>
                        <input
                          type="text"
                          value={reskinTrimFrom}
                          onChange={(e) => setReskinTrimFrom(e.target.value)}
                          placeholder="WWE look"
                          className="w-full bg-neutral-900 border border-neutral-800 p-2.5 rounded-lg text-xs text-white"
                        />
                        <input
                          type="text"
                          value={reskinTrimTo}
                          onChange={(e) => setReskinTrimTo(e.target.value)}
                          placeholder="Bannon look"
                          className="w-full bg-neutral-900 border border-neutral-800 p-2.5 rounded-lg text-xs text-white"
                        />
                      </div>
                      <input
                        type="text"
                        value={reskinNotes}
                        onChange={(e) => setReskinNotes(e.target.value)}
                        placeholder="Notes for this reskin (optional)"
                        className="w-full bg-neutral-900 border border-neutral-800 p-2.5 rounded-lg text-xs text-white"
                      />
                    </div>

                    <div className="flex gap-2 border-t border-neutral-900 pt-3">
                      <button
                        onClick={() => setReskinPreview(buildReskinDraft())}
                        className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold uppercase bg-neutral-900 border border-neutral-700 text-white hover:border-indigo-500 transition-colors"
                      >
                        <Eye className="w-3.5 h-3.5" /> Preview plan
                      </button>
                      <button
                        onClick={() => {
                          const plan = buildReskinDraft();
                          commitSettings(applyReskinPlan(localSettings, plan));
                          setReskinPreview(null);
                          setSaveNotice(`Reskinned: ${plan.sourceWweArenaName} is now ${plan.targetBannonArenaName}.`);
                          setTimeout(() => setSaveNotice(''), 3000);
                        }}
                        className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold uppercase bg-indigo-600 text-white hover:bg-indigo-500 transition-colors"
                      >
                        <Check className="w-3.5 h-3.5" /> Apply reskin
                      </button>
                    </div>

                    {reskinPreview && (
                      <div className="bg-neutral-900 border border-indigo-500/50 p-3 rounded-lg space-y-2">
                        <span className="block text-[10px] font-bold text-indigo-400 uppercase tracking-wider">Plan preview</span>
                        <p className="text-xs text-neutral-300 leading-relaxed">{describeReskinPlan(reskinPreview)}</p>
                        <div className="flex gap-1.5">
                          {Object.entries(reskinPreview.palette).map(([k, v]) => (
                            <div key={k} className="flex items-center gap-1" title={`${k}: ${v}`}>
                              <span className="w-4 h-4 rounded border border-neutral-700 inline-block" style={{ backgroundColor: v }} />
                              <span className="text-[8px] text-neutral-500 uppercase">{k}</span>
                            </div>
                          ))}
                        </div>
                        {reskinPreview.notes && (
                          <p className="text-[10px] text-neutral-400 italic">“{reskinPreview.notes}”</p>
                        )}
                      </div>
                    )}

                    {localSettings.reskin && (
                      <div className="bg-neutral-900 border border-neutral-800 p-3 rounded-lg">
                        <span className="block text-[10px] font-bold text-neutral-400 uppercase tracking-wider">Applied reskin</span>
                        <p className="text-xs text-neutral-300 leading-relaxed mt-1">{describeReskinPlan(localSettings.reskin)}</p>
                      </div>
                    )}
                  </div>
                </motion.div>
              )}

              {/* TAB: EFFECTS & SOUND */}
              {activeTab === 'effects' && (
                <motion.div
                  key="tab-effects"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  className="space-y-4"
                >
                  <div className="bg-neutral-950 border border-neutral-800 p-4 rounded-xl space-y-4">
                    <h4 className="text-xs font-bold text-white uppercase tracking-wider">Atmospherics & Soundtrack</h4>

                    {/* PYRO LAUNCHERS */}
                    <div className="flex items-center justify-between p-3 bg-neutral-900 rounded-lg border border-neutral-800">
                      <div>
                        <span className="block text-xs font-bold text-white uppercase">Pyro Launchers</span>
                        <span className="block text-[9px] text-neutral-400 mt-0.5">Arm stage pyro spark cannons for entrances</span>
                      </div>
                      <label className="relative inline-flex items-center cursor-pointer">
                        <input
                          type="checkbox"
                          checked={localSettings.pyroLaunchers}
                          onChange={(e) => updateSetting('pyroLaunchers', e.target.checked)}
                          className="sr-only peer"
                        />
                        <div className="w-9 h-5 bg-neutral-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-neutral-400 after:border-neutral-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-indigo-600 peer-checked:after:bg-white" />
                      </label>
                    </div>

                    {/* SOUNDTRACK */}
                    <div className="space-y-2 border-t border-neutral-900 pt-3">
                      <label className="block text-xs font-bold text-neutral-400 uppercase tracking-wider flex items-center gap-1">
                        <Volume2 className="w-3.5 h-3.5" /> Venue Ambient Audio
                      </label>
                      <div className="grid grid-cols-1 gap-2">
                        {[
                          { id: 'bannon_theme_v2', label: 'Bannon Theme V2 (Industrial)', desc: 'Heavy sync basslines and synth pulses' },
                          { id: 'kings_road_anthem', label: 'King\'s Road Anthem (Rock)', desc: 'High momentum live rock guitar' },
                          { id: 'synth_noise', label: 'Dark Synthwave Loop', desc: 'Dystopian atmospheric retro pads' }
                        ].map(track => (
                          <button
                            key={track.id}
                            onClick={() => updateSetting('soundtrack', track.id)}
                            className={`w-full p-3 rounded-lg border text-left transition-all ${
                              localSettings.soundtrack === track.id
                                ? 'bg-indigo-600/10 border-indigo-500'
                                : 'bg-neutral-900 border-neutral-800 hover:border-neutral-700'
                            }`}
                          >
                            <span className="block text-xs font-bold text-white uppercase">{track.label}</span>
                            <span className="block text-[10px] text-neutral-400 mt-1">{track.desc}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}

            </AnimatePresence>
          </div>
        </div>
      </K2Shell>
    </div>
  );
}
