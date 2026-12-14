// src/data/moveset2k.ts
// The 2K moveset system for Bannon: every slot a wrestler can fill, the combo
// chains, the signature/finisher meters, the paybacks, and the AI settings
// that tell the computer how to wrestle in character.
//
// Plain language throughout: this file is the moveset editor's brain, and
// Mars reads these files. No jargon without a plain explanation next to it.
//
// Modelled on WWE 2K25/2K26's Create-a-Moveset editor (see docs/MOVESET_2K.md
// and the teardown report), with Bannon's own pieces layered on top:
// combos + paybacks + taunts get their own rows in the editor, and every move
// list has search, sorting and filters — the things 2K's editor is missing.

import { EPaybackEffect, PaybackSystem } from './schemas';

// ---------------------------------------------------------------------------
// Categories — the left-hand list in the 2K moveset menu (see the reference
// screenshot: STANDING / GROUND / CORNER / ROPE / IRISH WHIP / APRON /
// SIGNATURES / FINISHER / DIVING / SPRINGBOARD / HOLDS / MATCH TYPE /
// OTHER ATTACKS / PRE-MATCH). COMBOS, PAYBACKS and TAUNTS are Bannon rows:
// 2K buries those in sub-menus; Bannon puts them on the main list.
// ---------------------------------------------------------------------------

export type Move2KCategoryId =
    | 'standing' | 'ground' | 'corner' | 'rope' | 'irish_whip' | 'apron'
    | 'signatures' | 'finisher' | 'diving' | 'springboard' | 'holds'
    | 'match_type' | 'other_attacks' | 'pre_match'
    | 'combos' | 'paybacks' | 'taunts';

export interface Move2KCategory {
    id: Move2KCategoryId;
    /** Label shown in the left list, exactly like 2K. */
    label: string;
    /** One plain line explaining what this row is for. */
    plain: string;
    /** The sub-panels inside this category (the second panel in 2K). */
    subpanels: string[];
    /** True for the rows Bannon adds on top of 2K's list. */
    bannonExtra?: boolean;
}

export const MOVESET_2K_CATEGORIES: Move2KCategory[] = [
    { id: 'standing', label: 'STANDING', plain: 'Both wrestlers on their feet: strikes, running attacks, grapples from the front and back.', subpanels: ['FRONT', 'REAR', 'CARRY', 'FOOT CATCH', 'LEVERAGE PIN'] },
    { id: 'ground', label: 'GROUND', plain: 'The opponent is down on the mat: strikes and grapples on a face-up, face-down or seated opponent.', subpanels: ['FACE UP', 'FACE DOWN', 'SEATED'] },
    { id: 'corner', label: 'CORNER', plain: 'The opponent is stuck in the corner: corner grapples, corner strikes, and moves off the top rope.', subpanels: ['STANDING', 'TOP ROPE'] },
    { id: 'rope', label: 'ROPE', plain: 'The opponent is leaning on the ropes, or you are bouncing off them.', subpanels: ['LEANING', 'REBOUND'] },
    { id: 'irish_whip', label: 'IRISH WHIP', plain: 'Throwing the opponent into the ropes — and what you do when they come running back.', subpanels: ['WHIP'] },
    { id: 'apron', label: 'APRON', plain: 'Moves on the edge of the ring: attacking from the ring to the apron, and from the apron back in.', subpanels: ['FROM RING', 'FROM APRON'] },
    { id: 'signatures', label: 'SIGNATURES', plain: 'Your big bread-and-butter moves — 5 slots on their own meter.', subpanels: ['SLOTS'] },
    { id: 'finisher', label: 'FINISHER', plain: 'The match-enders — 5 slots on their own meter, plus one Super Finisher.', subpanels: ['SLOTS'] },
    { id: 'diving', label: 'DIVING', plain: 'Flying off the top rope, the middle rope, or the barricade onto the opponent.', subpanels: ['TOP ROPE', 'OUTSIDE'] },
    { id: 'springboard', label: 'SPRINGBOARD', plain: 'Bouncing off the ropes into a move — standing, running, from the corner, or out to the floor.', subpanels: ['SPRINGBOARD'] },
    { id: 'holds', label: 'HOLDS', plain: 'Submission holds and working holds: the moves that bend a body part or wear the opponent down.', subpanels: ['STANDING', 'GROUND', 'WORKING'] },
    { id: 'match_type', label: 'MATCH TYPE', plain: 'Moves that only make sense in special matches: ladders, cages, tables, weapons, battle royals.', subpanels: ['MATCH'] },
    { id: 'other_attacks', label: 'OTHER ATTACKS', plain: 'Everything else: running attacks, comeback sequences, show-off moves, dirty tricks, and drag attacks.', subpanels: ['RUNNING', 'SHOWMANSHIP', 'DIRTY', 'DRAG'] },
    { id: 'pre_match', label: 'PRE-MATCH', plain: 'What happens before the bell: the pre-match taunt, the pre-match attack, the pose.', subpanels: ['PRE-MATCH'] },
    { id: 'combos', label: 'COMBOS', plain: 'Your 30 chained attack sequences — light and heavy hits ending in a big finish.', subpanels: ['CHAINS'], bannonExtra: true },
    { id: 'paybacks', label: 'PAYBACKS', plain: 'Your two comeback abilities — the one-shot tricks that turn a match around.', subpanels: ['SLOTS'], bannonExtra: true },
    { id: 'taunts', label: 'TAUNTS', plain: 'How you play to the crowd, mock the opponent, and wake yourself up.', subpanels: ['TAUNTS'], bannonExtra: true },
];

// The old CreationSuite subcategory ids, mapped to the 2K category they open.
// The MovesetBrowser still accepts activeSubcategoryId and lands on the
// matching 2K row, so nothing that embeds it has to change.
export const SUBCATEGORY_TO_2K_CATEGORY: Record<string, Move2KCategoryId> = {
    moves_standing: 'standing',
    moves_running: 'standing',
    moves_ground: 'ground',
    moves_corner: 'corner',
    moves_rope: 'rope',
    moves_springboard: 'springboard',
    moves_outside: 'other_attacks',
    moves_signatures: 'signatures',
    moves_paybacks: 'paybacks',
    moves_taunts: 'taunts',
    library: 'standing',
    editor: 'finisher',
};

// ---------------------------------------------------------------------------
// Slots — one slot is one situation. A moveset is a filled-in set of slots.
// Each slot says which moves are allowed in it, so the editor only ever
// offers moves that make sense there.
// ---------------------------------------------------------------------------

export type EngineKind = 'pos' | 'dive' | 'sub' | 'pin' | 'strike' | 'position' | 'taunt';
export type TauntKind = 'crowd' | 'opponent' | 'wakeup' | 'favorite';

/** Which catalogue moves are allowed in a slot. All checks are "must match". */
export interface SlotFilter {
    /** Catalogue `from` values allowed (STANDING_FRONT, CORNER, TOP_ROPE...). */
    from?: string[];
    /** Engine routing kinds allowed (grapple / dive / submission / strike / pin / taunt / position). */
    kinds?: EngineKind[];
    /** Only moves this strong or weaker (light moves). */
    maxPower?: number;
    /** Only moves at least this strong (heavy moves). */
    minPower?: number;
    /** Only dirty moves (low blows, eye rakes — rule-breaker stuff). */
    dirtyOnly?: boolean;
    /** Only show-off moves (flashy, crowd-pleasing). */
    showmanshipOnly?: boolean;
    /** Only taunts of this kind. */
    tauntKind?: TauntKind;
    /** Only holds that attack this body part. */
    limb?: string;
}

export interface MovesetSlotDef {
    id: string;
    category: Move2KCategoryId;
    /** Which second-panel group this slot sits under. */
    subpanel: string;
    /** Short label shown in the slot list. */
    label: string;
    /** One plain line: when does this move come out? */
    plain: string;
    filter: SlotFilter;
}

