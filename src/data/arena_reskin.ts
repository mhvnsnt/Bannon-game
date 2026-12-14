// arena_reskin.ts — the reskin pipeline.
//
// Plain-language version: when a WWE arena asset lands (from the Steam
// downloads), it does NOT go into the game as a WWE arena. It goes through a
// reskin step first: swap the palette to Bannon's colors, swap the WWE logos
// for Bannon logos, swap the WWE name for the Bannon name, swap the trim and
// decals. What comes out the other side is a Bannon arena that happens to
// have started life as a WWE one.
//
// A ReskinPlan is the recipe for one reskin. createReskinPlan() builds one
// from the choices a creator makes in the arena creator's Reskin panel.
// applyReskinPlan() is a pure function: give it arena settings + a plan, get
// back new settings with the reskin applied. It never touches the original
// settings object, so the plan can be previewed, changed, or thrown away
// without touching the saved arena.

export interface LogoSwap {
  /** Where the logo sits: 'mat' | 'apron' | 'tron' | 'barricade' | 'stage'. */
  slot: 'mat' | 'apron' | 'tron' | 'barricade' | 'stage';
  /** What the WWE version shows (a label, e.g. 'RAW logo'). */
  wweLogo: string;
  /** The Bannon logo that replaces it (an uploaded-logo URL from the creator). */
  bannonLogoUrl: string;
}

export interface NameSwap {
  /** The WWE name being replaced, e.g. 'Monday Night RAW'. */
  from: string;
  /** The Bannon name that replaces it, e.g. 'Bannon Championship'. */
  to: string;
}

export interface TrimSwap {
  /** What gets swapped: 'trim' | 'decal' | 'banner' | 'ringpost'. */
  slot: 'trim' | 'decal' | 'banner' | 'ringpost';
  /** What the WWE version looks like (a label, e.g. 'red RAW trim'). */
  from: string;
  /** What the Bannon version looks like (a label, e.g. 'orange fire trim'). */
  to: string;
}

export interface ReskinPalette {
  /** Main brand color (stage, trons, big surfaces). */
  primary: string;
  /** Accent color (ropes, turnbuckle pads, LED posts). */
  accent: string;
  /** Ring mat color. */
  mat: string;
  /** Rope color. */
  ropes: string;
  /** Trim color (ramp edges, barricade trim). */
  trim: string;
}

export interface ReskinPlan {
  id: string;
  /** The WWE arena this started from (an id from WWE_ARENA_SLOTS). */
  sourceWweArenaId: string;
  /** The WWE arena's display name, for the plan summary. */
  sourceWweArenaName: string;
  /** The Bannon arena this becomes (an id from BANNON_ARENA_TARGETS). */
  targetBannonArenaId: string;
  /** The Bannon arena's display name. */
  targetBannonArenaName: string;
  palette: ReskinPalette;
  logoSwaps: LogoSwap[];
  nameSwaps: NameSwap[];
  trimSwaps: TrimSwap[];
  notes?: string;
  createdAt: string;
}

/** A WWE arena slot — a WWE venue a reskin can start from. */
export interface WWEArenaSlot {
  id: string;
  name: string;
  kind: 'weekly' | 'ppv' | 'special';
  /** One line on what the venue is, in plain words. */
  notes: string;
}

/**
 * The WWE arena slots a reskin can start from. These are venue TYPES, not
 * promises — the actual arena assets arrive later from the Steam downloads
 * (see docs/ARENA_MAP_WWE.md). A slot only becomes usable once its asset is
 * actually in the repo.
 */
export const WWE_ARENA_SLOTS: WWEArenaSlot[] = [
  { id: 'raw', name: 'Monday Night RAW', kind: 'weekly', notes: 'The flagship weekly show arena — big stage, big tron, red branding.' },
  { id: 'smackdown', name: 'Friday Night SmackDown', kind: 'weekly', notes: 'The second weekly show arena — blue branding.' },
  { id: 'nxt', name: 'NXT', kind: 'weekly', notes: 'The smaller developmental arena — tighter, darker, more intimate.' },
  { id: 'wrestlemania', name: 'WrestleMania', kind: 'ppv', notes: 'The biggest show of the year — stadium-scale stage and entrance.' },
  { id: 'summerslam', name: 'SummerSlam', kind: 'ppv', notes: 'The summer big event — stadium or big-arena scale.' },
  { id: 'royal_rumble', name: 'Royal Rumble', kind: 'ppv', notes: 'The January big event — big-arena scale.' },
  { id: 'msg', name: 'Madison Square Garden', kind: 'special', notes: 'The famous New York arena — the classic big-city venue.' },
  { id: 'ecw', name: 'ECW-style extreme venue', kind: 'special', notes: 'The small, rowdy, hardcore venue — bare bones, loud crowd.' },
];

