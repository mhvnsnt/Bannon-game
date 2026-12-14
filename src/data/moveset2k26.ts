// src/data/moveset2k26.ts
// The FULL 2K26 moveset data layer for Bannon: 673 wrestlers x 358 slots,
// decoded from WWE 2K26 v1.06's real files (CharMoveSetDataTable.jsfb +
// CAMMoveData.jsfb), plus the hand-built Pancrase 3.
//
// THE 109-SLOT CURATED VIEW IS UNTOUCHED. Bannon's playable editor still runs
// on moveset2k.ts (109 slots, 19 paybacks) — this file is the FULL data layer
// underneath it. The bridge between the two is deriveCuratedMoveset(): it
// folds a 358-slot moveset down onto the 109 curated slots, first-fit, by
// the slot map in assets/moves/moveset-2k26/slot-map.json. The moveset JSONs
// already carry their derived view (moveset_2k26_shape.curated_109); this
// function re-derives it live when a moveset changes.
//
// Plain language throughout: Mars reads these files. No jargon without a
// plain explanation next to it.
//
// Source: moveset-library-2k SPEC.md (~/workspace/moveset-library-2k/SPEC.md).
// Build: ~/workspace/bannon-2k26-movesets/scripts/build_library.py
// Data: assets/moves/moveset-2k26/ (2k26-moves.json, slot-map.json,
// roster-2k26.json, movesets/2k26/*.json, movesets/pancrase/*.json, index.json)
// MoveSetPatch.jsfb (the game's conditional moveset patch, 9 records) is
// folded into the moveset files — see moveset-patch.json in the same folder.

import { MOVESET_SLOTS } from './moveset2k';
import rosterJson from '../../assets/moves/moveset-2k26/roster-2k26.json';
import slotMapJson from '../../assets/moves/moveset-2k26/slot-map.json';

// The 673 moveset files load on demand, one at a time — never bundled.
// Vite turns this glob into lazy imports: picking a wrestler fetches only
// that wrestler's file.
const MOVESET_MODULES = import.meta.glob('../../assets/moves/moveset-2k26/movesets/2k26/*.json');
const PANCRASE_MODULES = import.meta.glob('../../assets/moves/moveset-2k26/movesets/pancrase/*.json');

// ---------------------------------------------------------------------------
// Types — these mirror the JSON files exactly.
// ---------------------------------------------------------------------------

/** Why a move has no display name. TBD = 2K's placeholder (real move, name
 * lives in a string table we haven't pulled yet). Unnamed = no name in the
 * file at all. Unresolved = the slot references a move ID that isn't in
 * 2K26's move database at all (39 IDs, 93 slots). */
export type Move2K26NameStatus = 'named' | 'tbd' | 'unnamed' | 'unresolved';

/** One filled slot in a 358-slot moveset. */
export interface Moveset2K26Slot {
    /** 2K26 slot index, 0-357. The same index means the same situation for
     * every wrestler — exactly like 2K19's fixed-position .moveset format. */
    slot: number;
    /** The 2K26 move ID (CAMMoveData f1). */
    move_id: number;
    /** Display name from the library, or null for TBD/unnamed/unresolved. */
    display_name: string | null;
    name_status: Move2K26NameStatus;
    /** How many CAMMoveData records share this move ID (animation variants). */
    variant_records: number;
    /** What situation this slot is — inferred from the moves assigned there
     * across all 673 wrestlers (see slot-map.json; the official map lives in
     * 2K's Create-A-Moveset UI files, not pulled yet). */
    situation: string;
    /** Bannon 109-slot IDs this 2K26 slot can feed (the bridge). Empty when
     * no Bannon slot exists for this range yet (system / tag / unused). */
    bannon_slots: string[];
    /** Raw slot fields, only when present in the file. Meanings open. */
    f1?: number;
    f2?: number;
    f3?: number;
    f4?: number;
}