// Standing slots use the directional variants 2K has: pushing the stick in a
// direction while striking changes which strike comes out, so one slot holds
// several moves. We keep them as five slots per weight (neutral + 4 directions).
export const MOVESET_SLOTS: MovesetSlotDef[] = [
    // --- STANDING / FRONT ---
    { id: 'stand_light_neutral', category: 'standing', subpanel: 'FRONT', label: 'Light Strike', plain: 'Quick jab or chop while standing, no direction pressed.', filter: { from: ['STANDING_FRONT'], kinds: ['strike'], maxPower: 45 } },
    { id: 'stand_light_up', category: 'standing', subpanel: 'FRONT', label: 'Light Strike — Up', plain: 'Quick strike while pushing up on the stick.', filter: { from: ['STANDING_FRONT'], kinds: ['strike'], maxPower: 45 } },
    { id: 'stand_light_down', category: 'standing', subpanel: 'FRONT', label: 'Light Strike — Down', plain: 'Quick strike while pushing down on the stick.', filter: { from: ['STANDING_FRONT'], kinds: ['strike'], maxPower: 45 } },
    { id: 'stand_light_left', category: 'standing', subpanel: 'FRONT', label: 'Light Strike — Left', plain: 'Quick strike while pushing left on the stick.', filter: { from: ['STANDING_FRONT'], kinds: ['strike'], maxPower: 45 } },
    { id: 'stand_light_right', category: 'standing', subpanel: 'FRONT', label: 'Light Strike — Right', plain: 'Quick strike while pushing right on the stick.', filter: { from: ['STANDING_FRONT'], kinds: ['strike'], maxPower: 45 } },
    { id: 'stand_heavy_neutral', category: 'standing', subpanel: 'FRONT', label: 'Heavy Strike', plain: 'Hard strike while standing, no direction pressed.', filter: { from: ['STANDING_FRONT'], kinds: ['strike'], minPower: 46 } },
    { id: 'stand_heavy_up', category: 'standing', subpanel: 'FRONT', label: 'Heavy Strike — Up', plain: 'Hard strike while pushing up on the stick.', filter: { from: ['STANDING_FRONT'], kinds: ['strike'], minPower: 46 } },
    { id: 'stand_heavy_down', category: 'standing', subpanel: 'FRONT', label: 'Heavy Strike — Down', plain: 'Hard strike while pushing down on the stick.', filter: { from: ['STANDING_FRONT'], kinds: ['strike'], minPower: 46 } },
    { id: 'stand_heavy_left', category: 'standing', subpanel: 'FRONT', label: 'Heavy Strike — Left', plain: 'Hard strike while pushing left on the stick.', filter: { from: ['STANDING_FRONT'], kinds: ['strike'], minPower: 46 } },
    { id: 'stand_heavy_right', category: 'standing', subpanel: 'FRONT', label: 'Heavy Strike — Right', plain: 'Hard strike while pushing right on the stick.', filter: { from: ['STANDING_FRONT'], kinds: ['strike'], minPower: 46 } },
    { id: 'run_strike', category: 'standing', subpanel: 'FRONT', label: 'Running Strike', plain: 'Strike that lands while you are running at the opponent.', filter: { from: ['ROPE_REBOUND', 'RUNNING'], kinds: ['strike'] } },
    { id: 'run_grapple', category: 'standing', subpanel: 'FRONT', label: 'Running Grapple', plain: 'Grapple that lands while you are running at the opponent.', filter: { from: ['ROPE_REBOUND', 'RUNNING'], kinds: ['pos'] } },
    { id: 'grapple_front_light', category: 'standing', subpanel: 'FRONT', label: 'Front Grapple — Light', plain: 'Quick throw from the lock-up, facing the opponent.', filter: { from: ['STANDING_FRONT'], kinds: ['pos'], maxPower: 74 } },
    { id: 'grapple_front_heavy', category: 'standing', subpanel: 'FRONT', label: 'Front Grapple — Heavy', plain: 'Big throw from the lock-up, facing the opponent.', filter: { from: ['STANDING_FRONT'], kinds: ['pos'], minPower: 75 } },
    // --- STANDING / REAR ---
    { id: 'grapple_back_light', category: 'standing', subpanel: 'REAR', label: 'Back Grapple — Light', plain: 'Quick throw from the lock-up, behind the opponent.', filter: { from: ['STANDING_REAR'], kinds: ['pos'], maxPower: 74 } },
    { id: 'grapple_back_heavy', category: 'standing', subpanel: 'REAR', label: 'Back Grapple — Heavy', plain: 'Big throw from the lock-up, behind the opponent.', filter: { from: ['STANDING_REAR'], kinds: ['pos'], minPower: 75 } },
    { id: 'rear_strike', category: 'standing', subpanel: 'REAR', label: 'Rear Strike', plain: 'A cheap shot from behind the opponent.', filter: { from: ['STANDING_REAR', 'STANDING_FRONT'], kinds: ['strike'] } },
    // --- STANDING / CARRY (the four carry positions, 2K's system) ---
    { id: 'carry_powerbomb', category: 'standing', subpanel: 'CARRY', label: 'Carry — Powerbomb', plain: 'Opponent sat on your shoulders, head down — the powerbomb carry.', filter: { from: ['STANDING_FRONT'], kinds: ['pos'] } },
    { id: 'carry_cradle', category: 'standing', subpanel: 'CARRY', label: 'Carry — Cradle', plain: 'Opponent held across your arms like a baby — the cradle carry.', filter: { from: ['STANDING_FRONT'], kinds: ['pos'] } },
    { id: 'carry_firemans', category: 'standing', subpanel: 'CARRY', label: "Carry — Fireman's Carry", plain: 'Opponent draped over your shoulders — the fireman’s carry.', filter: { from: ['STANDING_FRONT'], kinds: ['pos'] } },
    { id: 'carry_shoulder', category: 'standing', subpanel: 'CARRY', label: 'Carry — Shoulder Carry', plain: 'Opponent held up high on one shoulder — the shoulder carry.', filter: { from: ['STANDING_FRONT'], kinds: ['pos'] } },
    { id: 'carry_throw', category: 'standing', subpanel: 'CARRY', label: 'Carry — Throw Out', plain: 'Throwing the opponent out of a carry, over the ropes or across the ring.', filter: { from: ['STANDING_FRONT', 'ROPE_REBOUND'], kinds: ['pos'] } },
    { id: 'carry_slam', category: 'standing', subpanel: 'CARRY', label: 'Carry — Slam Down', plain: 'Slamming the opponent down out of a carry.', filter: { from: ['STANDING_FRONT'], kinds: ['pos'] } },
    // --- STANDING / FOOT CATCH + LEVERAGE PIN ---
    { id: 'foot_catch', category: 'standing', subpanel: 'FOOT CATCH', label: 'Foot Catch Counter', plain: 'You catch their kick — what you do to them next.', filter: { from: ['STANDING_FRONT', 'STANDING_REAR'], kinds: ['pos', 'strike'] } },
    { id: 'leverage_pin_1', category: 'standing', subpanel: 'LEVERAGE PIN', label: 'Leverage Pin 1', plain: 'A flashy surprise pin — a roll-up or cradle out of nowhere.', filter: { kinds: ['pin'] } },
    { id: 'leverage_pin_2', category: 'standing', subpanel: 'LEVERAGE PIN', label: 'Leverage Pin 2', plain: 'A second flashy surprise pin.', filter: { kinds: ['pin'] } },
    { id: 'leverage_pin_3', category: 'standing', subpanel: 'LEVERAGE PIN', label: 'Leverage Pin 3', plain: 'A third flashy surprise pin.', filter: { kinds: ['pin'] } },

    // --- GROUND / FACE UP ---
    { id: 'ground_up_strike', category: 'ground', subpanel: 'FACE UP', label: 'Ground Strike — Face Up', plain: 'Hitting an opponent who is lying on their back.', filter: { from: ['GROUNDED_HEAD', 'GROUNDED_SIDE', 'GROUNDED'], kinds: ['strike'] } },
    { id: 'ground_up_grapple_light', category: 'ground', subpanel: 'FACE UP', label: 'Ground Grapple — Light', plain: 'Quick move on an opponent lying on their back.', filter: { from: ['GROUNDED_HEAD', 'GROUNDED_SIDE', 'GROUNDED_LEG', 'STANDING_FRONT'], kinds: ['pos'], maxPower: 74 } },
    { id: 'ground_up_grapple_heavy', category: 'ground', subpanel: 'FACE UP', label: 'Ground Grapple — Heavy', plain: 'Big move on an opponent lying on their back.', filter: { from: ['GROUNDED_HEAD', 'GROUNDED_SIDE', 'GROUNDED_LEG', 'STANDING_FRONT'], kinds: ['pos'], minPower: 75 } },
    { id: 'ground_up_deadlift', category: 'ground', subpanel: 'FACE UP', label: 'Ground Deadlift', plain: 'Picking a downed opponent straight up off the mat into a move — strong wrestlers only.', filter: { from: ['GROUNDED_HEAD', 'GROUNDED_SIDE'], kinds: ['pos'], minPower: 80 } },
    { id: 'ground_up_submission', category: 'ground', subpanel: 'FACE UP', label: 'Ground Submission — Face Up', plain: 'Locking in a hold on an opponent lying on their back.', filter: { from: ['GROUNDED_HEAD', 'GROUNDED_SIDE', 'GROUNDED_LEG', 'GROUNDED_LEGS'], kinds: ['sub'] } },
    // --- GROUND / FACE DOWN ---
    { id: 'ground_down_strike', category: 'ground', subpanel: 'FACE DOWN', label: 'Ground Strike — Face Down', plain: 'Hitting an opponent who is lying face-down.', filter: { from: ['GROUNDED_HEAD', 'GROUNDED_SIDE', 'GROUNDED_LEG', 'GROUNDED'], kinds: ['strike'] } },
    { id: 'ground_down_grapple_light', category: 'ground', subpanel: 'FACE DOWN', label: 'Ground Grapple — Light', plain: 'Quick move on an opponent lying face-down.', filter: { from: ['GROUNDED_HEAD', 'GROUNDED_SIDE', 'GROUNDED_LEG', 'STANDING_FRONT'], kinds: ['pos'], maxPower: 74 } },
    { id: 'ground_down_grapple_heavy', category: 'ground', subpanel: 'FACE DOWN', label: 'Ground Grapple — Heavy', plain: 'Big move on an opponent lying face-down.', filter: { from: ['GROUNDED_HEAD', 'GROUNDED_SIDE', 'GROUNDED_LEG', 'STANDING_FRONT'], kinds: ['pos'], minPower: 75 } },
    { id: 'ground_down_deadlift', category: 'ground', subpanel: 'FACE DOWN', label: 'Ground Deadlift — Face Down', plain: 'Picking a face-down opponent straight up off the mat into a move.', filter: { from: ['GROUNDED_HEAD', 'GROUNDED_SIDE'], kinds: ['pos'], minPower: 80 } },
    { id: 'ground_down_submission', category: 'ground', subpanel: 'FACE DOWN', label: 'Ground Submission — Face Down', plain: 'Locking in a hold on an opponent lying face-down.', filter: { from: ['GROUNDED_HEAD', 'GROUNDED_SIDE', 'GROUNDED_LEG', 'GROUNDED_LEGS'], kinds: ['sub'] } },
    // --- GROUND / SEATED ---
    { id: 'ground_seated_strike', category: 'ground', subpanel: 'SEATED', label: 'Seated Strike', plain: 'Hitting an opponent who is sitting up on the mat.', filter: { from: ['GROUNDED_HEAD', 'GROUNDED_SIDE', 'STANDING_FRONT'], kinds: ['strike'] } },
    { id: 'ground_seated_grapple', category: 'ground', subpanel: 'SEATED', label: 'Seated Grapple', plain: 'A move on a sitting opponent — snapmares and takedowns live here.', filter: { from: ['STANDING_FRONT', 'GROUNDED_HEAD'], kinds: ['pos'] } },

    // --- CORNER / STANDING ---
    { id: 'corner_grapple_light', category: 'corner', subpanel: 'STANDING', label: 'Corner Grapple — Light', plain: 'Quick move on an opponent stuck in the corner.', filter: { from: ['CORNER', 'STANDING_FRONT'], kinds: ['pos'], maxPower: 74 } },
    { id: 'corner_grapple_heavy', category: 'corner', subpanel: 'STANDING', label: 'Corner Grapple — Heavy', plain: 'Big move on an opponent stuck in the corner.', filter: { from: ['CORNER', 'STANDING_FRONT'], kinds: ['pos'], minPower: 75 } },
    { id: 'corner_strike', category: 'corner', subpanel: 'STANDING', label: 'Corner Strike', plain: 'Hitting an opponent stuck in the corner — chops, stomps, ten-count punches.', filter: { from: ['CORNER'], kinds: ['strike'] } },
    { id: 'corner_running', category: 'corner', subpanel: 'STANDING', label: 'Running Corner Attack', plain: 'Running across the ring to hit an opponent in the corner.', filter: { from: ['CORNER', 'ROPE_REBOUND', 'RUNNING'], kinds: ['strike', 'pos'] } },
    { id: 'corner_choke', category: 'corner', subpanel: 'STANDING', label: 'Corner Choke', plain: 'Choking the opponent against the turnbuckle — the referee will count you off.', filter: { from: ['CORNER'], kinds: ['strike'], dirtyOnly: true } },
    // --- CORNER / TOP ROPE ---
    { id: 'corner_avalanche_front', category: 'corner', subpanel: 'TOP ROPE', label: 'Avalanche — Front', plain: 'Climbing up and throwing the opponent off the top rope, facing them.', filter: { from: ['TOP_ROPE'], kinds: ['pos'] } },
    { id: 'corner_avalanche_rear', category: 'corner', subpanel: 'TOP ROPE', label: 'Avalanche — Rear', plain: 'Climbing up and throwing the opponent off the top rope, from behind.', filter: { from: ['TOP_ROPE'], kinds: ['pos'] } },
    { id: 'corner_tree_of_woe', category: 'corner', subpanel: 'TOP ROPE', label: 'Tree of Woe', plain: 'The opponent is hung upside-down in the corner — what you do to them.', filter: { from: ['CORNER', 'TOP_ROPE'], kinds: ['strike', 'pos'] } },

    // --- ROPE ---
    { id: 'rope_lean_strike', category: 'rope', subpanel: 'LEANING', label: 'Rope Lean Strike', plain: 'Hitting an opponent draped over the ropes.', filter: { from: ['ROPE_REBOUND', 'STANDING_FRONT'], kinds: ['strike'] } },
    { id: 'rope_lean_grapple', category: 'rope', subpanel: 'LEANING', label: 'Rope Lean Grapple', plain: 'A move on an opponent draped over the ropes.', filter: { from: ['ROPE_REBOUND', 'STANDING_FRONT'], kinds: ['pos'] } },
    { id: 'rope_rebound_strike', category: 'rope', subpanel: 'REBOUND', label: 'Rebound Strike', plain: 'Bouncing off the ropes into a strike.', filter: { from: ['ROPE_REBOUND'], kinds: ['strike'] } },
    { id: 'rope_rebound_grapple', category: 'rope', subpanel: 'REBOUND', label: 'Rebound Grapple', plain: 'Bouncing off the ropes into a grapple.', filter: { from: ['ROPE_REBOUND'], kinds: ['pos'] } },
    { id: 'rope_slingshot', category: 'rope', subpanel: 'REBOUND', label: 'Slingshot Attack', plain: 'Using the ropes like a slingshot to launch yourself at the opponent.', filter: { from: ['ROPE_REBOUND', 'APRON', 'SPRINGBOARD'], kinds: ['dive', 'strike'] } },

    // --- IRISH WHIP ---
    { id: 'whip_normal', category: 'irish_whip', subpanel: 'WHIP', label: 'Irish Whip', plain: 'The standard throw into the ropes from the lock-up.', filter: { kinds: ['position'] } },
    { id: 'whip_strong', category: 'irish_whip', subpanel: 'WHIP', label: 'Strong Irish Whip', plain: 'A harder whip — sends them flying further and faster.', filter: { kinds: ['position'] } },
    { id: 'whip_corner', category: 'irish_whip', subpanel: 'WHIP', label: 'Whip Into Corner', plain: 'Throwing the opponent into the turnbuckle instead of the ropes.', filter: { kinds: ['position'] } },
    { id: 'whip_rebound_attack', category: 'irish_whip', subpanel: 'WHIP', label: 'Rebound Attack', plain: 'What you hit them with as they come running back off the ropes.', filter: { from: ['ROPE_REBOUND', 'RUNNING'], kinds: ['strike', 'pos'] } },

    // --- APRON ---
    { id: 'apron_strike_in', category: 'apron', subpanel: 'FROM RING', label: 'Apron Strike — From Ring', plain: 'You are in the ring, they are on the apron — you hit them.', filter: { from: ['APRON', 'STANDING_FRONT'], kinds: ['strike'] } },
    { id: 'apron_grapple_in', category: 'apron', subpanel: 'FROM RING', label: 'Apron Grapple — From Ring', plain: 'You are in the ring, they are on the apron — you grab them.', filter: { from: ['APRON', 'STANDING_FRONT'], kinds: ['pos'] } },
    { id: 'apron_strike_out', category: 'apron', subpanel: 'FROM APRON', label: 'Apron Strike — From Apron', plain: 'You are on the apron, they are in the ring — you hit them.', filter: { from: ['APRON', 'STANDING_FRONT'], kinds: ['strike'] } },
    { id: 'apron_suplex_out', category: 'apron', subpanel: 'FROM APRON', label: 'Apron Suplex — To Floor', plain: 'Suplexing the opponent from the apron down to the floor outside.', filter: { from: ['APRON', 'STANDING_FRONT'], kinds: ['pos'] } },
    { id: 'apron_drag', category: 'apron', subpanel: 'FROM APRON', label: 'Apron Drag', plain: 'Dragging the opponent in or out across the apron.', filter: { kinds: ['position'] } },

    // --- SIGNATURES (2K26: 5 slots, any move can fill one) ---
    { id: 'sig_1', category: 'signatures', subpanel: 'SLOTS', label: 'Signature 1', plain: 'A big bread-and-butter move. Any move — strike or grapple, any position — can go here.', filter: {} },
    { id: 'sig_2', category: 'signatures', subpanel: 'SLOTS', label: 'Signature 2', plain: 'A big bread-and-butter move.', filter: {} },
    { id: 'sig_3', category: 'signatures', subpanel: 'SLOTS', label: 'Signature 3', plain: 'A big bread-and-butter move.', filter: {} },
    { id: 'sig_4', category: 'signatures', subpanel: 'SLOTS', label: 'Signature 4', plain: 'A big bread-and-butter move.', filter: {} },
    { id: 'sig_5', category: 'signatures', subpanel: 'SLOTS', label: 'Signature 5', plain: 'A big bread-and-butter move.', filter: {} },

    // --- FINISHER (2K26: 5 slots + one Super Finisher, 2K25's 3-stock spend) ---
    { id: 'fin_1', category: 'finisher', subpanel: 'SLOTS', label: 'Finisher 1', plain: 'A match-ender. Any move can go here — it just needs to look like it ends matches.', filter: {} },
    { id: 'fin_2', category: 'finisher', subpanel: 'SLOTS', label: 'Finisher 2', plain: 'A match-ender.', filter: {} },
    { id: 'fin_3', category: 'finisher', subpanel: 'SLOTS', label: 'Finisher 3', plain: 'A match-ender.', filter: {} },
    { id: 'fin_4', category: 'finisher', subpanel: 'SLOTS', label: 'Finisher 4', plain: 'A match-ender.', filter: {} },
    { id: 'fin_5', category: 'finisher', subpanel: 'SLOTS', label: 'Finisher 5', plain: 'A match-ender.', filter: {} },
    { id: 'super_finisher', category: 'finisher', subpanel: 'SLOTS', label: 'Super Finisher', plain: 'Spend all 3 finisher stocks at once for the biggest move you have. Needs a specific setup — for example, the opponent on the top rope.', filter: {} },

    // --- DIVING ---
    { id: 'dive_top_standing', category: 'diving', subpanel: 'TOP ROPE', label: 'Top Rope Dive — Standing', plain: 'Flying off the top rope onto an opponent who is still on their feet.', filter: { from: ['TOP_ROPE'], kinds: ['dive'] } },
    { id: 'dive_top_grounded', category: 'diving', subpanel: 'TOP ROPE', label: 'Top Rope Dive — Grounded', plain: 'Flying off the top rope onto an opponent lying on the mat.', filter: { from: ['TOP_ROPE'], kinds: ['dive'] } },
    { id: 'dive_middle_rope', category: 'diving', subpanel: 'TOP ROPE', label: 'Middle Rope Dive', plain: 'Flying off the middle rope — quicker and lower than the top.', filter: { from: ['MIDDLE_ROPE', 'TOP_ROPE'], kinds: ['dive'] } },
    { id: 'dive_outside', category: 'diving', subpanel: 'OUTSIDE', label: 'Dive To Outside', plain: 'Flying over the ropes onto opponents standing on the floor.', filter: { from: ['APRON', 'TOP_ROPE'], kinds: ['dive'] } },
    { id: 'dive_barricade', category: 'diving', subpanel: 'OUTSIDE', label: 'Barricade Dive', plain: 'Climbing the barricade at ringside and flying off it.', filter: { from: ['APRON', 'TOP_ROPE'], kinds: ['dive'] } },

    // --- SPRINGBOARD ---
    { id: 'spring_standing', category: 'springboard', subpanel: 'SPRINGBOARD', label: 'Standing Springboard', plain: 'Bouncing off the ropes from a standstill into a move.', filter: { from: ['SPRINGBOARD'], kinds: ['dive', 'pos'] } },
    { id: 'spring_running', category: 'springboard', subpanel: 'SPRINGBOARD', label: 'Running Springboard', plain: 'Running at the ropes, bouncing off, and flying into a move.', filter: { from: ['SPRINGBOARD', 'ROPE_REBOUND'], kinds: ['dive', 'pos'] } },
    { id: 'spring_corner', category: 'springboard', subpanel: 'SPRINGBOARD', label: 'Corner Springboard', plain: 'Bouncing off the ropes near the corner into a move.', filter: { from: ['SPRINGBOARD', 'CORNER'], kinds: ['dive', 'pos'] } },
    { id: 'spring_outside', category: 'springboard', subpanel: 'SPRINGBOARD', label: 'Springboard To Outside', plain: 'Bouncing off the ropes and flying out to the floor.', filter: { from: ['SPRINGBOARD', 'APRON'], kinds: ['dive'] } },

    // --- HOLDS ---
    { id: 'hold_stand_sub_1', category: 'holds', subpanel: 'STANDING', label: 'Standing Submission 1', plain: 'A hold locked in while both wrestlers are on their feet.', filter: { from: ['STANDING_FRONT', 'STANDING_REAR'], kinds: ['sub'] } },
    { id: 'hold_stand_sub_2', category: 'holds', subpanel: 'STANDING', label: 'Standing Submission 2', plain: 'A second standing hold.', filter: { from: ['STANDING_FRONT', 'STANDING_REAR'], kinds: ['sub'] } },
    { id: 'hold_ground_sub_1', category: 'holds', subpanel: 'GROUND', label: 'Ground Submission 1', plain: 'A hold locked in on a downed opponent.', filter: { from: ['GROUNDED_HEAD', 'GROUNDED_SIDE', 'GROUNDED_LEG', 'GROUNDED_LEGS'], kinds: ['sub'] } },
    { id: 'hold_ground_sub_2', category: 'holds', subpanel: 'GROUND', label: 'Ground Submission 2', plain: 'A second ground hold.', filter: { from: ['GROUNDED_HEAD', 'GROUNDED_SIDE', 'GROUNDED_LEG', 'GROUNDED_LEGS'], kinds: ['sub'] } },
    { id: 'hold_working_1', category: 'holds', subpanel: 'WORKING', label: 'Working Hold 1', plain: 'A rest hold: controls the opponent and tells the story without trying to end the match.', filter: { kinds: ['sub'] } },
    { id: 'hold_working_2', category: 'holds', subpanel: 'WORKING', label: 'Working Hold 2', plain: 'A second rest hold.', filter: { kinds: ['sub'] } },
    { id: 'hold_limb_arm', category: 'holds', subpanel: 'WORKING', label: 'Limb Target — Arm', plain: 'A hold that works over the opponent’s arm.', filter: { kinds: ['sub'], limb: 'arm' } },
    { id: 'hold_limb_leg', category: 'holds', subpanel: 'WORKING', label: 'Limb Target — Leg', plain: 'A hold that works over the opponent’s leg.', filter: { kinds: ['sub'], limb: 'leg' } },

    // --- MATCH TYPE ---
    { id: 'match_ladder', category: 'match_type', subpanel: 'MATCH', label: 'Ladder Match Move', plain: 'A big spot with a ladder — diving off it or putting someone through it.', filter: { from: ['TOP_ROPE', 'STANDING_FRONT'], kinds: ['dive', 'pos'] } },
    { id: 'match_cage', category: 'match_type', subpanel: 'MATCH', label: 'Cage Match Move', plain: 'A big spot in a steel cage — off the top of the cage or into the wall.', filter: { from: ['TOP_ROPE', 'STANDING_FRONT'], kinds: ['dive', 'pos'] } },
    { id: 'match_table', category: 'match_type', subpanel: 'MATCH', label: 'Table Match Move', plain: 'The move you put someone through a table with.', filter: { from: ['STANDING_FRONT', 'TOP_ROPE'], kinds: ['pos', 'dive'] } },
    { id: 'match_weapons', category: 'match_type', subpanel: 'MATCH', label: 'Weapon Match Move', plain: 'A move built around a weapon — a chair shot into a slam, that kind of thing.', filter: { from: ['STANDING_FRONT', 'ROPE_REBOUND'], kinds: ['pos', 'strike'] } },
    { id: 'match_rumble', category: 'match_type', subpanel: 'MATCH', label: 'Battle Royal Elimination', plain: 'How you throw someone over the top rope to eliminate them.', filter: { from: ['STANDING_FRONT', 'ROPE_REBOUND'], kinds: ['pos'] } },

    // --- OTHER ATTACKS ---
    { id: 'other_run_strike', category: 'other_attacks', subpanel: 'RUNNING', label: 'Running Strike', plain: 'A strike at full sprint — a spear, a lariat, a running knee.', filter: { from: ['ROPE_REBOUND', 'RUNNING'], kinds: ['strike'] } },
    { id: 'other_run_grapple', category: 'other_attacks', subpanel: 'RUNNING', label: 'Running Grapple', plain: 'A grapple at full sprint.', filter: { from: ['ROPE_REBOUND', 'RUNNING'], kinds: ['pos'] } },
    { id: 'other_comeback', category: 'other_attacks', subpanel: 'RUNNING', label: 'Comeback Sequence', plain: 'The hero fighting back from underneath — the rally that gets the crowd on its feet.', filter: { from: ['STANDING_FRONT'], kinds: ['strike', 'pos'] } },
    { id: 'other_show_1', category: 'other_attacks', subpanel: 'SHOWMANSHIP', label: 'Showmanship Move 1', plain: 'A flashy, crowd-pleasing move — style over damage.', filter: { from: ['STANDING_FRONT', 'STANDING_REAR'], kinds: ['strike', 'pos'], showmanshipOnly: true } },
    { id: 'other_show_2', category: 'other_attacks', subpanel: 'SHOWMANSHIP', label: 'Showmanship Move 2', plain: 'A second flashy, crowd-pleasing move.', filter: { from: ['STANDING_FRONT', 'STANDING_REAR'], kinds: ['strike', 'pos'] } },
    { id: 'other_dirty_1', category: 'other_attacks', subpanel: 'DIRTY', label: 'Dirty Move 1', plain: 'A rule-breaking trick — a low blow, an eye rake. The referee may catch you.', filter: { kinds: ['strike'], dirtyOnly: true } },
    { id: 'other_dirty_2', category: 'other_attacks', subpanel: 'DIRTY', label: 'Dirty Move 2', plain: 'A second rule-breaking trick.', filter: { kinds: ['strike'], dirtyOnly: true } },
    { id: 'other_drag_attack', category: 'other_attacks', subpanel: 'DRAG', label: 'Drag Attack', plain: 'You dragged the downed opponent across the ring — now you hit them, or throw them into something.', filter: { from: ['GROUNDED_HEAD', 'GROUNDED_SIDE', 'STANDING_FRONT'], kinds: ['strike', 'pos'] } },

    // --- PRE-MATCH ---
    { id: 'pre_taunt', category: 'pre_match', subpanel: 'PRE-MATCH', label: 'Pre-Match Taunt', plain: 'The taunt you hit before the bell rings.', filter: { kinds: ['taunt'] } },
    { id: 'pre_attack', category: 'pre_match', subpanel: 'PRE-MATCH', label: 'Pre-Match Attack', plain: 'Jumping the opponent before the bell — the brawl starts early.', filter: { from: ['STANDING_FRONT'], kinds: ['strike', 'pos'] } },
    { id: 'pre_pose', category: 'pre_match', subpanel: 'PRE-MATCH', label: 'Pre-Match Pose', plain: 'The pose you strike on the apron before the match starts.', filter: { kinds: ['taunt'] } },

    // --- TAUNTS ---
    { id: 'taunt_crowd', category: 'taunts', subpanel: 'TAUNTS', label: 'Crowd Taunt', plain: 'Playing to the crowd — getting them loud.', filter: { kinds: ['taunt'], tauntKind: 'crowd' } },
    { id: 'taunt_opponent', category: 'taunts', subpanel: 'TAUNTS', label: 'Opponent Taunt', plain: 'Mocking the opponent to their face.', filter: { kinds: ['taunt'], tauntKind: 'opponent' } },
    { id: 'taunt_wakeup', category: 'taunts', subpanel: 'TAUNTS', label: 'Wake-Up Taunt', plain: 'The taunt that fires you up after you have been knocked down.', filter: { kinds: ['taunt'], tauntKind: 'wakeup' } },
    { id: 'taunt_favorite', category: 'taunts', subpanel: 'TAUNTS', label: 'Favorite Taunt', plain: 'Your go-to taunt — the one the crowd knows is yours.', filter: { kinds: ['taunt'], tauntKind: 'favorite' } },
];

