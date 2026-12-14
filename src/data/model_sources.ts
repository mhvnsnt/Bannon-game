// BANNON MULTI-SOURCE ROSTER — TypeScript surface over model_sources.json.
// One file is the truth: model_sources.json. This module types it and gives the
// 2K screens (AttireScreen, PersonasScreen, creation suite) the helpers they need.
// Model slots are keyed by SOURCE GAME (No Mercy, VPW2, western-heart, ...) so the
// full-pull lane's per-game models drop in as they land — N models per wrestler
// from day one. Parts (head/hair/torso/arms/legs/attire pieces) are the same idea
// at part level: each part carries its source game, and the creation suite can mix
// parts across games into a custom version or take a whole model as an attire.
import data from './model_sources.json';

export type RosterStatus = 'canon' | 'candidate' | 'numbered' | 'original';
export type ModelStatus = 'rigged' | 'static-needs-rig';
export type PartSlot =
  | 'head' | 'hair' | 'face' | 'torso' | 'arms' | 'legs'
  | 'hands' | 'feet' | 'attire_top' | 'attire_bottom' | 'accessory';
export type AttireSlot = 'ring1' | 'entrance1' | 'ring2' | 'entrance2';

export interface ModelSource {
  /** Source game / origin: 'No Mercy', 'VPW2', 'western-heart', 'AshLanev2', 'drive-storage', ... */
  game: string;
  glb: string;
  attire: string;
  rig: string | null;
  rigged: boolean;
  measured_height_m: number;
  /** target / measured — informational; the engine measures each GLB at bind time. */
  scale: number;
  status: ModelStatus;
}

export interface PartSource {
  slot: PartSlot;
  part: string;
  source_game: string;
  glb: string;
  /** GLB node name within the part file, null when the whole file is the part. */
  node: string | null;
  name: string;
  status: ModelStatus;
}

export interface AttireRef { glb: string; label: string; }

export interface ProcFallback {
  col: number; accent: number; skin: number;
  attire: string; hair: string;
  body: Record<string, number>;
}

export interface RosterCharacter {
  key: string;
  /** Working label (real wrestler's name until a canon name is approved). */
  name: string;
  /** Null until Mars approves a canon name. */
  canon_name: string | null;
  label: string;
  bio: string;
  faction: string;
  archetype: string;
  status: RosterStatus;
  /** Engine CHAR_META canon flag where it differs from status (kept, not changed). */
  engine_canon?: boolean;
  canon_note?: string;
  numerology: { life_path: number; expression: number; soul_urge: number } | null;
  astrology: unknown;
  target_height_m: number;
  target_height_source: string;
  model_sources: ModelSource[];
  default_model: string | null;
  attires: Partial<Record<AttireSlot, AttireRef>>;
  parts: PartSource[];
  legacy_default: { glb: string; label: string } | null;
  catchphrase?: string;
  /** Procedural fallback look (used when no GLB is bound). Null for canon cast — theirs lives in the engine. */
  proc?: ProcFallback | null;
}

export const MODEL_SOURCES: RosterCharacter[] =
  (data as { characters: RosterCharacter[] }).characters;

export const ATTIRE_SLOTS: AttireSlot[] = ['ring1', 'entrance1', 'ring2', 'entrance2'];
export const PART_SLOTS: PartSlot[] = [
  'head', 'hair', 'face', 'torso', 'arms', 'legs',
  'hands', 'feet', 'attire_top', 'attire_bottom', 'accessory',
];

export function characterByKey(key: string): RosterCharacter | undefined {
  return MODEL_SOURCES.find((c) => c.key === key);
}

/** All rigged (in-ring usable) models for a character, in source order. */
export function riggedModels(c: RosterCharacter): ModelSource[] {
  return c.model_sources.filter((m) => m.rigged);
}

/** Static models — display-only until rigged; never in-ring defaults. */
export function staticModels(c: RosterCharacter): ModelSource[] {
  return c.model_sources.filter((m) => !m.rigged);
}

/** Distinct source games that have a model for this character. */
export function sourceGames(c: RosterCharacter): string[] {
  return [...new Set(c.model_sources.map((m) => m.game))];
}

/** Models from one source game (e.g. every No Mercy build of this wrestler). */
export function modelsFromGame(c: RosterCharacter, game: string): ModelSource[] {
  return c.model_sources.filter((m) => m.game === game);
}

/** Whole-model-as-attire: every rigged model is selectable as an attire. */
export function attireModels(c: RosterCharacter): ModelSource[] {
  return riggedModels(c);
}

/** Parts in a given slot, across all source games (creation-suite mixing). */
export function partsInSlot(c: RosterCharacter, slot: PartSlot): PartSource[] {
  return c.parts.filter((p) => p.slot === slot);
}

/** Short display label for a source-game key (model data and moveset
 * registry keys both). Unknown keys pass through unchanged. */
export function gameLabel(game: string): string {
  const labels: Record<string, string> = {
    'western-heart': 'Western Heart',
    western_heart: 'Western Heart',
    'drive-storage': 'Drive Storage',
    'No Mercy': 'No Mercy',
    no_mercy: 'No Mercy',
    tekken3: 'Tekken 3',
    tekken5_dw: 'Tekken 5 · Devil Within',
    tekken7: 'Tekken 7',
    tekken8: 'Tekken 8',
    bannon: 'Bannon',
  };
  return labels[game] ?? game;
}