/** One wrestler's full 2K26 moveset (SPEC §4.2 shape). */
export interface Moveset2K26 {
    format: string;
    /** Wrestler name, or null when no verified name exists yet (647 of 673 —
     * names live in CharacterMapping.jsfb / the Sdb string tables, not
     * pulled locally). Never guessed. */
    wrestler: string | null;
    wrestler_name_source: string | null;
    char_id_2k26: number;
    source_moveset: { game: string; game_full: string; source_file: string };
    /** Present only on the 38 files MoveSetPatch.jsfb changed (2026-11-22,
     * lane (c)): the game's conditional patch, applied at build time —
     * each entry records one slot the patch rewrote (from -> to move ID).
     * The full decode + application record lives in
     * assets/moves/moveset-2k26/moveset-patch.json. */
    moveset_patch_applied?: { slot: number; from_move_id: number; to_move_id: number; to_display_name: string | null; source: string }[];
    moveset_2k26_shape: {
        slots_total: 358;
        slots_assigned: number;
        /** Only assigned slots are listed — empty slots stay empty, exactly
         * like 2K26 itself (it leaves ~35% empty per wrestler). */
        slots: Moveset2K26Slot[];
        assigned_moves_36: { index: number; move_id: number; display_name: string | null; name_status: Move2K26NameStatus }[];
        assigned_moves_36_note: string;
        /** The 5-value vector (IDs 29100-29125): NOT move IDs. Purpose open. */
        combo_linkers_f1: number[];
        combo_linkers_note: string;
        /** The 2-value vector: small IDs, consistent with the 2 payback
         * slots. Not proven. */
        paybacks_f5: number[];
        paybacks_note: string;
        f3: number[];
        f6: number[];
        vectors_note: string;
        /** The Bannon 109-slot curated view, derived at build time:
         * Bannon slot id -> 2K26 slot index. */
        curated_109: Record<string, number>;
        curated_109_filled: number;
        curated_109_note: string;
        note: string;
    };
}

/** One row of the 2K26 roster index. */
export interface Moveset2K26RosterEntry {
    char_id: number;
    name: string | null;
    slots_assigned: number;
    curated_109_filled: number;
    /** Path under assets/moves/moveset-2k26/, e.g. "movesets/2k26/312_cm_punk.json". */
    file: string;
}

/** One 2K26 slot's situation + bridge info (from slot-map.json). */
export interface Slot2K26Info {
    slot: number;
    situation: string;
    bannon_slots: string[];
    /** spec-1.4 = matches the spec table; derived = inferred from the top
     * assigned moves at these slots. */
    confidence: 'spec-1.4' | 'derived';
}

// ---------------------------------------------------------------------------
// The roster + the slot map (small files, bundled with the app).
// ---------------------------------------------------------------------------

interface RosterDoc {
    counts: { wrestlers: number; named: number; unnamed: number };
    wrestlers: Moveset2K26RosterEntry[];
}

interface SlotMapDoc {
    ranges: { slots: [number, number]; situation: string; bannon_slots: string[]; confidence: string }[];
    slots: Slot2K26Info[];
}

const ROSTER = (rosterJson as unknown as RosterDoc).wrestlers;
const SLOT_MAP = slotMapJson as unknown as SlotMapDoc;

/** All 673 wrestlers with 2K26 movesets, by charId. */
export const MOVESET_2K26_ROSTER: Moveset2K26RosterEntry[] = ROSTER;

/** Roster lookup by charId. */
export const MOVESET_2K26_ROSTER_BY_ID: Record<number, Moveset2K26RosterEntry> = Object.fromEntries(
    ROSTER.map((r) => [r.char_id, r]),
);

/** The 358-slot situation + bridge table (one entry per slot index). */
export const SLOT_MAP_2K26: Slot2K26Info[] = SLOT_MAP.slots;

/** The slot ranges the map is built from (situation + Bannon bridge). */
export const SLOT_RANGES_2K26 = SLOT_MAP.ranges;

/** How many wrestlers have a verified name (26) vs charId-only (647). */
export const MOVESET_2K26_ROSTER_COUNTS = (rosterJson as unknown as RosterDoc).counts;

/** Display label for a roster entry: the name when verified, else the charId. */
export function wrestlerLabel(entry: Moveset2K26RosterEntry): string {
    return entry.name ?? `Wrestler #${entry.char_id}`;
}

/** Display label for a loaded moveset. */
export function movesetLabel(moveset: Moveset2K26): string {
    return moveset.wrestler ?? `Wrestler #${moveset.char_id_2k26}`;
}

// ---------------------------------------------------------------------------
// Loading one moveset at a time.
// ---------------------------------------------------------------------------

function moduleKeyFor(file: string): string {
    // Glob keys are relative to this file: ../../assets/moves/moveset-2k26/<file>
    return `../../assets/moves/moveset-2k26/${file}`;
}

async function loadJsonModule<T>(modules: Record<string, () => Promise<unknown>>, key: string): Promise<T> {
    const loader = modules[key];
    if (!loader) throw new Error(`No moveset file at ${key}`);
    const mod = await loader() as { default?: T } | T;
    return (mod as { default?: T }).default ?? (mod as T);
}

/** Load one wrestler's full 358-slot moveset by 2K26 charId. */
export async function loadMoveset2K26(charId: number): Promise<Moveset2K26> {
    const entry = MOVESET_2K26_ROSTER_BY_ID[charId];
    if (!entry) throw new Error(`No 2K26 moveset for charId ${charId}`);
    return loadJsonModule<Moveset2K26>(MOVESET_MODULES, moduleKeyFor(entry.file));
}