export const MOVESET_SLOT_MAP: Record<string, MovesetSlotDef> = Object.fromEntries(
    MOVESET_SLOTS.map((s) => [s.id, s]),
);

export function slotsForCategory(categoryId: Move2KCategoryId): MovesetSlotDef[] {
    return MOVESET_SLOTS.filter((s) => s.category === categoryId);
}

export function slotsForSubpanel(categoryId: Move2KCategoryId, subpanel: string): MovesetSlotDef[] {
    return MOVESET_SLOTS.filter((s) => s.category === categoryId && s.subpanel === subpanel);
}

// ---------------------------------------------------------------------------
// Combos — 30 chains per wrestler (2K's number). A combo starts with a light
// attack, then chains light and heavy attacks in a sequence. The final hit
// is the combo ender, and the ender TYPE matters: it decides what the last
// hit does to the opponent.
// ---------------------------------------------------------------------------

export const COMBO_COUNT = 30;
export const COMBO_MAX_STEPS = 4;
export const COMBO_MIN_STEPS = 2;

export type ComboStep = 'light' | 'heavy';

/** The seven ender types, in plain language. */
export type ComboEnderType =
    | 'stun_strike'        // last hit stuns them but they stay on their feet
    | 'knockdown_strike'   // last hit knocks them down
    | 'ko_strike'          // last hit can end the match if knockouts are on
    | 'technical_takedown' // last hit is a clean technical takedown
    | 'light_grapple'      // last hit is a quick grapple finish
    | 'heavy_grapple'      // last hit is a big grapple finish
    | 'submission';        // last hit locks in a submission hold

