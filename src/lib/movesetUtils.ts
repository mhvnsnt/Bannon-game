import { UMovesetLibraryAsset, EOpponentState, EFacing, ELocation, EDirectionalVariant } from '../data/schemas';
import {
    AISettings, ComboChain, ComboEnderType, COMBO_ENDER_TYPES, DEFAULT_AI_SETTINGS,
    MAX_FINISHERS, MAX_SIGNATURES, MovesetSlotDef, MovesetState, MOVESET_SLOT_MAP,
} from '../data/moveset2k';

export interface MovesetFilterArgs {
    requiredOpponentState?: EOpponentState;
    requiredFacing?: EFacing;
    requiredLocation?: ELocation;
    directionalVariant?: EDirectionalVariant;
}

/**
 * Filters a list of move assets to only those that match the requested state criteria.
 * This ensures the UI only shows moves that are valid for the specific state-gating of a slot.
 */
export function filterAvailableMoves(
    moves: UMovesetLibraryAsset[],
    filterArgs: MovesetFilterArgs
): UMovesetLibraryAsset[] {
    return moves.filter(move => {
        // If a move does not define a requirement, it is considered unrestricted for that axis.
        // If it does define a requirement, it must match the requested filter exactly (if a filter is provided).

        if (filterArgs.requiredOpponentState && move.RequiredOpponentState) {
            if (move.RequiredOpponentState !== filterArgs.requiredOpponentState) return false;
        }

        if (filterArgs.requiredFacing && move.RequiredFacing) {
            if (move.RequiredFacing !== filterArgs.requiredFacing) return false;
        }

        if (filterArgs.requiredLocation && move.RequiredLocation) {
            if (move.RequiredLocation !== filterArgs.requiredLocation) return false;
        }

        if (filterArgs.directionalVariant && move.DirectionalVariant) {
            if (move.DirectionalVariant !== filterArgs.directionalVariant) return false;
        }

        return true;
    });
}

// ---------------------------------------------------------------------------
// 2K slot helpers — which moves are allowed in a slot, and what is assigned.
// ---------------------------------------------------------------------------

/** True when this move is allowed in this slot (position, kind, power,
 * dirty/showmanship flags, taunt kind, limb — all must match). */
export function isMoveValidForSlot(move: UMovesetLibraryAsset, slot: MovesetSlotDef): boolean {
    const f = slot.filter;
    if (f.from && f.from.length > 0) {
        if (!move.FromPosition || !f.from.includes(move.FromPosition)) return false;
    }
    if (f.kinds && f.kinds.length > 0) {
        if (!move.EngineKind || !f.kinds.includes(move.EngineKind)) return false;
    }
    const power = move.Power ?? null;
    if (typeof f.maxPower === 'number' && power !== null && power > f.maxPower) return false;
    if (typeof f.minPower === 'number' && power !== null && power < f.minPower) return false;
    if (f.dirtyOnly && !move.bDirty) return false;
    if (f.showmanshipOnly && !move.bShowmanship) return false;
    if (f.tauntKind && move.TauntKind !== f.tauntKind) return false;
    if (f.limb && move.Limb !== f.limb) return false;
    return true;
}

/** Every catalogue move that is allowed in a slot. */
export function movesForSlot(moves: UMovesetLibraryAsset[], slot: MovesetSlotDef): UMovesetLibraryAsset[] {
    return moves.filter((m) => isMoveValidForSlot(m, slot));
}

/** Plain-language reason a move cannot go in a slot, or null when it can. */
export function slotAssignmentError(
    move: UMovesetLibraryAsset,
    slot: MovesetSlotDef,
): string | null {
    if (isMoveValidForSlot(move, slot)) return null;
    const f = slot.filter;
    if (f.dirtyOnly) return `${move.DisplayName ?? move.MoveID} is not a dirty move — this slot only takes rule-breaking tricks.`;
    if (f.showmanshipOnly) return `${move.DisplayName ?? move.MoveID} is not a show-off move — this slot only takes flashy crowd-pleasers.`;
    if (f.tauntKind) return `${move.DisplayName ?? move.MoveID} is not a ${f.tauntKind} taunt.`;
    if (f.limb) return `${move.DisplayName ?? move.MoveID} does not attack the ${f.limb}.`;
    if (f.kinds && f.kinds.length > 0) return `${move.DisplayName ?? move.MoveID} is the wrong kind of move for ${slot.label}.`;
    return `${move.DisplayName ?? move.MoveID} does not fit ${slot.label} — wrong position or wrong power.`;
}

/** The move assigned to a slot, looked up in the catalogue (null = empty). */
export function assignedMove(
    state: MovesetState,
    slotId: string,
    byId: Record<string, UMovesetLibraryAsset>,
): UMovesetLibraryAsset | null {
    const moveId = state.slots[slotId];
    if (!moveId) return null;
    return byId[moveId] ?? null;
}

