// src/data/customize-wiring.ts
//
// Typed React-layer wrapper over the BANNON_CUSTOMIZE engine brick
// (tools/bricks-2k26/BANNON_CUSTOMIZE.html, PR: customize-engine). The
// arcade EDIT screens call these helpers; the helpers call the brick on
// window and translate its plain-JS results into typed ones.
//
// The brick is the authority — this module holds NO customization logic
// and NO copy of the data. It compiles standalone (no PR dependency);
// at runtime the brick must be loaded (it is appended to BANNON_v150.html
// by tools/bricks-2k26/append_bricks_customize.py). If the brick is
// absent, isCustomizeReady() is false and every helper returns its
// documented fallback instead of throwing.
//
// Data shapes (all JSON, all loaded by the brick at runtime):
//   assets/creation/wwe2k26-caw-parts.named.json  (PR #255, 14,440 parts)
//   assets/creation/wwe2k26-customize-slots.json  (this PR, 54 categories)
//   assets/creation/wwe2k26-part-donors.json      (this PR, 50 mesh names)
//   assets/creation/face-paint/registry.json      (this PR, 31 designs)
//   assets/creation/cas-screens-strings.json      (this PR, CAS screens)

export interface CustomizeOp {
  ok: boolean;
  reason?: string;
  error?: string;
  [key: string]: unknown;
}

export interface CustomizeCategory {
  cat: string;
  section: string | null;
  view: string | null;
  target: string | null;
  kind: 'mesh' | 'texture' | 'unmapped' | 'unknown';
  status: 'proven' | 'mechanism' | 'unmapped' | 'unknown';
  partCount: number;
}

export interface NamedCawPart {
  cat: string;
  id: number;
  idx: number;
  f13: string | null;
  cas_id: string | null;
  cas_id_verified: boolean;
  cas_id_source: string | null;
  name: string;
  name_scheme: string;
  name_format_sdb_id: string | null;
}

export interface PartPage {
  category: string;
  parts: NamedCawPart[];
  total: number;
  offset: number;
  limit: number;
}

export interface SlotSpec {
  s: string | null;
  v: string | null;
  t: string | null;
  kind: 'mesh' | 'texture' | 'unmapped';
  status: 'proven' | 'mechanism' | 'unmapped';
  /** Mesh slots only (PS-2, PS-3): which reference mesh setPart fits
   * the part to — 'head' (hair, eyes, lashes, teeth, makeup, glasses,
   * mask, cap, pierce), 'limb' (elbow/knee pads — body-centre x
   * plus joint-anchored y/z, PS-3) or 'body' (everything else). */
  fit?: 'head' | 'body' | 'limb';
  meshes?: string[];
  uv_region?: string;
  region?: string;
  evidence?: string;
  note?: string;
}

export interface DonorEntry {
  character: string;
  glb: string;
  verified_on_web_upgrade: boolean;
  /** True when this mesh in this GLB carries JOINTS_0 + WEIGHTS_0. A
   * static donor (skinned: false) cannot load in three r128's GLTFLoader
   * at all — the EDIT screens should grey those out for part swaps. */
  skinned: boolean;
  pending_pr: number | null;
}

export interface PaintDesign {
  id: string;
  name: string;
  file: string;
  source_game: string;
}

export interface LogoLayer {
  id: string;
  mesh: string;
  imageSlot: number | null;
  url: string | null;
  u: number;
  v: number;
  w: number;
  h: number;
  rotation: number;
  opacity: number;
}

export interface FacePaintState {
  paintId: string;
  url: string;
  opacity: number;
}

/** A PS-7 texture-beard style id (the brick's beardStyles keys). */
export type BeardStyleId = 'full' | 'goatee' | 'mustache' | 'sideburns';

/** Options for addBeard: tint colour (default Punk's brown), opacity, or a
 *  direct PNG URL (overrides the style's registry file). */
export interface BeardOpts {
  color?: string;
  opacity?: number;
  url?: string;
}

/** The beard currently on a fighter (null = clean-shaven). */
export interface BeardState {
  style: string;
  color: string;
  url: string;
  opacity: number;
}

/** One registry entry from listBeardStyles. */
export interface BeardStyleInfo {
  id: string;
  name: string;
  file: string;
  rect: { u0: number; v0: number; u1: number; v1: number };
}

export interface AttireRef {
  slot: string;
  glb: string;
  label: string;
}

