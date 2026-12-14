// src/data/schemas.ts
import type { MovesetState } from './moveset2k';
import type { AttireSlotData } from '../types/character';
import type { Caw2k26ProfileBlock } from './caw2k26';

export enum ECreationCategory {
    Superstar_Body = 'Superstar_Body',
    Superstar_Face = 'Superstar_Face',
    Superstar_Hair = 'Superstar_Hair',
    Superstar_Torso = 'Superstar_Torso',
    Superstar_Masks = 'Superstar_Masks',
    Superstar_Clothing = 'Superstar_Clothing',
    Superstar_Accessories = 'Superstar_Accessories',
    Superstar_Payback = 'Superstar_Payback',
    Moveset_Library = 'Moveset_Library',
    Arena_Barricade = 'Arena_Barricade',
    Arena_Ramp = 'Arena_Ramp',
    Arena_Tron = 'Arena_Tron',
    Entrance_Sequence = 'Entrance_Sequence'
}

export enum EUnlockState {
    Locked = 'Locked',
    Unlocked = 'Unlocked',
    DLC = 'DLC'
}

export interface FCreationItemRow {
    ItemID: string;
    Category: ECreationCategory;
    Subcategory: string;
    DisplayName: string;
    ThumbnailIcon: string;
    AssetRef: string;
    UnlockState: EUnlockState;
    SlotIndex: number;
    bAllowsLayering: boolean;
}

export interface UCreationPartAsset {
    ItemID: string;
    Category: ECreationCategory;
    PartMesh: string;
    MaterialVariants: string[];
    MaxLayerCount?: number;
    bAllowsLayering: boolean;
    SlotTags: string[];
}

export enum EOpponentState {
    Standing = 'Standing',
    GroundedFaceUp = 'GroundedFaceUp',
    GroundedFaceDown = 'GroundedFaceDown',
    Dazed = 'Dazed',
    DazedInRopes = 'DazedInRopes',
    StunnedInCorner = 'StunnedInCorner',
    TreeOfWoe = 'TreeOfWoe',
    OnTopRope = 'OnTopRope',
    OnApron = 'OnApron',
    SeatedMidRope = 'SeatedMidRope',
    SeatedTopRope = 'SeatedTopRope',
    SeatedGround = 'SeatedGround',
    OutsideFloor = 'OutsideFloor',
    AtGuardrail = 'AtGuardrail',
    AtTable = 'AtTable'
}

export enum EFacing {
    Front = 'Front',
    Rear = 'Rear'
}

export enum ELocation {
    CenterRing = 'CenterRing',
    NearRopes = 'NearRopes',
    Corner = 'Corner',
    Apron = 'Apron',
    Floor = 'Floor',
    TopRope = 'TopRope'
}

export enum EDirectionalVariant {
    Neutral = 'Neutral',
    Up = 'Up',
    Down = 'Down',
    Left = 'Left',
    Right = 'Right'
}

export interface UMovesetLibraryAsset {
    MoveID: string;
    PositionGroup: string;
    MoveClass: string;
    MoveMontage: string;
    PreviewThumbnail: string;
    StaminaCost: number;
    UnlockState: EUnlockState;
    // State Gating
    RequiredOpponentState?: EOpponentState;
    RequiredFacing?: EFacing;
    RequiredLocation?: ELocation;
    DirectionalVariant?: EDirectionalVariant;
    // --- 2K moveset catalogue fields (filled by moveLibrary.ts from
    // assets/moves/bannon_move_library.json; all optional so hand-built
    // assets keep working) ---
    /** The move's real name ("Deadlift German"). MoveID is the slug of this. */
    DisplayName?: string;
    /** How hard the move hits (0-100, from the catalogue). Null = not a damage move. */
    Power?: number | null;
    /** Which fighting styles favour this move. */
    Styles?: string[];
    /** The real engine key this move routes through (a GRAPPLE_POSITIONS /
     * DIVE_TYPES / submission / pin / position key). */
    EngineKey?: string;
    /** Which engine system routes this move. */
    EngineKind?: 'pos' | 'dive' | 'sub' | 'pin' | 'strike' | 'position' | 'taunt';
    /** The raw catalogue `from` position (STANDING_FRONT, CORNER, TOP_ROPE...). */
    FromPosition?: string;
    /** Plain-language note from the catalogue, when it has one. */
    Description?: string;
    /** A rule-breaking move (low blow, eye rake) — the referee may catch you. */
    bDirty?: boolean;
    /** A flashy, crowd-pleasing move. */
    bShowmanship?: boolean;
    /** For taunts: who the taunt is aimed at. */
    TauntKind?: 'crowd' | 'opponent' | 'wakeup' | 'favorite';
    /** For submissions: which body part the hold attacks. */
    Limb?: string;
}