export const COMBO_ENDER_TYPES: { id: ComboEnderType; label: string; plain: string }[] = [
    { id: 'stun_strike', label: 'Stun Strike', plain: 'The last hit stuns them, but they stay standing.' },
    { id: 'knockdown_strike', label: 'Knockdown Strike', plain: 'The last hit knocks them off their feet.' },
    { id: 'ko_strike', label: 'KO Strike', plain: 'The last hit can end the match if knockouts are turned on.' },
    { id: 'technical_takedown', label: 'Technical Takedown', plain: 'The last hit is a clean, technical takedown.' },
    { id: 'light_grapple', label: 'Light Grapple Finish', plain: 'The chain ends in a quick grapple.' },
    { id: 'heavy_grapple', label: 'Heavy Grapple Finish', plain: 'The chain ends in a big grapple.' },
    { id: 'submission', label: 'Submission Finish', plain: 'The chain ends by locking in a submission hold.' },
];

export interface ComboChain {
    /** Stable id: combo_01 ... combo_30. */
    id: string;
    name: string;
    /** The chain itself: 2-4 light/heavy hits, always starting with light. */
    steps: ComboStep[];
    ender: ComboEnderType;
    /** The actual move used as the ender (a move id, or null if unset). */
    enderMoveId: string | null;
}

