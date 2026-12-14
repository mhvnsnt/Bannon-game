// arena_spec_bridge.ts — web arena save -> Unreal arena definition JSON.
//
// Plain-language version: the web arena creator saves an arena as a small
// settings object (mat, ropes, tron size, ...). The Unreal side wants a full
// FBannonArenaSpec JSON (the shape in unreal/Content/Data/Arenas/buc.json).
// This file converts one to the other, so an arena built on the web can be
// exported and dropped into the Unreal build — or saved with
// UBannonArenaJsonLibrary::SaveArenaFile.
//
// This module is pure TypeScript: no React, no imports from the creator
// components. It takes structural types, so it works against the arena
// settings shape on main today AND against the expanded ArenaSettings on
// wwe2k-wireup after the integration merge. The only import is the part
// catalog in ./arena_parts_2k.ts (same push, lands together).
//
// Mapping rules (Bannon's own conversions — not 2K data — and marked so):
// - Colours, counts, toggles and names map 1:1.
// - Geometry the web doesn't express (ring size in cm, light positions,
//   venue floor size) uses the buc.json defaults, recorded in the code.
// - Lighting intensity (web 0-100) scales the buc.json lumen values
//   linearly (BUC runs at intensity 80: ceiling 40000, ring 60000,
//   stage 30000, rim 25000 lumens).
// - Web values with no spec field (soundtrack, pyro, per-post LED colours,
//   barricade corner images, venue-feature toggles) are recorded in
//   legacyWeb.values, so nothing is lost. Per-post LED colours need the
//   proposed PostLedColorByPost spec field (see ARENA_SUITE_WIRING.md
//   §3.2) before they can live anywhere else.
// - The bridge NEVER emits a key the spec doesn't have: the output must
//   pass tools/arenas/validate_arena_json.cjs unchanged.

import {
  CANVAS_SIZES,
  RING_SIZES,
  type RingSide,
} from './arena_parts_2k';

// ---------------------------------------------------------------------------
// Inputs
// ---------------------------------------------------------------------------

/** The web arena settings shape, structurally (all fields optional). */
export interface ArenaSettingsLike {
  matTexture?: string;
  matColor?: string;
  barricadeStyle?: string;
  rampLength?: string;
  titantronScale?: number;
  sideTronCount?: number;
  lightingRig?: string;
  lightingColor?: string;
  lightingIntensity?: number;
  pyroLaunchers?: boolean;
  ropeColor?: string;
  soundtrack?: string;
  templateId?: string;
  arenaName?: string;
  stageParts?: {
    id: string;
    kind: string;
    label: string;
    x: number;
    y: number;
    imageUrl?: string;
  }[];
  apronDesign?: string;
  apronColor?: string;
  apronLogoUrl?: string;
  tronLogoUrl?: string;
  barricadeLogoUrl?: string;
  ringPostColors?: [string, string, string, string];
  announcerTables?: {
    count: number;
    coverColor: string;
    coverLogoUrl?: string;
    baseColor: string;
  };
  barricadeCornerImages?: [string | undefined, string | undefined, string | undefined, string | undefined];
  venueFeatures?: {
    crowdSigns: boolean;
    ledWristbands: boolean;
    tronVideoLoop: boolean;
    rampLights: boolean;
    smokeMachines: boolean;
    confettiCannons: boolean;
  };
  logos?: { id: string; name: string; url: string }[];
  /** A reskin plan, structurally (see src/data/arena_reskin.ts on wwe2k-wireup). */
  reskin?: {
    sourceWweArenaName?: string;
    targetBannonArenaName?: string;
    palette?: { primary?: string; accent?: string; mat?: string; ropes?: string; trim?: string };
    logoSwaps?: unknown[];
    nameSwaps?: unknown[];
    trimSwaps?: unknown[];
  };
  [key: string]: unknown;
}

/**
 * The 2K extension fields — the arena-creator depth 2K has that the web
 * creator doesn't yet (see ARENA_SUITE_WIRING.md §2). All optional; the
 * bridge falls back to the web settings, then to DEFAULT_2K_FIELDS.
 */