/** A Bannon arena a reskin can land on. */
export interface BannonArenaTarget {
  id: string;
  name: string;
  /** Which of Bannon's three ring themes it uses (or 'custom' for one-offs). */
  theme: 'fire' | 'cold' | 'void' | 'custom';
  /** Canon tagline for the brand (from docs/arenas/ARENA_CATALOG.md). */
  tagline?: string;
  /** Brand accent colour — primary/accent for the reskin palette. */
  accent?: string;
  /** Ring size in feet (corner-to-corner). */
  ringSizeFt?: number;
  /** Where this target came from (source arena / mod pack). */
  source?: string;
  notes: string;
}

/**
 * The Bannon arenas a reskin lands on. These are the arenas Bannon actually
 * has today (see docs/ARENA_MAP_WWE.md for where each one comes from).
 */
export const BANNON_ARENA_TARGETS: BannonArenaTarget[] = [
  { id: 'fire', name: 'Fire — Bannon home arena', theme: 'fire', notes: 'The default arena. Orange-red accent (#ff4500), BANNON center mat logo.' },
  { id: 'cold', name: 'Cold', theme: 'cold', notes: 'The blue variant. Same ring, cold blue accent (#00bbff).' },
  { id: 'void', name: 'Void', theme: 'void', notes: 'The purple variant. Same ring, void purple accent (#9966ff).' },
  { id: 'god_within', name: 'God Within open stage', theme: 'custom', notes: 'No ring — an open stage with a soft outer wall. Bannon-only; no WWE arena maps here.' },
  { id: 'backyard', name: 'Backyard / Hardcore', theme: 'custom', notes: 'Low-budget, environment-first rules. The extreme slot.' },
  { id: 'stickup', name: 'Stick Up entrance stage', theme: 'custom', notes: 'Entrance dressing (pink LED, tron, ramp) — stage pieces, not a full venue.' },
  // Gap list item 5 — APPROVED 2026-11-22, free-only (see
  // docs/ARENA_MAP_WWE.md "Approved rebrands"). Community-mod parallels
  // rebranded to Bannon canon brands. Do NOT pay for any source: Nuketown's
  // paid source ($10/mo Patreon, Prince) was NOT pulled — Sandlot is a
  // free-only Bannon-original equivalent.
  { id: 'netfed', name: 'NetFed', theme: 'custom', tagline: 'GONE VIRAL', accent: '#2980f0', ringSizeFt: 18, source: 'JCW Lunacy (T-MAX community 2K26 mod pack) — free community mod, not WWE, not from the books', notes: 'Internet-indies chaotic spot-fests. JCW Lunacy announcer DISABLED fits an indie show.' },
  { id: 'proving', name: 'Proving Ground', theme: 'custom', tagline: 'PROVE IT', accent: '#7f8c8d', ringSizeFt: 20, source: 'GM Construct (community 2K26 mod pack) — construct/template arena, not a branded show arena', notes: 'Developmental drill — NXT/OVW parallel. GM Construct is a construct/template arena.' },
  { id: 'sandlot', name: 'Sandlot', theme: 'custom', tagline: 'BACKYARD WARFARE', accent: '#b8862f', ringSizeFt: 16, source: 'Nuketown (Prince, Call of Duty map) — PAID source ($10/mo Patreon) NOT pulled; free-only Bannon-original equivalent', notes: 'Outdoor/backyard DIY brand. No paid pull — the Sandlot target is Bannon-original.' },
];

/** Bannon's house palette — the default a reskin starts from (the Fire theme). */
export const BANNON_HOUSE_PALETTE: ReskinPalette = {
  primary: '#ff4500',
  accent: '#ff4500',
  mat: '#2c2420',
  ropes: '#ff4500',
  trim: '#ff4500',
};

/**
 * The arena-settings fields a reskin can touch. This is a small structural
 * shape on purpose: the reskin module must not import the arena creator
 * component (that would be a circular import), so it works against this
 * shape and the creator's full ArenaSettings is a superset of it.
 */
export interface ReskinnableArenaSettings {
  arenaName?: string;
  matTexture?: string;
  matColor?: string;
  apronColor?: string;
  apronLogoUrl?: string;
  tronLogoUrl?: string;
  barricadeLogoUrl?: string;
  ropeColor?: string;
  lightingRig?: string;
  lightingColor?: string;
  ringPostColors?: [string, string, string, string];
  reskin?: ReskinPlan;
  [key: string]: unknown;
}

