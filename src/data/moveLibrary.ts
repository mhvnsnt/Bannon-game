// src/data/moveLibrary.ts
// Loads the real move catalogue (assets/moves/bannon_move_library.json)
// into the UMovesetLibraryAsset shape the Creation Suite already uses.
//
// HOW THE CATALOGUE IS LOADED: the HTML match engine loads this same file
// at runtime with BANNON_MOVE_LIBRARY.load (a fetch of the JSON manifest
// from assets/moves/). The React Creation Suite never loaded it at all —
// MovesetBrowser used hand-written mock moves. This module is the React
// side's loader: a static JSON import (Vite bundles it; tsconfig has
// resolveJsonModule on), converted once into typed move assets. Same file,
// same moves, both sides of the game.
//
// Every catalogue entry maps to a REAL engine key (pos / dive / sub / pin /
// action) that the physics routes through resolveGrapPos — see
// docs/MOVESET_2K.md for the verified key lists.

import { EOpponentState, EFacing, ELocation, EUnlockState, UMovesetLibraryAsset } from './schemas';
import libraryJson from '../../assets/moves/bannon_move_library.json';

/** One raw entry from bannon_move_library.json. */
export interface RawMoveEntry {
    name: string;
    pos?: string;
    dive?: string;
    sub?: string;
    pin?: string;
    action?: string;
    taunt?: 'crowd' | 'opponent' | 'wakeup' | 'favorite';
    kind?: string;
    mode?: 'front' | 'rear';
    from: string;
    style?: string[];
    deliver?: string;
    limb?: string;
    power?: number;
    desc?: string;
    dirty?: boolean;
    showmanship?: boolean;
}

interface RawMoveLibrary {
    _styles?: string[];
    _positions?: string[];
    grapples?: RawMoveEntry[];
    dives?: RawMoveEntry[];
    submissions?: RawMoveEntry[];
    strikes?: RawMoveEntry[];
    ground?: RawMoveEntry[];
    pins?: RawMoveEntry[];
    taunts?: RawMoveEntry[];
    positions?: RawMoveEntry[];
}

const LIBRARY = libraryJson as unknown as RawMoveLibrary;

/** The fighting styles the catalogue knows about. */
export const MOVE_STYLES: string[] = LIBRARY._styles ?? [
    'technical', 'powerhouse', 'highFlyer', 'brawler', 'striker',
    'lucha', 'mma', 'hardcore', 'oldSchool', 'showman',
];

/** Turn a move name into its stable id: "Deadlift German" -> "deadlift_german". */
export function slugifyMoveName(name: string): string {
    return name.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '');
}

function positionGroupFor(from: string): string {
    switch (from) {
        case 'STANDING_FRONT':
        case 'STANDING_REAR':
            return 'Standing';
        case 'GROUNDED_HEAD':
        case 'GROUNDED_LEG':
        case 'GROUNDED_LEGS':
        case 'GROUNDED_SIDE':
        case 'GROUNDED':
            return 'Ground';
        case 'CORNER':
            return 'Corner';
        case 'TOP_ROPE':
        case 'MIDDLE_ROPE':
            return 'Top Rope';
        case 'SPRINGBOARD':
            return 'Springboard';
        case 'APRON':
            return 'Apron';
        case 'ROPE_REBOUND':
        case 'RUNNING':
            return 'Running';
        default:
            return 'Standing';
    }
}

/** The MoveClass values line up with the SUBTABS_MAP classes in
 * MovesetBrowser, so the old category pills keep working on real data. */
