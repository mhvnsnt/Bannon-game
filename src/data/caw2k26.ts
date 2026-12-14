// caw2k26.ts — the WWE 2K26 Create-A-Superstar (CAS) system, wired into
// Bannon's Creation Suite.
//
// Source: WWE 2K26 v1.06 (FitGirl), bakedfile01/02 CAK catalogs + the
// extracted CAS subsets on the Oracle VM. The full inventory lives in
// assets/creation/wwe2k26-caw-catalog.json; this module is the typed,
// UI-ready shape of it.
//
// What 2K26's CAS is, in plain words: 54 part tables ("jtables") — one per
// kind of thing you can put on a wrestler (hair, tops, boots, masks, face
// paint, scars...). Each table is a FlatBuffers file (.jsfb) listing every
// part in that category. Around the tables sit the system files: body-morph
// targets for 12 body regions, body-type definitions, face-structure data,
// default archetypes/personas/appearances (male + female), and the part
// category/tag tables.
//
// What this module holds TODAY: the full category taxonomy (all 54, mapped
// onto Bannon's Face / Body / Attire screens), the 12 body-morph regions,
// the 2K26 limits, the per-category swap status (PS-2), and the
// profile-extension types. Part NAMES per category come from the jtable
// decode (tools/caw2k26/decode_jtables.py) as a generated caw2k26-parts.ts
// — the decode LANDED (PR #224, 14,440 parts). No part names are invented
// here: the jtables carry no names, so parts show as "<Label> #<partId>"
// until the SDB name pass resolves real names (see caw2k26-parts.ts).
//
// NOTE: the part list itself lives in caw2k26-parts.ts (generated) and the
// lookups live in caw2k26-parts-wiring.ts — this module's CAW2K26_PARTS is
// still the empty placeholder. UI code must import from the wiring module
// (caw2k26PartsByCategory / caw2k26PartByItemId), never from here.
//
// Companion catalogs already in Bannon (build on them, don't redo them):
//   - assets/creation/wmxix-caw-catalog.tsv — WrestleMania XIX, 2,690 parts
//   - assets/creation/nomercy-mesh-pool-index.json — No Mercy, 3,570 entries
// The zone vocabulary below (hair, face, upper, lower, shoes, wrist, knee,
// elbow) is shared across all three catalogs on purpose.

// ---------------------------------------------------------------------------
// Sections — these match CreationSuite.tsx exactly.
// ---------------------------------------------------------------------------

/** Top-level CAW menu sections (CreationSuite CawSection). */
export type Caw2k26Section = 'face' | 'body' | 'attire';

/** Face sub-panels (CreationSuite FacePanelId) + attire sub-views. */
export type Caw2k26View =
    | 'face' // Head & Face
    | 'face_details' // Scars, blemishes
    | 'makeup' // Paint layers
    | 'hair' // Hair & facial hair
    | 'body' // Body Parts screen
    | 'upper' // Upper Body screen
    | 'lower' // Lower Body screen
    | 'headwear'
    | 'masks'
    | 'accessories';

// ---------------------------------------------------------------------------
// Categories — the 54 jtables, mapped onto Bannon.
// ---------------------------------------------------------------------------

export interface Caw2k26Category {
    /** The 2K26 jtable name, e.g. 'HAIR'. This is the stable key. */
    id: string;
    /** Plain-words label for the UI, e.g. 'Hair'. */
    label: string;
    /** Where it lives in Bannon's Creation Suite. */
    section: Caw2k26Section;
    /** Which sub-panel/view inside the section. */
    view: Caw2k26View;
    /** The SuperstarProfile field the part lands in. */
    bannonTarget: string;
    /**
     * Item-id prefix for parts in this category. Follows the save-loader
     * prefix rules in layers.ts: footwear needs footwear_/boots_/shoes_,
     * headwear needs headwear_/hat_, masks need mask_, accessories need acc_.
     * Anything else is saved but silently dropped on the next load.
     */
    idPrefix: string;
    /** Source table size in bytes (expanded, from the CAK catalog). */
    tableBytes: number;
    /** Which CAK the table came from. */
    bakedfile: string;
    /**
     * Part count in this category, from the jtable decode's counts file
     * (caw2k26-parts.ts.counts.json, 14,440 records total). Never guessed.
     */
    partCount: number | null;
}

/**
 * All 54 2K26 CAS part categories. Order is Bannon's UI order: Face first
 * (head → details → makeup → hair), then Body, then Attire (upper → lower →
 * headwear → masks → accessories).
 */