/** How many slots are filled (out of all non-signature/finisher slots). */
export function countFilledSlots(state: MovesetState): { filled: number; total: number } {
    const slotIds = Object.keys(MOVESET_SLOT_MAP).filter(
        (id) => MOVESET_SLOT_MAP[id].category !== 'signatures' && MOVESET_SLOT_MAP[id].category !== 'finisher',
    );
    const filled = slotIds.filter((id) => !!state.slots[id]).length;
    return { filled, total: slotIds.length };
}

export function signatureCount(state: MovesetState): number {
    return state.signatures.filter(Boolean).length;
}

export function finisherCount(state: MovesetState): number {
    return state.finishers.filter(Boolean).length;
}

export function signatureCounterLabel(state: MovesetState): string {
    return `SIG ${signatureCount(state)}/${MAX_SIGNATURES}`;
}

export function finisherCounterLabel(state: MovesetState): string {
    return `FIN ${finisherCount(state)}/${MAX_FINISHERS}`;
}

// ---------------------------------------------------------------------------
// AI settings — defaults and per-slot lookup.
// Slots with no stored settings use the default (normal / normal / anytime).
// ---------------------------------------------------------------------------

export function defaultAISettings(): AISettings {
    return { ...DEFAULT_AI_SETTINGS };
}

export function aiSettingsFor(state: MovesetState, slotId: string): AISettings {
    return state.aiSettings[slotId] ?? defaultAISettings();
}

export function setAISettings(
    state: MovesetState,
    slotId: string,
    patch: Partial<AISettings>,
): MovesetState {
    const next = { ...aiSettingsFor(state, slotId), ...patch };
    const isDefault =
        next.priority === DEFAULT_AI_SETTINGS.priority &&
        next.repetition === DEFAULT_AI_SETTINGS.repetition &&
        next.timing === DEFAULT_AI_SETTINGS.timing;
    const aiSettings = { ...state.aiSettings };
    if (isDefault) {
        delete aiSettings[slotId]; // keep the save small: defaults are not stored
    } else {
        aiSettings[slotId] = next;
    }
    return { ...state, aiSettings };
}

// ---------------------------------------------------------------------------
// Combo helpers.
// ---------------------------------------------------------------------------

/** Plain-language label for one chain step. */
export function comboStepLabel(step: 'light' | 'heavy'): string {
    return step === 'light' ? 'Light' : 'Heavy';
}

/** "Light → Light → Heavy" — how a chain reads in the editor. */
export function comboChainLabel(chain: ComboChain): string {
    if (chain.steps.length === 0) return 'Empty chain';
    return chain.steps.map(comboStepLabel).join(' → ');
}

export function comboEnderLabel(ender: ComboEnderType): string {
    return COMBO_ENDER_TYPES.find((t) => t.id === ender)?.label ?? ender;
}

/** Plain-language problems with one chain; empty = good. */
export function validateCombo(chain: ComboChain): string[] {
    const issues: string[] = [];
    if (chain.steps.length === 0 && !chain.enderMoveId) return issues;
    if (chain.steps.length > 0 && chain.steps.length < 2) {
        issues.push(`${chain.name} needs at least 2 hits in the chain.`);
    }
    if (chain.steps.length > 4) {
        issues.push(`${chain.name} has too many hits — 4 at most.`);
    }
    if (chain.steps.length > 0 && chain.steps[0] !== 'light') {
        issues.push(`${chain.name} must start with a light attack.`);
    }
    if (chain.steps.length > 0 && !chain.enderMoveId) {
        issues.push(`${chain.name} has a chain but no ender move picked.`);
    }
    return issues;
}

/** Moves that can be the ender of a chain, by ender type. */
export function movesForComboEnder(moves: UMovesetLibraryAsset[], ender: ComboEnderType): UMovesetLibraryAsset[] {
    switch (ender) {
        case 'stun_strike':
        case 'knockdown_strike':
            return moves.filter((m) => m.EngineKind === 'strike');
        case 'ko_strike':
            return moves.filter((m) => m.EngineKind === 'strike' && (m.Power ?? 0) >= 50);
        case 'technical_takedown':
            return moves.filter((m) => m.EngineKind === 'pos' && (m.Power ?? 0) <= 74);
        case 'light_grapple':
            return moves.filter((m) => m.EngineKind === 'pos' && (m.Power ?? 0) <= 74);
        case 'heavy_grapple':
            return moves.filter((m) => m.EngineKind === 'pos' && (m.Power ?? 0) > 74);
        case 'submission':
            return moves.filter((m) => m.EngineKind === 'sub');
        default:
            return moves;
    }
}
