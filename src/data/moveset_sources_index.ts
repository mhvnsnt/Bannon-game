// GENERATED — do not hand-edit. Regenerate with:
//   python3 tools/frontend/gen_moveset_index.py
// Source: assets/moves/moveset_sources.json (registry v1, generated 2026-11-19).
// A small index of the per-game moveset registry: wrestler -> the
// per-game moveset sources the engine can play, with move counts.
// The full registry (~467 KB) stays out of the React bundle.

export interface MovesetSourceInfo {
  /** Source id as the engine knows it (e.g. 'tekken3'). */
  id: string;
  /** Human source-game label from the registry. */
  sourceGame: string;
  /** Moves registered for this source. */
  moves: number;
}

export interface MovesetIndexEntry {
  /** Lowercase roster key (e.g. 'pantera'). */
  key: string;
  name: string;
  /** Per-game sources, registry order. First = engine default unless DEFAULTS says otherwise. */
  sources: MovesetSourceInfo[];
  /** The source the engine plays by default (the moveset brick's DEFAULTS table). */
  defaultSource: string;
}

export const MOVESET_SOURCES_INDEX: Record<string, MovesetIndexEntry> = {
  "o_godd_damme": {
    key: "o_godd_damme",
    name: "O. Godd Damme",
    sources: [
    { id: "no_mercy", sourceGame: "WWF No Mercy (N64, 2000)", moves: 5 },
    ],
    defaultSource: "no_mercy",
  },
  "pantera": {
    key: "pantera",
    name: "Pantera",
    sources: [
    { id: "tekken3", sourceGame: "Tekken 3 (King)", moves: 361 },
    { id: "tekken7", sourceGame: "Tekken 7 (King)", moves: 166 },
    { id: "tekken5_dw", sourceGame: "Tekken 5: Devil Within (Pantera)", moves: 54 },
    { id: "western_heart", sourceGame: "Western Heart (owner originals)", moves: 5 },
    { id: "tekken8", sourceGame: "Tekken 8 (King)", moves: 9 },
    ],
    defaultSource: "tekken3",
  },
  "perk_spangled": {
    key: "perk_spangled",
    name: "Perk Spangled",
    sources: [
    { id: "no_mercy", sourceGame: "WWF No Mercy (N64, 2000)", moves: 5 },
    ],
    defaultSource: "no_mercy",
  },
  "stone_core": {
    key: "stone_core",
    name: "Stone Core",
    sources: [
    { id: "no_mercy", sourceGame: "WWF No Mercy (N64, 2000)", moves: 5 },
    ],
    defaultSource: "no_mercy",
  },
  "wildebeest": {
    key: "wildebeest",
    name: "Wildebeest",
    sources: [
    { id: "no_mercy", sourceGame: "WWF No Mercy (N64, 2000)", moves: 5 },
    { id: "bannon", sourceGame: "Bannon", moves: 5 },
    ],
    defaultSource: "no_mercy",
  },
  "yukihyo": {
    key: "yukihyo",
    name: "Yukihy\u014d",
    sources: [
    { id: "tekken3", sourceGame: "Tekken 3 (King bank)", moves: 166 },
    { id: "tekken7", sourceGame: "Tekken 7 (King)", moves: 166 },
    { id: "western_heart", sourceGame: "Western Heart (owner originals)", moves: 2 },
    { id: "tekken8", sourceGame: "Tekken 8 (King)", moves: 73 },
    ],
    defaultSource: "tekken3",
  },
};

/** Per-game moveset sources for a wrestler (any key case). Empty when the
 *  wrestler has no registry entry — their moves are the roster default +
 *  procedural moves, and Classic (procedural) is the only alternate. */
export function movesetSourcesFor(key: string): MovesetSourceInfo[] {
  return MOVESET_SOURCES_INDEX[key.toLowerCase()]?.sources ?? [];
}

/** The engine's default moveset source for a wrestler, or null. */
export function defaultMovesetSource(key: string): string | null {
  return MOVESET_SOURCES_INDEX[key.toLowerCase()]?.defaultSource ?? null;
}