export const CAW2K26_CATEGORIES: Caw2k26Category[] = [
    // --- Face: Head & Face ---
    { id: 'HEAD_TYPE', label: 'Head Shape', section: 'face', view: 'face', bannonTarget: 'face.headShape', idPrefix: 'head_2k26_', tableBytes: 37760, bakedfile: 'bakedfile01', partCount: 40 },
    { id: 'HEAD_OTHER', label: 'Head (Other)', section: 'face', view: 'face', bannonTarget: 'face.headOther', idPrefix: 'head_2k26_', tableBytes: 467336, bakedfile: 'bakedfile02', partCount: 518 },
    { id: 'EYE', label: 'Eyes', section: 'face', view: 'face', bannonTarget: 'face.eyes', idPrefix: 'eye_2k26_', tableBytes: 58568, bakedfile: 'bakedfile02', partCount: 66 },
    { id: 'EYEBROW', label: 'Eyebrows', section: 'face', view: 'face', bannonTarget: 'face.eyebrows', idPrefix: 'brow_2k26_', tableBytes: 81968, bakedfile: 'bakedfile02', partCount: 101 },
    { id: 'EYELASHE', label: 'Eyelashes', section: 'face', view: 'face', bannonTarget: 'face.eyelashes', idPrefix: 'lash_2k26_', tableBytes: 19888, bakedfile: 'bakedfile02', partCount: 24 },
    { id: 'LIP', label: 'Lips', section: 'face', view: 'face', bannonTarget: 'face.lips', idPrefix: 'lip_2k26_', tableBytes: 27824, bakedfile: 'bakedfile02', partCount: 34 },
    { id: 'TEETH', label: 'Teeth', section: 'face', view: 'face', bannonTarget: 'face.teeth', idPrefix: 'teeth_2k26_', tableBytes: 31592, bakedfile: 'bakedfile02', partCount: 38 },
    // --- Face: Face Details ---
    { id: 'HEAD_BLEMISHES', label: 'Blemishes', section: 'face', view: 'face_details', bannonTarget: 'face.blemishes', idPrefix: 'blemish_2k26_', tableBytes: 89272, bakedfile: 'bakedfile02', partCount: 110 },
    { id: 'HEADWRINKLE', label: 'Wrinkles', section: 'face', view: 'face_details', bannonTarget: 'face.blemishes', idPrefix: 'blemish_2k26_', tableBytes: 56408, bakedfile: 'bakedfile02', partCount: 72 },
    { id: 'MARKS_SCARS', label: 'Marks & Scars', section: 'face', view: 'face_details', bannonTarget: 'face.scars', idPrefix: 'scar_2k26_', tableBytes: 24560, bakedfile: 'bakedfile02', partCount: 30 },
    { id: 'SCARS', label: 'Scars', section: 'face', view: 'face_details', bannonTarget: 'face.scars', idPrefix: 'scar_2k26_', tableBytes: 12792, bakedfile: 'bakedfile02', partCount: 14 },
    // --- Face: Makeup & Facepaint ---
    { id: 'FACE_PAINT', label: 'Face Paint', section: 'face', view: 'makeup', bannonTarget: 'face.paintLayers', idPrefix: 'paint_2k26_', tableBytes: 217232, bakedfile: 'bakedfile02', partCount: 270 },
    { id: 'MAKE_UP', label: 'Makeup', section: 'face', view: 'makeup', bannonTarget: 'face.makeupLayers', idPrefix: 'makeup_2k26_', tableBytes: 51064, bakedfile: 'bakedfile02', partCount: 63 },
    // --- Face: Hair & Facial Hair ---
    { id: 'HAIR', label: 'Hair', section: 'face', view: 'hair', bannonTarget: 'hair.style', idPrefix: 'hair_2k26_', tableBytes: 646128, bakedfile: 'bakedfile02', partCount: 734 },
    { id: 'HAIR_SHAVE_DESIGNS', label: 'Shave Designs', section: 'face', view: 'hair', bannonTarget: 'hair.shaveDesign', idPrefix: 'hair_2k26_', tableBytes: 55592, bakedfile: 'bakedfile02', partCount: 72 },
    { id: 'GOATEE', label: 'Goatee', section: 'face', view: 'hair', bannonTarget: 'hair.facialHair', idPrefix: 'beard_2k26_', tableBytes: 46224, bakedfile: 'bakedfile02', partCount: 53 },
    { id: 'MUSTACHE', label: 'Mustache', section: 'face', view: 'hair', bannonTarget: 'hair.facialHair', idPrefix: 'beard_2k26_', tableBytes: 37368, bakedfile: 'bakedfile02', partCount: 43 },
    { id: 'SIDEBURNS', label: 'Sideburns', section: 'face', view: 'hair', bannonTarget: 'hair.facialHair', idPrefix: 'beard_2k26_', tableBytes: 22296, bakedfile: 'bakedfile02', partCount: 26 },
    // --- Body ---
    { id: 'BODY_TYPE', label: 'Body Type', section: 'body', view: 'body', bannonTarget: 'bodyTemplate', idPrefix: 'body_2k26_', tableBytes: 124896, bakedfile: 'bakedfile01', partCount: 125 },
    { id: 'SkinColors', label: 'Skin Colour', section: 'body', view: 'body', bannonTarget: 'torso.base', idPrefix: 'skin_2k26_', tableBytes: 76744, bakedfile: 'bakedfile01', partCount: 20 },
    { id: 'CASTextures', label: 'Skin Texture', section: 'body', view: 'body', bannonTarget: 'torso.base', idPrefix: 'skin_2k26_', tableBytes: 1148, bakedfile: 'bakedfile01', partCount: 16 },
    { id: 'BODY_HAIR_ARM', label: 'Arm Hair', section: 'body', view: 'body', bannonTarget: 'bodyDetail.hairArm', idPrefix: 'bodyhair_2k26_', tableBytes: 17528, bakedfile: 'bakedfile02', partCount: 19 },
    { id: 'BODY_HAIR_BACK', label: 'Back Hair', section: 'body', view: 'body', bannonTarget: 'bodyDetail.hairBack', idPrefix: 'bodyhair_2k26_', tableBytes: 15888, bakedfile: 'bakedfile02', partCount: 19 },
    { id: 'BODY_HAIR_FRONT', label: 'Chest Hair', section: 'body', view: 'body', bannonTarget: 'bodyDetail.hairFront', idPrefix: 'bodyhair_2k26_', tableBytes: 20808, bakedfile: 'bakedfile02', partCount: 25 },
    { id: 'BODY_HAIR_LEG', label: 'Leg Hair', section: 'body', view: 'body', bannonTarget: 'bodyDetail.hairLeg', idPrefix: 'bodyhair_2k26_', tableBytes: 3144, bakedfile: 'bakedfile02', partCount: 3 },
    { id: 'BODY_PAINT_ARM', label: 'Arm Paint', section: 'body', view: 'body', bannonTarget: 'bodyArt.paintArm', idPrefix: 'paint_2k26_', tableBytes: 80880, bakedfile: 'bakedfile02', partCount: 94 },
    { id: 'BODY_PAINT_BACK', label: 'Back Paint', section: 'body', view: 'body', bannonTarget: 'bodyArt.paintBack', idPrefix: 'paint_2k26_', tableBytes: 27984, bakedfile: 'bakedfile02', partCount: 33 },
    { id: 'BODY_PAINT_FRONT', label: 'Chest Paint', section: 'body', view: 'body', bannonTarget: 'bodyArt.paintFront', idPrefix: 'paint_2k26_', tableBytes: 20736, bakedfile: 'bakedfile02', partCount: 24 },
    { id: 'BODY_PAINT_LEG', label: 'Leg Paint', section: 'body', view: 'body', bannonTarget: 'bodyArt.paintLeg', idPrefix: 'paint_2k26_', tableBytes: 51840, bakedfile: 'bakedfile02', partCount: 59 },
    { id: 'BODY_VEIN', label: 'Veins', section: 'body', view: 'body', bannonTarget: 'bodyDetail.veins', idPrefix: 'vein_2k26_', tableBytes: 22192, bakedfile: 'bakedfile02', partCount: 24 },
    // --- Attire: Upper Body ---
    { id: 'TOPS', label: 'Tops', section: 'attire', view: 'upper', bannonTarget: 'clothing.upperBody', idPrefix: 'shirt_2k26_', tableBytes: 915008, bakedfile: 'bakedfile02', partCount: 1074 },
    { id: 'JACKETS', label: 'Jackets', section: 'attire', view: 'upper', bannonTarget: 'clothing.upperBody', idPrefix: 'jacket_2k26_', tableBytes: 1134776, bakedfile: 'bakedfile02', partCount: 1291 },
    { id: 'OUTFITS', label: 'Outfits', section: 'attire', view: 'upper', bannonTarget: 'clothing.upperBody', idPrefix: 'outfit_2k26_', tableBytes: 375832, bakedfile: 'bakedfile02', partCount: 432 },
    { id: 'COMBINATION', label: 'Combinations', section: 'attire', view: 'upper', bannonTarget: 'clothing.upperBody+lowerBody', idPrefix: 'outfit_2k26_', tableBytes: 147328, bakedfile: 'bakedfile02', partCount: 173 },
    { id: 'BRASSIERE', label: 'Brassiere', section: 'attire', view: 'upper', bannonTarget: 'clothing.upperBody', idPrefix: 'shirt_2k26_', tableBytes: 239456, bakedfile: 'bakedfile02', partCount: 279 },
    { id: 'ELBOW_PADS', label: 'Elbow Pads', section: 'attire', view: 'upper', bannonTarget: 'accessories', idPrefix: 'acc_elbowpads_2k26_', tableBytes: 317856, bakedfile: 'bakedfile02', partCount: 325 },
    { id: 'WRIST', label: 'Wristbands', section: 'attire', view: 'upper', bannonTarget: 'accessories', idPrefix: 'acc_wristbands_2k26_', tableBytes: 762648, bakedfile: 'bakedfile02', partCount: 783 },
    { id: 'ARM_ACCESSORY', label: 'Arm Accessories', section: 'attire', view: 'upper', bannonTarget: 'accessories', idPrefix: 'acc_2k26_', tableBytes: 766688, bakedfile: 'bakedfile02', partCount: 791 },
    { id: 'UPPER_ACCESSORY', label: 'Upper Accessories', section: 'attire', view: 'upper', bannonTarget: 'accessories', idPrefix: 'acc_2k26_', tableBytes: 435056, bakedfile: 'bakedfile02', partCount: 491 },
    // --- Attire: Lower Body ---
    { id: 'BOTTOMS', label: 'Bottoms', section: 'attire', view: 'lower', bannonTarget: 'clothing.lowerBody', idPrefix: 'lower_2k26_', tableBytes: 816624, bakedfile: 'bakedfile02', partCount: 946 },
    { id: 'TIGHTS', label: 'Tights', section: 'attire', view: 'lower', bannonTarget: 'clothing.lowerBody', idPrefix: 'lower_tights_2k26_', tableBytes: 523696, bakedfile: 'bakedfile02', partCount: 612 },
    { id: 'UNDERWEAR', label: 'Underwear', section: 'attire', view: 'lower', bannonTarget: 'clothing.lowerBody', idPrefix: 'lower_2k26_', tableBytes: 376888, bakedfile: 'bakedfile02', partCount: 437 },
    { id: 'UNDERWEAR_DESIGN', label: 'Underwear Designs', section: 'attire', view: 'lower', bannonTarget: 'clothing.lowerBody', idPrefix: 'lower_2k26_', tableBytes: 11888, bakedfile: 'bakedfile02', partCount: 14 },
    { id: 'KNEE_PADS', label: 'Knee Pads', section: 'attire', view: 'lower', bannonTarget: 'accessories', idPrefix: 'acc_kneepads_2k26_', tableBytes: 720800, bakedfile: 'bakedfile02', partCount: 752 },
    { id: 'KICKPADS', label: 'Kickpads', section: 'attire', view: 'lower', bannonTarget: 'clothing.footwear', idPrefix: 'footwear_kickpads_2k26_', tableBytes: 41864, bakedfile: 'bakedfile02', partCount: 47 },
    { id: 'SOCKS', label: 'Socks', section: 'attire', view: 'lower', bannonTarget: 'clothing.footwear', idPrefix: 'socks_2k26_', tableBytes: 98888, bakedfile: 'bakedfile02', partCount: 109 },
    { id: 'SHOES', label: 'Shoes & Boots', section: 'attire', view: 'lower', bannonTarget: 'clothing.footwear', idPrefix: 'shoes_2k26_', tableBytes: 1444104, bakedfile: 'bakedfile02', partCount: 1713 },
    // --- Attire: Headwear ---
    { id: 'CAP_HATS', label: 'Caps & Hats', section: 'attire', view: 'headwear', bannonTarget: 'clothing.headwear', idPrefix: 'headwear_2k26_', tableBytes: 290544, bakedfile: 'bakedfile02', partCount: 326 },
    { id: 'HORN', label: 'Horns', section: 'attire', view: 'headwear', bannonTarget: 'clothing.headwear', idPrefix: 'headwear_2k26_', tableBytes: 23584, bakedfile: 'bakedfile02', partCount: 27 },
    // --- Attire: Masks ---
    { id: 'MASK', label: 'Masks', section: 'attire', view: 'masks', bannonTarget: 'masks', idPrefix: 'mask_2k26_', tableBytes: 254456, bakedfile: 'bakedfile02', partCount: 279 },
    { id: 'MASK_DESIGN', label: 'Mask Designs', section: 'attire', view: 'masks', bannonTarget: 'masks', idPrefix: 'mask_2k26_', tableBytes: 40240, bakedfile: 'bakedfile02', partCount: 50 },
    // --- Attire: Accessories ---
    { id: 'GLASSES', label: 'Glasses', section: 'attire', view: 'accessories', bannonTarget: 'accessories', idPrefix: 'acc_glasses_2k26_', tableBytes: 173568, bakedfile: 'bakedfile02', partCount: 198 },
    { id: 'PIERCE', label: 'Piercings', section: 'attire', view: 'accessories', bannonTarget: 'accessories', idPrefix: 'acc_2k26_', tableBytes: 262136, bakedfile: 'bakedfile02', partCount: 309 },
    { id: 'BELT', label: 'Belts', section: 'attire', view: 'accessories', bannonTarget: 'accessories', idPrefix: 'acc_belt_2k26_', tableBytes: 194288, bakedfile: 'bakedfile02', partCount: 213 },
];

