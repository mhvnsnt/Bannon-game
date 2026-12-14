// arena_parts_2k.ts — the WWE 2K arena/ring part catalog, as data.
//
// Plain-language version: this is the shelf the arena creator's part lists
// pull from. Every row is one kind of 2K arena piece — where it lives in the
// 2K game files, which Bannon arena-spec field it fills, and what size image
// goes on it. Nothing here reads game files: the rows describe what the
// Steam downloads must bring back (see docs/arenas/ARENA_SUITE_GAP_MAP.md),
// and a row only becomes usable once its asset is actually in the repo.
//
// Evidence labels (same words as the repo's evidence-label law):
// - "layout-known" — the 2K file path is confirmed by public modding docs.
// - "part-known-path-UNVERIFIED" — the part type is confirmed, its exact
//   subfolder is not (the download lane lists pac/arena/ and records it).
// - "inner-path-TBD" — the part lives inside a 2K25/2K26 .cak archive and
//   its inner path is listed at extraction time with Aurora Forge.
// - "bannon-only" — Bannon's own field; 2K has no equivalent (rope type,
//   rope thickness, single corner pads).
//
// Companion files: docs/arenas/WWE2K_ARENA_SUITE_SPEC.md (the full spec),
// unreal/Content/Bannon/Data/DT_BannonArenaParts_2K.json (the same catalog
// as a UE DataTable), src/data/arena_spec_bridge.ts (web save -> UE spec).

export type ArenaPartEvidence =
  | 'layout-known'
  | 'part-known-path-UNVERIFIED'
  | 'inner-path-TBD'
  | 'bannon-only';

/** A 2K arena creator category (the sections in Create-an-Arena). */
export type ArenaPartCategory =
  | 'Venue'
  | 'Crowd'
  | 'Movie'
  | 'Arena Lighting'
  | 'Arena Props'
  | 'Stage'
  | 'Ring'
  | 'Ring Side'
  | 'Signage'
  | 'Config';

export interface ArenaPartSlot {
  /** Stable id, e.g. 'wwe2k19_arena_entrance'. Matches the DataTable ItemID. */
  id: string;
  /** 2K creator category this part belongs to. */
  category: ArenaPartCategory;
  /** Plain-language name shown in the creator's part list. */
  label: string;
  /** One line on what the part is, in plain words. */
  notes: string;
  /** Where it lives in a 2K19 install (null when there is no 2K19 path). */
  source2K19: string | null;
  /** Where it lives in 2K25/2K26 (null when there is no CAK path yet). */
  sourceCAK: string | null;
  /** The FBannonArenaSpec field this part fills, e.g. 'ring.posts'. */
  bannonField: string;
  /** Custom-image canvas for this surface (null when the part takes no image). */
  canvas: { w: number; h: number } | null;
  /** How sure we are about the source path (see the header comment). */
  evidence: ArenaPartEvidence;
}

/** The 2K image canvas sizes, by surface. 2K23 community size list. */
export const CANVAS_SIZES: Record<string, { w: number; h: number; label: string }> = {
  titantron: { w: 1024, h: 512, label: 'Titantron 1024x512' },
  minitron: { w: 1024, h: 512, label: 'Mini-tron 1024x512' },
  wall: { w: 1024, h: 512, label: 'Stage wall 1024x512' },
  stagePanel: { w: 1024, h: 512, label: 'Stage panel 1024x512' },
  header: { w: 1024, h: 256, label: 'Header 1024x256' },
  apron: { w: 1024, h: 256, label: 'Apron 1024x256' },
  ledApron: { w: 1024, h: 256, label: 'LED apron 1024x256' },
  announceTable: { w: 1024, h: 256, label: 'Announce table 1024x256' },
  ribbon: { w: 1024, h: 128, label: 'Ribbon board 1024x128' },
  billboard: { w: 1024, h: 128, label: 'Electronic billboard 1024x128' },
  stadiumAd: { w: 512, h: 512, label: 'Stadium ad 512x512' },
  /** Bannon's own mat canvas — no 2K source states a mat size. */
  mat: { w: 1024, h: 1024, label: 'Ring mat 1024x1024 (Bannon)' },
};