export interface ArenaSuite2KFields {
  /** Ring size id from RING_SIZES ('20ft' | '18ft' | '16ft' | 'octagon'). */
  ringSizeId?: string;
  /** Ring shape: 'FourSided' | 'SixSided' | 'Octagon' | 'None'. */
  ringShape?: string;
  /** Ring GLB variant id from RING_VARIANTS ('six_bannon' | 'six_aaa' |
   *  'six_impact' | 'eight_ring' | 'eight_cage'). Only applies when
   *  ringShape is SixSided or Octagon. */
  ringVariantId?: string;
  /** Rope type: 'TapedRope' | 'SteelCable' | 'BarbedWire' | 'Fence' | 'None'. Bannon-only — 2K has no rope type. */
  ropeType?: string;
  /** Rope diameter in cm (2.5–3.8). Bannon-only. */
  ropeDiameterCm?: number;
  /** Rope colour per side (Stage / Hardcam / Announce / Crowd). */
  ropeColorBySide?: Partial<Record<RingSide, string>>;
  /** Rope colours by tier, bottom..top (overrides side colours when set). */
  ropeColorByTier?: string[];
  /** Turnbuckle pad colour per tier, bottom..top. */
  padColorByTier?: string[];
  /** One long pad per corner instead of 3. Bannon-only. */
  bSingleCornerPad?: boolean;
  /** LED apron on/off. */
  bLedApron?: boolean;
  /** Venue shell size class (EBannonVenueSize). */
  venueSize?: string;
  /** Crowd density 0..1. */
  crowdDensity?: number;
  /** Seating tiers. */
  crowdTiers?: number;
  /** Crowd shirt palette (hex colours). */
  crowdPalette?: string[];
  /** Crowd weapons (items fans hand over the rail). */
  crowdWeapons?: string[];
  /** Standing-room crowd (club/backyard). */
  bCrowdStanding?: boolean;
  /** LED mode per screen: 'Off' | 'ShowMovie' | 'AlwaysCustom' | 'EntranceCustom' | 'Superstar'. */
  ledModes?: {
    titantron?: string;
    miniTron?: string;
    walls?: string;
    header?: string;
    apron?: string;
    barricade?: string;
    ribbon?: string;
  };
  /** Extra prop placements beyond the creator's stage parts (2K: 128 max). */
  extraProps?: {
    propId: string;
    source?: string;
    xCm: number;
    yCm: number;
    zCm: number;
    yawDeg?: number;
    scale?: number;
    bPhysics?: boolean;
  }[];
}

/** Bannon's defaults for the 2K extension fields (20ft Fire-theme ring). */
export const DEFAULT_2K_FIELDS: Required<ArenaSuite2KFields> = {
  ringSizeId: '20ft',
  ringShape: 'FourSided',
  ringVariantId: '',
  ropeType: 'TapedRope',
  ropeDiameterCm: 3.2,
  ropeColorBySide: {},
  ropeColorByTier: [],
  padColorByTier: [],
  bSingleCornerPad: false,
  bLedApron: true,
  venueSize: 'Arena',
  crowdDensity: 0.85,
  crowdTiers: 3,
  crowdPalette: [
    '#9a1a1a', '#1a3a8a', '#7a5a10', '#1a1a2a', '#5a1a5a', '#1a5a3a',
    '#6a3a10', '#2a2a6a', '#aa2222', '#224488', '#886600', '#228844',
  ],
  crowdWeapons: ['chair', 'sign'],
  bCrowdStanding: false,
  ledModes: {},
  extraProps: [],
};

/** Identity + branding for the exported arena. */
export interface ArenaSpecMeta {
  arenaId: string;
  displayName: string;
  promotionKey?: string;
  label?: string;
  tagline?: string;
  accent?: string;
  tron?: string;
  barricade?: string;
  ramp?: string;
  background?: string;
  realWorldParallel?: string;
  canonSource?: string;
  canonNotes?: string;
  themeIndex?: number;
  screenshot?: string;
}