/** Serializable customization state (what save/load + export/import carry). */
export interface CustomizationState {
  parts: Record<string, { donorGlb: string; meshes: string[]; hidden: string[] }>;
  colors: Record<string, number>;
  logos: Record<string, LogoLayer[]>;
  facePaint: { paintId: string; url: string; opacity: number } | null;
  attire: { charKey: string; slot: string; glb: string } | null;
  /** Display-name override (null = shipped name). */
  name: string | null;
  /** Target height in metres (null = shipped height). */
  heightM: number | null;
  /** Body weight in kg (null = shipped weight). */
  weightKg: number | null;
  /** Baseline the weight was measured against (default 100). */
  weightBaseKg: number | null;
  face: { sculpt: Record<string, number>; morphs: Record<string, number> };
  body: { sculpt: Record<string, number>; blend: { target: string; weight: number } | null };
}

/** A sculpt slider: face keys (Jaw_Width, ...) or body keys (Chest_Size, ...). */
export interface SculptKey {
  key: string;
  /** Canonical morph-target name (DNA_TO_MORPH), or null for proportions. */
  morph: string | null;
  min: number;
  max: number;
  neutral: number;
  /** True for the 0..1 sliders (muscularity, bodyFat, fem). */
  slider01?: boolean;
  /** True for bone-scale proportions (height, armLen, legLen, torsoLen). */
  proportion?: boolean;
}

export interface MorphTarget {
  name: string;
  label?: string;
  meshes: string[];
  source: string;
}

export interface BodyRegion {
  region: string;
  dnaKey: string | null;
  liveGeometry: boolean;
  source: string;
}

export interface BodyBlendTarget {
  target: string;
  meshes: string[];
  source: string;
  presetWeight?: number;
}

export interface HeightInfo {
  heightM: number | null;
  source: 'override' | 'engine' | 'measured' | null;
}

export interface WeightInfo {
  kg: number;
  baseKg: number;
  factor: number;
}

/** A provider the pull-in lane registers (see registerProvider on the brick). */
export interface CustomizeProvider {
  name?: string;
  list?: (f: CustomizeFighter) => { id: string; label?: string; [key: string]: unknown }[];
  apply?: (f: CustomizeFighter, id: string, value: number) => CustomizeOp;
}

export type ProviderKind = 'face' | 'body' | 'parts' | 'hair';

/** The fighter-like object the engine passes around ({ model, modelUrl }). */
export type CustomizeFighter = { model: unknown; modelUrl?: string; [key: string]: unknown };

/** Placement of a logo on a texture, in UV space (u,v = centre). */
export interface LogoPlacement {
  u?: number;
  v?: number;
  w?: number;
  h?: number;
  rotation?: number;
  opacity?: number;
}

