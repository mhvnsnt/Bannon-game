// PartBrowser.tsx — the 54-category 2K26 part browser (PS-8).
//
// One shared browser for every picker in the Creation Suite: category tabs
// with part counts + swap-status badges, search + sort (K2SearchSort), and
// a paged grid of parts from the real 14,440-part catalog
// (caw2k26-parts-wiring.ts). Single-select mode picks one part (or None);
// toggle mode switches parts on/off (scars, blemishes, body paint).
//
// Part names are ID-only until the SDB name pass lands ("Tops #123") — the
// display name comes from the catalog, never invented here. Unproven
// categories are SHOWN with their badge, never hidden.
import { useMemo, useState } from 'react';
import {
    caw2k26Category,
    caw2k26SlotStatus,
    type Caw2k26Part,
} from '../../data/caw2k26';
import {
    caw2k26DisplayName,
    caw2k26PartByItemId,
    caw2k26PartsByCategory,
} from '../../data/caw2k26-parts-wiring';
import { prettyItemName } from '../../data/layers';
import { K2SearchSort } from './K2SearchSort';
import { K2_COLORS } from './k2Theme';

/** Display name for an equipped item id: the catalog part name when the id
 *  is a 2K26 part, otherwise the plain-words form of the id. */
export function partNameForItemId(itemId: string): string {
    const part = caw2k26PartByItemId(itemId);
    if (part) return caw2k26DisplayName(part);
    return prettyItemName(itemId);
}

/** Category label for an equipped item id ('Hair', 'Tops'...), or null when
 *  the id is not a 2K26 part (legacy ids have no category). */
export function partCategoryLabelForItemId(itemId: string): string | null {
    const part = caw2k26PartByItemId(itemId);
    if (!part) return null;
    return caw2k26Category(part.category)?.label ?? part.category;
}

/** The swap-status badge for a category (PS-2's proof, per category).
 *  PROVEN = mesh slot, swaps today. TEXTURE = texture slot, paint path
 *  exists but no per-part swap proven. UNMAPPED = no target known. */
export function SlotStatusBadge({ category }: { category: string }) {
    const status = caw2k26SlotStatus(category);
    if (!status) return null;
    const label =
        status.status === 'proven'
            ? 'Proven'
            : status.status === 'mechanism'
              ? 'Texture'
              : 'Unmapped';
    const title =
        status.status === 'proven'
            ? 'Mesh slot — the swapper fits this part onto any character.'
            : status.status === 'mechanism'
              ? 'Texture slot — paints onto the head/body texture; a per-part swap has not been proven yet.'
              : 'No mesh or texture target known — browsable and storable, but nothing can put it on a body yet.';
    const color =
        status.status === 'proven'
            ? '#3fae5a'
            : status.status === 'mechanism'
              ? '#f5c518'
              : K2_COLORS.muted;
    return (
        <span
            title={title}
            className="shrink-0 px-1.5 py-0.5 text-[9px] font-black uppercase tracking-wider rounded-sm"
            style={{ backgroundColor: `${color}22`, color, border: `1px solid ${color}55` }}
        >
            {label}
        </span>
    );
}

export interface PartBrowserProps {
    /** Category ids to browse (one tab each; a single category hides the tabs). */
    categories: string[];
    /** The category currently shown. Controlled by the parent. */
    activeCategory: string;
    /** Tab changes. Optional — a single-category browser has no tabs. */
    onCategoryChange?: (categoryId: string) => void;
    /** Single-select: the equipped part id (null = none equipped). */
    selectedId?: string | null;
    /** Toggle mode: the equipped part ids. */
    selectedIds?: string[];
    /** Single-select pick (null = the None row). */
    onPick?: (part: Caw2k26Part | null) => void;
    /** Toggle-mode pick. */
    onToggle?: (part: Caw2k26Part) => void;
    /** 'single' (default) or 'toggle'. */
    mode?: 'single' | 'toggle';
    /** Show a None/Clear row at the top (single mode). */
    showNone?: boolean;
    noneLabel?: string;
    /** Legacy options, shown BELOW the catalog (PS-8b: procedural-last —
     *  real 2K26 parts first, legacy placeholders last, still labeled). */
    legacyOptions?: { id: string | null; label: string }[];
    /** Called when a legacy option is picked (id null = clear). */
    onPickLegacy?: (id: string | null) => void;
    /** Parts per page (default 50). */
    pageSize?: number;
    /** Optional picture per part (PS-8b): a thumbnail URL for the tile, or
     *  null for a text-only tile. Parts with no honest picture stay text —
     *  a generic picture that isn't the part would be a lie. */
    tileImage?: (part: Caw2k26Part) => string | null;
}