export function createEmptyCombo(index: number): ComboChain {
    const n = index + 1;
    return {
        id: `combo_${String(n).padStart(2, '0')}`,
        name: `Combo ${n}`,
        steps: [],
        ender: 'knockdown_strike',
        enderMoveId: null,
    };
}

// ---------------------------------------------------------------------------
// Signatures, finishers and meters — the 2K26 slot model on the 2K25 meter
// flow. Signatures and finishers run on TWO independent meters with
// different inputs (2K26). The finisher meter holds 3 stocks (2K25): spend
// 1 stock for a finisher, spend all 3 at once for the Super Finisher.
// ---------------------------------------------------------------------------

export const MAX_SIGNATURES = 5;
export const MAX_FINISHERS = 5;
export const FINISHER_STOCKS = 3;

export interface MeterState {
    /** Signature meter, 0-100. Full meter lets you hit a Signature. */
    signature: number;
    /** Finisher stocks, 0-3. 1 stock = a finisher, 3 stocks = the Super Finisher. */
    finisherStocks: number;
}

export function createEmptyMeters(): MeterState {
    return { signature: 0, finisherStocks: 0 };
}

// ---------------------------------------------------------------------------
// Paybacks — the comeback abilities. Up to 2 per wrestler, and you can
// switch which one is "primary" mid-match. The full 19 from 2K's manual,
// in plain language, with the disqualification risk flagged.
// ---------------------------------------------------------------------------