interface CustomizeBrick {
  enabled: boolean;
  version: string;
  loadData(): Promise<unknown>;
  listCategories(): CustomizeCategory[];
  listParts(category: string, opts?: Record<string, unknown>): PartPage;
  getPart(casId: string): NamedCawPart | null;
  searchParts(q: string, limit?: number): NamedCawPart[];
  slotFor(category: string): SlotSpec | null;
  donorsFor(meshName: string, opts?: { verifiedOnly?: boolean }): DonorEntry[];
  meshesOn(f: CustomizeFighter): string[];
  setPart(f: CustomizeFighter, category: string, donorGlb: string, meshName?: string): Promise<CustomizeOp>;
  removePart(f: CustomizeFighter, category: string): CustomizeOp;
  setHair(f: CustomizeFighter, donorUrl: string): Promise<CustomizeOp>;
  setColor(f: CustomizeFighter, slot: string, hex: number | string): CustomizeOp;
  resetColor(f: CustomizeFighter, slot: string): CustomizeOp;
  addLogo(f: CustomizeFighter, slot: string, imageSlotOrUrl: number | string, place?: LogoPlacement): Promise<CustomizeOp>;
  uvAtPoint(f: CustomizeFighter, slot: string, point: { x: number; y: number; z: number }): { u: number; v: number; mesh: string } | null;
  removeLogo(f: CustomizeFighter, slot: string, layerId: string): CustomizeOp;
  listLogos(f: CustomizeFighter, slot: string): LogoLayer[];
  setFacePaint(f: CustomizeFighter, paintId: string, opts?: { opacity?: number }): Promise<CustomizeOp>;
  clearFacePaint(f: CustomizeFighter): CustomizeOp;
  getFacePaint(f: CustomizeFighter): FacePaintState | null;
  setPaintOpacity(f: CustomizeFighter, opacity: number): CustomizeOp;
  /** PS-7 texture beards (CUSTOMIZE v1.5.0): beards are NOT parts — 2K26
   *  has no beard mesh — so the beard is a composite layer on M_Head. */
  addBeard(f: CustomizeFighter, style: string, opts?: BeardOpts): Promise<CustomizeOp>;
  removeBeard(f: CustomizeFighter): CustomizeOp;
  getBeard(f: CustomizeFighter): BeardState | null;
  listBeardStyles(): BeardStyleInfo[];
  listPaintDesigns(): PaintDesign[];
  listAttires(charKey: string): AttireRef[];
  setAttire(f: CustomizeFighter, charKey: string, slotOrUrl: string): CustomizeOp;
  registerProvider(kind: ProviderKind, provider: CustomizeProvider): boolean;
  setName(f: CustomizeFighter, name: string): CustomizeOp;
  getName(f: CustomizeFighter): string | null;
  getHeight(f: CustomizeFighter): HeightInfo;
  setHeight(f: CustomizeFighter, heightM: number): CustomizeOp;
  resetHeight(f: CustomizeFighter): CustomizeOp;
  setWeight(f: CustomizeFighter, kg: number, baseKg?: number): CustomizeOp;
  getWeight(f: CustomizeFighter): WeightInfo | null;
  resetWeight(f: CustomizeFighter): CustomizeOp;
  listFaceKeys(): SculptKey[];
  listBodyKeys(): SculptKey[];
  setFaceSculpt(f: CustomizeFighter, key: string, value: number): CustomizeOp;
  setBodySculpt(f: CustomizeFighter, key: string, value: number): CustomizeOp;
  listMorphs(f: CustomizeFighter): MorphTarget[];
  setFaceMorph(f: CustomizeFighter, morphName: string, value: number): CustomizeOp;
  getFaceMorph(f: CustomizeFighter, morphName: string): number | null;
  resetFace(f: CustomizeFighter): CustomizeOp;
  resetBody(f: CustomizeFighter): CustomizeOp;
  listBodyRegions(): BodyRegion[];
  listBodyBlends(f: CustomizeFighter): BodyBlendTarget[];
  setBodyBlend(f: CustomizeFighter, target: string, weight: number): CustomizeOp;
  getCustomization(f: CustomizeFighter): CustomizationState | null;
  applyCustomization(f: CustomizeFighter, state: CustomizationState): Promise<CustomizeOp>;
  saveCustomization(charKey: string, f: CustomizeFighter): boolean;
  loadCustomization(charKey: string): CustomizationState | null;
  reset(f: CustomizeFighter): CustomizeOp;
  status(): Record<string, unknown>;
}

declare global {
  interface Window {
    BANNON_CUSTOMIZE?: CustomizeBrick;
  }
}

function brick(): CustomizeBrick | undefined {
  return typeof window !== 'undefined' ? window.BANNON_CUSTOMIZE : undefined;
}

/** True once the brick is loaded and its data has been attempted. */
export function isCustomizeReady(): boolean {
  const b = brick();
  return !!b && b.enabled;
}

/** Load the brick's data files (catalog, slots, donors, paint registry). */
export function loadCustomizeData(): Promise<unknown> {
  const b = brick();
  return b ? b.loadData() : Promise.resolve(null);
}

// ---- catalog (EDIT screen browsing) ----
export function customizeCategories(): CustomizeCategory[] {
  return brick()?.listCategories() ?? [];
}
export function customizeParts(
  category: string,
  opts?: { offset?: number; limit?: number; search?: string; verifiedOnly?: boolean },
): PartPage {
  return brick()?.listParts(category, opts) ?? { category, parts: [], total: 0, offset: 0, limit: 50 };
}
export function customizePart(casId: string): NamedCawPart | null {
  return brick()?.getPart(casId) ?? null;
}
export function searchCustomizeParts(q: string, limit = 50): NamedCawPart[] {
  return brick()?.searchParts(q, limit) ?? [];
}
export function customizeSlot(category: string): SlotSpec | null {
  return brick()?.slotFor(category) ?? null;
}
export function customizeDonors(meshName: string, verifiedOnly = false): DonorEntry[] {
  return brick()?.donorsFor(meshName, { verifiedOnly }) ?? [];
}
export function customizePaintDesigns(): PaintDesign[] {
  return brick()?.listPaintDesigns() ?? [];
}
export function customizeAttires(charKey: string): AttireRef[] {
  return brick()?.listAttires(charKey) ?? [];
}