/** The four ring sides, in 2K's labels (what each side faces). */
export const RING_SIDES = ['Stage', 'Hardcam', 'Announce', 'Crowd'] as const;
export type RingSide = (typeof RING_SIDES)[number];

/** Rope tiers, bottom to top. */
export const ROPE_TIERS = ['Bottom', 'Middle', 'Top'] as const;
export type RopeTier = (typeof ROPE_TIERS)[number];

/** Ring sizes, in real centimetres (see ARENA_CREATOR_DESIGN.md §2). */
export const RING_SIZES = [
  {
    id: '20ft',
    label: '20ft ring (WWE standard)',
    insideRopesCm: 609.6,
    matHeightCm: 101.6,
    ropeHeightsCm: [50.8, 96.5, 142.2],
  },
  {
    id: '18ft',
    label: '18ft ring (WCW / ECW / ROH / Impact)',
    insideRopesCm: 548.6,
    matHeightCm: 91.4,
    ropeHeightsCm: [40.8, 81.4, 122.0],
  },
  {
    id: '18ft-hex',
    label: '18ft six-sided ring (TNA hexagon, 9ft/side)',
    insideRopesCm: 548.64,
    matHeightCm: 101.6,
    ropeHeightsCm: [50.8, 96.5, 142.2],
  },
  {
    id: '16ft',
    label: '16ft ring (WWE tent-tour / backyard)',
    insideRopesCm: 487.7,
    matHeightCm: 76.2,
    ropeHeightsCm: [40.8, 81.4, 122.0],
  },
  {
    id: 'octagon',
    label: 'Octagon cage (30ft across)',
    insideRopesCm: 914.4,
    matHeightCm: 106.7,
    ropeHeightsCm: [] as number[],
    fenceHeightCm: 175.3,
  },
  {
    id: 'octagon-rope',
    label: 'Octagon ring, roped (30ft across)',
    insideRopesCm: 914.4,
    matHeightCm: 106.7,
    ropeHeightsCm: [50.8, 96.5, 142.2],
  },
] as const;

/** Ring shapes (EBannonRingShape). FourSided is the default square ring. */
export const RING_SHAPES = [
  { id: 'FourSided', label: 'Four-sided (square)' },
  { id: 'SixSided', label: 'Six-sided (hexagon, TNA 18ft)' },
  { id: 'Octagon', label: 'Eight-sided (octagon, UFC 30ft)' },
  { id: 'None', label: 'No ring' },
] as const;

/** Ring GLB variant per (shape, size): the file BANNON_RING_NSIDED loads.
 *  Paths are repo-relative under assets/reference/modhunt/glb/rings/.
 *  The AAA / IMPACT looks reproduce the ChucketCharls64 mod footage's
 *  colours and are labelled mod replicas — per the rebrand direction
 *  no AAA/IMPACT branding stays on a ring in Bannon; the LUCHA and
 *  OCTAGON canon rings are rebrands of these files (see WIRING_PLAN.md). */
export const RING_VARIANTS = [
  { id: 'six_bannon', shape: 'SixSided', sizeId: '18ft-hex', file: 'sixsided_bannon.glb', label: 'Six-sided — Bannon' },
  { id: 'six_aaa', shape: 'SixSided', sizeId: '18ft-hex', file: 'sixsided_aaa.glb', label: 'Six-sided — AAA (mod replica)' },
  { id: 'six_impact', shape: 'SixSided', sizeId: '18ft-hex', file: 'sixsided_impact.glb', label: 'Six-sided — IMPACT (mod replica)' },
  { id: 'eight_ring', shape: 'Octagon', sizeId: 'octagon-rope', file: 'eightsided_ring.glb', label: 'Eight-sided — roped' },
  { id: 'eight_cage', shape: 'Octagon', sizeId: 'octagon', file: 'eightsided_cage.glb', label: 'Eight-sided — cage' },
] as const;