export interface PaybackDef {
    id: string;
    name: string;
    /** What it does, in plain language. */
    plain: string;
    /** True when using it can get you disqualified. */
    dqRisk: boolean;
    effect: EPaybackEffect;
    /** When it can fire, in plain language. */
    trigger: string;
}

export const PAYBACKS_2K: PaybackDef[] = [
    { id: 'blackout', name: 'Blackout', plain: 'Teleport behind your opponent.', dqRisk: false, effect: EPaybackEffect.Buff, trigger: 'Any time, when your payback is ready' },
    { id: 'comeback', name: 'Comeback', plain: 'Your strikes do extra damage for a short time.', dqRisk: false, effect: EPaybackEffect.Buff, trigger: 'Any time, when your payback is ready' },
    { id: 'low_blow', name: 'Low Blow', plain: 'Slow them down with a low blow.', dqRisk: true, effect: EPaybackEffect.Stun, trigger: 'Close to the opponent, when your payback is ready' },
    { id: 'move_thief', name: 'Move Thief', plain: 'Use your opponent’s own finisher against them.', dqRisk: false, effect: EPaybackEffect.StealMove, trigger: 'When your payback is ready and the opponent has a finisher stored' },
    { id: 'run_in', name: 'Run-In', plain: 'Call an ally to ringside.', dqRisk: false, effect: EPaybackEffect.SummonAlly, trigger: 'Any time, when your payback is ready' },
    { id: 'poison_mist', name: 'Poison Mist', plain: 'Spray mist in their eyes.', dqRisk: true, effect: EPaybackEffect.Stun, trigger: 'Close to the opponent, when your payback is ready' },
    { id: 'power_of_the_punch', name: 'Power of the Punch', plain: 'Brass knuckles — one huge punch.', dqRisk: true, effect: EPaybackEffect.Stun, trigger: 'Close to the opponent, when your payback is ready' },
    { id: 'resiliency', name: 'Resiliency', plain: 'Escape a pin, submission, or elimination easily.', dqRisk: false, effect: EPaybackEffect.Escape, trigger: 'While being pinned, submitted, or eliminated' },
    { id: 'iron_jaw', name: 'Iron Jaw', plain: 'Instantly clear stun.', dqRisk: false, effect: EPaybackEffect.Escape, trigger: 'While stunned' },
    { id: 'rage', name: 'Rage', plain: 'Instantly fill your Finisher meter.', dqRisk: false, effect: EPaybackEffect.Buff, trigger: 'Any time, when your payback is ready' },
    { id: 'fireball', name: 'Fireball', plain: 'Throw a fireball at them.', dqRisk: true, effect: EPaybackEffect.Stun, trigger: 'Close to the opponent, when your payback is ready' },
    { id: 'soul_siphon', name: 'Soul Siphon', plain: 'Drain their health into yours.', dqRisk: true, effect: EPaybackEffect.Buff, trigger: 'Close to the opponent, when your payback is ready' },
    { id: 'paparazzi', name: 'Paparazzi', plain: 'Summon photographers to distract them.', dqRisk: false, effect: EPaybackEffect.Stun, trigger: 'Any time, when your payback is ready' },
    { id: 'freeze', name: 'Freeze', plain: 'Shock and confuse them — they stop cold.', dqRisk: false, effect: EPaybackEffect.Stun, trigger: 'Any time, when your payback is ready' },
    { id: 'powder', name: 'Powder', plain: 'Throw powder in their face.', dqRisk: false, effect: EPaybackEffect.Stun, trigger: 'Close to the opponent, when your payback is ready' },
    { id: 'adrenaline_rush', name: 'Adrenaline Rush', plain: 'Get up fired up, with armor and speed/stat boosts.', dqRisk: false, effect: EPaybackEffect.Buff, trigger: 'While downed, when your payback is ready' },
    { id: 'bully', name: 'Bully', plain: 'Intimidate the referee into a fast count on your next pin.', dqRisk: false, effect: EPaybackEffect.Buff, trigger: 'Before a pin attempt, when your payback is ready' },
    { id: 'dirty_breaker', name: 'Dirty Breaker', plain: 'Instantly reverse their next attack.', dqRisk: false, effect: EPaybackEffect.Escape, trigger: 'Right as the opponent attacks' },
    { id: 'ref_bump', name: 'Ref Bump', plain: 'Knock the referee out of action for a while.', dqRisk: false, effect: EPaybackEffect.Stun, trigger: 'Any time, when your payback is ready' },
];

export const PAYBACK_MAP: Record<string, PaybackDef> = Object.fromEntries(
    PAYBACKS_2K.map((p) => [p.id, p]),
);

/** Convert a 2K payback definition into the engine's PaybackSystem shape. */
export function paybackToSystem(def: PaybackDef): PaybackSystem {
    return {
        PaybackID: def.id,
        DisplayName: def.name,
        TriggerCondition: def.trigger,
        EffectType: def.effect,
        bCausesDisqualification: def.dqRisk,
    };
}

// ---------------------------------------------------------------------------
// AI settings — 2K25's feature, entirely new to Bannon. This is how the
// computer wrestles in character: for each slot, how much it likes the move,
// how often it repeats it, and which part of the match it belongs to.
// ---------------------------------------------------------------------------

export type AIPriority = 'preferred' | 'normal' | 'rare';
export type AIRepetition = 'often' | 'normal' | 'rarely';
export type AITiming = 'early' | 'anytime' | 'late';

export interface AISettings {
    /** How likely the computer is to pick this move at all. */
    priority: AIPriority;
    /** How soon the computer will use the same move again. */
    repetition: AIRepetition;
    /** Which part of the match this move belongs to. */
    timing: AITiming;
}

