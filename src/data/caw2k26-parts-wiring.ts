// src/data/caw2k26-parts-wiring.ts
//
// Join + lookup helpers over the decoded WWE 2K26 CAS parts (PR #224) for the
// React app layer. The HTML engine reads the same data as JSON through the
// BANNON_CAW2K26_PARTS brick (assets/creation/wwe2k26-caw-parts.json); this
// module is the typed equivalent for src/pages/CreationSuite.tsx and friends.
//
// Compiles only once PR #210 (caw2k26.ts: category table + part type) and
// PR #224 (caw2k26-parts.ts: the 14,440 parts) have merged — same caveat as
// caw2k26-parts.ts itself.
//
// NAMES: the jtables carry no part names (ID-only, except 16 CASTextures
// slot names). Real names arrive via the SDB name pass, keyed by the f13
// 64-bit part hash (CAW2K26_PART_HASHES). Caw2k26PartNameMap below IS the
// contract for that output: { f13hash-lowercase-hex: "Real Name" }. This
// module does NOT do the name join — it consumes the map once it lands.

import {
    CAW2K26_PARTS,
    CAW2K26_PART_HASHES,
    CAW2K26_PART_COUNT,
} from './caw2k26-parts';
import {
    caw2k26Category,
    CAW2K26_CATEGORIES,
    type Caw2k26Part,
} from './caw2k26';

/** The SDB name pass's output shape: f13 hash (lowercase hex) -> real part name. */
export type Caw2k26PartNameMap = Record<string, string>;

/** Shape of the generated runtime JSON (assets/creation/wwe2k26-caw-parts.json). */
export interface Caw2k26RuntimePart {
    itemId: string;
    name: string;
    category: string;
    partId?: number | null;
    hash?: string | null;
}
export interface Caw2k26RuntimePartsJson {
    _meta: {
        source: string;
        generated_by: string;
        total_parts: number;
        categories: number;
        counts_by_category: Record<string, number>;
    };
    parts: Caw2k26RuntimePart[];
}

let byItemIdCache: Map<string, Caw2k26Part> | null = null;
let byHashCache: Map<string, Caw2k26Part> | null = null;

function byItemId(): Map<string, Caw2k26Part> {
    if (!byItemIdCache) {
        byItemIdCache = new Map(CAW2K26_PARTS.map((p) => [p.itemId, p]));
    }
    return byItemIdCache;
}

function byHash(): Map<string, Caw2k26Part> {
    if (!byHashCache) {
        byHashCache = new Map();
        for (const [itemId, hash] of Object.entries(CAW2K26_PART_HASHES)) {
            const part = byItemId().get(itemId);
            if (part) byHashCache.set(hash.toLowerCase(), part);
        }
    }
    return byHashCache;
}

/** The f13 64-bit part hash for an itemId, or undefined (CASTextures / SkinColors have none). */
export function caw2k26PartHash(itemId: string): string | undefined {
    return CAW2K26_PART_HASHES[itemId];
}

/** Part lookup by f13 hash (case-insensitive). */
export function caw2k26PartByHash(hash: string): Caw2k26Part | undefined {
    return byHash().get(hash.toLowerCase());
}

/** Part lookup by itemId. */
export function caw2k26PartByItemId(itemId: string): Caw2k26Part | undefined {
    return byItemId().get(itemId);
}

/** All parts in a category (54 categories; empty array until the decode lands). */
export function caw2k26PartsByCategory(category: string): Caw2k26Part[] {
    return CAW2K26_PARTS.filter((p) => p.category === category);
}

/** Per-category counts, in CAW2K26_CATEGORIES order. */
export function caw2k26CategoryCounts(): Array<{ id: string; label: string; count: number }> {
    const counts = new Map<string, number>();
    for (const p of CAW2K26_PARTS) counts.set(p.category, (counts.get(p.category) ?? 0) + 1);
    return CAW2K26_CATEGORIES.map((c) => ({
        id: c.id,
        label: c.label,
        count: counts.get(c.id) ?? 0,
    }));
}

/**
 * Display name for a part. A registered real name (via the f13 hash) wins;
 * otherwise the part's own name — which is #224's fallback display
 * ("<Label> #<partId|recN>") until the name pass lands.
 */
export function caw2k26DisplayName(part: Caw2k26Part, names?: Caw2k26PartNameMap): string {
    if (names) {
        const hash = CAW2K26_PART_HASHES[part.itemId];
        if (hash && names[hash.toLowerCase()]) return names[hash.toLowerCase()];
        if (names[part.itemId]) return names[part.itemId];
    }
    return part.name;
}

/** Category label for a part ("Hair", "Head Shape", ...), or the category id. */
export function caw2k26PartCategoryLabel(part: Caw2k26Part): string {
    return caw2k26Category(part.category)?.label ?? part.category;
}

/**
 * Apply a name map to the whole catalog, returning a NEW array (the source
 * CAW2K26_PARTS is never mutated). Parts without a registered name keep
 * their fallback display.
 */
export function caw2k26ApplyNames(names: Caw2k26PartNameMap): Caw2k26Part[] {
    return CAW2K26_PARTS.map((p) => ({ ...p, name: caw2k26DisplayName(p, names) }));
}

/** Wiring status: what the React layer can see. */
export function caw2k26PartsWiringStatus(): {
    parts: number;
    categories: number;
    hashes: number;
    categoriesWithParts: number;
} {
    const withParts = new Set(CAW2K26_PARTS.map((p) => p.category));
    return {
        parts: CAW2K26_PART_COUNT,
        categories: CAW2K26_CATEGORIES.length,
        hashes: Object.keys(CAW2K26_PART_HASHES).length,
        categoriesWithParts: withParts.size,
    };
}