const SORT_OPTIONS = [
    { id: 'default', label: 'Catalog order' },
    { id: 'az', label: 'Name A–Z' },
    { id: 'id', label: 'Part number' },
];

export function PartBrowser({
    categories,
    activeCategory,
    onCategoryChange,
    selectedId,
    selectedIds,
    onPick,
    onToggle,
    mode = 'single',
    showNone = false,
    noneLabel = 'None',
    legacyOptions,
    onPickLegacy,
    pageSize = 50,
    tileImage,
}: PartBrowserProps) {
    const [search, setSearch] = useState('');
    const [sortId, setSortId] = useState('default');
    const [page, setPage] = useState(0);

    const category = caw2k26Category(activeCategory);
    const allParts = useMemo(
        () => caw2k26PartsByCategory(activeCategory),
        [activeCategory],
    );

    const filtered = useMemo(() => {
        const query = search.trim().toLowerCase();
        let list = allParts;
        if (query !== '') {
            list = list.filter((p) => {
                const name = caw2k26DisplayName(p).toLowerCase();
                return (
                    name.includes(query) ||
                    p.itemId.toLowerCase().includes(query) ||
                    (p.partId !== undefined && String(p.partId).includes(query))
                );
            });
        }
        if (sortId === 'az') {
            list = [...list].sort((a, b) =>
                caw2k26DisplayName(a).localeCompare(caw2k26DisplayName(b)),
            );
        } else if (sortId === 'id') {
            list = [...list].sort((a, b) => {
                const ai = typeof a.partId === 'number' ? a.partId : Number.MAX_SAFE_INTEGER;
                const bi = typeof b.partId === 'number' ? b.partId : Number.MAX_SAFE_INTEGER;
                return ai - bi || caw2k26DisplayName(a).localeCompare(caw2k26DisplayName(b));
            });
        }
        return list;
    }, [allParts, search, sortId]);

    const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
    const safePage = Math.min(page, pageCount - 1);
    const pageParts = filtered.slice(safePage * pageSize, safePage * pageSize + pageSize);
    const from = filtered.length === 0 ? 0 : safePage * pageSize + 1;
    const to = Math.min(filtered.length, safePage * pageSize + pageSize);

    const pickCategory = (id: string) => {
        onCategoryChange?.(id);
        setPage(0);
        setSearch('');
    };

    const isSelected = (part: Caw2k26Part): boolean =>
        mode === 'toggle'
            ? (selectedIds ?? []).includes(part.itemId)
            : selectedId === part.itemId;

    const buttonStyle = (active: boolean): React.CSSProperties => ({
        backgroundColor: active ? K2_COLORS.red : K2_COLORS.panelDark,
        borderColor: active ? K2_COLORS.red : K2_COLORS.panelBorder,
        color: active ? '#fff' : K2_COLORS.muted,
    });

    return (
        <div className="flex flex-col gap-3">
            {/* Category tabs (only when browsing more than one category). */}
            {categories.length > 1 && (
                <div className="flex flex-wrap gap-2">
                    {categories.map((id) => {
                        const cat = caw2k26Category(id);
                        const active = id === activeCategory;
                        return (
                            <button
                                key={id}
                                type="button"
                                onClick={() => pickCategory(id)}
                                className="px-2.5 py-2 text-[11px] font-bold uppercase tracking-wider border transition-colors cursor-pointer flex items-center gap-2"
                                style={buttonStyle(active)}
                            >
                                {cat?.label ?? id}
                                <span
                                    className="text-[10px] font-mono"
                                    style={{ color: active ? 'rgba(255,255,255,0.85)' : K2_COLORS.faint }}
                                >
                                    {cat?.partCount ?? 0}
                                </span>
                                <SlotStatusBadge category={id} />
                            </button>
                        );
                    })}
                </div>
            )}

            {/* Active-category header (single-category browsers show it here). */}
            {categories.length === 1 && category && (
                <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-black uppercase tracking-widest text-white">
                        {category.label}
                    </span>
                    <span className="text-[11px] font-mono text-neutral-400">
                        {allParts.length} part{allParts.length === 1 ? '' : 's'}
                    </span>
                    <SlotStatusBadge category={activeCategory} />
                </div>
            )}

            {/* Search + sort. */}
            <K2SearchSort
                search={search}
                onSearch={(value) => {
                    setSearch(value);
                    setPage(0);
                }}
                sortOptions={SORT_OPTIONS}
                sortId={sortId}
                onSort={(id) => {
                    setSortId(id);
                    setPage(0);
                }}
                filters={[]}
                placeholder={`Search ${category?.label ?? 'parts'}...`}
            />

            {/* None row (single-select only). */}
            {mode === 'single' && showNone && (
                <button
                    type="button"
                    onClick={() => onPick?.(null)}
                    className="px-2 py-2.5 text-xs font-bold uppercase tracking-wider border transition-colors cursor-pointer text-left"
                    style={buttonStyle(selectedId === null || selectedId === undefined)}
                >
                    {noneLabel}
                </button>
            )}

            {/* The parts grid. */}
            {allParts.length === 0 ? (
                <p className="text-[11px] text-neutral-400 leading-relaxed">
                    2K26 parts: decode pending — this category has no decoded parts yet.
                </p>
            ) : filtered.length === 0 ? (
                <p className="text-[11px] text-neutral-400 leading-relaxed">
                    Nothing matches that search.
                </p>
            ) : (
                <>
                    <div className="grid grid-cols-2 gap-2">
                        {pageParts.map((part) => {
                            const active = isSelected(part);
                            const img = tileImage?.(part) ?? null;
                            return (
                                <button
                                    key={part.itemId}
                                    type="button"
                                    onClick={() =>
                                        mode === 'toggle' ? onToggle?.(part) : onPick?.(part)
                                    }
                                    title={part.itemId}
                                    className={`text-left border transition-colors cursor-pointer min-w-0 ${img ? 'p-0 overflow-hidden' : 'px-2 py-3'}`}
                                    style={buttonStyle(active)}
                                >
                                    {img && (
                                        <img
                                            src={img}
                                            alt=""
                                            loading="lazy"
                                            className="w-full h-24 object-cover block"
                                        />
                                    )}
                                    <span className={`block text-sm font-bold uppercase tracking-wide truncate ${img ? 'px-2 pt-2' : ''}`}>
                                        {mode === 'toggle' && active ? '✓ ' : ''}
                                        {caw2k26DisplayName(part)}
                                    </span>
                                    <span
                                        className={`block text-[10px] font-mono mt-0.5 truncate ${img ? 'px-2 pb-2' : ''}`}
                                        style={{ color: active ? 'rgba(255,255,255,0.75)' : K2_COLORS.faint }}
                                    >
                                        {part.partId !== undefined ? `#${part.partId}` : part.itemId}
                                    </span>
                                </button>
                            );
                        })}
                    </div>

                    {/* Pager. */}
                    <div className="flex items-center justify-between gap-2">
                        <button
                            type="button"
                            disabled={safePage === 0}
                            onClick={() => setPage(safePage - 1)}
                            className="px-2.5 py-1.5 text-[11px] font-bold uppercase tracking-wider border transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-default"
                            style={{
                                backgroundColor: K2_COLORS.panelDark,
                                borderColor: K2_COLORS.panelBorder,
                                color: K2_COLORS.text,
                            }}
                        >
                            ← Prev
                        </button>
                        <span className="text-[11px] font-mono text-neutral-400">
                            {from}–{to} of {filtered.length}
                            {pageCount > 1 ? ` · Page ${safePage + 1}/${pageCount}` : ''}
                        </span>
                        <button
                            type="button"
                            disabled={safePage >= pageCount - 1}
                            onClick={() => setPage(safePage + 1)}
                            className="px-2.5 py-1.5 text-[11px] font-bold uppercase tracking-wider border transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-default"
                            style={{
                                backgroundColor: K2_COLORS.panelDark,
                                borderColor: K2_COLORS.panelBorder,
                                color: K2_COLORS.text,
                            }}
                        >
                            Next →
                        </button>
                    </div>
                </>
            )}

            {/* Legacy options LAST (PS-8b): the old placeholder ids, kept so
             *  old profiles keep working — but real 2K26 parts come first and
             *  nothing legacy is ever the default. */}
            {legacyOptions && legacyOptions.length > 0 && (
                <div className="flex flex-col gap-2 border-t border-neutral-800 pt-3 mt-1">
                    <div className="text-[10px] font-bold uppercase tracking-widest text-neutral-500">
                        Legacy
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                        {legacyOptions.map((option) => {
                            const active =
                                option.id === null
                                    ? selectedId === null || selectedId === undefined
                                    : selectedId === option.id;
                            return (
                                <button
                                    key={option.label}
                                    type="button"
                                    onClick={() => onPickLegacy?.(option.id)}
                                    className="px-2 py-2.5 text-xs font-bold uppercase tracking-wider border transition-colors cursor-pointer text-left"
                                    style={buttonStyle(active)}
                                >
                                    {option.label}
                                </button>
                            );
                        })}
                    </div>
                </div>
            )}
        </div>
    );
}
