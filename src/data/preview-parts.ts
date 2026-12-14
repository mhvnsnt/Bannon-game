// src/data/preview-parts.ts — what the creator preview shows for a profile
// (PS-8b). Pure derivation, no DOM, no brick: CreationSuite builds a
// PreviewParts from the edited profile and hands it to ThreePreview, which
// applies it through CUSTOMIZE. Unit-tested in the PS-8b logic harness.
//
// HONESTY RULES (the preview never fakes a part it can't show):
//   - A donor hair pick (hair_donor_<key>) resolves to a real donor GLB and
//     applies through setHair. A stale key falls back to the model's own
//     hair with a note.
//   - A catalog hair part has NO mesh in hand (no part→mesh join — the
//     bakedfile02 catalog doesn't exist yet), so the preview keeps the
//     model's own hair and says so — except the default Hair #1, where no
//     note is needed (the user picked nothing; the model's hair IS the
//     default look).
//   - A legacy hair id has no mesh either — same treatment, with a note.
//   - A beard style pick (beard_style_<style>) applies through addBeard.
//     A catalog beard part maps to its category's style (GOATEE→goatee,
//     MUSTACHE→mustache, SIDEBURNS→sideburns) — the right shape, with a
//     note that the per-part texture variant isn't resolved yet.
//   - Legacy beards map to the closest style (stubble ≈ full at 0.45
//     opacity) with a note.
import { DEFAULT_CAW2K26_HAIR, type Caw2k26Part } from './caw2k26';
import { caw2k26DisplayName, caw2k26PartByItemId } from './caw2k26-parts-wiring';
import { donorHairByKey, donorKeyFromItemId } from './donor-hair';
import type { BeardStyleId } from './customize-wiring';
import type { SuperstarProfile } from '../types/character';

/** The default preview base: Mars's own character model (Tripo, rigged).
 *  Used when the active attire slot has no whole-model pick. */
export const DEFAULT_PREVIEW_MODEL = 'assets/models/BANNON_rigged.glb';

/** PS-7 beard swatch PNGs (repo paths) — the pictures for the facial-hair
 *  tiles, and the same files addBeard composites onto M_Head. */
export const BEARD_SWATCHES: Record<BeardStyleId, string> = {
    full: 'assets/creation/beards/beard_full_punk.png',
    goatee: 'assets/creation/beards/beard_goatee_punk.png',
    mustache: 'assets/creation/beards/beard_mustache_punk.png',
    sideburns: 'assets/creation/beards/beard_sideburns_punk.png',
};

export const BEARD_STYLE_LABELS: Record<BeardStyleId, string> = {
    full: 'Full Beard',
    goatee: 'Goatee',
    mustache: 'Mustache',
    sideburns: 'Sideburns',
};

export const BEARD_STYLE_IDS: BeardStyleId[] = ['full', 'goatee', 'mustache', 'sideburns'];

/** Catalog facial-hair category → the addBeard style that shows it. */
export function beardStyleForCategory(category: string): BeardStyleId | null {
    if (category === 'GOATEE') return 'goatee';
    if (category === 'MUSTACHE') return 'mustache';
    if (category === 'SIDEBURNS') return 'sideburns';
    return null;
}

/** The swatch picture for a facial-hair catalog part (its category's
 *  style), or null for parts that aren't facial hair. */
export function beardSwatchForPart(part: Caw2k26Part): string | null {
    const style = beardStyleForCategory(part.category);
    return style ? BEARD_SWATCHES[style] : null;
}

/** The addBeard style for a beard-style item id (beard_style_<style>). */
export function beardStyleFromItemId(itemId: string): BeardStyleId | null {
    if (!itemId.startsWith('beard_style_')) return null;
    const style = itemId.slice('beard_style_'.length);
    return (BEARD_STYLE_IDS as string[]).includes(style) ? (style as BeardStyleId) : null;
}

/** The profile item id for a beard-style pick. The 'beard_' prefix keeps
 *  it round-tripping through the save serializer. */
export function beardStyleItemId(style: BeardStyleId): string {
    return `beard_style_${style}`;
}

/** Legacy beard ids (old profiles) → the closest addBeard style. */
const LEGACY_BEARD_STYLES: Record<string, { style: BeardStyleId; opacity: number }> = {
    beard_full: { style: 'full', opacity: 1 },
    beard_goatee: { style: 'goatee', opacity: 1 },
    beard_stubble: { style: 'full', opacity: 0.45 },
};

/** Legacy hair ids (old profiles) — placeholders with no 3D mesh. */
const LEGACY_HAIR_IDS = new Set(['hair_short', 'hair_long', 'hair_dreadlocks', 'hair_mohawk']);