// ---------------------------------------------------------------------------
// Output shape (mirrors FBannonArenaSpec JSON — see buc.json)
// ---------------------------------------------------------------------------

export interface ArenaSpecJson {
  schemaVersion: number;
  arenaId: string;
  displayName: string;
  branding: Record<string, unknown>;
  canon: Record<string, unknown>;
  venue: Record<string, unknown>;
  stage: Record<string, unknown>;
  titantron: Record<string, unknown>;
  miniTrons: Record<string, unknown>;
  ramp: Record<string, unknown>;
  ring: Record<string, unknown>;
  ringside: Record<string, unknown>;
  lighting: Record<string, unknown>;
  crowd: Record<string, unknown>;
  signage: Record<string, unknown>;
  props: Record<string, unknown>[];
  legacyWeb: Record<string, unknown>;
}

// ---------------------------------------------------------------------------
// Conversion tables (Bannon's own — not 2K data)
// ---------------------------------------------------------------------------

/** Web mat texture id -> mat colour (from the creator's templates). */
const MAT_COLORS: Record<string, string> = {
  canvas_dark: '#2c2420',
  classic_blue: '#1e2830',
  industrial_grid: '#171717',
  kings_road: '#78350f',
};

/** Web barricade style -> EBannonBarricadeStyle. */
const BARRICADE_MAP: Record<string, string> = {
  steel_barrier: 'Guardrail',
  protective_padding: 'Broadcast',
  classic_wooden: 'Rope',
};

/** Venue shell -> capacity + floor + ceiling (Bannon's own defaults). */
const VENUE_DEFAULTS: Record<string, { capacity: number; floor: [number, number]; ceiling: number }> = {
  Club: { capacity: 400, floor: [2500, 2000], ceiling: 1200 },
  Backyard: { capacity: 600, floor: [4000, 3000], ceiling: 0 },
  Warehouse: { capacity: 2500, floor: [4000, 3000], ceiling: 1800 },
  Hall: { capacity: 2500, floor: [4000, 3000], ceiling: 2400 },
  Gym: { capacity: 1000, floor: [3000, 2500], ceiling: 1500 },
  Dojo: { capacity: 1000, floor: [3000, 2500], ceiling: 1500 },
  Arena: { capacity: 15000, floor: [6000, 4500], ceiling: 3000 },
  Stadium: { capacity: 42000, floor: [9000, 7000], ceiling: 4000 },
  Cage: { capacity: 8000, floor: [5000, 4000], ceiling: 2400 },
  Cathedral: { capacity: 2500, floor: [4000, 3000], ceiling: 3000 },
  Neon: { capacity: 8000, floor: [5000, 4000], ceiling: 2400 },
  Outdoor: { capacity: 600, floor: [4000, 3000], ceiling: 0 },
  Void: { capacity: 0, floor: [4000, 3000], ceiling: 0 },
};

/** Real-world limits, mirroring UBannonArenaDefinition::Validate(). */
export const ARENA_LIMITS = {
  ringMinCm: 426.7, // 14ft
  ringMaxCm: 609.6, // 20ft (octagon 914.4 exempt)
  barricadeMinDistanceCm: 182.9, // 6ft
  barricadeMinHeightCm: 106.7, // 42in
  firstRowMinDistanceCm: 121.9, // 4ft
  maxProps: 128,
} as const;

// ---------------------------------------------------------------------------
// Small builders (one FBannonArenaPart / FBannonArenaImage at a time)
// ---------------------------------------------------------------------------