export const CAW2K26_CATEGORY_COUNT = CAW2K26_CATEGORIES.length; // 54

export function caw2k26Category(id: string): Caw2k26Category | undefined {
    return CAW2K26_CATEGORIES.find((c) => c.id === id);
}

export function caw2k26CategoriesForSection(section: Caw2k26Section): Caw2k26Category[] {
    return CAW2K26_CATEGORIES.filter((c) => c.section === section);
}

export function caw2k26CategoriesForView(view: Caw2k26View): Caw2k26Category[] {
    return CAW2K26_CATEGORIES.filter((c) => c.view === view);
}

// ---------------------------------------------------------------------------
// Parts — filled by the jtable decode (caw2k26-parts.ts, generated).
// ---------------------------------------------------------------------------

export interface Caw2k26Part {
    /** Bannon item id, e.g. 'hair_2k26_long_wavy_03'. Built from the
     *  category's idPrefix + a slug of the 2K26 part name. */
    itemId: string;
    /** Display name from the 2K26 table (kept verbatim). */
    name: string;
    /** The jtable this part came from. */
    category: string;
    /** The 2K26 part id, when the table carries one. */
    partId?: number | string;
    /** Gender lock from the table, when present: 'male' | 'female' | both. */
    gender?: 'male' | 'female' | 'both';
    /** 2K26 tags, when the table carries them. */
    tags?: string[];
}