/** Rope types. 2K has no rope type — this list is Bannon-only. */
export const ROPE_TYPES = [
  { id: 'TapedRope', label: 'Taped rope' },
  { id: 'SteelCable', label: 'Steel cable (The Pit)' },
  { id: 'BarbedWire', label: 'Barbed wire' },
  { id: 'Fence', label: 'Fence (cage)' },
  { id: 'None', label: 'No ropes' },
] as const;

/** Barricade styles (2K26 adds LED). */
export const BARRICADE_STYLES = [
  { id: 'Broadcast', label: 'Broadcast (padded panel + LED top)' },
  { id: 'Guardrail', label: 'Guardrail (steel railing)' },
  { id: 'LED', label: 'LED barricade (2K26 — Steam-gated)' },
  { id: 'Cage', label: 'Cage fence' },
  { id: 'Rope', label: 'Rope / stanchion' },
  { id: 'None', label: 'No barricade' },
] as const;

/** Venue shell size classes (EBannonVenueSize). */
export const VENUE_SHELLS = [
  'Club',
  'Backyard',
  'Warehouse',
  'Hall',
  'Gym',
  'Dojo',
  'Arena',
  'Stadium',
  'Cage',
  'Cathedral',
  'Neon',
  'Outdoor',
  'Void',
] as const;

/** What an LED surface plays (the 2K LED display options). */
export const LED_MODES = [
  { id: 'Off', label: 'Off' },
  { id: 'ShowMovie', label: 'Movie' },
  { id: 'AlwaysCustom', label: 'Always custom' },
  { id: 'EntranceCustom', label: 'Entrance custom' },
  { id: 'Superstar', label: 'Superstar' },
] as const;

/** Ringside layout presets (2K24's three + None). */
export const RINGSIDE_LAYOUTS = [
  { id: 'AnnounceAndTimekeeper', label: 'Announce table + timekeeper' },
  { id: 'SquareNoTimekeeper', label: 'Square, no timekeeper' },
  { id: 'SquareWithTimekeeper', label: 'Square, with timekeeper' },
  { id: 'None', label: 'None' },
] as const;

/**
 * The part catalog. One row per known 2K arena part slot — the same rows as
 * DT_BannonArenaParts_2K.json, in web form. Keep the two in sync: same ids,
 * same source paths, same evidence labels.
 */
