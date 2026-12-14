import { FederationManager } from '../lib/federationManager';
import { useState, useRef, useEffect, useCallback } from 'react';
// Frontend lane: HUD2K is wired to the engine's HUD bridge (BANNON_HUD
// messages from the BANNON_FRONTEND brick), and the select screen runs on
// the real roster — roster.json (59 fighters) enriched with the imported
// model catalogue (model_sources) and the per-game moveset index.
import { HUD2K, type HudState } from '../components/wwe2k/HUD2K';
import { K2MainMenu } from '../components/wwe2k/K2MainMenu';
import { K2Options, type K26SettingsValues } from '../components/wwe2k/K2Options';
import { K26_SETTINGS_SCHEMA, type K26MenuTile } from '../data/wwe2k26_ui';
import rosterData from '../data/roster.json';
import {
  MODEL_SOURCES,
  characterByKey,
  gameLabel,
  riggedModels,
  staticModels,
  type RosterCharacter,
} from '../data/model_sources';
import { movesetSourcesFor, defaultMovesetSource } from '../data/moveset_sources_index';
import { 
  Play, Maximize, RotateCcw, ExternalLink, Activity, Shield, Crosshair, 
  AlertTriangle, Zap, Download, Upload, Image, Cpu, Check, AlertCircle, 
  Compass, Flame, Radio, ArrowUp, ArrowDown, ArrowLeft, ArrowRight, Layers, HelpCircle,
  Camera
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { StrengthMiniGame } from '../types';

type ReversalType = 'Tap' | 'Breaker' | 'Block' | 'Dodge' | 'MidMove';

const PRESETS = [
  { id: 'bannon_fed', name: 'Bannon Championship', url: 'https://images.unsplash.com/photo-1579783900882-c0d3dad7b119?auto=format&fit=crop&q=80&w=300' },
  { id: 'neon_apex', name: 'Neon Apex Cyberpunk', url: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&q=80&w=300' },
  { id: 'grim_skull', name: 'Grim Fire Skull', url: 'https://images.unsplash.com/photo-1508739773434-c26b3d09e071?auto=format&fit=crop&q=80&w=300' },
  { id: 'iron_fist', name: 'Brawlers Syndicate', url: 'https://images.unsplash.com/photo-1517604931442-7e0c8ed2963c?auto=format&fit=crop&q=80&w=300' }
];

// Real arenas only. These are Bannon's three ring themes (Fire / Cold / Void),
// the same themes the Unreal arena runs (unreal/Source/BannonCore/Public/
// BannonArena.h) — real-asset arenas, not the old procedural ring. The
// procedural ring lives in archive/procedural-legacy/ now (reference only)
// and is deliberately NOT in this list: nothing procedural appears in a
// default selection list anymore. Colors are the exact ones from the UE
// header (FBannonRingColors).
export type RealArenaThemeId = 'fire' | 'cold' | 'void';

export const REAL_ARENA_THEMES: { id: RealArenaThemeId; name: string; accent: string; desc: string }[] = [
  { id: 'fire', name: 'Fire', accent: '#ff4500', desc: 'Bannon home arena — orange-red, BANNON center mat logo' },
  { id: 'cold', name: 'Cold', accent: '#00bbff', desc: 'Cold blue variant of the same ring' },
  { id: 'void', name: 'Void', accent: '#9966ff', desc: 'Deep purple big-event variant' },
];

export const DEFAULT_ARENA_THEME: RealArenaThemeId = 'fire';

// The arena payload synced to the engine when no custom arena has been
// saved — the real Fire arena, so the game opens on a real arena instead
// of whatever the engine's own fallback would build.
// The upgraded ring + ropes are the default in every theme: the real ring
// GLB (ringModel 'glb') with Rapier rope physics on. The engine's
// BANNON_FRONTEND brick live-applies both from the SYNC_ARENA payload.
export const REAL_ARENA_DEFAULTS: Record<RealArenaThemeId, Record<string, unknown>> = {
  fire: { arenaName: 'Bannon Home Arena', templateId: 'fire', matTexture: 'canvas_dark', matColor: '#2c2420', barricadeStyle: 'steel_barrier', rampLength: 'extended_runway', titantronScale: 1.25, sideTronCount: 4, lightingRig: 'neon_grid', lightingColor: '#ff4500', lightingIntensity: 80, pyroLaunchers: true, ropeColor: '#ff4500', ringPostColors: ['#ff4500', '#ff4500', '#ff4500', '#ff4500'], soundtrack: 'bannon_theme_v2', ringModel: 'glb', ropePhysics: true },
  cold: { arenaName: 'Cold', templateId: 'cold', matTexture: 'classic_blue', matColor: '#1e2830', barricadeStyle: 'steel_barrier', rampLength: 'standard', titantronScale: 1.1, sideTronCount: 4, lightingRig: 'concert_spotlights', lightingColor: '#00bbff', lightingIntensity: 75, pyroLaunchers: false, ropeColor: '#00bbff', ringPostColors: ['#00bbff', '#00bbff', '#00bbff', '#00bbff'], soundtrack: 'synth_noise', ringModel: 'glb', ropePhysics: true },
  void: { arenaName: 'Void', templateId: 'void', matTexture: 'canvas_dark', matColor: '#0c0a18', barricadeStyle: 'steel_barrier', rampLength: 'extended_runway', titantronScale: 1.5, sideTronCount: 6, lightingRig: 'concert_spotlights', lightingColor: '#9966ff', lightingIntensity: 90, pyroLaunchers: true, ropeColor: '#9966ff', ringPostColors: ['#9966ff', '#9966ff', '#9966ff', '#9966ff'], soundtrack: 'bannon_theme_v2', ringModel: 'glb', ropePhysics: true },
};

/** One roster.json entry — the fields the select screen reads. */
interface RosterEntry {
  id: string;
  name: string;
  bio?: string;
  role?: string;
  payback?: string;
}

/** A bridge fighter state: the HudState HUD2K renders, plus the engine's
 *  name/key (the bridge sends them; HUD2K ignores the extras). */
type LiveFighterState = HudState & { name?: string; key?: string };

/** The full spawnable roster (59 fighters), roster.json order. */
const FULL_ROSTER: RosterEntry[] = rosterData as unknown as RosterEntry[];

/**
 * Roster entries with NO engine moveset (verified by
 * tools/harness/frontend_verify.cjs, which fails if the engine ever adds
 * one — so this list cannot go stale silently). They have no model data
 * and no MOVESET_DB entry, so the engine cannot spawn them; the select
 * screen shows them honestly as "not in the engine yet" and Start Match
 * refuses them. Everything else in roster.json is spawnable — including
 * the 9 canon members the frontend lane backfilled into MOVESET_DB.
 */
const UNSPAWNABLE_IDS = new Set([
  'cierra', 'marquis', 'nexus_prime', 'mdickie_legend',
  'training_dummy', 'vince_m', 'brisk_cj', 'blue_p6',
]);
function isSpawnable(id: string): boolean {
  return !UNSPAWNABLE_IDS.has(id);
}

/** A stable gradient per wrestler, from a hash of the id — no fake imagery. */
function tileGradient(id: string): string {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0;
  const a = h % 360;
  const b = (a + 60) % 360;
  return `linear-gradient(135deg, hsl(${a} 60% 32%), hsl(${b} 65% 18%))`;
}

/** Model catalogue entry for a roster id (uppercase engine key), if any. */
function modelEntryFor(id: string): RosterCharacter | undefined {
  return characterByKey(id.toUpperCase());
}

/** One selectable MODEL option: the stored pick value + its display label. */
interface ModelOption { pick: string; label: string; }
interface MovesetOption { pick: string; label: string; }

/**
 * MODEL options for a wrestler, mirroring the engine brick's modelsFor()
 * exactly: Default first, then the other rigged source-game models, then
 * the legacy default (labeled), then Retro (Procedural) last. Statics are
 * never options — the card lists them greyed out instead.
 */
function modelOptionsFor(id: string): ModelOption[] {
  const c = modelEntryFor(id);
  const out: ModelOption[] = [];
  if (!c) {
    out.push({ pick: 'DEFAULT', label: 'Default' });
  } else if (!c.default_model) {
    // Theory: no rigged model exists yet — the default body is the shared
    // archetype base. Say so, don't hide it.
    out.push({ pick: 'DEFAULT', label: 'Default (base body — no rigged model yet)' });
  } else {
    const dm = c.model_sources.find((m) => m.glb === c.default_model);
    out.push({
      pick: 'DEFAULT',
      label: dm ? `Default · ${gameLabel(dm.game)} · ${dm.attire}` : 'Default',
    });
  }
  if (c) {
    for (const m of riggedModels(c)) {
      if (m.glb === c.default_model) continue;
      out.push({ pick: m.glb, label: `${gameLabel(m.game)} · ${m.attire}` });
    }
    if (c.legacy_default?.glb) {
      const ll = c.legacy_default.label.includes('Legacy')
        ? c.legacy_default.label
        : `${c.legacy_default.label} (Legacy)`;
      out.push({ pick: c.legacy_default.glb, label: ll });
    }
  }
  out.push({ pick: 'PROCEDURAL', label: 'Retro (Procedural)' });
  return out;
}

/**
 * MOVESET options for a wrestler, mirroring the engine brick's
 * movesetsFor(): Default first (labeled with its source when known), then
 * the other per-game sources, then Classic (procedural) last — but only
 * for wrestlers WITH registry sources. A wrestler without one plays the
 * roster default + procedural moves, so Classic would be a duplicate.
 */
function movesetOptionsFor(id: string): MovesetOption[] {
  const srcs = movesetSourcesFor(id);
  const def = defaultMovesetSource(id);
  const out: MovesetOption[] = [
    { pick: 'DEFAULT', label: def ? `Default · ${gameLabel(def)}` : 'Default' },
  ];
  for (const s of srcs) {
    if (s.id === def) continue;
    out.push({ pick: s.id, label: `${gameLabel(s.id)} · ${s.moves} moves` });
  }
  if (srcs.length > 0) out.push({ pick: 'CLASSIC', label: 'Classic (procedural)' });
  return out;
}

/** One prev/next picker row (MODEL or MOVESET) on a select card. */
function PickerRow(props: {
  label: string;
  options: { pick: string; label: string }[];
  current: string;
  onPick: (pick: string) => void;
  accentClass: string;
}) {
  const { label, options, current, onPick, accentClass } = props;
  const idx = Math.max(0, options.findIndex((o) => o.pick === current));
  const cur = options[idx] ?? options[0];
  const step = (d: number) => onPick(options[(idx + d + options.length) % options.length].pick);
  return (
    <div className="flex flex-col items-center gap-1 bg-black/60 backdrop-blur px-2 py-2 rounded-xl border border-neutral-800 w-full">
      <span className="text-[10px] font-bold text-neutral-400 uppercase tracking-widest">{label}</span>
      <div className="flex items-center gap-2 w-full">
        <button type="button" onClick={() => step(-1)} className={`p-1 hover:bg-neutral-800 rounded transition-colors shrink-0 ${accentClass}`} aria-label={`Previous ${label}`}>
          <ArrowLeft className="w-4 h-4" />
        </button>
        <span className="text-white font-bold text-xs text-center flex-1 leading-tight" title={cur.label}>
          {cur.label}
        </span>
        <button type="button" onClick={() => step(1)} className={`p-1 hover:bg-neutral-800 rounded transition-colors shrink-0 ${accentClass}`} aria-label={`Next ${label}`}>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}

/** One side of the fighter select: gradient tile, canon identity, MODEL +
 *  MOVESET pickers, and the roster strip. No fake imagery — the tile is an
 *  initial-letter gradient; the real model shows in the engine. */
function SelectCard(props: {
  side: 'p1' | 'p2';
  title: string;
  entry: RosterEntry;
  selectedIdx: number;
  onSelect: (idx: number) => void;
  modelPick: string;
  movesetPick: string;
  onModelPick: (pick: string) => void;
  onMovesetPick: (pick: string) => void;
}) {
  const { side, title, entry, selectedIdx, onSelect, modelPick, movesetPick, onModelPick, onMovesetPick } = props;
  const c = modelEntryFor(entry.id);
  const displayName = c?.canon_name ?? entry.name;
  const bio = (c?.bio ?? entry.bio ?? '').trim();
  const bioShort = bio.length > 140 ? `${bio.slice(0, 137).trimEnd()}…` : bio;
  const accent = side === 'p1' ? 'text-indigo-400' : 'text-red-400';
  const border = side === 'p1' ? 'border-indigo-500/50 shadow-[0_0_30px_rgba(79,70,229,0.15)]' : 'border-red-500/50 shadow-[0_0_30px_rgba(239,68,68,0.15)]';
  const selBorder = side === 'p1' ? 'border-indigo-500' : 'border-red-500';
  const statics = c ? staticModels(c) : [];
  const modelOpts = modelOptionsFor(entry.id);
  const movesetOpts = movesetOptionsFor(entry.id);
  const spawnable = isSpawnable(entry.id);
  return (
    <div className="flex-1 max-w-md flex flex-col items-center min-h-0">
      <h3 className={`${accent} font-black tracking-widest uppercase mb-4 text-xl`}>{title}</h3>
      <div className={`w-full flex-1 bg-neutral-900 border-2 ${border} rounded-2xl relative overflow-hidden flex flex-col justify-end min-h-0`}>
        <div className="absolute inset-0" style={{ background: tileGradient(entry.id) }} />
        <div className="absolute inset-0 flex items-center justify-center">
          <span className="text-[10rem] leading-none font-black text-white/10 select-none uppercase">
            {displayName.charAt(0)}
          </span>
        </div>
        <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-transparent" />
        <div className="relative z-10 p-4 w-full flex flex-col gap-2 overflow-y-auto">
          <div className="text-center">
            <h4 className="text-3xl font-black text-white uppercase tracking-tighter italic drop-shadow-md leading-none">
              {displayName}
            </h4>
            <div className="flex items-center justify-center gap-2 mt-2 flex-wrap">
              {!spawnable && (
                <span className="px-2 py-0.5 rounded bg-neutral-800 text-neutral-400 text-[9px] font-bold uppercase tracking-wider border border-neutral-600" title="No engine moveset yet — this fighter cannot be spawned.">
                  Not in the engine yet
                </span>
              )}
              {c?.status === 'candidate' && (
                <span className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 text-[9px] font-bold uppercase tracking-wider border border-amber-500/40">
                  Proposal — not canon
                </span>
              )}
              {c?.faction && (
                <span className="px-2 py-0.5 rounded bg-neutral-800 text-neutral-300 text-[9px] font-bold uppercase tracking-wider border border-neutral-700">
                  {c.faction}
                </span>
              )}
              {c?.numerology && (
                <span className="px-2 py-0.5 rounded bg-neutral-800 text-neutral-300 text-[9px] font-bold tracking-wider border border-neutral-700" title="Numerology: life path · expression · soul urge">
                  LP {c.numerology.life_path} · EX {c.numerology.expression} · SU {c.numerology.soul_urge}
                </span>
              )}
            </div>
            {bioShort && (
              <p className="text-[11px] text-neutral-300 leading-snug mt-2">{bioShort}</p>
            )}
          </div>
          <PickerRow label="Model" options={modelOpts} current={modelPick} onPick={onModelPick} accentClass={accent} />
          <PickerRow label="Moveset" options={movesetOpts} current={movesetPick} onPick={onMovesetPick} accentClass={accent} />
          {statics.length > 0 && (
            <p className="text-[10px] text-neutral-500 leading-snug text-center">
              Static (display only — no rig, never in-ring):{' '}
              {statics.map((m) => `${m.attire} (${gameLabel(m.game)})`).join(', ')}
            </p>
          )}
        </div>
      </div>
      <div className="flex gap-2 mt-4 overflow-x-auto max-w-full pb-2 scrollbar-hide">
        {FULL_ROSTER.map((char, idx) => {
          const mc = modelEntryFor(char.id);
          const label = mc?.canon_name ?? char.name;
          const ok = isSpawnable(char.id);
          return (
            <button
              key={char.id}
              type="button"
              title={ok ? label : `${label} — not in the engine yet`}
              onClick={() => onSelect(idx)}
              className={`w-12 h-12 shrink-0 rounded border-2 overflow-hidden flex items-center justify-center ${selectedIdx === idx ? selBorder : 'border-neutral-800 opacity-50 hover:opacity-100 transition-opacity'} ${ok ? '' : 'opacity-30 saturate-0'}`}
              style={{ background: tileGradient(char.id) }}
            >
              <span className="text-white font-black text-lg uppercase">{label.charAt(0)}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export default function GameClient() {
  // The LIVE engine (v150). The bare Pages URL serves the stale v116
  // index.html — never point the frame at it.
  const [iframeUrl, setIframeUrl] = useState('https://mhvnsnt.github.io/Bannon/BANNON_v150.html');
  const [key, setKey] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [gameScreen, setGameScreen] = useState<'main_menu' | 'character_select' | 'play' | 'options'>('main_menu');
  // Defaults are real: P1 Bannon, P2 Cain Elias (first canon-cast
  // character), and the arena defaults to the real Fire arena. No
  // procedural option appears in any default list here — the procedural
  // ring and the procedural ("tube") body are selectable options, never
  // defaults.
  const [selectedCharacter1, setSelectedCharacter1] = useState(
    Math.max(0, FULL_ROSTER.findIndex((e) => e.id === 'bannon')),
  );
  const [selectedCharacter2, setSelectedCharacter2] = useState(
    Math.max(0, FULL_ROSTER.findIndex((e) => e.id === 'cain_elias')),
  );
  const [selectedArenaTheme, setSelectedArenaTheme] = useState<RealArenaThemeId>(DEFAULT_ARENA_THEME);
  // Per-wrestler MODEL + MOVESET picks (Mars's roster rule: the two are
  // picked separately, mix and match freely). Keyed by roster id; a
  // missing entry means DEFAULT. Persisted to this origin's localStorage
  // under the engine's own key names (the UI's memory) AND posted to the
  // iframe, where the BANNON_FRONTEND brick applies them to the engine's
  // storage — the two origins' localStorage are separate, so the post is
  // what actually reaches the game.
  const [modelPicks, setModelPicks] = useState<Record<string, string>>(() => {
    try {
      const out: Record<string, string> = {};
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.startsWith('bannon_model_pick_')) {
          out[k.slice('bannon_model_pick_'.length).toLowerCase()] = localStorage.getItem(k) ?? 'DEFAULT';
        }
      }
      return out;
    } catch { return {}; }
  });
  const [movesetPicks, setMovesetPicks] = useState<Record<string, string>>(() => {
    try {
      const out: Record<string, string> = {};
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.startsWith('bannon_moveset_source_')) {
          out[k.slice('bannon_moveset_source_'.length).toLowerCase()] = localStorage.getItem(k) ?? 'DEFAULT';
        }
      }
      return out;
    } catch { return {}; }
  });
  const fedManager = useRef(new FederationManager());
  const [matchCard, setMatchCard] = useState<any[]>([]);

  useEffect(() => {
    setMatchCard(fedManager.current.generateMatchCard('genesis'));
  }, []);
  
  // Gameplay Loop State
  const [isInputCaptured, setIsInputCaptured] = useState(false);
  const [stamina, setStamina] = useState(100);
  const [momentum, setMomentum] = useState(0);
  const [health, setHealth] = useState(100);
  const [lastReversal, setLastReversal] = useState<{type: ReversalType, time: number} | null>(null);

  // HUD2K live state (frontend lane). hudP1/hudP2 come from the engine's
  // BANNON_HUD bridge messages; hudLive flips false if no message arrives
  // for 3s (the bridge heartbeats at 1s when idle), and the HUD falls back
  // to the local sim. Old engines (pre-frontend-brick) never post, so the
  // sim is also the graceful degradation until the merge lands on Pages.
  const [hudP1, setHudP1] = useState<LiveFighterState | null>(null);
  const [hudP2, setHudP2] = useState<LiveFighterState | null>(null);
  const [hudLive, setHudLive] = useState(false);
  const lastHudAt = useRef(0);
  // A match queued from the select screen, flushed when the iframe loads.
  const pendingStart = useRef<{ p1: string; p2: string } | null>(null);
  // A mode queued from the 2K26 tile menu (God Within, Career, ...),
  // flushed the same way — the engine brick clicks the mode's real door.
  const pendingMode = useRef<string | null>(null);

  // 2K26 settings (this lane). Values live here (this origin's localStorage)
  // and engine-side changes post to the iframe as BANNON_SET_SETTINGS; the
  // engine brick (BANNON_2K26_UI) applies + persists them on its side.
  // hudVisible is React-side only — it gates the HUD2K render below.
  const [k26Settings, setK26Settings] = useState<K26SettingsValues>(() => {
    const defaults: K26SettingsValues = {};
    for (const s of K26_SETTINGS_SCHEMA) defaults[s.id] = s.default;
    try {
      const saved = JSON.parse(localStorage.getItem('bannon_2k26_settings') || 'null');
      if (saved) for (const k of Object.keys(saved)) if (k in defaults) defaults[k] = saved[k];
    } catch { /* private mode */ }
    return defaults;
  });
  const setK26Setting = (id: string, value: string | boolean | number) => {
    setK26Settings((prev) => {
      const next = { ...prev, [id]: value };
      try { localStorage.setItem('bannon_2k26_settings', JSON.stringify(next)); } catch { /* private mode */ }
      return next;
    });
    if (id !== 'hudVisible') postToEngine({ type: 'BANNON_SET_SETTINGS', settings: { [id]: value } });
  };
  const postAllK26Settings = () => {
    const engineSide: Record<string, string | boolean | number> = {};
    for (const [k, v] of Object.entries(k26Settings)) if (k !== 'hudVisible') engineSide[k] = v;
    postToEngine({ type: 'BANNON_SET_SETTINGS', settings: engineSide });
  };

  /** A tile on the 2K26 main menu: screens switch in place, routes load the
   *  app route (no react-router here — plain navigation), engine modes go
   *  to the play screen and the iframe opens the mode's real door. */
  const onMainMenuTile = (tile: K26MenuTile) => {
    const t = tile.bannonTarget;
    if (!t) return;
    if (t.kind === 'screen') { setGameScreen(t.screen); return; }
    if (t.kind === 'route') { window.location.assign(t.route); return; }
    pendingMode.current = t.mode;
    setGameScreen('play');
  };
  
  // Engine Synchronization States
  const [syncStatus, setSyncStatus] = useState<string>('');
  const [customDecal, setCustomDecal] = useState<string>('');
  const [selectedDecalId, setSelectedDecalId] = useState<string>('bannon_fed');
  const [activeDecalUrl, setActiveDecalUrl] = useState<string>(PRESETS[0].url);

  // Bridge Connection Monitor
  const [bridgeStatus, setBridgeStatus] = useState<'connected' | 'disconnected'>('disconnected');
  const wsRef = useRef<WebSocket | null>(null);

  useEffect(() => {
    // Connect to LiveLink WebSocket
    const protocol = window.location.protocol === 'https:' ? 'wss' : 'ws';
    const ws = new WebSocket(`${protocol}://${window.location.host}/livelink`);
    wsRef.current = ws;

    ws.onopen = () => setBridgeStatus('connected');
    ws.onclose = () => setBridgeStatus('disconnected');
    ws.onerror = () => setBridgeStatus('disconnected');

    return () => ws.close();
  }, []);

  // HUD bridge: live match state from the engine iframe (BANNON_HUD).
  // Only messages from OUR iframe are accepted.
  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      if (!iframeRef.current || e.source !== iframeRef.current.contentWindow) return;
      const d = e.data as { type?: string; state?: { p1?: LiveFighterState; p2?: LiveFighterState } };
      if (!d || d.type !== 'BANNON_HUD' || !d.state) return;
      lastHudAt.current = Date.now();
      setHudLive(true);
      if (d.state.p1) setHudP1(d.state.p1);
      if (d.state.p2) setHudP2(d.state.p2);
    };
    window.addEventListener('message', onMessage);
    const stale = window.setInterval(() => {
      setHudLive((prev) => (prev && Date.now() - lastHudAt.current > 3000 ? false : prev));
    }, 1000);
    return () => {
      window.removeEventListener('message', onMessage);
      window.clearInterval(stale);
    };
  }, []);

  // Pre-existing fix (frontend lane): the MediaPipe section read
  // isMediaPipeActive/setIsMediaPipeActive but no state declared them —
  // a ReferenceError at runtime. Declared here, default off.
  const [isMediaPipeActive, setIsMediaPipeActive] = useState(false);
  const [isCalibrating, setIsCalibrating] = useState(false);
  const [selectedCalibrateJoint, setSelectedCalibrateJoint] = useState<'head' | 'shoulder_l' | 'shoulder_r' | 'spine' | 'hip'>('head');
  const [calibrationOffsets, setCalibrationOffsets] = useState<Record<string, { x: number; y: number }>>({
    head: { x: 0, y: 0 },
    shoulder_l: { x: 0, y: 0 },
    shoulder_r: { x: 0, y: 0 },
    spine: { x: 0, y: 0 },
    hip: { x: 0, y: 0 }
  });
  const [boneScales, setBoneScales] = useState({
    head: 1.0,
    spine: 1.0,
    shoulder_l: 1.0,
    shoulder_r: 1.0,
    arm_l: 1.0,
    arm_r: 1.0,
    hip: 1.0,
    leg_l: 1.0,
    leg_r: 1.0
  });
  const videoRef = useRef<HTMLVideoElement | null>(null);

  // LiveLink Pipeline Logs
  const [liveLinkLogs, setLiveLinkLogs] = useState<Array<{time: string, msg: string, status: 'success' | 'warn' | 'info'}>>([
    { time: new Date().toLocaleTimeString(), msg: 'LiveLink server pipeline online on port 3000', status: 'info' }
  ]);

  // Test of Strength & Grapple Hub Simulation
  const [isLockUpActive, setIsLockUpActive] = useState(false);
  const [lockUpStyle, setLockUpStyle] = useState<'aki' | 'w2k26'>('w2k26');
  const [lockUpOutcome, setLockUpOutcome] = useState<string | null>(null);
  
  // AKI Minigame States
  const [akiSliderPos, setAkiSliderPos] = useState(50);
  const [akiSweetSpot, setAkiSweetSpot] = useState(45);
  const [akiDirection, setAkiDirection] = useState<'up' | 'down'>('up');
  const [akiDominance, setAkiDominance] = useState(0); // -100 to 100

  // WWE 2K26 Intentional Grapple Hub States
  const [w2kHold, setW2kHold] = useState<'none' | 'wrist_lock' | 'facelock' | 'hammerlock' | 'headlock'>('none');
  const [isDriving, setIsDriving] = useState(false);
  const [driveDistance, setDriveDistance] = useState(0); // 0 to 10 meters
  const [driveEnvironment, setDriveEnvironment] = useState<'neutral' | 'ropes' | 'turnbuckle' | 'steel_barricade'>('neutral');

  const containerRef = useRef<HTMLDivElement>(null);
  const gameLoopRef = useRef<number>(0);
  const lastTimeRef = useRef<number>(performance.now());
  const iframeRef = useRef<HTMLIFrameElement>(null);

  // Core Gameplay Loop for Stamina/Breathing Regeneration
  const updateGameLoop = useCallback((time: number) => {
    const deltaTime = (time - lastTimeRef.current) / 1000;
    lastTimeRef.current = time;

    if (isInputCaptured) {
      setStamina(prev => {
        // Regenerate stamina slowly, cap at 100
        const regenRate = 8; // stamina per second
        let decay = 0;
        
        // Additional continuous drain for active grappling
        if (isLockUpActive && w2kHold !== 'none') {
          decay = 12; // active hold wrestling drain
        }
        if (isDriving) {
          decay = 20; // driving/relocating opponent drain
        }

        const netChange = (regenRate - decay) * deltaTime;
        return Math.max(0, Math.min(100, prev + netChange));
      });
    }

    gameLoopRef.current = requestAnimationFrame(updateGameLoop);
  }, [isInputCaptured, isLockUpActive, w2kHold, isDriving]);

  useEffect(() => {
    gameLoopRef.current = requestAnimationFrame(updateGameLoop);
    return () => {
      if (gameLoopRef.current) cancelAnimationFrame(gameLoopRef.current);
    };
  }, [updateGameLoop]);

  // AKI Bouncing Slider Loop
  useEffect(() => {
    if (!isLockUpActive || lockUpStyle !== 'aki') return;
    
    let frameId: number;
    const tick = () => {
      setAkiSliderPos(pos => {
        let next = pos + (akiDirection === 'up' ? 2.2 : -2.2);
        if (next >= 100) {
          setAkiDirection('down');
          next = 100;
        } else if (next <= 0) {
          setAkiDirection('up');
          next = 0;
        }
        return next;
      });
      frameId = requestAnimationFrame(tick);
    };
    
    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [isLockUpActive, lockUpStyle, akiDirection]);

  // Handle continuous drive relocation tick
  useEffect(() => {
    if (!isDriving) return;
    const interval = setInterval(() => {
      setDriveDistance(d => {
        const next = Math.min(10, d + 0.5);
        if (next >= 10) {
          setIsDriving(false);
          const envs: Array<'ropes' | 'turnbuckle' | 'steel_barricade'> = ['ropes', 'turnbuckle', 'steel_barricade'];
          const chosenEnv = envs[Math.floor(Math.random() * envs.length)];
          setDriveEnvironment(chosenEnv);
          addLog(`Opponent driven directly into environmental collider: ${chosenEnv.replace('_', ' ').toUpperCase()}`, 'warn');
          setMomentum(prev => Math.min(100, prev + 25));
        }
        return next;
      });
    }, 100);
    return () => clearInterval(interval);
  }, [isDriving]);

  // Handle AKI Push Timing Input
  const handleAkiInput = () => {
    const distance = Math.abs(akiSliderPos - akiSweetSpot);
    let delta = 0;
    if (distance <= 12) {
      delta = 25;
      addLog('TEST OF STRENGTH: Perfect Push Timing! Gaining ground', 'success');
      setMomentum(prev => Math.min(100, prev + 15));
    } else if (distance <= 25) {
      delta = 10;
      addLog('TEST OF STRENGTH: Decent Timing', 'info');
    } else {
      delta = -20;
      addLog('TEST OF STRENGTH: Slow reaction! Opponent pushes back', 'warn');
      setStamina(prev => Math.max(0, prev - 10));
    }

    setAkiDominance(prev => {
      const next = Math.max(-100, Math.min(100, prev + delta));
      if (next >= 100) {
        setLockUpOutcome('WIN_PLAYER');
        setIsLockUpActive(false);
        addLog('TEST OF STRENGTH CONCLUDED: Operator dominated lock-up!', 'success');
        setMomentum(100);
      } else if (next <= -100) {
        setLockUpOutcome('WIN_OPPONENT');
        setIsLockUpActive(false);
        addLog('TEST OF STRENGTH CONCLUDED: Opponent overpowered lock-up', 'warn');
        setHealth(prev => Math.max(0, prev - 15));
      }
      return next;
    });

    setAkiSweetSpot(Math.floor(Math.random() * 60) + 20);
  };

  // Helper to append server-side LiveLink and HUD activity logs
  const addLog = (msg: string, status: 'success' | 'warn' | 'info' = 'info') => {
    setLiveLinkLogs(prev => [
      { time: new Date().toLocaleTimeString(), msg, status },
      ...prev.slice(0, 30)
    ]);
  };

  // REST LiveLink backend gateway synchronization
  const pushLiveLinkUpdate = async (type: string, payload: any) => {
    try {
      const res = await fetch('/api/livelink/update', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type, payload })
      });
      const data = await res.json();
      addLog(`LiveLink update broadcasted on port 3000: ${type}`, 'success');
      console.log('LiveLink broadcast result:', data);
    } catch (err) {
      addLog(`LiveLink socket sync warning: local game client not running`, 'warn');
      console.warn('LiveLink REST API warning (this is expected if local game instance is idle):', err);
    }
  };

  // Simulate active MediaPipe Landmark extraction & outbound WebSocket LiveLink pipe
  useEffect(() => {
    if (!isMediaPipeActive) {
      if (videoRef.current && videoRef.current.srcObject) {
        const stream = videoRef.current.srcObject as MediaStream;
        stream.getTracks().forEach(track => track.stop());
        videoRef.current.srcObject = null;
      }
      return;
    }

    // Attempt video device stream
    navigator.mediaDevices.getUserMedia({ video: { width: 320, height: 240 } })
      .then(stream => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(e => console.log("Video play interrupted:", e));
        }
        addLog("MediaPipe Camera Ingress active. Reading stream buffer...", "success");
      })
      .catch(err => {
        console.warn("Camera device access restricted or unavailable. Starting virtual landmark simulation...", err);
        addLog("Camera device not accessible in this context. Initializing high-fidelity virtual MediaPipe tracker.", "warn");
      });

    // Start streaming skeletal vector updates over the LiveLink websocket pipe
    const interval = setInterval(() => {
      const timestamp = Date.now();
      const fluctuation = Math.sin(timestamp / 500) * 0.08;
      const pulse = Math.cos(timestamp / 300) * 0.04;
      
      const newScales = {
        head: parseFloat((1.0 + pulse).toFixed(3)),
        spine: parseFloat((1.0 + fluctuation * 0.5).toFixed(3)),
        shoulder_l: parseFloat((1.0 + fluctuation).toFixed(3)),
        shoulder_r: parseFloat((1.0 - fluctuation).toFixed(3)),
        arm_l: parseFloat((0.95 + pulse).toFixed(3)),
        arm_r: parseFloat((0.95 - pulse).toFixed(3)),
        hip: parseFloat((1.05 + fluctuation * 0.3).toFixed(3)),
        leg_l: parseFloat((1.0 + fluctuation * 0.8).toFixed(3)),
        leg_r: parseFloat((1.0 - fluctuation * 0.8).toFixed(3))
      };
      
      setBoneScales(newScales);

      // Establish the outbound WebSocket stream /api/livelink pipe
      pushLiveLinkUpdate('SKELETAL_BONE_SCALING', {
        source: 'MediaPipe_Joint_Ingress',
        landmarks: {
          head: {
            x: parseFloat((0.0 + (calibrationOffsets.head?.x || 0) / 100.0).toFixed(3)),
            y: parseFloat((0.8 - (calibrationOffsets.head?.y || 0) / 100.0).toFixed(3)),
            z: 0.1
          },
          left_shoulder: {
            x: parseFloat((-0.5 - fluctuation * 0.1 + (calibrationOffsets.shoulder_l?.x || 0) / 100.0).toFixed(3)),
            y: parseFloat((0.6 - (calibrationOffsets.shoulder_l?.y || 0) / 100.0).toFixed(3)),
            z: 0.2
          },
          right_shoulder: {
            x: parseFloat((0.5 + fluctuation * 0.1 + (calibrationOffsets.shoulder_r?.x || 0) / 100.0).toFixed(3)),
            y: parseFloat((0.6 - (calibrationOffsets.shoulder_r?.y || 0) / 100.0).toFixed(3)),
            z: 0.2
          },
          left_elbow: { x: -0.8, y: 0.4 + pulse, z: 0.1 },
          right_elbow: { x: 0.8, y: 0.4 - pulse, z: 0.1 },
          mid_spine: {
            x: parseFloat((0.0 + (calibrationOffsets.spine?.x || 0) / 100.0).toFixed(3)),
            y: parseFloat((0.5 - (calibrationOffsets.spine?.y || 0) / 100.0).toFixed(3)),
            z: 0.0
          },
          mid_hip: {
            x: parseFloat((0.0 + (calibrationOffsets.hip?.x || 0) / 100.0).toFixed(3)),
            y: parseFloat((0.3 - (calibrationOffsets.hip?.y || 0) / 100.0).toFixed(3)),
            z: 0.0
          }
        },
        calibrationOffsets: calibrationOffsets,
        boneScales: newScales
      });
    }, 1500);

    return () => {
      clearInterval(interval);
      if (videoRef.current && videoRef.current.srcObject) {
        const stream = videoRef.current.srcObject as MediaStream;
        stream.getTracks().forEach(track => track.stop());
        videoRef.current.srcObject = null;
      }
    };
  }, [isMediaPipeActive, calibrationOffsets]);

  // Sync Superstar DNA
  const syncCharacterToEngine = () => {
    const local = localStorage.getItem('customSuperstar');
    if (!local) {
      setSyncStatus('No saved character found!');
      setTimeout(() => setSyncStatus(''), 3000);
      return;
    }
    
    const parsed = JSON.parse(local);
    if (iframeRef.current && iframeRef.current.contentWindow) {
      iframeRef.current.contentWindow.postMessage(
        { type: 'SYNC_SUPERSTAR_DNA', payload: parsed },
        '*'
      );
    }
    pushLiveLinkUpdate('SYNC_SUPERSTAR_DNA', parsed);
    setSyncStatus('DNA Injected!');
    addLog(`Injected Superstar '${parsed.name || 'Superstar'}' DNA payload to engine`, 'success');
    setTimeout(() => setSyncStatus(''), 3000);
  };

  // Sync Arena Construction Layout
  // Forefront switch: when no custom arena has been saved, sync the default
  // REAL arena (the selected Fire/Cold/Void theme) instead of doing nothing —
  // so the game opens on a real arena, never on the old procedural default.
  const syncArenaToEngine = () => {
    const local = localStorage.getItem('customArena');
    const parsed = local ? JSON.parse(local) : { ...REAL_ARENA_DEFAULTS[selectedArenaTheme] };
    // The upgraded ring + ropes are the default even for a saved custom
    // arena — unless the save explicitly chose otherwise (e.g. the
    // classic procedural ring).
    if (parsed.ringModel == null) parsed.ringModel = 'glb';
    if (parsed.ropePhysics == null) parsed.ropePhysics = true;
    if (!local) {
      addLog(`No saved custom arena — syncing the default real arena (${selectedArenaTheme})`, 'info');
    }
    if (iframeRef.current && iframeRef.current.contentWindow) {
      iframeRef.current.contentWindow.postMessage(
        { type: 'SYNC_ARENA', payload: parsed },
        '*'
      );
    }
    pushLiveLinkUpdate('SYNC_ARENA', parsed);
    setSyncStatus('Arena Synced!');
    addLog(`Aligned Unreal viewport arena nodes with layout settings`, 'success');
    setTimeout(() => setSyncStatus(''), 3000);
  };

  // Inject logo decals into Titantron dynamic texture parameter
  const injectTitantronDecal = (decalUrlOrBase64: string) => {
    const payload = {
      decalUrl: decalUrlOrBase64,
      parameterName: 'TitantronTexture',
      timestamp: new Date().toISOString()
    };

    if (iframeRef.current && iframeRef.current.contentWindow) {
      iframeRef.current.contentWindow.postMessage(
        { type: 'INJECT_TITANTRON_DECAL', payload },
        '*'
      );
    }
    pushLiveLinkUpdate('INJECT_TITANTRON_DECAL', payload);
    setSyncStatus('Decal Synced!');
    addLog(`Mapped user custom logo image to modular Stage mesh nodes`, 'success');
    setTimeout(() => setSyncStatus(''), 3000);
  };

  // Handle manual custom logo uploading
  const handleDecalUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        if (event.target?.result) {
          const base64Str = event.target.result as string;
          setCustomDecal(base64Str);
          setSelectedDecalId('uploaded_custom');
          setActiveDecalUrl(base64Str);
          injectTitantronDecal(base64Str);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  // Trigger preset logo selection
  const selectPresetDecal = (id: string, url: string) => {
    setSelectedDecalId(id);
    setActiveDecalUrl(url);
    injectTitantronDecal(url);
  };

  // --- Frontend lane: picks + match start, posted to the engine iframe ---
  const postToEngine = (msg: Record<string, unknown>) => {
    if (iframeRef.current?.contentWindow) {
      iframeRef.current.contentWindow.postMessage(msg, '*');
    }
  };

  /** Persist a MODEL pick (UI memory + engine, via the frontend brick). */
  const setModelPickFor = (id: string, pick: string) => {
    setModelPicks((prev) => ({ ...prev, [id]: pick }));
    try { localStorage.setItem(`bannon_model_pick_${id.toUpperCase()}`, pick); } catch { /* private mode */ }
    postToEngine({ type: 'BANNON_SET_MODEL', key: id.toUpperCase(), pick });
  };

  /** Persist a MOVESET pick (UI memory + engine, via the frontend brick). */
  const setMovesetPickFor = (id: string, pick: string) => {
    setMovesetPicks((prev) => ({ ...prev, [id]: pick }));
    try { localStorage.setItem(`bannon_moveset_source_${id.toUpperCase()}`, pick); } catch { /* private mode */ }
    postToEngine({ type: 'BANNON_SET_MOVESET', key: id.toUpperCase(), src: pick });
  };

  /** Queue the selected match and go to the play screen — the iframe
   *  flushes the picks + arena + start when it loads. Refuses a match
   *  with a fighter the engine cannot spawn (the button is disabled too;
   *  this is the belt-and-braces guard). */
  const startMatch = () => {
    const p1 = FULL_ROSTER[selectedCharacter1];
    const p2 = FULL_ROSTER[selectedCharacter2];
    if (!isSpawnable(p1.id) || !isSpawnable(p2.id)) return;
    pendingStart.current = { p1: p1.id, p2: p2.id };
    setGameScreen('play');
  };
  const bothSpawnable =
    isSpawnable(FULL_ROSTER[selectedCharacter1].id) &&
    isSpawnable(FULL_ROSTER[selectedCharacter2].id);

  /** Iframe booted: re-apply this session's picks + arena, ask for HUD
   *  state, and ring the bell if a match was queued from the select
   *  screen. Post order matters — picks first, start last. */
  const handleIframeLoad = () => {
    const p1 = FULL_ROSTER[selectedCharacter1];
    const p2 = FULL_ROSTER[selectedCharacter2];
    for (const w of [p1, p2]) {
      const mp = modelPicks[w.id];
      if (mp) postToEngine({ type: 'BANNON_SET_MODEL', key: w.id.toUpperCase(), pick: mp });
      const sp = movesetPicks[w.id];
      if (sp) postToEngine({ type: 'BANNON_SET_MOVESET', key: w.id.toUpperCase(), src: sp });
    }
    syncArenaToEngine();
    postAllK26Settings();
    postToEngine({ type: 'BANNON_HUD_REQUEST' });
    const queuedMode = pendingMode.current;
    if (queuedMode) {
      pendingMode.current = null;
      postToEngine({ type: 'BANNON_OPEN_MODE', mode: queuedMode });
      addLog(`Opening mode: ${queuedMode}`, 'success');
    }
    const queued = pendingStart.current;
    if (queued) {
      pendingStart.current = null;
      postToEngine({ type: 'BANNON_START_MATCH', p1: queued.p1, p2: queued.p2, p1Control: 'YOU', p2Control: 'CPU' });
      addLog(`Match started: ${queued.p1} vs ${queued.p2}`, 'success');
    }
  };

  const finishStrengthTest = async (game: StrengthMiniGame, playerInput: number) => {
    try {
      const res = await fetch('/api/bannon/strength', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ game, playerInput })
      });
      const data = await res.json();
      if (data.result) {
        addLog('Test of Strength: SUCCESS!', 'success');
      } else {
        addLog('Test of Strength: FAILED.', 'warn');
      }
    } catch(e) {
      addLog('Test of Strength: Error', 'warn');
    }
  };

  // Reversals & gameplay input logic
  useEffect(() => {
    if (!isInputCaptured) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      // Avoid blocking typing if focusing inputs
      if (document.activeElement?.tagName === 'INPUT') return;
      e.preventDefault();
      
      // Send input over WebSocket
      if (wsRef.current?.readyState === WebSocket.OPEN) {
        wsRef.current.send(JSON.stringify({ type: 'INPUT', code: e.code, state: 'down' }));
      }
      
      const consumeStamina = (amount: number) => {
        setStamina(prev => Math.max(0, prev - amount));
      };

      const now = Date.now();

      // Lock-up input interception if lock-up menu is active
      if (isLockUpActive) {
        if (lockUpStyle === 'w2k26') {
          // Direct hold selector
          if (e.code === 'KeyW' || e.code === 'ArrowUp') {
            setW2kHold('facelock');
            consumeStamina(10);
            addLog('Transitioned Lock-Up into: Front Facelock', 'info');
            return;
          }
          if (e.code === 'KeyS' || e.code === 'ArrowDown') {
            setW2kHold('wrist_lock');
            consumeStamina(8);
            addLog('Transitioned Lock-Up into: Wrist Lock', 'info');
            return;
          }
          if (e.code === 'KeyA' || e.code === 'ArrowLeft') {
            setW2kHold('hammerlock');
            consumeStamina(12);
            addLog('Transitioned Lock-Up into: Hammerlock', 'info');
            return;
          }
          if (e.code === 'KeyD' || e.code === 'ArrowRight') {
            setW2kHold('headlock');
            consumeStamina(9);
            addLog('Transitioned Lock-Up into: Side Headlock', 'info');
            return;
          }
          if (e.code === 'KeyY') {
            // Drive Mechanic
            if (w2kHold === 'none') {
              addLog('Select an active hold first to Drive your opponent', 'warn');
            } else {
              setIsDriving(true);
              setDriveEnvironment('neutral');
              addLog('DRIVE ACTIVE: Driving opponent across ring geometry', 'info');
            }
            return;
          }
        } else {
          // AKI Style input
          if (e.code === 'Space' || e.code === 'KeyY') {
            handleAkiInput();
            return;
          }
        }
      }

      switch (e.code) {
        case 'KeyY': // Tap-reversal
          setLastReversal({ type: 'Tap', time: now });
          consumeStamina(10);
          setMomentum(prev => Math.min(100, prev + 5));
          break;
        case 'KeyX': // Breakers
          setLastReversal({ type: 'Breaker', time: now });
          consumeStamina(15);
          break;
        case 'Space': // Block/Guard
          setLastReversal({ type: 'Block', time: now });
          consumeStamina(5);
          break;
        case 'ShiftLeft': 
        case 'ShiftRight': // Dodge
          setLastReversal({ type: 'Dodge', time: now });
          consumeStamina(20);
          break;
        case 'KeyR': // Mid-move reversal
          setLastReversal({ type: 'MidMove', time: now });
          consumeStamina(25);
          setMomentum(prev => Math.min(100, prev + 15));
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isInputCaptured, isLockUpActive, lockUpStyle, w2kHold, isDriving, akiSliderPos, akiSweetSpot]);

  const triggerLockUpSuccess = (move: string) => {
    setLockUpOutcome(move);
    addLog(`Lock-up won! Executing high-impact ${move}`, 'success');
    setMomentum(prev => Math.min(100, prev + 30));
    setTimeout(() => {
      setLockUpOutcome(null);
      setIsLockUpActive(false);
      setW2kHold('none');
      setDriveDistance(0);
      setDriveEnvironment('neutral');
      setAkiDominance(0);
    }, 2500);
  };

  const reloadGame = () => {
    setKey(prev => prev + 1);
  };

  const openExternal = () => {
    window.open(iframeUrl, '_blank');
  };

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      containerRef.current?.requestFullscreen().catch(err => {
        console.error(`Error attempting to enable fullscreen: ${err.message}`);
      });
    } else {
      document.exitFullscreen();
    }
  };

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, []);

  // Fallback HUD when the engine isn't sending live state (old engine, or
  // the bridge hasn't posted yet): the local sim's health/stamina/
  // momentum. The LIVE/SIM chip says which one is showing.
  const simHud: HudState = {
    finisherMeter: 0,
    signatureReady: momentum >= 50,
    finisherReady: momentum >= 100,
    limbDamage: { head: 0, torso: 0, leftArm: 0, rightArm: 0, leftLeg: 0, rightLeg: 0 },
    vitality: health,
    specialMeter: momentum,
    paybackName: '',
    paybackReady: false,
    stamina,
    cooldownSeconds: 0,
    danger: false,
    managers: [],
  };
  const hudToShow: HudState = hudLive && hudP1 ? hudP1 : simHud;

  if (gameScreen === 'main_menu') {
    // 2K26 tile menu (this lane): HOME / CREATE / EXTRAS / ONLINE groups
    // from 2K26's real MainMenu TileAssets, each tile reaching a real
    // Bannon destination — or dimmed with an honest label when Bannon has
    // no such mode. The old four-button menu is gone: its Career /
    // Universe / God Within buttons all dumped the player into a bare
    // match instead of the mode.
    return (
      <div className="h-full w-full relative overflow-hidden" ref={containerRef}>
        <K2MainMenu onTile={onMainMenuTile} />
      </div>
    );
  }

  if (gameScreen === 'options') {
    // 2K26 Options screen (this lane): Gameplay / Presentation /
    // Balancing / Controls / Audio tabs from K26_SETTINGS_SCHEMA.
    return (
      <div className="h-full w-full relative overflow-hidden" ref={containerRef}>
        <K2Options
          values={k26Settings}
          onChange={setK26Setting}
          onBack={() => setGameScreen('main_menu')}
        />
      </div>
    );
  }

  if (gameScreen === 'character_select') {
    return (
      <div className="flex flex-col h-full bg-neutral-950 p-6 relative w-full overflow-hidden" ref={containerRef}>
         <div className="flex items-center justify-between z-10 mb-8 shrink-0">
           <button onClick={() => setGameScreen('main_menu')} className="flex items-center gap-2 text-neutral-400 hover:text-white transition-colors uppercase tracking-wider font-bold text-sm bg-neutral-900 px-4 py-2 rounded border border-neutral-800">
             <ArrowLeft className="w-4 h-4" /> Back to Menu
           </button>
           <h2 className="text-3xl font-black text-white uppercase tracking-widest italic">Fighter Select</h2>
           <button
             onClick={startMatch}
             disabled={!bothSpawnable}
             title={bothSpawnable ? 'Start the match' : 'One of the selected fighters is not in the engine yet — pick a spawnable fighter to start.'}
             className={`flex items-center gap-2 text-white transition-colors uppercase tracking-wider font-bold text-sm px-6 py-2 rounded shadow-lg ${bothSpawnable ? 'bg-indigo-600 hover:bg-indigo-500 shadow-indigo-500/20' : 'bg-neutral-800 text-neutral-500 cursor-not-allowed shadow-none'}`}
           >
             Start Match <ArrowRight className="w-4 h-4" />
           </button>
         </div>

         {/* Arena pick — real arenas only (Fire / Cold / Void). The old
             procedural ring is archived and never offered here. The choice
             is what "Sync Arena Blueprint" sends when no custom arena
             has been saved. */}
         <div className="flex items-center justify-center gap-3 z-10 mb-6 shrink-0">
           <span className="text-xs font-bold text-neutral-400 uppercase tracking-widest flex items-center gap-1.5">
             <Layers className="w-4 h-4 text-indigo-400" /> Arena
           </span>
           {REAL_ARENA_THEMES.map((theme) => (
             <button
               key={theme.id}
               onClick={() => setSelectedArenaTheme(theme.id)}
               title={theme.desc}
               className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold uppercase tracking-wider border transition-all ${
                 selectedArenaTheme === theme.id
                   ? 'bg-neutral-900 text-white shadow-lg'
                   : 'bg-neutral-950 text-neutral-400 border-neutral-800 hover:border-neutral-700 hover:text-neutral-200'
               }`}
               style={selectedArenaTheme === theme.id ? { borderColor: theme.accent, boxShadow: `0 0 20px ${theme.accent}33` } : undefined}
             >
               <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: theme.accent }} />
               {theme.name}
             </button>
           ))}
         </div>

         <div className="flex flex-1 gap-12 z-10 items-stretch justify-center h-full min-h-0 overflow-hidden">
            <SelectCard
              side="p1"
              title="Player 1"
              entry={FULL_ROSTER[selectedCharacter1]}
              selectedIdx={selectedCharacter1}
              onSelect={setSelectedCharacter1}
              modelPick={modelPicks[FULL_ROSTER[selectedCharacter1].id] ?? 'DEFAULT'}
              movesetPick={movesetPicks[FULL_ROSTER[selectedCharacter1].id] ?? 'DEFAULT'}
              onModelPick={(pick) => setModelPickFor(FULL_ROSTER[selectedCharacter1].id, pick)}
              onMovesetPick={(pick) => setMovesetPickFor(FULL_ROSTER[selectedCharacter1].id, pick)}
            />

            {/* VS Graphic */}
            <div className="flex flex-col items-center justify-center">
              <div className="text-6xl font-black text-transparent bg-clip-text bg-gradient-to-b from-neutral-300 to-neutral-700 italic drop-shadow-2xl">VS</div>
            </div>

            <SelectCard
              side="p2"
              title="CPU / Player 2"
              entry={FULL_ROSTER[selectedCharacter2]}
              selectedIdx={selectedCharacter2}
              onSelect={setSelectedCharacter2}
              modelPick={modelPicks[FULL_ROSTER[selectedCharacter2].id] ?? 'DEFAULT'}
              movesetPick={movesetPicks[FULL_ROSTER[selectedCharacter2].id] ?? 'DEFAULT'}
              onModelPick={(pick) => setModelPickFor(FULL_ROSTER[selectedCharacter2].id, pick)}
              onMovesetPick={(pick) => setMovesetPickFor(FULL_ROSTER[selectedCharacter2].id, pick)}
            />
         </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col xl:flex-row h-full bg-neutral-950 p-4 gap-6" ref={containerRef}>
      
      {/* Left Column: Game Viewport & HUD (Takes major space) */}
      <div className="flex-1 flex flex-col h-full space-y-4">
        
        {/* Control Bar */}
        <div className={`flex flex-wrap items-center justify-between gap-4 bg-neutral-900 p-3.5 rounded-xl border border-neutral-800 ${isFullscreen ? 'hidden' : ''}`}>
          <div className="flex items-center gap-3">
            <Radio className={`w-5 h-5 ${bridgeStatus === 'connected' ? 'text-indigo-400 animate-pulse' : 'text-neutral-600'}`} />
            <h2 className="text-white font-bold tracking-wider uppercase text-xs">
              Bannon Game Client Viewport 
              <span className={`ml-2 text-[8px] px-1.5 py-0.5 rounded border ${bridgeStatus === 'connected' ? 'bg-indigo-950 text-indigo-300 border-indigo-700' : 'bg-neutral-800 text-neutral-500 border-neutral-700'}`}>
                {bridgeStatus}
              </span>
              <span className={`ml-2 text-[8px] px-1.5 py-0.5 rounded border ${hudLive ? 'bg-green-950 text-green-300 border-green-700' : 'bg-amber-950 text-amber-300 border-amber-700'}`} title={hudLive ? 'HUD is live from the engine' : 'HUD is the local sim — the engine bridge is not posting yet'}>
                HUD {hudLive ? 'LIVE' : 'SIM'}
              </span>
            </h2>
          </div>
          
          <div className="flex-1 max-w-sm mx-2">
            <input 
              type="text" 
              value={iframeUrl}
              onChange={(e) => setIframeUrl(e.target.value)}
              className="w-full bg-neutral-950 border border-neutral-800 rounded px-3 py-1 text-xs text-neutral-300 focus:outline-none focus:border-indigo-500 transition-colors"
              placeholder="https://mhvnsnt.github.io/Bannon/BANNON_v150.html"
            />
          </div>

          <div className="flex items-center gap-2">
            <button 
              onClick={async () => {
                // Actual Strength Test implementation
                const game: StrengthMiniGame = { difficulty: 1, threshold: 80 };
                addLog('Test of Strength: MASH BUTTON!', 'info');
                
                let mashCount = 0;
                const startTime = Date.now();
                const duration = 3000; // 3 seconds

                // Simple local UI mash handler - this needs to be integrated properly
                // For now, simulating rapid inputs during this window
                const interval = setInterval(() => {
                    mashCount += Math.floor(Math.random() * 5); // Simulating mashing
                    if (Date.now() - startTime > duration) {
                        clearInterval(interval);
                        finishStrengthTest(game, mashCount);
                    }
                }, 100);
              }}
              className="px-3 py-1.5 text-xs font-bold uppercase rounded-md bg-amber-900 hover:bg-amber-800 text-amber-200 border border-amber-700 transition-colors"
            >
              Test of Strength
            </button>
            <button 
              onClick={async () => {
                const res = await fetch('/api/bannon/mode/universe', { method: 'POST' });
                const data = await res.json();
                addLog('Universe Mode: ' + JSON.stringify(data.result), 'info');
              }}
              className="px-3 py-1.5 text-xs font-bold uppercase rounded-md bg-blue-900 hover:bg-blue-800 text-blue-200 border border-blue-700 transition-colors"
            >
              Universe
            </button>
            <button 
              onClick={async () => {
                const res = await fetch('/api/bannon/mode/career', { method: 'POST' });
                const data = await res.json();
                addLog('Career Mode: ' + JSON.stringify(data.result), 'info');
              }}
              className="px-3 py-1.5 text-xs font-bold uppercase rounded-md bg-green-900 hover:bg-green-800 text-green-200 border border-green-700 transition-colors"
            >
              Career
            </button>
            <button 
              onClick={async () => {
                const res = await fetch('/api/bannon/mode/godwithin', { method: 'POST' });
                const data = await res.json();
                addLog('The God Within: ' + JSON.stringify(data.result), 'info');
              }}
              className="px-3 py-1.5 text-xs font-bold uppercase rounded-md bg-purple-900 hover:bg-purple-800 text-purple-200 border border-purple-700 transition-colors"
            >
              God Within
            </button>
            <button 
              onClick={async () => {
                const res = await fetch('/api/bannon/mode/backyard', { method: 'POST' });
                const data = await res.json();
                addLog('Backyard Wrestling: ' + JSON.stringify(data.result), 'info');
              }}
              className="px-3 py-1.5 text-xs font-bold uppercase rounded-md bg-orange-900 hover:bg-orange-800 text-orange-200 border border-orange-700 transition-colors"
            >
              Backyard
            </button>
            <button 
              onClick={async () => {
                const res = await fetch('/api/bannon/mode/sandbox', { method: 'POST' });
                const data = await res.json();
                addLog('Sandbox: ' + JSON.stringify(data.result), 'info');
              }}
              className="px-3 py-1.5 text-xs font-bold uppercase rounded-md bg-teal-900 hover:bg-teal-800 text-teal-200 border border-teal-700 transition-colors"
            >
              Sandbox
            </button>
            <button 
              onClick={async () => {
                const res = await fetch('/api/bannon/mode/backstage', { method: 'POST' });
                const data = await res.json();
                addLog('Backstage: ' + JSON.stringify(data.result), 'info');
              }}
              className="px-3 py-1.5 text-xs font-bold uppercase rounded-md bg-gray-900 hover:bg-gray-800 text-gray-200 border border-gray-700 transition-colors"
            >
              Backstage
            </button>
            {syncStatus && (
              <span className={`text-xs font-bold uppercase mr-2 flex items-center gap-1 ${syncStatus.includes('No') ? 'text-red-400' : 'text-green-400'}`}>
                <Check className="w-3.5 h-3.5" /> {syncStatus}
              </span>
            )}
            <button 
              onClick={() => setIsInputCaptured(!isInputCaptured)}
              className={`px-3 py-1.5 text-xs font-bold uppercase rounded-md transition-colors flex items-center gap-2 ${
                isInputCaptured 
                  ? 'bg-green-600 hover:bg-green-700 text-white shadow-[0_0_15px_rgba(22,163,74,0.4)]' 
                  : 'bg-neutral-850 hover:bg-neutral-800 text-neutral-400 border border-neutral-700'
              }`}
            >
              {isInputCaptured ? <Activity className="w-3.5 h-3.5 animate-pulse" /> : <Shield className="w-3.5 h-3.5" />}
              {isInputCaptured ? 'Input Captured' : 'Capture Key Inputs'}
            </button>
            <div className="w-px h-5 bg-neutral-800 mx-1" />
            <button 
              onClick={reloadGame}
              className="p-1.5 bg-neutral-850 hover:bg-neutral-800 border border-neutral-700 text-neutral-300 rounded-md transition-colors"
              title="Reload Frame"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
            <button 
              onClick={openExternal}
              className="p-1.5 bg-neutral-850 hover:bg-neutral-800 border border-neutral-700 text-neutral-300 rounded-md transition-colors"
              title="Open external viewport"
            >
              <ExternalLink className="w-3.5 h-3.5" />
            </button>
            <button 
              onClick={toggleFullscreen}
              className="p-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-md transition-colors"
              title="Toggle Fullscreen"
            >
              <Maximize className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Game IFrame & HUD Wrapper */}
        <div className={`flex-1 min-h-[460px] relative rounded-xl overflow-hidden border border-neutral-800 bg-black ${isFullscreen ? 'border-none rounded-none' : ''}`}>
          
          {/* Error Handling / Open in New Tab */}
          <div className="absolute inset-0 z-0 flex flex-col items-center justify-center p-6 text-center">
            <p className="text-neutral-500 text-xs mb-4">Preview may be restricted by security policies.</p>
            <button 
              onClick={() => window.open(iframeUrl, '_blank')}
              className="px-4 py-2 bg-indigo-600 text-white text-xs font-bold uppercase rounded flex items-center gap-2"
            >
              <ExternalLink className="w-4 h-4" /> Open Bannon Engine in New Tab
            </button>
          </div>

          <iframe
            ref={iframeRef}
            key={key}
            src={iframeUrl}
            onLoad={handleIframeLoad}
            className={`absolute inset-0 z-10 w-full h-full border-0 transition-opacity duration-300 ${isInputCaptured ? 'opacity-40' : 'opacity-100'}`}
            title="Bannon Game Client"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowFullScreen
          ></iframe>

          {/* HUD2K — the 2K match HUD, live from the engine when the bridge
              is posting, local sim otherwise. Edge clusters only; nothing
              over the wrestlers (presentation standard). 2K26 two-meter
              layout: the signature meter IS momentum (same number the
              engine banks signatures from), the finisher stocks ARE the
              engine's bank. Gated by the Options > Presentation HUD toggle. */}
          {k26Settings.hudVisible !== false && (
            <HUD2K state={{ ...hudToShow, meterModel: '2k26', signatureMeter: hudToShow.specialMeter }} />
          )}

          {/* Opponent bar — live P2 vitality, top center, only when live.
              No fake number in SIM mode. */}
          {hudLive && hudP2 && (
            <div className="absolute top-3 left-1/2 -translate-x-1/2 z-30 pointer-events-none">
              <div className="bg-black/70 border border-neutral-800 rounded px-3 py-1.5 backdrop-blur-sm flex items-center gap-3">
                <span className="text-[10px] font-bold uppercase tracking-widest text-neutral-300">{hudP2.name || 'Opponent'}</span>
                <div className="w-40 h-2 bg-neutral-800 rounded-sm overflow-hidden">
                  <div className="h-full bg-red-500 transition-all duration-300" style={{ width: `${hudP2.vitality}%` }} />
                </div>
                <span className="text-[10px] font-bold text-neutral-300">{Math.round(hudP2.vitality)}</span>
              </div>
            </div>
          )}

          {/* Interactive HUD Overlay for Reversals, Drive & Lockups */}
          {isInputCaptured && (
            <div className="absolute inset-0 z-10 pointer-events-none flex flex-col justify-between p-6">
              
              {/* Top HUD Row */}
              <div className="flex justify-between items-start w-full">
                
                {/* Reversal indicator panel */}
                <div className="bg-neutral-950/90 backdrop-blur-md p-3.5 rounded-xl border border-neutral-800 w-56">
                  <h3 className="text-[9px] font-bold text-neutral-400 uppercase tracking-widest mb-2 flex items-center gap-1.5">
                    <Shield className="w-3.5 h-3.5 text-indigo-400" /> REVERSAL BUFFERS
                  </h3>
                  <div className="space-y-1.5 text-[10px]">
                    {[
                      { label: 'Tap-Reversal', key: 'Y', type: 'Tap' },
                      { label: 'Breaker combo', key: 'X', type: 'Breaker' },
                      { label: 'Block/Guard', key: 'SPACE', type: 'Block' },
                      { label: 'Dodge/Sway', key: 'SHIFT', type: 'Dodge' },
                      { label: 'Mid-Move cue', key: 'R', type: 'MidMove' }
                    ].map(rev => {
                      const isActive = lastReversal?.type === rev.type && (Date.now() - lastReversal.time < 500);
                      return (
                        <div key={rev.type} className="flex items-center justify-between">
                          <span className="text-neutral-300 font-mono">{rev.label}</span>
                          <kbd className={`px-1 rounded text-[8px] font-bold font-mono border ${
                            isActive 
                              ? 'bg-indigo-600 text-white border-indigo-400 shadow-[0_0_10px_rgba(79,70,229,0.7)]' 
                              : 'bg-neutral-900 text-neutral-500 border-neutral-800'
                          }`}>
                            {rev.key}
                          </kbd>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Simulated lock-up active hud button */}
                <div className="pointer-events-auto">
                  <button
                    onClick={() => {
                      setIsLockUpActive(!isLockUpActive);
                      setW2kHold('none');
                      setDriveDistance(0);
                      setDriveEnvironment('neutral');
                      setAkiDominance(0);
                    }}
                    className={`px-3.5 py-1.5 rounded-lg border text-[10px] font-bold uppercase tracking-wider flex items-center gap-1.5 transition-all ${
                      isLockUpActive
                        ? 'bg-red-900/30 border-red-500 text-red-200'
                        : 'bg-indigo-900/20 border-indigo-500 text-indigo-200 hover:bg-indigo-900/30'
                    }`}
                  >
                    <Crosshair className="w-3.5 h-3.5" />
                    {isLockUpActive ? 'Exit Lock-Up Mode' : 'Initiate Lock-Up Hub'}
                  </button>
                </div>
              </div>

              {/* CENTER SCREEN: Test of Strength / Grapple Hub HUD Simulation */}
              <AnimatePresence>
                {isLockUpActive && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    className="absolute top-[48%] left-1/2 -translate-x-1/2 -translate-y-1/2 bg-neutral-950/95 backdrop-blur-md p-5 rounded-2xl border border-neutral-850 w-[420px] pointer-events-auto shadow-2xl space-y-4"
                  >
                    
                    {/* Header Select Mode */}
                    <div className="flex justify-between items-center border-b border-neutral-800 pb-2.5">
                      <span className="text-[10px] font-mono text-indigo-400 font-bold uppercase tracking-wider flex items-center gap-1.5">
                        <Activity className="w-3.5 h-3.5 animate-pulse" /> Live Wrestling Combat HUD
                      </span>
                      
                      <div className="flex gap-1.5 bg-neutral-900 p-0.5 rounded border border-neutral-800">
                        <button
                          onClick={() => setLockUpStyle('w2k26')}
                          className={`px-2 py-0.5 text-[8px] font-bold uppercase rounded ${lockUpStyle === 'w2k26' ? 'bg-indigo-600 text-white' : 'text-neutral-500'}`}
                        >
                          WWE 2K26 Hub
                        </button>
                        <button
                          onClick={() => setLockUpStyle('aki')}
                          className={`px-2 py-0.5 text-[8px] font-bold uppercase rounded ${lockUpStyle === 'aki' ? 'bg-indigo-600 text-white' : 'text-neutral-500'}`}
                        >
                          AKI Legacy
                        </button>
                      </div>
                    </div>

                    {/* LOCKUP SIMULATION CONTENT */}
                    {lockUpOutcome ? (
                      <div className="text-center py-6 space-y-2">
                        <Flame className="w-10 h-10 text-orange-500 animate-bounce mx-auto" />
                        <h4 className="text-sm font-bold uppercase text-white tracking-widest">{lockUpOutcome}</h4>
                        <p className="text-[10px] text-neutral-400 font-mono">Unreal Client AnimMontage Dispatched</p>
                      </div>
                    ) : lockUpStyle === 'aki' ? (
                      
                      /* AKI LEGACY SLIDING MINI-GAME */
                      <div className="space-y-4">
                        <div className="text-center">
                          <h4 className="text-xs font-bold text-white uppercase tracking-wider">Test of Strength: Slider Balance</h4>
                          <p className="text-[9px] text-neutral-400 mt-0.5">Press <kbd className="px-1 bg-neutral-900 border border-neutral-800 rounded font-mono text-white text-[8px]">SPACE</kbd> or <kbd className="px-1 bg-neutral-900 border border-neutral-800 rounded font-mono text-white text-[8px]">Y</kbd> in the GREEN zone!</p>
                        </div>

                        {/* Slider bar */}
                        <div className="h-4 bg-neutral-900 rounded-full border border-neutral-800 relative overflow-hidden">
                          {/* Green Zone (Sweet spot) */}
                          <div 
                            className="absolute top-0 bottom-0 bg-green-500/30 border-x border-green-400"
                            style={{ left: `${akiSweetSpot - 6}%`, width: '12%' }}
                          />
                          
                          {/* Sliding cursor */}
                          <div 
                            className="absolute top-0 bottom-0 w-1 bg-white shadow-[0_0_8px_white] transition-all"
                            style={{ left: `${akiSliderPos}%` }}
                          />
                        </div>

                        {/* Dominance Meter */}
                        <div className="space-y-1">
                          <div className="flex justify-between text-[8px] font-mono font-bold text-neutral-400">
                            <span>OPPONENT</span>
                            <span className="text-indigo-400">PLAYER</span>
                          </div>
                          <div className="h-2 bg-neutral-900 rounded border border-neutral-850 relative overflow-hidden flex">
                            <div 
                              className={`h-full ${akiDominance >= 0 ? 'bg-indigo-500 ml-auto' : 'bg-red-500 mr-auto'}`}
                              style={{ width: `${Math.abs(akiDominance)}%`, marginLeft: akiDominance >= 0 ? '50%' : 'auto', marginRight: akiDominance < 0 ? '50%' : 'auto' }}
                            />
                          </div>
                        </div>

                        {/* Active Controls button */}
                        <button
                          onClick={handleAkiInput}
                          className="w-full py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold uppercase rounded-lg transition-all"
                        >
                          Push / Match Timing
                        </button>

                      </div>

                    ) : (

                      /* WWE 2K26 MODERN GRA PPLE LOCK-UP HUB */
                      <div className="space-y-4">
                        <div className="text-center">
                          <h4 className="text-xs font-bold text-white uppercase tracking-wider">WWE 2K26 Multi-Directional Hub</h4>
                          <p className="text-[9px] text-neutral-400 mt-0.5">Use <strong className="text-neutral-300">W/A/S/D or Arrows</strong> to change hold. Hold <strong className="text-indigo-400">Y</strong> to Drive opponent!</p>
                        </div>

                        {/* Multi directional indicators */}
                        <div className="grid grid-cols-3 gap-2 max-w-[280px] mx-auto text-center">
                          <div />
                          <div className={`p-2 rounded border flex flex-col items-center ${w2kHold === 'facelock' ? 'bg-indigo-600/20 border-indigo-500 text-white' : 'bg-neutral-900/50 border-neutral-800 text-neutral-500'}`}>
                            <ArrowUp className="w-4 h-4" />
                            <span className="text-[8px] font-bold mt-1 uppercase">Facelock (W)</span>
                          </div>
                          <div />

                          <div className={`p-2 rounded border flex flex-col items-center ${w2kHold === 'hammerlock' ? 'bg-indigo-600/20 border-indigo-500 text-white' : 'bg-neutral-900/50 border-neutral-800 text-neutral-500'}`}>
                            <ArrowLeft className="w-4 h-4" />
                            <span className="text-[8px] font-bold mt-1 uppercase">Hammer (A)</span>
                          </div>
                          <div className="flex items-center justify-center text-[9px] font-mono font-bold text-neutral-400 border border-neutral-800 rounded bg-neutral-900 uppercase">
                            LOCK-UP
                          </div>
                          <div className={`p-2 rounded border flex flex-col items-center ${w2kHold === 'headlock' ? 'bg-indigo-600/20 border-indigo-500 text-white' : 'bg-neutral-900/50 border-neutral-800 text-neutral-500'}`}>
                            <ArrowRight className="w-4 h-4" />
                            <span className="text-[8px] font-bold mt-1 uppercase">Headlock (D)</span>
                          </div>

                          <div />
                          <div className={`p-2 rounded border flex flex-col items-center ${w2kHold === 'wrist_lock' ? 'bg-indigo-600/20 border-indigo-500 text-white' : 'bg-neutral-900/50 border-neutral-800 text-neutral-500'}`}>
                            <ArrowDown className="w-4 h-4" />
                            <span className="text-[8px] font-bold mt-1 uppercase">Wrist (S)</span>
                          </div>
                          <div />
                        </div>

                        {/* Drive / Relocation physics state */}
                        <div className="bg-neutral-900 p-2.5 rounded-lg border border-neutral-800 space-y-2">
                          <div className="flex justify-between items-center text-[9px]">
                            <span className="font-mono text-neutral-400">SPATIAL DRIVE DISTANCE</span>
                            <span className="font-mono text-white font-bold">{driveDistance.toFixed(1)} / 10.0m</span>
                          </div>

                          {/* Drive Bar */}
                          <div className="h-2 bg-neutral-950 rounded-full overflow-hidden border border-neutral-800">
                            <div 
                              className={`h-full bg-gradient-to-r from-indigo-600 to-indigo-400 transition-all ${isDriving ? 'animate-pulse' : ''}`}
                              style={{ width: `${driveDistance * 10}%` }}
                            />
                          </div>

                          {/* Environmental collision trigger warnings */}
                          <div className="flex gap-2">
                            {[
                              { label: 'Ropes', id: 'ropes' },
                              { label: 'Turnbuckle', id: 'turnbuckle' },
                              { label: 'Steel Barricade', id: 'steel_barricade' }
                            ].map(env => (
                              <div 
                                key={env.id} 
                                className={`flex-1 text-center py-1 rounded text-[8px] font-mono font-bold uppercase transition-colors border ${
                                  driveEnvironment === env.id 
                                    ? 'bg-red-950 text-red-400 border-red-500 animate-pulse' 
                                    : 'bg-neutral-950 text-neutral-600 border-neutral-900'
                                }`}
                              >
                                {env.label}
                              </div>
                            ))}
                          </div>
                        </div>

                        {/* Execute Action Buttons */}
                        <div className="flex gap-2">
                          <button
                            onMouseDown={() => {
                              if (w2kHold !== 'none') {
                                setIsDriving(true);
                                setDriveEnvironment('neutral');
                              } else {
                                addLog('Please select a hold style (W/A/S/D) first', 'warn');
                              }
                            }}
                            onMouseUp={() => setIsDriving(false)}
                            className="flex-1 py-1.5 bg-indigo-600/30 border border-indigo-500 hover:bg-indigo-600/50 text-indigo-200 text-xs font-bold uppercase rounded"
                          >
                            Hold Y to Drive
                          </button>
                          
                          <button
                            onClick={() => {
                              if (w2kHold === 'none') return;
                              const movesMap = {
                                facelock: 'DDT on the Mat',
                                wrist_lock: 'Northern Lights Suplex',
                                hammerlock: 'German Belly-to-Back',
                                headlock: 'Side Headlock Takeover'
                              };
                              triggerLockUpSuccess(movesMap[w2kHold]);
                            }}
                            disabled={w2kHold === 'none'}
                            className="flex-1 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold uppercase rounded disabled:opacity-45"
                          >
                            Execute Move
                          </button>
                        </div>
                      </div>

                    )}
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Captured input default prompt */}
              {!isLockUpActive && (
                <div className="absolute top-[48%] left-1/2 -translate-x-1/2 -translate-y-1/2 text-center opacity-30 select-none">
                  <Activity className="w-16 h-16 text-neutral-400 mx-auto mb-2" />
                  <h1 className="text-xl font-bold text-white tracking-widest uppercase">INPUT CAPTURE BUFFER</h1>
                  <p className="text-[9px] text-neutral-400 font-mono mt-1">Press reversal bindings or tie-up locks to test dynamic HUD integrations</p>
                </div>
              )}

            </div>
          )}

        </div>

      </div>

      {/* Right Column: LiveLink Command Deck & Logo Injector (Command center sidebar) */}
      <div className="w-full xl:w-[350px] space-y-4 flex flex-col justify-between">
        
        {/* Sync Controls Section */}
        <div className="bg-neutral-900 border border-neutral-800 p-4 rounded-xl space-y-4">
          <div className="flex items-center justify-between border-b border-neutral-800 pb-3">
            <div className="flex items-center gap-2">
              <Cpu className="w-4 h-4 text-indigo-400" />
              <h3 className="text-xs font-bold text-white uppercase tracking-wider">Engine LiveLink Control Deck</h3>
            </div>
            <span className="w-2 h-2 bg-indigo-500 rounded-full animate-ping" />
          </div>

          <div className="space-y-2.5">
            <button
              onClick={syncCharacterToEngine}
              className="w-full py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold uppercase rounded-lg transition-colors flex items-center justify-center gap-2 shadow"
            >
              <Cpu className="w-3.5 h-3.5" />
              Sync Character DNA
            </button>

            <button
              onClick={syncArenaToEngine}
              className="w-full py-2 bg-neutral-950 hover:bg-neutral-900 border border-neutral-800 text-neutral-300 text-xs font-bold uppercase rounded-lg transition-colors flex items-center justify-center gap-2"
            >
              <Layers className="w-3.5 h-3.5" />
              Sync Arena Blueprint
            </button>
          </div>

          {/* MediaPipe Video Stream Ingress & Bone Scaling */}
          <div className="pt-3 border-t border-neutral-800 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold text-neutral-400 uppercase tracking-wider flex items-center gap-1.5">
                <Camera className="w-3.5 h-3.5 text-indigo-400" /> MediaPipe Camera Ingress
              </span>
              <div className="flex gap-1.5">
                <button
                  onClick={() => {
                    setIsCalibrating(!isCalibrating);
                    if (!isCalibrating) {
                      addLog("Calibration Mode enabled. Select a joint anchor and click viewport to position.", "info");
                    }
                  }}
                  className={`px-2 py-1 rounded text-[10px] font-bold uppercase transition-colors border ${
                    isCalibrating 
                      ? 'bg-amber-950 text-amber-400 border-amber-500' 
                      : 'bg-neutral-950 text-neutral-400 border-neutral-800 hover:border-neutral-700'
                  }`}
                  title="Calibrate skeletal alignment anchors"
                >
                  {isCalibrating ? 'Calibrating...' : 'Calibrate'}
                </button>
                <button
                  onClick={() => setIsMediaPipeActive(!isMediaPipeActive)}
                  className={`px-2 py-1 rounded text-[10px] font-bold uppercase transition-colors border ${
                    isMediaPipeActive 
                      ? 'bg-green-950/40 text-green-400 border-green-500' 
                      : 'bg-neutral-950 text-neutral-400 border-neutral-800 hover:border-neutral-700'
                  }`}
                >
                  {isMediaPipeActive ? 'Streaming' : 'Off'}
                </button>
              </div>
            </div>

            {/* Calibration Control Deck */}
            {isCalibrating && (
              <div className="p-2.5 bg-neutral-950 border border-amber-500/30 rounded-lg space-y-2 animate-fadeIn text-[10px]">
                <div className="text-[9px] font-bold text-amber-400 uppercase tracking-widest flex items-center gap-1">
                  <Crosshair className="w-3 h-3 text-amber-400 animate-spin" /> Manual Anchor Calibration Step
                </div>
                <p className="text-[9px] text-neutral-400">
                  Select a reference joint, then click directly on the camera viewport to manually lock-in its baseline coordinate offset.
                </p>
                <div className="grid grid-cols-5 gap-1 pt-1">
                  {(['head', 'shoulder_l', 'shoulder_r', 'spine', 'hip'] as const).map(j => (
                    <button
                      key={j}
                      onClick={() => setSelectedCalibrateJoint(j)}
                      className={`py-1 rounded text-[8px] font-mono uppercase tracking-tight transition-all ${
                        selectedCalibrateJoint === j 
                          ? 'bg-amber-500 text-neutral-950 font-bold shadow-md shadow-amber-500/20' 
                          : 'bg-neutral-900 text-neutral-400 hover:text-white hover:bg-neutral-850'
                      }`}
                    >
                      {j === 'shoulder_l' ? 'SHLD_L' : j === 'shoulder_r' ? 'SHLD_R' : j}
                    </button>
                  ))}
                </div>
                <div className="flex items-center justify-between text-[8px] font-mono text-neutral-500 border-t border-neutral-900 pt-2">
                  <span>Current {selectedCalibrateJoint.toUpperCase()} Offset:</span>
                  <span className="text-amber-400 font-bold">
                    X: {calibrationOffsets[selectedCalibrateJoint]?.x || 0}%, Y: {calibrationOffsets[selectedCalibrateJoint]?.y || 0}%
                  </span>
                  <button
                    onClick={() => {
                      setCalibrationOffsets({
                        head: { x: 0, y: 0 },
                        shoulder_l: { x: 0, y: 0 },
                        shoulder_r: { x: 0, y: 0 },
                        spine: { x: 0, y: 0 },
                        hip: { x: 0, y: 0 }
                      });
                      addLog("Reset all manual alignment calibration offsets to zero", "info");
                    }}
                    className="text-neutral-400 hover:text-white transition-colors bg-neutral-900 px-1.5 py-0.5 rounded border border-neutral-800"
                  >
                    Reset
                  </button>
                </div>
              </div>
            )}

            {(isMediaPipeActive || isCalibrating) ? (
              <div className="space-y-2.5 animate-fadeIn">
                {/* Camera element container */}
                <div 
                  onClick={(e) => {
                    if (!isCalibrating) return;
                    const rect = e.currentTarget.getBoundingClientRect();
                    const clickX = ((e.clientX - rect.left) / rect.width) * 100;
                    const clickY = ((e.clientY - rect.top) / rect.height) * 100;
                    
                    const defaults = {
                      head: { x: 48, y: 35 },
                      shoulder_l: { x: 40, y: 48 },
                      shoulder_r: { x: 56, y: 48 },
                      spine: { x: 48, y: 56 },
                      hip: { x: 48, y: 65 }
                    };

                    const currentDefault = defaults[selectedCalibrateJoint];
                    const newX = clickX - currentDefault.x;
                    const newY = clickY - currentDefault.y;

                    setCalibrationOffsets(prev => ({
                      ...prev,
                      [selectedCalibrateJoint]: { x: Math.round(newX), y: Math.round(newY) }
                    }));
                    
                    addLog(`Calibrated ${selectedCalibrateJoint.toUpperCase()} anchor node to offsets X:${Math.round(newX)}%, Y:${Math.round(newY)}%`, 'info');
                  }}
                  className={`relative aspect-video rounded-lg overflow-hidden border bg-black flex items-center justify-center transition-all ${
                    isCalibrating 
                      ? 'border-amber-500 cursor-crosshair ring-2 ring-amber-500/20' 
                      : 'border-indigo-500/30'
                  }`}
                >
                  {isMediaPipeActive ? (
                    <video
                      ref={videoRef}
                      className="absolute inset-0 w-full h-full object-cover scale-x-[-1]"
                      muted
                      playsInline
                    />
                  ) : (
                    <div className="absolute inset-0 bg-neutral-950 flex flex-col items-center justify-center space-y-1.5 p-4 text-center">
                      <Camera className="w-8 h-8 text-neutral-700 animate-pulse" />
                      <span className="text-[10px] text-neutral-400 font-bold">Calibration Reference Blueprint</span>
                      <span className="text-[8px] text-neutral-600 max-w-xs">Click-to-align anchors in canvas before turning camera stream on.</span>
                    </div>
                  )}

                  {/* Virtual overlay showing skeleton points */}
                  <div className="absolute inset-0 bg-indigo-950/20 flex flex-col justify-between p-2 pointer-events-none">
                    <div className="flex justify-between items-center">
                      <span className="text-[8px] font-mono font-bold bg-indigo-600 px-1 py-0.5 rounded text-white uppercase tracking-wider">
                        {isCalibrating ? 'CALIBRATION OVERLAY' : 'Live Joint Mapping'}
                      </span>
                      <span className={`text-[8px] font-mono font-bold ${isMediaPipeActive ? 'text-green-400 animate-pulse' : 'text-amber-400'}`}>
                        {isMediaPipeActive ? '● Rec: 30 FPS' : 'STANDBY'}
                      </span>
                    </div>

                    {/* Simulated skeletal rig with manual calibration offsets applied */}
                    <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                      {/* Head Joint Anchor */}
                      <div 
                        className={`w-2.5 h-2.5 rounded-full absolute transition-all flex items-center justify-center ${
                          selectedCalibrateJoint === 'head' && isCalibrating
                            ? 'bg-amber-400 shadow-[0_0_8px_#f59e0b] border border-white' 
                            : 'bg-indigo-400'
                        }`} 
                        style={{ 
                          top: `${35 + (calibrationOffsets.head?.y || 0)}%`, 
                          left: `${48 + (calibrationOffsets.head?.x || 0)}%` 
                        }} 
                      >
                        <span className="w-1 h-1 bg-white rounded-full" />
                      </div>

                      {/* Spine / Chest Joint Anchor */}
                      <div 
                        className={`w-2.5 h-2.5 rounded-full absolute transition-all flex items-center justify-center ${
                          selectedCalibrateJoint === 'spine' && isCalibrating
                            ? 'bg-amber-400 shadow-[0_0_8px_#f59e0b] border border-white' 
                            : 'bg-green-400'
                        }`} 
                        style={{ 
                          top: `${52 + (calibrationOffsets.spine?.y || 0)}%`, 
                          left: `${48 + (calibrationOffsets.spine?.x || 0)}%` 
                        }} 
                      >
                        <span className="w-1 h-1 bg-white rounded-full" />
                      </div>

                      {/* Shoulder L Joint Anchor */}
                      <div 
                        className={`w-2.5 h-2.5 rounded-full absolute transition-all flex items-center justify-center ${
                          selectedCalibrateJoint === 'shoulder_l' && isCalibrating
                            ? 'bg-amber-400 shadow-[0_0_8px_#f59e0b] border border-white' 
                            : 'bg-green-400'
                        }`} 
                        style={{ 
                          top: `${46 + (calibrationOffsets.shoulder_l?.y || 0)}%`, 
                          left: `${40 + (calibrationOffsets.shoulder_l?.x || 0)}%` 
                        }} 
                      >
                        <span className="w-1 h-1 bg-white rounded-full" />
                      </div>

                      {/* Shoulder R Joint Anchor */}
                      <div 
                        className={`w-2.5 h-2.5 rounded-full absolute transition-all flex items-center justify-center ${
                          selectedCalibrateJoint === 'shoulder_r' && isCalibrating
                            ? 'bg-amber-400 shadow-[0_0_8px_#f59e0b] border border-white' 
                            : 'bg-green-400'
                        }`} 
                        style={{ 
                          top: `${46 + (calibrationOffsets.shoulder_r?.y || 0)}%`, 
                          left: `${56 + (calibrationOffsets.shoulder_r?.x || 0)}%` 
                        }} 
                      >
                        <span className="w-1 h-1 bg-white rounded-full" />
                      </div>

                      {/* Pelvis / Hip Joint Anchor */}
                      <div 
                        className={`w-2.5 h-2.5 rounded-full absolute transition-all flex items-center justify-center ${
                          selectedCalibrateJoint === 'hip' && isCalibrating
                            ? 'bg-amber-400 shadow-[0_0_8px_#f59e0b] border border-white' 
                            : 'bg-indigo-400'
                        }`} 
                        style={{ 
                          top: `${65 + (calibrationOffsets.hip?.y || 0)}%`, 
                          left: `${48 + (calibrationOffsets.hip?.x || 0)}%` 
                        }} 
                      >
                        <span className="w-1 h-1 bg-white rounded-full" />
                      </div>
                    </div>
                    <span className="text-[8px] font-mono text-indigo-300">Outbound: /api/livelink/update</span>
                  </div>
                </div>

                {/* Realtime Bone Scaling Matrix Display */}
                <div className="p-2 bg-neutral-950 rounded-lg border border-neutral-850 space-y-1.5">
                  <span className="text-[8px] font-bold text-neutral-400 uppercase tracking-widest block border-b border-neutral-800 pb-1">Real-time Bone Scaling Matrix</span>
                  <div className="grid grid-cols-3 gap-1 text-[8px] font-mono">
                    <div className="flex justify-between p-1 bg-neutral-900 rounded">
                      <span className="text-neutral-500">HEAD</span>
                      <span className="text-indigo-400 font-bold">{boneScales.head}</span>
                    </div>
                    <div className="flex justify-between p-1 bg-neutral-900 rounded">
                      <span className="text-neutral-500">SPINE</span>
                      <span className="text-indigo-400 font-bold">{boneScales.spine}</span>
                    </div>
                    <div className="flex justify-between p-1 bg-neutral-900 rounded">
                      <span className="text-neutral-500">HIP</span>
                      <span className="text-indigo-400 font-bold">{boneScales.hip}</span>
                    </div>
                    <div className="flex justify-between p-1 bg-neutral-900 rounded">
                      <span className="text-neutral-500">SHLD_L</span>
                      <span className="text-indigo-400 font-bold">{boneScales.shoulder_l}</span>
                    </div>
                    <div className="flex justify-between p-1 bg-neutral-900 rounded">
                      <span className="text-neutral-500">ARM_L</span>
                      <span className="text-indigo-400 font-bold">{boneScales.arm_l}</span>
                    </div>
                    <div className="flex justify-between p-1 bg-neutral-900 rounded">
                      <span className="text-neutral-500">LEG_L</span>
                      <span className="text-indigo-400 font-bold">{boneScales.leg_l}</span>
                    </div>
                    <div className="flex justify-between p-1 bg-neutral-900 rounded">
                      <span className="text-neutral-500">SHLD_R</span>
                      <span className="text-indigo-400 font-bold">{boneScales.shoulder_r}</span>
                    </div>
                    <div className="flex justify-between p-1 bg-neutral-900 rounded">
                      <span className="text-neutral-500">ARM_R</span>
                      <span className="text-indigo-400 font-bold">{boneScales.arm_r}</span>
                    </div>
                    <div className="flex justify-between p-1 bg-neutral-900 rounded">
                      <span className="text-neutral-500">LEG_R</span>
                      <span className="text-indigo-400 font-bold">{boneScales.leg_r}</span>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="border border-dashed border-neutral-800 p-4 text-center rounded-lg">
                <p className="text-[10px] text-neutral-500">MediaPipe camera ingress is offline. Activate to stream live bone scalings over WebSocket.</p>
              </div>
            )}
          </div>

          <div className="p-3 bg-neutral-950 border border-neutral-850 rounded-lg text-[10px] space-y-1 text-neutral-400">
            <span className="font-mono text-indigo-300 font-bold uppercase block">LiveLink Config Target:</span>
            <span className="block font-mono text-[9px]">Server API: <span className="text-white">localhost:3000/api/livelink</span></span>
            <span className="block font-mono text-[9px]">WebSocket: <span className="text-white">ws://localhost:3000/livelink</span></span>
          </div>
        </div>

        {/* Logo/Decal Injector Section */}
        <div className="bg-neutral-900 border border-neutral-800 p-4 rounded-xl space-y-4 flex-1">
          <div className="flex items-center gap-2 border-b border-neutral-800 pb-3">
            <Image className="w-4 h-4 text-indigo-400" />
            <h3 className="text-xs font-bold text-white uppercase tracking-wider">Titantron Decal Injector</h3>
          </div>

          {/* Preset Decal Selector */}
          <div className="space-y-2">
            <span className="text-[9px] font-mono text-neutral-500 uppercase block font-bold">Official Presentation Decals</span>
            <div className="grid grid-cols-2 gap-2">
              {PRESETS.map(preset => {
                const isSelected = selectedDecalId === preset.id;
                return (
                  <button
                    key={preset.id}
                    onClick={() => selectPresetDecal(preset.id, preset.url)}
                    className={`p-1.5 rounded-lg border text-left transition-all ${
                      isSelected 
                        ? 'border-indigo-500 bg-indigo-600/10' 
                        : 'border-neutral-800 bg-neutral-950 hover:border-neutral-700'
                    }`}
                  >
                    <img 
                      src={preset.url} 
                      alt={preset.name} 
                      className="w-full h-14 object-cover rounded-md mb-1.5"
                      referrerPolicy="no-referrer"
                    />
                    <span className="text-[8px] font-bold text-neutral-300 uppercase block truncate leading-none">{preset.name}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Custom imagery upload */}
          <div className="space-y-2 pt-2 border-t border-neutral-850">
            <span className="text-[9px] font-mono text-neutral-500 uppercase block font-bold">Inject Custom Image File</span>
            <label className="w-full h-16 border-2 border-dashed border-neutral-800 hover:border-neutral-700 bg-neutral-950 rounded-lg flex flex-col items-center justify-center cursor-pointer transition-colors p-2">
              <Upload className="w-4 h-4 text-neutral-400 mb-1" />
              <span className="text-[8px] font-bold text-neutral-400 uppercase">Upload Decal PNG/JPG</span>
              <input 
                type="file" 
                accept="image/*" 
                onChange={handleDecalUpload} 
                className="hidden" 
              />
            </label>

            {customDecal && (
              <div className="flex items-center gap-2 p-1.5 bg-neutral-950 border border-neutral-850 rounded-md">
                <img 
                  src={customDecal} 
                  alt="Custom Decal Preview" 
                  className="w-10 h-10 object-cover rounded border border-neutral-800" 
                  referrerPolicy="no-referrer"
                />
                <div>
                  <span className="text-[8px] font-mono font-bold text-indigo-400 uppercase block">Custom Decal Loaded</span>
                  <span className="text-[7px] text-neutral-500 block">Injecting Base64 payload...</span>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* LiveLive Logging Console */}
        <div className="bg-neutral-900 border border-neutral-800 p-4 rounded-xl space-y-3 h-48 flex flex-col justify-between">
          <div className="flex items-center justify-between border-b border-neutral-800 pb-2">
            <div className="flex items-center gap-1.5">
              <Activity className="w-4 h-4 text-green-400" />
              <h3 className="text-xs font-bold text-white uppercase tracking-wider">LiveLink Diagnostics</h3>
            </div>
            <span className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse" />
          </div>

          <div className="flex-1 overflow-y-auto pr-1 text-[9px] font-mono space-y-1.5 max-h-32 no-scrollbar">
            {liveLinkLogs.map((log, idx) => (
              <div key={idx} className="leading-snug">
                <span className="text-neutral-500 mr-1.5">[{log.time}]</span>
                <span className={
                  log.status === 'success' ? 'text-green-400' :
                  log.status === 'warn' ? 'text-yellow-400' :
                  'text-neutral-300'
                }>{log.msg}</span>
              </div>
            ))}
          </div>
        </div>

      </div>

    </div>
  );
}