/**
 * Every decoded 2K26 part, all categories. EMPTY BY DESIGN — the real list
 * lives in the generated caw2k26-parts.ts, which exports its own
 * CAW2K26_PARTS. This placeholder stays so older imports keep compiling,
 * but UI code must use caw2k26PartsByCategory / caw2k26PartByItemId from
 * caw2k26-parts-wiring.ts, which read the generated list. An empty list
 * here does NOT mean "this category has no parts".
 */
export const CAW2K26_PARTS: Caw2k26Part[] = [];

/**
 * Parts in a category, from THIS module's placeholder list — always empty.
 * Kept for source compatibility; use caw2k26PartsByCategory(category)
 * from caw2k26-parts-wiring.ts for the real catalog.
 */
export function caw2k26PartsForCategory(category: string): Caw2k26Part[] {
    return CAW2K26_PARTS.filter((p) => p.category === category);
}

/**
 * True once the decode has landed and parts exist for this category.
 * Reads the placeholder list, so it always returns false — use
 * caw2k26PartsByCategory(category).length > 0 from the wiring module.
 */
export function caw2k26CategoryReady(category: string): boolean {
    return caw2k26PartsForCategory(category).length > 0;
}

// ---------------------------------------------------------------------------
// Swap status — which categories the part swapper (PS-2) has proven.
// ---------------------------------------------------------------------------