export const ARENA_PART_SLOTS: ArenaPartSlot[] = [
  {
    id: 'wwe2k19_arena_stadium',
    category: 'Venue',
    label: 'Venue shell (stadium)',
    notes: 'The building itself — one pac per shell, with 6 ad slots inside.',
    source2K19: 'pac/arena/stadium/arstadium#####.pac',
    sourceCAK: 'bakedfileXX.cak (inner path TBD)',
    bannonField: 'venue',
    canvas: { w: 512, h: 512 },
    evidence: 'layout-known',
  },
  {
    id: 'wwe2k19_arena_crowd_textures',
    category: 'Crowd',
    label: 'Crowd textures',
    notes: 'Crowd look — one texture with colour-swap frames for shirt colours.',
    source2K19: 'pac/arena/ (inside arena pacs, 0E38 texture archive)',
    sourceCAK: 'bakedfileXX.cak (inner path TBD)',
    bannonField: 'crowd',
    canvas: null,
    evidence: 'layout-known',
  },
  {
    id: 'wwe2k19_arena_titantron_movies',
    category: 'Movie',
    label: 'Titantron videos',
    notes: 'Entrance movies per wrestler: long (Raw), long (SD/PPV), square 4:3 (classic).',
    source2K19: 'movies/titantron/ent_xxxx_0_0_Y.bk2',
    sourceCAK: 'bakedfileXX.cak (inner path TBD)',
    bannonField: 'titantron.screen.movie',
    canvas: null,
    evidence: 'layout-known',
  },
  {
    id: 'wwe2k19_arena_props',
    category: 'Arena Props',
    label: 'Props',
    notes: 'Placeable objects — 128 prop points in the 2K creator.',
    source2K19: 'pac/prop/*.pac',
    sourceCAK: 'bakedfileXX.cak (inner path TBD)',
    bannonField: 'props[]',
    canvas: null,
    evidence: 'layout-known',
  },
  {
    id: 'wwe2k19_arena_entrance',
    category: 'Stage',
    label: 'Entrance set / stage',
    notes: 'The whole entrance set — stage objects and textures in one pac.',
    source2K19: 'pac/arena/entrance/arentrance#####.pac',
    sourceCAK: 'bakedfileXX.cak (inner path TBD)',
    bannonField: 'stage',
    canvas: null,
    evidence: 'layout-known',
  },
  {
    id: 'wwe2k19_arena_trons',
    category: 'Stage',
    label: 'Titantron parts',
    notes: 'CAA titantron pieces (screens + frames).',
    source2K19: 'pac/arena/trons/',
    sourceCAK: 'bakedfileXX.cak (inner path TBD)',
    bannonField: 'titantron',
    canvas: { w: 1024, h: 512 },
    evidence: 'layout-known',
  },
  {
    id: 'wwe2k19_arena_minitrons',
    category: 'Stage',
    label: 'Mini-tron parts',
    notes: 'CAA mini-tron pieces (side screens).',
    source2K19: 'pac/arena/minitrons/',
    sourceCAK: 'bakedfileXX.cak (inner path TBD)',
    bannonField: 'miniTrons',
    canvas: { w: 1024, h: 512 },
    evidence: 'layout-known',
  },
  {
    id: 'wwe2k19_arena_walls',
    category: 'Stage',
    label: 'Stage wall parts',
    notes: 'CAA stage walls (the big side pieces).',
    source2K19: 'pac/arena/walls/',
    sourceCAK: 'bakedfileXX.cak (inner path TBD)',
    bannonField: 'stage.walls[]',
    canvas: { w: 1024, h: 512 },
    evidence: 'layout-known',
  },
  {
    id: 'wwe2k19_arena_headers',
    category: 'Stage',
    label: 'Stage header parts',
    notes: 'CAA stage headers (the top piece).',
    source2K19: 'pac/arena/headers/',
    sourceCAK: 'bakedfileXX.cak (inner path TBD)',
    bannonField: 'stage.header',
    canvas: { w: 1024, h: 256 },
    evidence: 'layout-known',
  },
  {
    id: 'wwe2k19_arena_floors',
    category: 'Stage',
    label: 'Stage floor parts',
    notes: 'CAA stage floor pieces.',
    source2K19: 'pac/arena/floors/',
    sourceCAK: 'bakedfileXX.cak (inner path TBD)',
    bannonField: 'stage.deck',
    canvas: null,
    evidence: 'layout-known',
  },
  {
    id: 'wwe2k19_arena_misc_objects',
    category: 'Stage',
    label: 'Misc stage objects',
    notes: 'CAA miscellaneous stage pieces.',
    source2K19: 'pac/arena/misc objects/',
    sourceCAK: 'bakedfileXX.cak (inner path TBD)',
    bannonField: 'stage.panels[]',
    canvas: null,
    evidence: 'layout-known',
  },
  {
    id: 'wwe2k19_arena_ring_ropes',
    category: 'Ring',
    label: 'Ring ropes',
    notes: 'Ropes by side and tier — extra textures per side/tier.',
    source2K19: 'pac/arena/ (subfolder UNVERIFIED)',
    sourceCAK: 'bakedfileXX.cak (inner path TBD)',
    bannonField: 'ring.ropeColorBySide / ring.ropeColorByTier',
    canvas: null,
    evidence: 'part-known-path-UNVERIFIED',
  },
  {
    id: 'wwe2k19_arena_ring_posts',
    category: 'Ring',
    label: 'Ring posts',
    notes: 'Posts + inner LED posts — extra textures per post.',
    source2K19: 'pac/arena/ (subfolder UNVERIFIED)',
    sourceCAK: 'bakedfileXX.cak (inner path TBD)',
    bannonField: 'ring.posts / ring.postLed',
    canvas: null,
    evidence: 'part-known-path-UNVERIFIED',
  },
  {
    id: 'wwe2k19_arena_ring_mats',
    category: 'Ring',
    label: 'Ring mats',
    notes: 'The ring canvas + centre logo.',
    source2K19: 'pac/arena/ (subfolder UNVERIFIED)',
    sourceCAK: 'bakedfileXX.cak (inner path TBD)',
    bannonField: 'ring.mat',
    canvas: { w: 1024, h: 1024 },
    evidence: 'part-known-path-UNVERIFIED',
  },
  {
    id: 'wwe2k19_arena_turnbuckles',
    category: 'Ring',
    label: 'Turnbuckle pads',
    notes: 'Corner pads by tier — extra textures per pad.',
    source2K19: 'pac/arena/ (subfolder UNVERIFIED)',
    sourceCAK: 'bakedfileXX.cak (inner path TBD)',
    bannonField: 'ring.turnbucklePads',
    canvas: null,
    evidence: 'part-known-path-UNVERIFIED',
  },
  {
    id: 'wwe2k19_arena_steel_steps',
    category: 'Ring',
    label: 'Steel steps',
    notes: 'The ringside steps.',
    source2K19: 'pac/arena/ (subfolder UNVERIFIED)',
    sourceCAK: 'bakedfileXX.cak (inner path TBD)',
    bannonField: 'ring.steelSteps',
    canvas: null,
    evidence: 'part-known-path-UNVERIFIED',
  },
  {
    id: 'wwe2k19_arena_apron',
    category: 'Ring',
    label: 'Ring aprons',
    notes: 'Apron textures — two per file (perpendicular sides); the apron mesh is shared.',
    source2K19: 'pac/arena/apron/',
    sourceCAK: 'bakedfileXX.cak (inner path TBD)',
    bannonField: 'ring.aprons',
    canvas: { w: 1024, h: 256 },
    evidence: 'layout-known',
  },
  {
    id: 'wwe2k19_arena_barricade',
    category: 'Ring Side',
    label: 'Barricades',
    notes: 'Barricade sets — the numbered pacs contain the objects (unlike most arena parts).',
    source2K19: 'pac/arena/barricade/',
    sourceCAK: 'bakedfileXX.cak (inner path TBD)',
    bannonField: 'ringside.barricade',
    canvas: null,
    evidence: 'layout-known',
  },
  {
    id: 'wwe2k26_arena_led_barricade',
    category: 'Ring Side',
    label: 'LED barricades (2K26)',
    notes: 'Full LED barricades — 2K26 only, Steam-gated.',
    source2K19: null,
    sourceCAK: 'bakedfileXX.cak (inner path TBD)',
    bannonField: 'ringside.barricadeLed',
    canvas: null,
    evidence: 'inner-path-TBD',
  },
  {
    id: 'wwe2k19_arena_fences',
    category: 'Ring Side',
    label: 'Fences',
    notes: 'Crowd-side fence behind the barricade.',
    source2K19: 'pac/arena/ (subfolder UNVERIFIED)',
    sourceCAK: 'bakedfileXX.cak (inner path TBD)',
    bannonField: 'ringside.fence',
    canvas: null,
    evidence: 'part-known-path-UNVERIFIED',
  },
  {
    id: 'wwe2k19_arena_commentary_seats',
    category: 'Ring Side',
    label: 'Commentary seats',
    notes: 'The announce-team seats at ringside.',
    source2K19: 'pac/arena/ (subfolder UNVERIFIED)',
    sourceCAK: 'bakedfileXX.cak (inner path TBD)',
    bannonField: 'ringside.announceTable',
    canvas: null,
    evidence: 'part-known-path-UNVERIFIED',
  },
  {
    id: 'wwe2k19_arena_assetconv',
    category: 'Config',
    label: 'Titantron assignment table',
    notes: 'Which tron each wrestler gets (assetconv_p30.pac).',
    source2K19: 'pac/audio/assetconv_p30.pac',
    sourceCAK: 'bakedfileXX.cak (inner path TBD)',
    bannonField: '(assignment data — no spec field)',
    canvas: null,
    evidence: 'layout-known',
  },
  {
    id: 'wwe2k19_arena_misc01',
    category: 'Config',
    label: 'Arena config (misc01_start)',
    notes: 'Arena assignment/config — the misc file modders edit (hex region STG to COS).',
    source2K19: 'pac/ (subfolder UNVERIFIED)',
    sourceCAK: 'bakedfileXX.cak (inner path TBD)',
    bannonField: '(assignment data — no spec field)',
    canvas: null,
    evidence: 'part-known-path-UNVERIFIED',
  },
  {
    id: 'wwe2k19_arena_misc04',
    category: 'Config',
    label: 'Arena values (misc04_arena)',
    notes: 'Arena values — editable in WrestleMINUS.',
    source2K19: 'pac/ (subfolder UNVERIFIED)',
    sourceCAK: 'bakedfileXX.cak (inner path TBD)',
    bannonField: '(assignment data — no spec field)',
    canvas: null,
    evidence: 'part-known-path-UNVERIFIED',
  },
  {
    id: 'wwe2k19_arena_createmode',
    category: 'Config',
    label: 'Create-mode strings',
    notes: 'Create-mode string names + hex codes (createmode.pac + createmode_p20.pac).',
    source2K19: 'pac/root/createmode.pac',
    sourceCAK: 'bakedfileXX.cak (inner path TBD)',
    bannonField: '(string data — no spec field)',
    canvas: null,
    evidence: 'layout-known',
  },
  {
    id: 'wwe2k25_arena_cak',
    category: 'Config',
    label: '2K25 arena subtree (CAK)',
    notes: 'The whole arena set inside the 2K25 .cak archives — inner paths listed at extraction time.',
    source2K19: null,
    sourceCAK: 'bakedfileXX.cak (inner path TBD)',
    bannonField: '(whole spec)',
    canvas: null,
    evidence: 'inner-path-TBD',
  },
  {
    id: 'wwe2k26_arena_cak',
    category: 'Config',
    label: '2K26 arena subtree (CAK)',
    notes: 'The whole arena set inside the 2K26 .cak archives — inner paths listed at extraction time.',
    source2K19: null,
    sourceCAK: 'bakedfileXX.cak (inner path TBD)',
    bannonField: '(whole spec)',
    canvas: null,
    evidence: 'inner-path-TBD',
  },
];

/** Look a part slot up by id (undefined when the id is not a known slot). */
export function findArenaPartSlot(id: string): ArenaPartSlot | undefined {
  return ARENA_PART_SLOTS.find((s) => s.id === id);
}

/** All part slots in one 2K creator category. */
export function slotsByCategory(category: ArenaPartCategory): ArenaPartSlot[] {
  return ARENA_PART_SLOTS.filter((s) => s.category === category);
}

/** All part slots at one evidence level. */
export function slotsByEvidence(evidence: ArenaPartEvidence): ArenaPartSlot[] {
  return ARENA_PART_SLOTS.filter((s) => s.evidence === evidence);
}

/** 2K creator category → the FBannonArenaSpec field(s) it fills. */
export const CATEGORY_TO_SPEC: Record<ArenaPartCategory, string> = {
  Venue: 'venue',
  Crowd: 'crowd',
  Movie: '*.movie + *.led (per part)',
  'Arena Lighting': 'lighting',
  'Arena Props': 'props[]',
  Stage: 'stage + titantron + miniTrons',
  Ring: 'ring',
  'Ring Side': 'ringside',
  Signage: 'signage',
  Config: '(assignment data — no spec field)',
};