function part(
  partId: string,
  opts: {
    bEnabled?: boolean;
    primaryColor?: string;
    secondaryColor?: string;
    emissive?: number;
    led?: string;
    imageSource?: string;
    imageW?: number;
    imageH?: number;
  } = {},
): Record<string, unknown> {
  const p: Record<string, unknown> = {
    partId,
    bEnabled: opts.bEnabled !== false,
  };
  if (opts.primaryColor !== undefined) p.primaryColor = opts.primaryColor;
  if (opts.secondaryColor !== undefined) p.secondaryColor = opts.secondaryColor;
  if (opts.emissive !== undefined) p.emissive = opts.emissive;
  if (opts.led !== undefined) p.led = opts.led;
  if (opts.imageSource !== undefined) {
    p.image = {
      source: opts.imageSource,
      nativeResolution: { x: opts.imageW ?? 1024, y: opts.imageH ?? 512 },
    };
  }
  return p;
}

function lightGroup(
  color: string,
  lumens: number,
  count: number,
  heightCm: number,
  coneDeg: number,
  bMoving: boolean,
  bCastShadows: boolean,
): Record<string, unknown> {
  return {
    color,
    intensityLumens: Math.round(lumens),
    count,
    heightCm,
    coneDeg,
    bMoving,
    bCastShadows,
  };
}

// ---------------------------------------------------------------------------
// The conversion
// ---------------------------------------------------------------------------

/**
 * Build an FBannonArenaSpec-shaped JSON object from a web arena save.
 *
 * `settings` is the creator's ArenaSettings (structural — extra fields are
 * ignored). `fields` carries the 2K extension values; anything missing
 * falls back to the web settings, then DEFAULT_2K_FIELDS. `meta` carries
 * the arena's identity and branding.
 */