/**
 * How far the swapper has proven a category. Copied from the merged slots
 * file (assets/creation/wwe2k26-customize-slots.json, PS-2, PR #483) —
 * the React app can't read the brick's runtime JSON at compile time, so
 * this table is the UI's copy. PS-9 (the swap gate) keeps the two in sync.
 *
 * - 'proven': a mesh slot — setPart swaps it onto any character today
 *   (25 categories). The fit tells the engine how the part is fitted:
 *   'head' (hair, eyes, masks...), 'limb' (elbow/knee pads, joint-anchored),
 *   'body' (everything else).
 * - 'mechanism': a texture slot — the composite path exists (paint onto
 *   M_Head / M_Body), but no per-part swap has been proven yet (23).
 * - 'unmapped': no mesh or texture target is known at all (6) — the part
 *   is browsable and storable, but nothing can put it on a body yet.
 *
 * Unproven categories are SHOWN with their badge, never hidden (PS-8 brief).
 */
export interface Caw2k26SlotStatus {
    kind: 'mesh' | 'texture' | 'unmapped';
    status: 'proven' | 'mechanism' | 'unmapped';
    /** Mesh slots only: which reference mesh setPart fits the part to. */
    fit?: 'head' | 'body' | 'limb';
    /** The 2K26 mesh(es) this category's parts land on (empty when unmapped). */
    meshes: string[];
}