// ---- operations ----
export function customizeSetPart(
  f: CustomizeFighter,
  category: string,
  donorGlb: string,
  meshName?: string,
): Promise<CustomizeOp> {
  return brick()?.setPart(f, category, donorGlb, meshName) ?? Promise.resolve({ ok: false, reason: 'no-brick' });
}
export function customizeRemovePart(f: CustomizeFighter, category: string): CustomizeOp {
  return brick()?.removePart(f, category) ?? { ok: false, reason: 'no-brick' };
}
export function customizeSetHair(f: CustomizeFighter, donorUrl: string): Promise<CustomizeOp> {
  return brick()?.setHair(f, donorUrl) ?? Promise.resolve({ ok: false, reason: 'no-brick' });
}
export function customizeSetColor(f: CustomizeFighter, slot: string, hex: number | string): CustomizeOp {
  return brick()?.setColor(f, slot, hex) ?? { ok: false, reason: 'no-brick' };
}
export function customizeResetColor(f: CustomizeFighter, slot: string): CustomizeOp {
  return brick()?.resetColor(f, slot) ?? { ok: false, reason: 'no-brick' };
}
/** The UV of the mesh vertex nearest a world-space point (tap-to-place). */
export function customizeUvAtPoint(
  f: CustomizeFighter,
  slot: string,
  point: { x: number; y: number; z: number },
): { u: number; v: number; mesh: string } | null {
  return brick()?.uvAtPoint(f, slot, point) ?? null;
}
export function customizeAddLogo(
  f: CustomizeFighter,
  slot: string,
  imageSlotOrUrl: number | string,
  place?: LogoPlacement,
): Promise<CustomizeOp> {
  return brick()?.addLogo(f, slot, imageSlotOrUrl, place) ?? Promise.resolve({ ok: false, reason: 'no-brick' });
}
export function customizeRemoveLogo(f: CustomizeFighter, slot: string, layerId: string): CustomizeOp {
  return brick()?.removeLogo(f, slot, layerId) ?? { ok: false, reason: 'no-brick' };
}
export function customizeLogos(f: CustomizeFighter, slot: string): LogoLayer[] {
  return brick()?.listLogos(f, slot) ?? [];
}
export function customizeSetFacePaint(
  f: CustomizeFighter,
  paintId: string,
  opts?: { opacity?: number },
): Promise<CustomizeOp> {
  return brick()?.setFacePaint(f, paintId, opts) ?? Promise.resolve({ ok: false, reason: 'no-brick' });
}
export function customizeClearFacePaint(f: CustomizeFighter): CustomizeOp {
  return brick()?.clearFacePaint(f) ?? { ok: false, reason: 'no-brick' };
}
export function customizeFacePaint(f: CustomizeFighter): FacePaintState | null {
  return brick()?.getFacePaint(f) ?? null;
}
/** The wear-off hook: fade the current paint 1 -> 0 (showcase match lane). */
export function customizeSetPaintOpacity(f: CustomizeFighter, opacity: number): CustomizeOp {
  return brick()?.setPaintOpacity(f, opacity) ?? { ok: false, reason: 'no-brick' };
}
// ---- texture beards (PS-7, CUSTOMIZE v1.5.0) ----
export function customizeAddBeard(
  f: CustomizeFighter,
  style: BeardStyleId | string,
  opts?: BeardOpts,
): Promise<CustomizeOp> {
  return brick()?.addBeard(f, style, opts) ?? Promise.resolve({ ok: false, reason: 'no-brick' });
}
export function customizeRemoveBeard(f: CustomizeFighter): CustomizeOp {
  return brick()?.removeBeard(f) ?? { ok: false, reason: 'no-brick' };
}
export function customizeGetBeard(f: CustomizeFighter): BeardState | null {
  return brick()?.getBeard(f) ?? null;
}
export function customizeListBeardStyles(): BeardStyleInfo[] {
  return brick()?.listBeardStyles() ?? [];
}
export function customizeSetAttire(f: CustomizeFighter, charKey: string, slotOrUrl: string): CustomizeOp {
  return brick()?.setAttire(f, charKey, slotOrUrl) ?? { ok: false, reason: 'no-brick' };
}

// ---- providers (the pull-in lane's plug-in point) ----
export function customizeRegisterProvider(kind: ProviderKind, provider: CustomizeProvider): boolean {
  return brick()?.registerProvider(kind, provider) ?? false;
}