export function arenaSettingsToSpec(
  settings: ArenaSettingsLike,
  fields: ArenaSuite2KFields = {},
  meta: ArenaSpecMeta,
): ArenaSpecJson {
  const f: Required<ArenaSuite2KFields> = { ...DEFAULT_2K_FIELDS, ...fields };
  const accent = meta.accent ?? settings.lightingColor ?? '#ff4500';
  const ropeColor = settings.ropeColor ?? accent;
  const matColor = settings.matColor ?? MAT_COLORS[settings.matTexture ?? ''] ?? '#2c2420';
  const intensity = settings.lightingIntensity ?? 80;
  // BUC runs at intensity 80: ceiling 40000, ring 60000, stage 30000, rim 25000.
  const lumen = (at80: number) => (at80 / 80) * intensity;

  const ringSize = RING_SIZES.find((r) => r.id === f.ringSizeId) ?? RING_SIZES[0];
  const isOctagon = f.ringShape === 'Octagon' || f.ringSizeId === 'octagon';
  // The creator has no rope-type picker yet (UI flow §1.7 item 3 is
  // unbuilt), so the GLB variant implies it: cage -> Fence, roped
  // octagon -> TapedRope. Otherwise the caller's ropeType stands.
  const effRopeType = f.ringVariantId === 'eight_cage' ? 'Fence'
    : f.ringVariantId === 'eight_ring' ? 'TapedRope'
    : f.ropeType;
  const venueDef = VENUE_DEFAULTS[f.venueSize] ?? VENUE_DEFAULTS.Arena;
  const tronScale = settings.titantronScale ?? 1;
  const led = f.ledModes;
  const legacyValues: Record<string, string> = {};

  // Web values with no spec field are recorded, not dropped.
  if (settings.soundtrack) legacyValues.soundtrack = settings.soundtrack;
  if (settings.pyroLaunchers !== undefined) legacyValues.pyroLaunchers = String(settings.pyroLaunchers);
  if (settings.lightingRig) legacyValues.lightingRig = settings.lightingRig;
  if (settings.templateId) legacyValues.templateId = settings.templateId;
  if (settings.rampLength) legacyValues.rampLength = settings.rampLength;
  if (settings.apronDesign) legacyValues.apronDesign = settings.apronDesign;
  if (settings.ringPostColors) {
    legacyValues.ringPostColors = settings.ringPostColors.join(',');
  }
  if (settings.barricadeCornerImages) {
    legacyValues.barricadeCornerImages = settings.barricadeCornerImages
      .map((u) => u ?? '')
      .join(',');
  }
  if (settings.venueFeatures) {
    legacyValues.venueFeatures = JSON.stringify(settings.venueFeatures);
  }
  if (settings.reskin) {
    const r = settings.reskin;
    legacyValues.reskin = [
      r.sourceWweArenaName ?? '',
      'becomes',
      r.targetBannonArenaName ?? '',
    ].join(' ');
  }
  if (f.ringVariantId) legacyValues.ringVariantId = f.ringVariantId;

  // Stage parts -> props[]. Web x/y are 0-100 percent across/up the stage;
  // the stage front sits 2400 cm from the ring on -X, the deck is 1219 cm
  // wide and 610 cm tall. (Bannon's own mapping.)
  const stageProps: Record<string, unknown>[] = (settings.stageParts ?? []).map((sp) => ({
    propId: sp.id,
    source: '',
    locationCm: {
      x: -2400,
      y: ((sp.x - 50) / 100) * 1219,
      z: 122 + (sp.y / 100) * 610,
    },
    yawDeg: 0,
    scale: 1,
    bPhysics: false,
  }));
  const extraProps: Record<string, unknown>[] = (f.extraProps ?? []).map((ep) => ({
    propId: ep.propId,
    source: ep.source ?? '',
    locationCm: { x: ep.xCm, y: ep.yCm, z: ep.zCm },
    yawDeg: ep.yawDeg ?? 0,
    scale: ep.scale ?? 1,
    bPhysics: ep.bPhysics ?? false,
  }));
  const props = [...stageProps, ...extraProps].slice(0, ARENA_LIMITS.maxProps);

  const ropeBySide: Record<string, string> = {};
  for (const side of ['Stage', 'Hardcam', 'Announce', 'Crowd'] as RingSide[]) {
    ropeBySide[side] = f.ropeColorBySide[side] ?? ropeColor;
  }
  const ropeByTier: string[] = (f.ropeColorByTier ?? []).length > 0
    ? (f.ropeColorByTier as string[])
    : [];

  const apronImage = settings.apronLogoUrl
    ? {
        source: settings.apronLogoUrl,
        nativeResolution: { x: CANVAS_SIZES.apron.w, y: CANVAS_SIZES.apron.h },
      }
    : {
        source: `gen:apron(${meta.label ?? meta.arenaId})`,
        nativeResolution: { x: CANVAS_SIZES.apron.w, y: CANVAS_SIZES.apron.h },
      };
  const aprons: Record<string, unknown> = {};
  for (const side of ['Stage', 'Hardcam', 'Announce', 'Crowd']) {
    aprons[side] = {
      partId: `apron_${side.toLowerCase()}`,
      bEnabled: true,
      primaryColor: settings.apronColor ?? '#07070b',
      secondaryColor: accent,
      image: apronImage,
    };
  }

  const tables = settings.announcerTables ?? { count: 1, coverColor: accent, baseColor: '#16161a' };

  return {
    schemaVersion: 1,
    arenaId: meta.arenaId,
    displayName: meta.displayName,
    branding: {
      promotionKey: meta.promotionKey ?? meta.arenaId.toUpperCase(),
      label: meta.label ?? meta.displayName,
      tagline: meta.tagline ?? '',
      accent,
      tron: meta.tron ?? accent,
      barricade: meta.barricade ?? settings.apronColor ?? '#1a1a22',
      ramp: meta.ramp ?? '#14100c',
      background: meta.background ?? '#0c0a10',
      realWorldParallel: meta.realWorldParallel ?? '',
    },
    canon: {
      source: meta.canonSource ?? '',
      notes: meta.canonNotes ?? (settings.reskin ? legacyValues.reskin ?? '' : ''),
      bCanonOnly: false,
    },
    venue: {
      size: f.venueSize,
      shellId: f.venueSize.toLowerCase(),
      capacity: venueDef.capacity,
      floorSizeCm: { x: venueDef.floor[0], y: venueDef.floor[1] },
      ceilingHeightCm: venueDef.ceiling,
      floorColor: '#2a1a14',
      backgroundColor: meta.background ?? '#0c0a10',
      bIndoor: venueDef.ceiling > 0,
    },
    stage: {
      bEnabled: true,
      templateId: settings.templateId ?? `arena_${meta.arenaId}`,
      deckSizeCm: { x: 1219, y: 122, z: 610 },
      distanceFromRingCm: 2400,
      header: part('header', {
        primaryColor: accent,
        emissive: 0.3,
        led: led.header ?? 'Off',
        imageSource: `gen:apron(${meta.label ?? meta.arenaId})`,
        imageW: CANVAS_SIZES.header.w,
        imageH: CANVAS_SIZES.header.h,
      }),
      walls: [
        part('wall_l', {
          primaryColor: '#0a0a0e',
          led: led.walls ?? 'AlwaysCustom',
          imageSource: `gen:tron(${meta.label ?? meta.arenaId},${meta.tagline ?? ''})`,
          imageW: CANVAS_SIZES.wall.w,
          imageH: CANVAS_SIZES.wall.h,
        }),
        part('wall_r', {
          primaryColor: '#0a0a0e',
          led: led.walls ?? 'AlwaysCustom',
          imageSource: `gen:tron(${meta.label ?? meta.arenaId},${meta.tagline ?? ''})`,
          imageW: CANVAS_SIZES.wall.w,
          imageH: CANVAS_SIZES.wall.h,
        }),
      ],
      panels: [],
      entrancePortal: part('portal_pillars', { primaryColor: accent, emissive: 1.2 }),
      deck: part('deck', { primaryColor: '#0e0c08' }),
    },
    titantron: {
      bEnabled: true,
      screenSizeCm: { x: Math.round(1067 * tronScale), y: Math.round(600 * tronScale) },
      bottomHeightCm: 400,
      screen: part('titantron', {
        primaryColor: accent,
        led: led.titantron ?? 'ShowMovie',
        imageSource: settings.tronLogoUrl ?? `gen:tron(${meta.label ?? meta.arenaId},${meta.tagline ?? ''})`,
        imageW: CANVAS_SIZES.titantron.w,
        imageH: CANVAS_SIZES.titantron.h,
      }),
      frame: part('frame', { primaryColor: '#0a0a0e', emissive: 0.15 }),
      label: meta.label ?? meta.displayName,
      tagline: meta.tagline ?? '',
    },
    miniTrons: {
      count: settings.sideTronCount ?? 2,
      screenSizeCm: { x: Math.round(600 * tronScale), y: Math.round(340 * tronScale) },
      lateralOffsetCm: 900,
      bottomHeightCm: 240,
      screen: part('minitron', {
        primaryColor: accent,
        led: led.miniTron ?? 'ShowMovie',
        imageSource: `gen:tron(${meta.label ?? meta.arenaId},${meta.tagline ?? ''})`,
        imageW: CANVAS_SIZES.minitron.w,
        imageH: CANVAS_SIZES.minitron.h,
      }),
      bCenterHung: true,
      centerHungFaceCm: { x: 640, y: 360 },
      centerHungHeightCm: 1500,
    },
    ramp: {
      bEnabled: settings.rampLength !== 'no_ramp',
      widthCm: 366,
      heightAtStageCm: 122,
      heightAtRingCm: 30,
      gapToApronCm: 180,
      surface: part('ramp', { primaryColor: meta.ramp ?? '#0e0c08' }),
      ledEdges: part('ramp_led', {
        primaryColor: accent,
        emissive: 1.2,
        bEnabled: settings.venueFeatures?.rampLights !== false,
      }),
      sideParts: [],
    },
    ring: {
      shape: f.ringShape,
      insideRopesCm: ringSize.insideRopesCm,
      apronWidthCm: 30.5,
      matHeightCm: ringSize.matHeightCm,
      ropeHeightsCm: [...ringSize.ropeHeightsCm],
      ropeDiameterCm: f.ropeDiameterCm,
      ropeType: effRopeType,
      ropeColorBySide: ropeBySide,
      ropeColorByTier: ropeByTier,
      postDiameterCm: 15.2,
      postHeightAboveMatCm: 152,
      posts: part('posts', { primaryColor: '#888894' }),
      postLed: part('post_led', {
        primaryColor: settings.ringPostColors?.[0] ?? accent,
        emissive: 0.6,
        led: 'AlwaysCustom',
      }),
      turnbucklePads: part('pads', {
        primaryColor: (f.padColorByTier ?? [])[0] ?? accent,
      }),
      bSingleCornerPad: f.bSingleCornerPad,
      mat: part('mat', {
        primaryColor: matColor,
        secondaryColor: accent,
        imageSource: 'assets/ring/bannon_mat_logo.png',
        imageW: CANVAS_SIZES.mat.w,
        imageH: CANVAS_SIZES.mat.h,
      }),
      aprons,
      ledApron: part('led_apron', {
        primaryColor: accent,
        emissive: 0.05,
        bEnabled: f.bLedApron,
        led: led.apron ?? 'Off',
      }),
      steelSteps: part('steps', { primaryColor: '#5a5f66' }),
      // Fence height only for the caged octagon (ropeType Fence). A roped
      // octagon (octagon-rope size row) has ropeHeightsCm and no fence.
      fenceHeightCm: isOctagon && effRopeType === 'Fence'
        ? (ringSize as { fenceHeightCm?: number }).fenceHeightCm ?? 175.3
        : 0,
    },
    ringside: {
      barricadeStyle: BARRICADE_MAP[settings.barricadeStyle ?? ''] ?? 'Guardrail',
      barricadeDistanceFromRingCm: 244,
      barricadeHeightCm: 107,
      barricadeCornerRadiusCm: 200,
      barricadeSegmentCm: 150,
      bBreakableCorners: true,
      barricade: part('barricade', {
        primaryColor: meta.barricade ?? '#141210',
        secondaryColor: accent,
        imageSource: settings.barricadeLogoUrl,
        imageW: CANVAS_SIZES.apron.w,
        imageH: CANVAS_SIZES.apron.h,
      }),
      barricadeLed: part('barricade_led', {
        primaryColor: accent,
        emissive: 1,
        bEnabled: false,
        led: led.barricade ?? 'Off',
      }),
      floorMat: part('floor_mat', { primaryColor: '#141418' }),
      layout: 'AnnounceAndTimekeeper',
      announceTableCount: tables.count,
      announceTable: part('announce_table', { primaryColor: tables.baseColor }),
      announceTableCover: part('announce_cover', {
        primaryColor: tables.coverColor,
        imageSource: tables.coverLogoUrl ?? `gen:apron(${meta.label ?? meta.arenaId})`,
        imageW: CANVAS_SIZES.announceTable.w,
        imageH: CANVAS_SIZES.announceTable.h,
      }),
      fence: part('fence', { primaryColor: '#20242a', bEnabled: false }),
    },
    lighting: {
      mood: 'Arena',
      ceiling: lightGroup('#fff5e0', lumen(40000), 8, 2900, 40, false, false),
      ring: lightGroup('#fff5e0', lumen(60000), 5, 1400, 28, false, true),
      stage: lightGroup(settings.lightingColor ?? accent, lumen(30000), 1, 800, 30, false, false),
      rim: lightGroup(
        settings.lightingColor ?? accent,
        lumen(25000),
        4,
        900,
        20,
        settings.lightingRig !== 'classic_ambient',
        false,
      ),
      bLightingTruss: true,
      hueShift: 0,
      fog: 0.45,
      contrast: 1.15,
      saturation: 1,
      ambientIntensity: 0.32,
      ambientColor: '#ffffff',
      fogColor: meta.background ?? '#0c0a10',
      mobileDynamicLightBudget: 4,
    },
    crowd: {
      bEnabled: true,
      density: f.crowdDensity,
      seatingTiers: f.crowdTiers,
      firstRowDistanceFromBarricadeCm: 122,
      palette: [...(f.crowdPalette ?? [])],
      signFrequency: settings.venueFeatures?.crowdSigns ? 0.1 : 0.1,
      phoneLightFrequency: settings.venueFeatures?.ledWristbands ? 0.05 : 0.05,
      crowdWeapons: [...(f.crowdWeapons ?? [])],
      bStanding: f.bCrowdStanding,
    },
    signage: {
      bRibbonBoards: true,
      ribbonHeightCm: 90,
      ribbon: part('ribbon', {
        primaryColor: accent,
        led: led.ribbon ?? 'AlwaysCustom',
        imageSource: `gen:ribbon(${meta.label ?? meta.arenaId})`,
        imageW: CANVAS_SIZES.ribbon.w,
        imageH: CANVAS_SIZES.ribbon.h,
      }),
      banners: [],
      apronSkirtText: meta.label ?? meta.displayName,
    },
    props,
    legacyWeb: {
      file: 'ArenaCustomizer (web creator)',
      builder: 'arena_spec_bridge.ts',
      presetKey: settings.templateId ?? '',
      themeIndex: meta.themeIndex ?? 0,
      screenshot: meta.screenshot ?? '',
      values: {
        arenaName: settings.arenaName ?? meta.displayName,
        ...legacyValues,
      },
    },
  };
}