export const CAW2K26_SLOT_STATUS: Record<string, Caw2k26SlotStatus> = {
    ARM_ACCESSORY: { kind: 'mesh', status: 'proven', fit: 'body', meshes: ['M_L_A_Acce', 'M_R_A_Acce'] },
    BELT: { kind: 'mesh', status: 'proven', fit: 'body', meshes: ['M_Belt'] },
    BODY_HAIR_ARM: { kind: 'texture', status: 'mechanism', meshes: ['M_Body'] },
    BODY_HAIR_BACK: { kind: 'texture', status: 'mechanism', meshes: ['M_Body'] },
    BODY_HAIR_FRONT: { kind: 'texture', status: 'mechanism', meshes: ['M_Body'] },
    BODY_HAIR_LEG: { kind: 'texture', status: 'mechanism', meshes: ['M_Body'] },
    BODY_PAINT_ARM: { kind: 'texture', status: 'mechanism', meshes: ['M_Body'] },
    BODY_PAINT_BACK: { kind: 'texture', status: 'mechanism', meshes: ['M_Body'] },
    BODY_PAINT_FRONT: { kind: 'texture', status: 'mechanism', meshes: ['M_Body'] },
    BODY_PAINT_LEG: { kind: 'texture', status: 'mechanism', meshes: ['M_Body'] },
    BODY_TYPE: { kind: 'unmapped', status: 'unmapped', meshes: [] },
    BODY_VEIN: { kind: 'texture', status: 'mechanism', meshes: ['M_Body'] },
    BOTTOMS: { kind: 'mesh', status: 'proven', fit: 'body', meshes: ['M_Bottoms'] },
    BRASSIERE: { kind: 'mesh', status: 'proven', fit: 'body', meshes: ['M_Brassiere'] },
    CAP_HATS: { kind: 'mesh', status: 'proven', fit: 'head', meshes: ['M_Cap'] },
    CASTextures: { kind: 'unmapped', status: 'unmapped', meshes: [] },
    COMBINATION: { kind: 'mesh', status: 'proven', fit: 'body', meshes: ['M_Combinations'] },
    ELBOW_PADS: { kind: 'mesh', status: 'proven', fit: 'limb', meshes: ['M_L_Elbowpad', 'M_R_Elbowpad', 'M_R_ElbowPad'] },
    EYE: { kind: 'mesh', status: 'proven', fit: 'head', meshes: ['M_EYE'] },
    EYEBROW: { kind: 'texture', status: 'mechanism', meshes: ['M_Head'] },
    EYELASHE: { kind: 'mesh', status: 'proven', fit: 'head', meshes: ['M_transB_eyelash', 'M_TransB_eyelash', 'M_Eyelash'] },
    FACE_PAINT: { kind: 'texture', status: 'mechanism', meshes: ['M_Head'] },
    GLASSES: { kind: 'mesh', status: 'proven', fit: 'head', meshes: ['M_Glasses'] },
    GOATEE: { kind: 'texture', status: 'mechanism', meshes: ['M_Head'] },
    HAIR: { kind: 'mesh', status: 'proven', fit: 'head', meshes: ['M_Hair', 'M_Hair2'] },
    HAIR_SHAVE_DESIGNS: { kind: 'texture', status: 'mechanism', meshes: ['M_Head'] },
    HEADWRINKLE: { kind: 'texture', status: 'mechanism', meshes: ['M_Head'] },
    HEAD_BLEMISHES: { kind: 'texture', status: 'mechanism', meshes: ['M_Head'] },
    HEAD_OTHER: { kind: 'texture', status: 'mechanism', meshes: ['M_Head'] },
    HEAD_TYPE: { kind: 'unmapped', status: 'unmapped', meshes: [] },
    HORN: { kind: 'unmapped', status: 'unmapped', meshes: [] },
    JACKETS: { kind: 'mesh', status: 'proven', fit: 'body', meshes: ['M_Jacket'] },
    KICKPADS: { kind: 'unmapped', status: 'unmapped', meshes: [] },
    KNEE_PADS: { kind: 'mesh', status: 'proven', fit: 'limb', meshes: ['M_Kneepads', 'M_L_Kneepad', 'M_R_Kneepad', 'M_L_Kneepad_Chain'] },
    LIP: { kind: 'texture', status: 'mechanism', meshes: ['M_Head'] },
    MAKE_UP: { kind: 'mesh', status: 'proven', fit: 'head', meshes: ['M_transB_eyeshadow', 'M_transB_eyesha'] },
    MARKS_SCARS: { kind: 'texture', status: 'mechanism', meshes: ['M_Head'] },
    MASK: { kind: 'mesh', status: 'proven', fit: 'head', meshes: ['M_Mask'] },
    MASK_DESIGN: { kind: 'texture', status: 'mechanism', meshes: ['M_Head'] },
    MUSTACHE: { kind: 'texture', status: 'mechanism', meshes: ['M_Head'] },
    OUTFITS: { kind: 'mesh', status: 'proven', fit: 'body', meshes: ['M_Outfit', 'M_Outfit_strapsDown', 'outfit:skinned'] },
    PIERCE: { kind: 'mesh', status: 'proven', fit: 'head', meshes: ['M_Pierce'] },
    SCARS: { kind: 'texture', status: 'mechanism', meshes: ['M_Head'] },
    SHOES: { kind: 'mesh', status: 'proven', fit: 'body', meshes: ['M_Shoes'] },
    SIDEBURNS: { kind: 'texture', status: 'mechanism', meshes: ['M_Head'] },
    SOCKS: { kind: 'mesh', status: 'proven', fit: 'body', meshes: ['M_Socks'] },
    SkinColors: { kind: 'unmapped', status: 'unmapped', meshes: [] },
    TEETH: { kind: 'mesh', status: 'proven', fit: 'head', meshes: ['M_Teeth', 'M_Teef'] },
    TIGHTS: { kind: 'mesh', status: 'proven', fit: 'body', meshes: ['M_Tights'] },
    TOPS: { kind: 'mesh', status: 'proven', fit: 'body', meshes: ['M_Tops', 'M_Tops1', 'M_tops', 'M_Vest'] },
    UNDERWEAR: { kind: 'mesh', status: 'proven', fit: 'body', meshes: ['M_Underwear'] },
    UNDERWEAR_DESIGN: { kind: 'texture', status: 'mechanism', meshes: ['M_Tights', 'M_Body'] },
    UPPER_ACCESSORY: { kind: 'mesh', status: 'proven', fit: 'body', meshes: ['M_U_Acce', 'M_U_acce', 'M_Ula_Fala'] },
    WRIST: { kind: 'mesh', status: 'proven', fit: 'body', meshes: ['M_L_Wrist', 'M_R_Wrist', 'M_L_Wrists', 'M_R_Wrists', 'M_L_wrist', 'M_R_wrist'] },
};