// ---- name / height / weight ----
export function customizeSetName(f: CustomizeFighter, name: string): CustomizeOp {
  return brick()?.setName(f, name) ?? { ok: false, reason: 'no-brick' };
}
export function customizeGetName(f: CustomizeFighter): string | null {
  return brick()?.getName(f) ?? null;
}
export function customizeGetHeight(f: CustomizeFighter): HeightInfo {
  return brick()?.getHeight(f) ?? { heightM: null, source: null };
}
export function customizeSetHeight(f: CustomizeFighter, heightM: number): CustomizeOp {
  return brick()?.setHeight(f, heightM) ?? { ok: false, reason: 'no-brick' };
}
export function customizeResetHeight(f: CustomizeFighter): CustomizeOp {
  return brick()?.resetHeight(f) ?? { ok: false, reason: 'no-brick' };
}
export function customizeSetWeight(f: CustomizeFighter, kg: number, baseKg?: number): CustomizeOp {
  return brick()?.setWeight(f, kg, baseKg) ?? { ok: false, reason: 'no-brick' };
}
export function customizeGetWeight(f: CustomizeFighter): WeightInfo | null {
  return brick()?.getWeight(f) ?? null;
}
export function customizeResetWeight(f: CustomizeFighter): CustomizeOp {
  return brick()?.resetWeight(f) ?? { ok: false, reason: 'no-brick' };
}

// ---- face + body sculpt ----
export function customizeFaceKeys(): SculptKey[] {
  return brick()?.listFaceKeys() ?? [];
}
export function customizeBodyKeys(): SculptKey[] {
  return brick()?.listBodyKeys() ?? [];
}
export function customizeSetFaceSculpt(f: CustomizeFighter, key: string, value: number): CustomizeOp {
  return brick()?.setFaceSculpt(f, key, value) ?? { ok: false, reason: 'no-brick' };
}
export function customizeSetBodySculpt(f: CustomizeFighter, key: string, value: number): CustomizeOp {
  return brick()?.setBodySculpt(f, key, value) ?? { ok: false, reason: 'no-brick' };
}
export function customizeMorphs(f: CustomizeFighter): MorphTarget[] {
  return brick()?.listMorphs(f) ?? [];
}
export function customizeSetFaceMorph(f: CustomizeFighter, morphName: string, value: number): CustomizeOp {
  return brick()?.setFaceMorph(f, morphName, value) ?? { ok: false, reason: 'no-brick' };
}
export function customizeGetFaceMorph(f: CustomizeFighter, morphName: string): number | null {
  return brick()?.getFaceMorph(f, morphName) ?? null;
}
export function customizeResetFace(f: CustomizeFighter): CustomizeOp {
  return brick()?.resetFace(f) ?? { ok: false, reason: 'no-brick' };
}
export function customizeResetBody(f: CustomizeFighter): CustomizeOp {
  return brick()?.resetBody(f) ?? { ok: false, reason: 'no-brick' };
}
export function customizeBodyRegions(): BodyRegion[] {
  return brick()?.listBodyRegions() ?? [];
}
export function customizeBodyBlends(f: CustomizeFighter): BodyBlendTarget[] {
  return brick()?.listBodyBlends(f) ?? [];
}
export function customizeSetBodyBlend(f: CustomizeFighter, target: string, weight: number): CustomizeOp {
  return brick()?.setBodyBlend(f, target, weight) ?? { ok: false, reason: 'no-brick' };
}

// ---- state ----
export function getCustomization(f: CustomizeFighter): CustomizationState | null {
  return brick()?.getCustomization(f) ?? null;
}
export function applyCustomization(f: CustomizeFighter, state: CustomizationState): Promise<CustomizeOp> {
  return brick()?.applyCustomization(f, state) ?? Promise.resolve({ ok: false, reason: 'no-brick' });
}
export function saveCustomization(charKey: string, f: CustomizeFighter): boolean {
  return brick()?.saveCustomization(charKey, f) ?? false;
}
export function loadSavedCustomization(charKey: string): CustomizationState | null {
  return brick()?.loadCustomization(charKey) ?? null;
}
export function resetCustomization(f: CustomizeFighter): CustomizeOp {
  return brick()?.reset(f) ?? { ok: false, reason: 'no-brick' };
}
export function customizeStatus(): Record<string, unknown> {
  return brick()?.status() ?? { enabled: false, reason: 'no-brick' };
}