export const DEFAULT_AI_SETTINGS: AISettings = {
    priority: 'normal',
    repetition: 'normal',
    timing: 'anytime',
};

export const AI_PRIORITY_OPTIONS: { id: AIPriority; label: string; plain: string }[] = [
    { id: 'preferred', label: 'Preferred', plain: 'Use it a lot — this is a go-to move.' },
    { id: 'normal', label: 'Normal', plain: 'Use it as often as anything else.' },
    { id: 'rare', label: 'Rare', plain: 'Save it — only pull it out once in a while.' },
];

export const AI_REPETITION_OPTIONS: { id: AIRepetition; label: string; plain: string }[] = [
    { id: 'often', label: 'Often', plain: 'Happy to use it again soon after.' },
    { id: 'normal', label: 'Normal', plain: 'Waits a normal while before repeating it.' },
    { id: 'rarely', label: 'Rarely', plain: 'Almost never uses it twice in one match.' },
];

export const AI_TIMING_OPTIONS: { id: AITiming; label: string; plain: string }[] = [
    { id: 'early', label: 'Early', plain: 'An opening move — for the start of the match.' },
    { id: 'anytime', label: 'Anytime', plain: 'Fits anywhere in the match.' },
    { id: 'late', label: 'Late', plain: 'A late-match move — saved for the finish.' },
];

// ---------------------------------------------------------------------------
// Moveset state — the whole moveset for one wrestler.
// ---------------------------------------------------------------------------

export interface MovesetState {
    version: 1;
    /** slotId -> moveId (null = empty slot). */
    slots: Record<string, string | null>;
    /** 30 combo chains. */
    combos: ComboChain[];
    /** 5 signature slots (move ids or null). */
    signatures: (string | null)[];
    /** 5 finisher slots (move ids or null). */
    finishers: (string | null)[];
    /** The Super Finisher move id (3-stock spend), or null. */
    superFinisher: string | null;
    /** The two equipped paybacks (payback ids or null). */
    paybacks: (string | null)[];
    /** Which payback slot is primary (0 or 1) — switchable mid-match. */
    primaryPayback: 0 | 1;
    /** Per-slot AI settings. Slots not listed here use DEFAULT_AI_SETTINGS. */
    aiSettings: Record<string, AISettings>;
}

/** The default moveset: every slot filled with a sensible move, 5 starter
 * combos built, Resiliency equipped. Move ids are slugs of the catalogue
 * move names (see moveLibrary.ts). */
export function createDefaultMoveset(): MovesetState {
    const filled: Record<string, string> = {
        stand_light_neutral: 'jab_flurry',
        stand_light_up: 'knife_edge_chop',
        stand_light_down: 'forearm_smash',
        stand_light_left: 'stiff_palm',
        stand_light_right: 'jab_flurry',
        stand_heavy_neutral: 'roaring_elbow',
        stand_heavy_up: 'superkick_verdict',
        stand_heavy_down: 'spinning_back_fist',
        stand_heavy_left: 'roundhouse_kick',
        stand_heavy_right: 'roaring_elbow',
        run_strike: 'scorpio_lariat',
        run_grapple: 'running_powerslam',
        grapple_front_light: 'skyfall_suplex',
        grapple_front_heavy: 'broken_architect_bomb',
        grapple_back_light: 'rear_skyfall',
        grapple_back_heavy: 'deadlift_german',
        rear_strike: 'stiff_palm',
        carry_powerbomb: 'broken_architect_bomb',
        carry_cradle: 'shoulder_reckoning',
        carry_firemans: 'shoulder_reckoning',
        carry_shoulder: 'indefinite_suspension',
        carry_throw: 'comet_fallaway',
        carry_slam: 'lateral_collapse',
        foot_catch: 'hip_toss_reversal',
        leverage_pin_1: 'small_package',
        leverage_pin_2: 'victory_roll',
        leverage_pin_3: 'schoolboy_roll_up',
        ground_up_strike: 'mounted_hammer',
        ground_up_grapple_light: 'kidney_breaker',
        ground_up_grapple_heavy: 'deadlift_powerbomb',
        ground_up_deadlift: 'deadlift_chokeslam',
        ground_up_submission: 'ring_of_saturn',
        ground_down_strike: 'kidney_stomp',
        ground_down_grapple_light: 'kidney_breaker',
        ground_down_grapple_heavy: 'deadlift_chokeslam',
        ground_down_deadlift: 'deadlift_powerbomb',
        ground_down_submission: 'boston_crab',
        ground_seated_strike: 'elbow_of_judgment',
        ground_seated_grapple: 'hip_toss_reversal',
        corner_grapple_light: 'corner_monkey_flip',
        corner_grapple_heavy: 'buckle_verdict',
        corner_strike: 'knife_edge_sermon',
        corner_running: 'mudhole_liturgy',
        corner_choke: 'turnbuckle_choke',
        corner_avalanche_front: 'avalanche_verdict',
        corner_avalanche_rear: 'rear_avalanche',
        corner_tree_of_woe: 'mudhole_liturgy',
        rope_lean_strike: 'scorpio_lariat',
        rope_lean_grapple: 'tornado_snap',
        rope_rebound_strike: 'big_boot_toll',
        rope_rebound_grapple: 'running_powerslam',
        rope_slingshot: 'slingshot_comet',
        whip_normal: 'irish_whip',
        whip_strong: 'strong_irish_whip',
        whip_corner: 'irish_whip',
        whip_rebound_attack: 'scorpio_lariat',
        apron_strike_in: 'roaring_elbow',
        apron_grapple_in: 'skyfall_suplex',
        apron_strike_out: 'superkick_verdict',
        apron_suplex_out: 'skyfall_suplex',
        apron_drag: 'apron_drag_out',
        dive_top_standing: 'broken_halo',
        dive_top_grounded: 'gravity_s_debt',
        dive_middle_rope: 'meteor_stomp',
        dive_outside: 'suicide_comet',
        dive_barricade: 'barricade_moonsault',
        spring_standing: 'corkscrew_comet',
        spring_running: 'springboard_crossbody',
        spring_corner: 'springboard_moonsault',
        spring_outside: 'slingshot_comet',
        hold_stand_sub_1: 'silent_sleeper',
        hold_stand_sub_2: 'standing_armbar',
        hold_ground_sub_1: 'ring_of_saturn',
        hold_ground_sub_2: 'fault_line',
        hold_working_1: 'the_structural_collapse',
        hold_working_2: 'camel_clutch_hold',
        hold_limb_arm: 'kimura_clause',
        hold_limb_leg: 'tap_protocol',
        match_ladder: 'leap_of_faith',
        match_cage: 'broken_halo',
        match_table: 'broken_architect_bomb',
        match_weapons: 'running_powerslam',
        match_rumble: 'comet_fallaway',
        other_run_strike: 'scorpio_lariat',
        other_run_grapple: 'running_powerslam',
        other_comeback: 'roaring_elbow',
        other_show_1: 'showboat_slap',
        other_show_2: 'backspin_spike',
        other_dirty_1: 'low_blow',
        other_dirty_2: 'eye_rake',
        other_drag_attack: 'kidney_stomp',
        pre_taunt: 'crowd_roar',
        pre_attack: 'stiff_palm',
        pre_pose: 'signature_pose',
        taunt_crowd: 'crowd_roar',
        taunt_opponent: 'taunt_the_fallen',
        taunt_wakeup: 'wake_up_call',
        taunt_favorite: 'signature_pose',
    };
    const slots: Record<string, string | null> = {};
    for (const slot of MOVESET_SLOTS) {
        // Signatures/finishers live in their own arrays, not in slots.
        if (slot.category === 'signatures' || slot.category === 'finisher') continue;
        slots[slot.id] = filled[slot.id] ?? null;
    }
    const combos: ComboChain[] = Array.from({ length: COMBO_COUNT }, (_, i) => createEmptyCombo(i));
    combos[0] = { id: 'combo_01', name: 'Opening Flurry', steps: ['light', 'light', 'heavy'], ender: 'knockdown_strike', enderMoveId: 'roaring_elbow' };
    combos[1] = { id: 'combo_02', name: 'Corner Trap', steps: ['light', 'heavy'], ender: 'light_grapple', enderMoveId: 'skyfall_suplex' };
    combos[2] = { id: 'combo_03', name: 'Power Run', steps: ['light', 'heavy', 'heavy'], ender: 'heavy_grapple', enderMoveId: 'broken_architect_bomb' };
    combos[3] = { id: 'combo_04', name: 'Technical Chain', steps: ['light', 'light', 'light', 'heavy'], ender: 'submission', enderMoveId: 'ring_of_saturn' };
    combos[4] = { id: 'combo_05', name: 'Quick Hands', steps: ['light', 'heavy', 'light'], ender: 'stun_strike', enderMoveId: 'superkick_verdict' };
    return {
        version: 1,
        slots,
        combos,
        signatures: ['executioner_s_drop', 'spike_verdict', 'cranium_driver', 'broken_halo', 'ring_of_saturn'],
        finishers: ['executioner_s_drop', 'solar_flare', 'deadlift_spinebuster', 'leap_of_faith', 'ring_of_saturn'],
        superFinisher: 'solar_flare',
        paybacks: ['resiliency', null],
        primaryPayback: 0,
        aiSettings: {},
    };
}