/** Swap status for a category, or undefined for an unknown id. */
export function caw2k26SlotStatus(category: string): Caw2k26SlotStatus | undefined {
    return CAW2K26_SLOT_STATUS[category];
}

// ---------------------------------------------------------------------------
// Body morphing — 2K26's 12 morph regions (bakedfile01 CAS/Body_Morph/).
// Each region ships a _00000 (min) and _10000 (max) target file.
// ---------------------------------------------------------------------------

export interface Caw2k26MorphRegion {
    /** The 2K26 region name, e.g. 'Arms_Upper'. */
    region: string;
    /** Plain-words label. */
    label: string;
    /**
     * Bannon bodySliders key, or a NEW: key when Bannon has no slider for
     * this region yet. 2K26 splits upper/lower arms and legs; Bannon has
     * one arm slider and one leg slider plus lengths — the splits land as
     * new sliders (see docs/2K26-CAW.md).
     */
    bannonSlider: string;
}

export const CAW2K26_MORPH_REGIONS: Caw2k26MorphRegion[] = [
    { region: 'Neck', label: 'Neck', bannonSlider: 'neck' },
    { region: 'Shoulders', label: 'Shoulders', bannonSlider: 'shoulders' },
    { region: 'Chest', label: 'Chest', bannonSlider: 'chest' },
    { region: 'Stomach', label: 'Stomach', bannonSlider: 'waist' },
    { region: 'Back', label: 'Back', bannonSlider: 'NEW:back' },
    { region: 'Buttocks', label: 'Buttocks', bannonSlider: 'NEW:buttocks' },
    { region: 'Arms', label: 'Arms', bannonSlider: 'arms' },
    { region: 'Arms_Upper', label: 'Upper Arms', bannonSlider: 'NEW:armsUpper' },
    { region: 'Arms_Lower', label: 'Lower Arms', bannonSlider: 'NEW:armsLower' },
    { region: 'Legs', label: 'Legs', bannonSlider: 'legs' },
    { region: 'Legs_Upper', label: 'Upper Legs', bannonSlider: 'NEW:legsUpper' },
    { region: 'Legs_Lower', label: 'Lower Legs', bannonSlider: 'NEW:legsLower' },
];

// ---------------------------------------------------------------------------
// 2K26 limits — from 2K's official Ringside Report (Universe and Creations).
// layers.ts already carries the layer numbers; these are the rest.
// ---------------------------------------------------------------------------

/** Created-superstar save slots in 2K26 (doubled from 100 in 2K25). */
export const CAW2K26_SAVE_SLOTS = 200;
/** Body-type templates 2K26 ships as starting points ("40+"). */
export const CAW2K26_BODY_TEMPLATES = '40+';
/** 2K26's two-tone hair colour blending (two colours + blend position +
 *  sharpness). Bannon's hair colour is a single colour today. */
export const CAW2K26_TWO_TONE_HAIR = true;
/** Create-An-Image slots in 2K26 (doubled from 1,000). */
export const CAW2K26_IMAGE_SLOTS = 2000;

// ---------------------------------------------------------------------------
// Profile extensions — new OPTIONAL fields for SuperstarProfile
// (src/types/character.ts). All optional so old saves keep loading.
// The serializer round-trips them once added; nothing here breaks a save
// that doesn't have them.
// ---------------------------------------------------------------------------