export enum EPaybackEffect {
    Buff = 'Buff',
    Stun = 'Stun',
    Escape = 'Escape',
    StealMove = 'StealMove',
    SummonAlly = 'SummonAlly'
}

export interface PaybackSystem {
    PaybackID: string;
    DisplayName: string;
    TriggerCondition: string;
    EffectType: EPaybackEffect;
    bCausesDisqualification: boolean;
}

export interface InjuryPersistence {
    head: number;
    torso: number;
    leftArm: number;
    rightArm: number;
    leftLeg: number;
    rightLeg: number;
    // Helper to calculate speed/movement modifiers based on injuries
    calculateSpeedModifier?(): number;
    calculateTurnRadiusModifier?(): number;
}

export interface FEquippedItem {
    ItemID: string;
    LayerOrder: number;
    ColorOverride: { r: number, g: number, b: number, a: number };
    Opacity: number;
}

export interface FCreationSaveProfile {
    ProfileID: string;
    SuperstarName: string;
    BodyTemplate: string;
    SliderValues: Record<string, number>;
    EquippedItems: FEquippedItem[];
    MovesetSlots: Record<string, string>;
    PoseID: string;
    SubTraits?: string[]; // Persistent personality / gameplay sub-traits
    Injuries?: InjuryPersistence; // Limb injury damage state
    /**
     * The full 2K moveset: every slot, the 30 combos, the 5+5 signatures and
     * finishers, the Super Finisher, the 2 paybacks, and the per-slot AI
     * settings. MovesetSlots mirrors the filled slots (slotId -> moveId) for
     * anything that only reads the flat map.
     */
    Moveset?: MovesetState;
    /**
     * Extra attire slots 2-4 (Ring 2, Entrance 1, Entrance 2). Slot 1 (Ring
     * Attire 1) stays in EquippedItems, as before.
     */
    ExtraAttires?: {
        entrance1?: AttireSlotData;
        ring2?: AttireSlotData;
        entrance2?: AttireSlotData;
    };
    /** The wrestler's bio. */
    Bio?: string;
    /** Alternate personas: a different look and moveset under the same wrestler. */
    Personas?: { id: string; name: string; attireLabel: string; movesetId: string }[];
    /**
     * Whole-model body per attire slot (frontend lane): attire slot id ->
     * rigged imported GLB path, used as the whole body for that slot. Any
     * roster character's model, any source game. Absent/null = the
     * profile's own sculpted body.
     */
    AttireModels?: Record<string, string | null>;
    /**
     * Mixed parts across games (frontend lane): part slot -> part reference
     * ("<glb>#<node>" or "<glb>" when the whole file is the part). Only
     * Pantera's tail exists in-repo today; parts drop in as the full-pull
     * lane delivers them.
     */
    MixedParts?: Record<string, string | null>;
    /**
     * The 2K26 creation block (PS-8): body detail + body art + face/hair
     * extras + per-part placement offsets. Optional — old saves without
     * it keep loading, and the profile just has no 2K26 extras.
     */
    Caw2k26?: Caw2k26ProfileBlock;
    /** Eye colour (hex, e.g. '#3b82f6'). The face panel's colour picker
     *  writes it; without this field the colour reset to red on load. */
    EyeColor?: string;
}