function moveClassFor(section: string, entry: RawMoveEntry): string {
    switch (section) {
        case 'grapples':
            if (entry.from === 'CORNER') return 'Standing Corner';
            if (entry.from === 'TOP_ROPE') return 'Top Rope';
            return entry.mode === 'rear' ? 'Grapples Rear' : 'Grapples Front';
        case 'dives':
            if (entry.from === 'MIDDLE_ROPE') return 'Middle Rope';
            if (entry.from === 'SPRINGBOARD') return 'Standing Springboard';
            if (entry.from === 'APRON') return 'Dive to Outside';
            return 'Top Rope';
        case 'submissions':
            return 'Submissions';
        case 'strikes':
            if (entry.from === 'CORNER') return 'Standing Corner';
            if (entry.from === 'ROPE_REBOUND' || entry.from === 'RUNNING') return 'Running Strikes';
            if (entry.from.startsWith('GROUNDED')) return 'Face Up';
            return (entry.power ?? 40) < 45 ? 'Light Strikes' : 'Heavy Strikes';
        case 'ground':
            return 'Face Up';
        case 'pins':
            return 'Leverage Pin';
        case 'taunts':
            if (entry.taunt === 'opponent') return 'Opponent Taunt';
            if (entry.taunt === 'wakeup') return 'Wake-up Taunt';
            return 'Crowd Taunt';
        case 'positions':
            return 'Position';
        default:
            return 'All Moves';
    }
}

function stateGatingFor(entry: RawMoveEntry): Pick<UMovesetLibraryAsset, 'RequiredOpponentState' | 'RequiredFacing' | 'RequiredLocation'> {
    const facing: EFacing | undefined = entry.mode === 'rear' ? EFacing.Rear : entry.mode === 'front' ? EFacing.Front : undefined;
    switch (entry.from) {
        case 'STANDING_FRONT':
            return { RequiredOpponentState: EOpponentState.Standing, RequiredFacing: EFacing.Front, RequiredLocation: ELocation.CenterRing };
        case 'STANDING_REAR':
            return { RequiredOpponentState: EOpponentState.Standing, RequiredFacing: EFacing.Rear, RequiredLocation: ELocation.CenterRing };
        case 'GROUNDED_HEAD':
        case 'GROUNDED_LEG':
        case 'GROUNDED_LEGS':
        case 'GROUNDED_SIDE':
        case 'GROUNDED':
            return { RequiredOpponentState: EOpponentState.GroundedFaceUp, RequiredFacing: facing, RequiredLocation: ELocation.CenterRing };
        case 'CORNER':
            return { RequiredOpponentState: EOpponentState.StunnedInCorner, RequiredFacing: facing, RequiredLocation: ELocation.Corner };
        case 'TOP_ROPE':
            return { RequiredOpponentState: EOpponentState.OnTopRope, RequiredFacing: facing, RequiredLocation: ELocation.TopRope };
        case 'MIDDLE_ROPE':
            return { RequiredFacing: facing, RequiredLocation: ELocation.TopRope };
        case 'APRON':
            return { RequiredOpponentState: EOpponentState.OnApron, RequiredFacing: facing, RequiredLocation: ELocation.Apron };
        case 'ROPE_REBOUND':
        case 'RUNNING':
            return { RequiredOpponentState: EOpponentState.Standing, RequiredFacing: facing, RequiredLocation: ELocation.NearRopes };
        case 'SPRINGBOARD':
            return { RequiredOpponentState: EOpponentState.Standing, RequiredFacing: facing, RequiredLocation: ELocation.NearRopes };
        default:
            return { RequiredFacing: facing };
    }
}

function staminaCostFor(section: string, entry: RawMoveEntry): number {
    if (typeof entry.power === 'number') {
        return Math.max(2, Math.min(45, Math.round(entry.power / 3)));
    }
    switch (section) {
        case 'submissions': return 15;
        case 'pins': return 5;
        case 'taunts': return 0;
        case 'positions': return 2;
        default: return 10;
    }
}