export interface PreviewHair {
    kind: 'donor' | 'catalog' | 'legacy' | 'default';
    itemId: string;
    /** Donor GLB for a donor pick (resolved from donor-hair.ts). */
    donorGlb?: string;
    /** Plain-words label for the caption, e.g. "Bret Hart's hair". */
    label: string;
}

export interface PreviewBeard {
    kind: 'style' | 'catalog' | 'legacy' | 'none';
    itemId: string;
    /** The addBeard style to apply (absent when kind is 'none'). */
    style?: BeardStyleId;
    /** Opacity for the style (legacy stubble is a light full beard). */
    opacity?: number;
    label: string;
}

export interface PreviewParts {
    /** Base model GLB for the preview. */
    modelUrl: string;
    hair: PreviewHair;
    /** Hair colour, '#rrggbb'. */
    hairColor: string;
    beard: PreviewBeard;
    /** Beard colour, '#rrggbb'. */
    beardColor: string;
    /** Honest caption when a pick can't be shown as picked, or null when
     *  everything applies. Shown under the preview, in plain words. */
    note: string | null;
}

function colorOverrideToHex(
    c: { r: number; g: number; b: number } | undefined | null,
    fallback = '#1a1a1a',
): string {
    if (!c) return fallback;
    const ch = (v: number) =>
        Math.round(Math.min(1, Math.max(0, v)) * 255)
            .toString(16)
            .padStart(2, '0');
    return `#${ch(c.r)}${ch(c.g)}${ch(c.b)}`;
}

export function previewPartsFromProfile(profile: SuperstarProfile, modelUrl: string): PreviewParts {
    const notes: string[] = [];
    const hairId = profile.hair.style.ItemID;
    const beardId = profile.hair.facialHair?.ItemID ?? 'none';

    // ---- hair ----
    let hair: PreviewHair;
    const donorKey = donorKeyFromItemId(hairId);
    if (donorKey !== null) {
        const donor = donorHairByKey(donorKey);
        if (donor) {
            hair = { kind: 'donor', itemId: hairId, donorGlb: donor.glb, label: `${donor.label}'s hair` };
        } else {
            hair = { kind: 'default', itemId: hairId, label: 'Model hair' };
            notes.push(`Donor hair '${donorKey}' is no longer available — showing the model's own hair.`);
        }
    } else if (hairId === DEFAULT_CAW2K26_HAIR) {
        hair = { kind: 'default', itemId: hairId, label: 'Hair #1' };
    } else if (LEGACY_HAIR_IDS.has(hairId)) {
        hair = { kind: 'legacy', itemId: hairId, label: hairId };
        notes.push('Legacy hair — a placeholder with no 3D mesh. Preview shows the model\u2019s own hair.');
    } else {
        const part = caw2k26PartByItemId(hairId);
        const label = part ? caw2k26DisplayName(part) : hairId;
        hair = { kind: 'catalog', itemId: hairId, label };
        notes.push(`${label} is a 2K26 catalog part whose mesh isn't linked yet — preview shows the model's own hair.`);
    }

    // ---- beard ----
    let beard: PreviewBeard;
    if (beardId === 'none') {
        beard = { kind: 'none', itemId: beardId, label: 'Clean-shaven' };
    } else {
        const style = beardStyleFromItemId(beardId);
        if (style !== null) {
            beard = { kind: 'style', itemId: beardId, style, opacity: 1, label: BEARD_STYLE_LABELS[style] };
        } else if (beardId in LEGACY_BEARD_STYLES) {
            const mapped = LEGACY_BEARD_STYLES[beardId];
            beard = {
                kind: 'legacy',
                itemId: beardId,
                style: mapped.style,
                opacity: mapped.opacity,
                label: BEARD_STYLE_LABELS[mapped.style],
            };
            notes.push(
                mapped.opacity < 1
                    ? 'Legacy stubble — shown as a light full beard.'
                    : 'Legacy beard — shown as the closest 2K26 beard style.',
            );
        } else {
            const part = caw2k26PartByItemId(beardId);
            const styleForPart = part ? beardStyleForCategory(part.category) : null;
            const label = part ? caw2k26DisplayName(part) : beardId;
            if (styleForPart) {
                beard = { kind: 'catalog', itemId: beardId, style: styleForPart, opacity: 1, label };
                notes.push(`${label} — shown as the standard ${BEARD_STYLE_LABELS[styleForPart].toLowerCase()} (per-part beard textures pending).`);
            } else {
                beard = { kind: 'none', itemId: beardId, label: 'Clean-shaven' };
                notes.push(`Beard '${beardId}' isn't a known style — showing clean-shaven.`);
            }
        }
    }

    return {
        modelUrl,
        hair,
        hairColor: colorOverrideToHex(profile.hair.style.ColorOverride),
        beard,
        beardColor: colorOverrideToHex(profile.hair.facialHair?.ColorOverride),
        note: notes.length > 0 ? notes.join(' ') : null,
    };
}