/** Load one of the hand-built Pancrase movesets (funaki / suzuki / takahashi). */
export async function loadPancraseMoveset(who: 'funaki' | 'suzuki' | 'takahashi'): Promise<unknown> {
    return loadJsonModule(PANCRASE_MODULES, moduleKeyFor(`movesets/pancrase/${who}.json`));
}

// ---------------------------------------------------------------------------
// The bridge: 358 slots -> the 109-slot curated view.
// ---------------------------------------------------------------------------

/** Taunt slots prefer moves whose name matches their kind. */
const TAUNT_KEYWORDS: Record<string, string[]> = {
    taunt_wakeup: ['Wake Up', 'Fired Up'],
    taunt_opponent: ['Smack Talk', 'Bring It On', 'Seductive', 'Taunt'],
    taunt_crowd: ['Crowd Approval', 'Arms Raised', 'Finger Point', 'Hold Up', 'Muscle Flex', 'Arms Spread', 'Gesture Toward Crowd'],
    taunt_favorite: [],
};

/**
 * Derive the 109-slot curated view from a full 358-slot moveset.
 *
 * Rule (documented, same as the build script's derive_curated_109):
 * walk the Bannon slots in moveset2k.ts order; each takes the first assigned
 * 2K26 slot in its range that no earlier Bannon slot took. Taunt slots
 * prefer moves whose name matches their kind (Wake Up -> wakeup, etc.).
 * 2K26 reuses move IDs freely within a moveset (663/673 wrestlers do it),
 * so one 2K26 slot feeds at most one Bannon slot here — the same move can
 * still appear twice if it sits in two different 2K26 slots.
 *
 * Returns Bannon slot id -> 2K26 slot index. 18 Bannon slots have no 2K26
 * range (whips, match-type, stand/hold subs, comeback, dirty, pre-attack,
 * foot catch, slingshot) and can never fill from 2K26 data — the ceiling
 * is 91 of 109.
 */
export function deriveCuratedMoveset(moveset: Moveset2K26): Record<string, number> {
    const bySlot = new Map<number, Moveset2K26Slot>();
    for (const s of moveset.moveset_2k26_shape.slots) bySlot.set(s.slot, s);
    const bannonTo2K26 = new Map<string, number[]>();
    for (const info of SLOT_MAP_2K26) {
        for (const b of info.bannon_slots) {
            const list = bannonTo2K26.get(b) ?? [];
            list.push(info.slot);
            bannonTo2K26.set(b, list);
        }
    }
    const used = new Set<number>();
    const out: Record<string, number> = {};
    for (const slotDef of MOVESET_SLOTS) {
        const b = slotDef.id;
        const cands = (bannonTo2K26.get(b) ?? []).filter((i) => bySlot.has(i) && !used.has(i));
        if (cands.length === 0) continue;
        const kws = TAUNT_KEYWORDS[b];
        if (kws && kws.length > 0) {
            cands.sort((a, c) => {
                const nameA = bySlot.get(a)?.display_name ?? '';
                const nameC = bySlot.get(c)?.display_name ?? '';
                const hitA = kws.some((k) => nameA.includes(k)) ? 0 : 1;
                const hitC = kws.some((k) => nameC.includes(k)) ? 0 : 1;
                return hitA - hitC || a - c;
            });
        }
        const pick = cands[0];
        used.add(pick);
        out[b] = pick;
    }
    return out;
}

// ---------------------------------------------------------------------------
// Display helpers.
// ---------------------------------------------------------------------------

/** Group a moveset's assigned slots by situation, in slot order. */
export function groupSlotsBySituation(moveset: Moveset2K26): { situation: string; slots: Moveset2K26Slot[] }[] {
    const groups = new Map<string, Moveset2K26Slot[]>();
    for (const s of moveset.moveset_2k26_shape.slots) {
        const list = groups.get(s.situation) ?? [];
        list.push(s);
        groups.set(s.situation, list);
    }
    return [...groups.entries()].map(([situation, slots]) => ({ situation, slots }));
}

/** The move in a 2K26 slot, by index — for reading curated_109 entries. */
export function slotAt(moveset: Moveset2K26, slotIndex: number): Moveset2K26Slot | null {
    return moveset.moveset_2k26_shape.slots.find((s) => s.slot === slotIndex) ?? null;
}

/** Plain-language label for a name status, for the UI. */
export function nameStatusLabel(status: Move2K26NameStatus): string {
    switch (status) {
        case 'named': return '';
        case 'tbd': return 'name not in the files yet';
        case 'unnamed': return 'no name in the files';
        case 'unresolved': return 'move ID not in 2K26\'s move database';
    }
}