function convertEntry(section: string, entry: RawMoveEntry): UMovesetLibraryAsset {
    // Engine routing: the entry's own `kind` field says what the move IS
    // (a strike, a grapple...); pos / dive / sub / pin / action say which
    // engine key it routes through. An entry can be a strike that routes
    // through a pos key (e.g. Turnbuckle Choke -> CORNER_CHOKE), so kind
    // wins when it is present and the key fields are the fallback.
    const kindFromField =
        entry.kind === 'strike' ? 'strike' as const
        : entry.kind === 'grapple' ? 'pos' as const
        : entry.kind === 'dive' ? 'dive' as const
        : entry.kind === 'submission' ? 'sub' as const
        : entry.kind === 'pin' ? 'pin' as const
        : entry.kind === 'position' ? 'position' as const
        : entry.kind === 'taunt' ? 'taunt' as const
        : null;
    const engineKind = kindFromField
        ?? (entry.dive ? 'dive' as const
        : entry.sub ? 'sub' as const
        : entry.pin ? 'pin' as const
        : entry.action ? 'position' as const
        : entry.taunt ? 'taunt' as const
        : entry.pos ? 'pos' as const
        : 'strike' as const);
    const engineKey = entry.dive ?? entry.sub ?? entry.pin ?? entry.action ?? entry.taunt ?? entry.pos ?? null;
    return {
        MoveID: slugifyMoveName(entry.name),
        DisplayName: entry.name,
        PositionGroup: positionGroupFor(entry.from),
        MoveClass: moveClassFor(section, entry),
        // The engine drives moves through physics (resolveGrapPos), not
        // canned montages — this is a display/legacy field only.
        MoveMontage: `anim_${slugifyMoveName(entry.name)}`,
        PreviewThumbnail: '',
        StaminaCost: staminaCostFor(section, entry),
        UnlockState: EUnlockState.Unlocked,
        ...stateGatingFor(entry),
        Power: entry.power ?? null,
        Styles: entry.style ?? [],
        EngineKey: engineKey ?? undefined,
        EngineKind: engineKind,
        FromPosition: entry.from,
        Description: entry.desc ?? undefined,
        bDirty: entry.dirty === true,
        bShowmanship: entry.showmanship === true,
        TauntKind: entry.taunt,
        Limb: entry.limb,
    };
}

const SECTIONS: (keyof RawMoveLibrary)[] = [
    'grapples', 'dives', 'submissions', 'strikes', 'ground', 'pins', 'taunts', 'positions',
];

/** Load the whole catalogue as typed move assets. Safe to call repeatedly —
 * the result is built once and cached. */
let cachedLibrary: UMovesetLibraryAsset[] | null = null;

export function loadMoveLibrary(): UMovesetLibraryAsset[] {
    if (cachedLibrary) return cachedLibrary;
    const seen = new Set<string>();
    const moves: UMovesetLibraryAsset[] = [];
    for (const section of SECTIONS) {
        for (const entry of (LIBRARY[section] as RawMoveEntry[] | undefined) ?? []) {
            const asset = convertEntry(section, entry);
            if (seen.has(asset.MoveID)) {
                console.warn(`[moveLibrary] duplicate move id ignored: ${asset.MoveID} (${entry.name})`);
                continue;
            }
            seen.add(asset.MoveID);
            moves.push(asset);
        }
    }
    cachedLibrary = moves;
    return moves;
}

/** The full catalogue, loaded once. */
export const MOVE_LIBRARY: UMovesetLibraryAsset[] = loadMoveLibrary();

export const MOVE_LIBRARY_BY_ID: Record<string, UMovesetLibraryAsset> = Object.fromEntries(
    MOVE_LIBRARY.map((m) => [m.MoveID, m]),
);

export function getMoveById(moveId: string | null | undefined): UMovesetLibraryAsset | null {
    if (!moveId) return null;
    return MOVE_LIBRARY_BY_ID[moveId] ?? null;
}

/** All move ids in the catalogue — for validating a moveset against it. */
export function moveIdSet(): Set<string> {
    return new Set(MOVE_LIBRARY.map((m) => m.MoveID));
}