/** Check a moveset for problems. Returns plain-language issues; empty = good.
 * Pass the catalogue's move ids to also catch assignments to moves that
 * don't exist (e.g. after a catalogue change). */
export function validateMoveset(state: MovesetState, validMoveIds?: Set<string>): string[] {
    const issues: string[] = [];
    const checkMove = (moveId: string | null, where: string) => {
        if (!moveId) return;
        if (validMoveIds && !validMoveIds.has(moveId)) {
            issues.push(`${where} points to a move that is not in the catalogue: ${moveId}.`);
        }
    };
    for (const [slotId, moveId] of Object.entries(state.slots)) {
        if (!MOVESET_SLOT_MAP[slotId]) {
            issues.push(`Unknown slot in the moveset: ${slotId}.`);
            continue;
        }
        checkMove(moveId, `Slot ${MOVESET_SLOT_MAP[slotId].label}`);
    }
    if (state.signatures.length !== MAX_SIGNATURES) {
        issues.push(`Signatures must have exactly ${MAX_SIGNATURES} slots.`);
    }
    if (state.finishers.length !== MAX_FINISHERS) {
        issues.push(`Finishers must have exactly ${MAX_FINISHERS} slots.`);
    }
    state.signatures.forEach((m, i) => checkMove(m, `Signature ${i + 1}`));
    state.finishers.forEach((m, i) => checkMove(m, `Finisher ${i + 1}`));
    checkMove(state.superFinisher, 'Super Finisher');
    const [p0, p1] = state.paybacks;
    if (p0 && !PAYBACK_MAP[p0]) issues.push(`Unknown payback equipped: ${p0}.`);
    if (p1 && !PAYBACK_MAP[p1]) issues.push(`Unknown payback equipped: ${p1}.`);
    if (p0 && p0 === p1) issues.push('The same payback is equipped twice — pick two different ones.');
    if (state.combos.length !== COMBO_COUNT) {
        issues.push(`Combos must have exactly ${COMBO_COUNT} chains.`);
    }
    state.combos.forEach((chain, i) => {
        const where = chain.name || `Combo ${i + 1}`;
        if (chain.steps.length === 0 && !chain.enderMoveId) return; // empty chain: fine
        if (chain.steps.length > 0 && chain.steps.length < COMBO_MIN_STEPS) {
            issues.push(`${where} needs at least ${COMBO_MIN_STEPS} hits in the chain.`);
        }
        if (chain.steps.length > COMBO_MAX_STEPS) {
            issues.push(`${where} has too many hits — ${COMBO_MAX_STEPS} at most.`);
        }
        if (chain.steps.length > 0 && chain.steps[0] !== 'light') {
            issues.push(`${where} must start with a light attack.`);
        }
        if (chain.steps.length > 0 && !chain.enderMoveId) {
            issues.push(`${where} has a chain but no ender move picked.`);
        }
        checkMove(chain.enderMoveId, `${where} ender`);
    });
    return issues;
}

// ---------------------------------------------------------------------------
// Moveset DNA — a small shareable payload, like character DNA. Copy the
// string, send it to someone, they paste it in and get your whole moveset.
// Only filled slots and non-default AI settings are stored, so it stays tiny.
// ---------------------------------------------------------------------------

interface MovesetDnaPayload {
    v: 1;
    s: Record<string, string>;
    c: [string, string, string[], ComboEnderType, string | null][];
    g: (string | null)[];
    f: (string | null)[];
    u: string | null;
    p: (string | null)[];
    pp: 0 | 1;
    a: Record<string, AISettings>;
}

function toBase64(text: string): string {
    if (typeof btoa !== 'undefined') {
        return btoa(encodeURIComponent(text).replace(/%([0-9A-F]{2})/g, (_, h) => String.fromCharCode(parseInt(h, 16))));
    }
    // Node (tests / scripts): Buffer is available.
    return (globalThis as unknown as { Buffer: { from(s: string, e: string): { toString(e: string): string } } }).Buffer.from(text, 'utf-8').toString('base64');
}

function fromBase64(encoded: string): string {
    if (typeof atob !== 'undefined') {
        return decodeURIComponent(atob(encoded).split('').map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2)).join(''));
    }
    return (globalThis as unknown as { Buffer: { from(s: string, e: string): { toString(e: string): string } } }).Buffer.from(encoded, 'base64').toString('utf-8');
}

export function movesetToDNA(state: MovesetState): string {
    const filledSlots: Record<string, string> = {};
    for (const [slotId, moveId] of Object.entries(state.slots)) {
        if (moveId) filledSlots[slotId] = moveId;
    }
    const payload: MovesetDnaPayload = {
        v: 1,
        s: filledSlots,
        c: state.combos
            .filter((ch) => ch.steps.length > 0 || ch.enderMoveId)
            .map((ch) => [ch.id, ch.name, ch.steps, ch.ender, ch.enderMoveId]),
        g: state.signatures,
        f: state.finishers,
        u: state.superFinisher,
        p: state.paybacks,
        pp: state.primaryPayback,
        a: state.aiSettings,
    };
    return `BMV1.${toBase64(JSON.stringify(payload))}`;
}

/** Parse a DNA string back into a moveset. Returns null when the string is
 * not a valid moveset payload (wrong prefix, bad encoding, bad shape). */
export function movesetFromDNA(dna: string): MovesetState | null {
    try {
        const trimmed = dna.trim();
        if (!trimmed.startsWith('BMV1.')) return null;
        const payload = JSON.parse(fromBase64(trimmed.slice(5))) as MovesetDnaPayload;
        if (payload.v !== 1 || typeof payload.s !== 'object') return null;
        const base = createDefaultMoveset();
        // Start from empty slots, then lay the DNA on top — a shared moveset
        // is exactly what its maker saved, nothing extra.
        for (const slot of MOVESET_SLOTS) {
            if (slot.category === 'signatures' || slot.category === 'finisher') continue;
            base.slots[slot.id] = payload.s[slot.id] ?? null;
        }
        base.combos = Array.from({ length: COMBO_COUNT }, (_, i) => createEmptyCombo(i));
        for (const [id, name, steps, ender, enderMoveId] of payload.c ?? []) {
            const idx = base.combos.findIndex((ch) => ch.id === id);
            if (idx >= 0) base.combos[idx] = { id, name, steps: steps as ComboStep[], ender, enderMoveId };
        }
        if (Array.isArray(payload.g) && payload.g.length === MAX_SIGNATURES) base.signatures = payload.g;
        if (Array.isArray(payload.f) && payload.f.length === MAX_FINISHERS) base.finishers = payload.f;
        base.superFinisher = payload.u ?? null;
        if (Array.isArray(payload.p) && payload.p.length === 2) base.paybacks = payload.p;
        base.primaryPayback = payload.pp === 1 ? 1 : 0;
        base.aiSettings = payload.a ?? {};
        return base;
    } catch {
        return null;
    }
}