// ---------------------------------------------------------------------------
// Validation (web mirror of UBannonArenaDefinition::Validate())
// ---------------------------------------------------------------------------

/**
 * Check a spec against the real-world ranges. Returns human-readable
 * warnings (empty = clean). Same rules as the UE Validate(): ring
 * 14–20ft, ropes ascending, barricade clearance >= 6ft, barricade
 * >= 42in, prop points <= 128 — plus first-row distance >= 4ft.
 */
export function validateArenaSpec(spec: ArenaSpecJson): string[] {
  const warnings: string[] = [];
  const ring = spec.ring as Record<string, unknown>;
  const ringside = spec.ringside as Record<string, unknown>;
  const crowd = spec.crowd as Record<string, unknown>;

  const inside = (ring.insideRopesCm as number) ?? 0;
  const isOctagon = ring.shape === 'Octagon';
  if (!isOctagon && (inside < ARENA_LIMITS.ringMinCm || inside > ARENA_LIMITS.ringMaxCm)) {
    warnings.push(`Ring is ${inside} cm inside the ropes — real rings run 14–20ft (426.7–609.6 cm).`);
  }

  const heights = (ring.ropeHeightsCm as number[]) ?? [];
  for (let i = 1; i < heights.length; i++) {
    if (heights[i] <= heights[i - 1]) {
      warnings.push('Rope heights must rise from bottom to top.');
      break;
    }
  }

  const barricadeDist = (ringside.barricadeDistanceFromRingCm as number) ?? 0;
  if (barricadeDist < ARENA_LIMITS.barricadeMinDistanceCm) {
    warnings.push(`Barricade is ${barricadeDist} cm from the ring — it needs at least 6ft (182.9 cm).`);
  }
  const barricadeHeight = (ringside.barricadeHeightCm as number) ?? 0;
  if (barricadeHeight < ARENA_LIMITS.barricadeMinHeightCm) {
    warnings.push(`Barricade is ${barricadeHeight} cm tall — it needs at least 42in (106.7 cm).`);
  }

  if ((spec.props?.length ?? 0) > ARENA_LIMITS.maxProps) {
    warnings.push(`Too many props: ${spec.props.length} placed, 128 is the limit.`);
  }

  const firstRow = (crowd.firstRowDistanceFromBarricadeCm as number) ?? 0;
  if (firstRow < ARENA_LIMITS.firstRowMinDistanceCm) {
    warnings.push(`First row is ${firstRow} cm from the barricade — it needs at least 4ft (121.9 cm).`);
  }

  return warnings;
}