/** Body-hair + vein detail, from the BODY_HAIR_* and BODY_VEIN tables. */
export interface Caw2k26BodyDetail {
    hairArm?: string;
    hairBack?: string;
    hairFront?: string;
    hairLeg?: string;
    veins?: string;
    /** Skin texture (CASTextures). The category table lists CASTextures as
     *  targeting torso.base, but SkinColors already owns that slot — a
     *  colour and a texture picked together would fight over one field.
     *  The texture lives here instead; the colour stays on torso.base. */
    skinTexture?: string;
}

/** Body-paint layers, from the BODY_PAINT_* tables. These count as BODY
 *  layers (out of 40) alongside face paint — see layers.ts bodyLayersUsed. */
export interface Caw2k26BodyArt {
    paintArm?: string[];
    paintBack?: string[];
    paintFront?: string[];
    paintLeg?: string[];
}

/** Face extras 2K26 has that Bannon's face type doesn't yet. Eyelashes are
 *  NOT here: the face type already has its own `eyelashes` string field,
 *  and the EYELASHE picker writes that. Eyes ARE here: `face.eyes` holds
 *  morph numbers (shape/size/colour/spacing), not a part id, so the EYE
 *  part id needs this home. */
export interface Caw2k26FaceExtras {
    eyebrows?: string;
    eyes?: string;
    lips?: string;
    headShape?: string;
    headOther?: string;
}

/** Hair extras: shave designs carved into the head (2K26 HAIR_SHAVE_DESIGNS)
 *  and the two-tone colour blend. */
export interface Caw2k26HairExtras {
    shaveDesign?: string;
    /** Two-tone blend: second colour + where the blend sits (0–1) + how
     *  sharp the blend line is (0–1). */
    twoTone?: { color2: string; blendPosition: number; sharpness: number };
}

/**
 * Per-part placement offsets — 2K26's `parts_placement` screen, in the
 * shape Western Heart's MANIFEST uses (`offsets` + `default_socket`):
 * a position / rotation / scale nudge applied where the part sits.
 * Position is in metres, rotation in degrees, scale is a multiplier.
 * Keyed by equipped item id in Caw2k26ProfileBlock.placement.
 *
 * Stored + re-applied by the save profile today. The CUSTOMIZE engine
 * brick (v1.4.0) has no offset API yet — setPart takes no offsets — so
 * the 3D application is a follow-up; the stored offsets are what it
 * will read when it lands.
 */
export interface PartPlacement {
    position: [number, number, number];
    rotation: [number, number, number];
    scale: [number, number, number];
}

/** No offset at all — the part sits where the fitter put it. */
export const DEFAULT_PART_PLACEMENT: PartPlacement = {
    position: [0, 0, 0],
    rotation: [0, 0, 0],
    scale: [1, 1, 1],
};

/**
 * The whole 2K26 block, hung off the profile as `profile.caw2k26`.
 * One optional field — the profile type gains a single `caw2k26?` member.
 */
export interface Caw2k26ProfileBlock {
    bodyDetail?: Caw2k26BodyDetail;
    bodyArt?: Caw2k26BodyArt;
    faceExtras?: Caw2k26FaceExtras;
    hairExtras?: Caw2k26HairExtras;
    /** Per-part placement offsets, keyed by equipped item id. */
    placement?: Record<string, PartPlacement>;
    /** The 2K26 archetype this CAW started from (Male/FemaleSuperstarArchetypes). */
    archetype?: string;
    /** The 2K26 persona template (Male/FemaleSuperstarPersonas). */
    personaTemplate?: string;
    /** Body-morph values per 2K26 region, 0–100 (the Body_Morph targets). */
    morphs?: Partial<Record<string, number>>;
}

// ---------------------------------------------------------------------------
// Default parts (PS-8b) — PROCEDURAL-LAST: a new CAW, and any old save
// without a pick, gets a real 2K26 part, never a legacy placeholder id.
// Each constant is the FIRST part WITH a partId in its category, verified
// against the generated catalog (caw2k26-parts.ts): HAIR rec 0 is partId 1;
// TEETH and EYELASHE rec 0 are hash-only records (no partId), so their
// first real part is rec 1 / partId 1. ItemIds are STABLE (they do not
// change when the SDB name pass lands), so hard-coding them here is safe —
// and the PS-8b logic harness asserts they still equal the first real part
// of their category, so a catalog regeneration that reorders parts fails
// loudly instead of silently picking the wrong default.
// ---------------------------------------------------------------------------

/** Default hair: Hair #1, the first 2K26 hair part. Replaces 'hair_short'. */
export const DEFAULT_CAW2K26_HAIR = 'hair_2k26_hair_1';
/** Default teeth: Teeth #1, the first 2K26 teeth part. Replaces 'clean'. */
export const DEFAULT_CAW2K26_TEETH = 'teeth_2k26_teeth_1';
/** Default eyelashes: Eyelashes #1. Replaces 'standard'. */
export const DEFAULT_CAW2K26_EYELASHES = 'lash_2k26_eyelashe_1';