export interface CreateReskinPlanInput {
  sourceWweArenaId: string;
  targetBannonArenaId: string;
  palette?: Partial<ReskinPalette>;
  logoSwaps?: LogoSwap[];
  nameSwaps?: NameSwap[];
  trimSwaps?: TrimSwap[];
  notes?: string;
}

/** Look a WWE slot up by id (undefined when the id is not a known slot). */
export function findWweArenaSlot(id: string): WWEArenaSlot | undefined {
  return WWE_ARENA_SLOTS.find((s) => s.id === id);
}

/** Look a Bannon target up by id (undefined when the id is not a known target). */
export function findBannonArenaTarget(id: string): BannonArenaTarget | undefined {
  return BANNON_ARENA_TARGETS.find((t) => t.id === id);
}

/**
 * Build a reskin plan from the creator's choices. Unknown ids fall back to
 * the raw id as the display name so a plan is never lost to a typo — the
 * creator UI only offers known ids, so this is a safety net, not a path.
 */
export function createReskinPlan(input: CreateReskinPlanInput): ReskinPlan {
  const source = findWweArenaSlot(input.sourceWweArenaId);
  const target = findBannonArenaTarget(input.targetBannonArenaId);
  return {
    id: 'reskin_' + Math.random().toString(36).slice(2, 10),
    sourceWweArenaId: input.sourceWweArenaId,
    sourceWweArenaName: source ? source.name : input.sourceWweArenaId,
    targetBannonArenaId: input.targetBannonArenaId,
    targetBannonArenaName: target ? target.name : input.targetBannonArenaId,
    palette: { ...BANNON_HOUSE_PALETTE, ...(input.palette || {}) },
    logoSwaps: input.logoSwaps ? [...input.logoSwaps] : [],
    nameSwaps: input.nameSwaps ? [...input.nameSwaps] : [],
    trimSwaps: input.trimSwaps ? [...input.trimSwaps] : [],
    notes: input.notes,
    createdAt: new Date().toISOString(),
  };
}

/**
 * Apply a reskin plan to arena settings. Pure: returns a NEW settings object,
 * leaves the input untouched.
 *
 * What it does, in plain words:
 * - Paints the arena in the plan's palette (mat, ropes, LED posts, lighting).
 * - Renames the arena to the Bannon name (first name swap wins, if any).
 * - Puts the Bannon logos where the plan says they go (mat, apron, tron,
 *   barricade).
 * - Stamps the plan itself onto the settings, so the arena remembers what it
 *   was reskinned from.
 */
export function applyReskinPlan<T extends ReskinnableArenaSettings>(
  settings: T,
  plan: ReskinPlan,
): T {
  const next: T = { ...settings };
  const p = plan.palette;

  next.matColor = p.mat;
  next.ropeColor = p.ropes;
  next.lightingColor = p.accent;
  next.ringPostColors = [p.accent, p.accent, p.accent, p.accent];

  const firstName = plan.nameSwaps[0];
  if (firstName) {
    next.arenaName = firstName.to;
  } else if (plan.targetBannonArenaName) {
    next.arenaName = plan.targetBannonArenaName;
  }

  for (const swap of plan.logoSwaps) {
    if (swap.slot === 'apron') next.apronLogoUrl = swap.bannonLogoUrl;
    if (swap.slot === 'tron') next.tronLogoUrl = swap.bannonLogoUrl;
    if (swap.slot === 'barricade') next.barricadeLogoUrl = swap.bannonLogoUrl;
    // 'mat' and 'stage' logo slots are recorded in the plan; the mat texture
    // and stage dressing pick them up when the arena is built.
  }

  next.reskin = plan;
  return next;
}

/**
 * A one-paragraph plain-language summary of a plan, for the creator's
 * preview panel: what it started as, what it becomes, and how many swaps
 * it carries.
 */
export function describeReskinPlan(plan: ReskinPlan): string {
  const bits = [
    `${plan.sourceWweArenaName} becomes ${plan.targetBannonArenaName}`,
    `palette ${plan.palette.primary} / ${plan.palette.accent} / ${plan.palette.mat}`,
  ];
  if (plan.logoSwaps.length > 0) bits.push(`${plan.logoSwaps.length} logo swap(s)`);
  if (plan.nameSwaps.length > 0) bits.push(`${plan.nameSwaps.length} name swap(s)`);
  if (plan.trimSwaps.length > 0) bits.push(`${plan.trimSwaps.length} trim swap(s)`);
  return bits.join(' — ') + '.';
}
