// VisualPickers.tsx — the 2K26-style visual pickers (PS-8b).
//
// The catalog rows are ID-only text ("Hair #1") — but a hair or beard pick
// needs a PICTURE. These pickers show the pictures we honestly have:
//   - DonorHairGallery: real 2K26 hairstyles rendered from donor GLBs, one
//     tile per roster character (donor-hair.ts). Picking one stores
//     `hair_donor_<key>` and the preview applies it through setHair.
//   - BeardStyleTiles: the four PS-7 texture-beard styles (the same PNGs
//     addBeard composites onto M_Head). Picking one stores
//     `beard_style_<style>`.
// Both sit ABOVE their catalog browser: pictures first, full list below.
import { useState } from 'react';
import { DONOR_HAIRS, donorHairItemId } from '../../data/donor-hair';
import {
    BEARD_STYLE_IDS,
    BEARD_STYLE_LABELS,
    BEARD_SWATCHES,
    beardStyleItemId,
    type BeardStyleId,
} from '../../data/preview-parts';
import { K2_COLORS } from './k2Theme';

function tileStyle(active: boolean): React.CSSProperties {
    return {
        backgroundColor: active ? K2_COLORS.red : K2_COLORS.panelDark,
        borderColor: active ? K2_COLORS.red : K2_COLORS.panelBorder,
        color: active ? '#fff' : K2_COLORS.muted,
    };
}

function Pager({
    page,
    pageCount,
    from,
    to,
    total,
    onPage,
}: {
    page: number;
    pageCount: number;
    from: number;
    to: number;
    total: number;
    onPage: (page: number) => void;
}) {
    return (
        <div className="flex items-center justify-between gap-2">
            <button
                type="button"
                disabled={page === 0}
                onClick={() => onPage(page - 1)}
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
                {from}–{to} of {total}
                {pageCount > 1 ? ` · Page ${page + 1}/${pageCount}` : ''}
            </span>
            <button
                type="button"
                disabled={page >= pageCount - 1}
                onClick={() => onPage(page + 1)}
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
    );
}

/** Real 2K26 hairstyles as picture tiles — one per roster character. */
export function DonorHairGallery({
    selectedKey,
    onPick,
    pageSize = 24,
}: {
    /** The picked donor key, or null when the hair is a catalog/legacy pick. */
    selectedKey: string | null;
    /** Called with the donor key (the parent stores donorHairItemId(key)). */
    onPick: (key: string) => void;
    pageSize?: number;
}) {
    const [page, setPage] = useState(0);
    const pageCount = Math.max(1, Math.ceil(DONOR_HAIRS.length / pageSize));
    const safePage = Math.min(page, pageCount - 1);
    const pageHairs = DONOR_HAIRS.slice(safePage * pageSize, safePage * pageSize + pageSize);
    const from = DONOR_HAIRS.length === 0 ? 0 : safePage * pageSize + 1;
    const to = Math.min(DONOR_HAIRS.length, safePage * pageSize + pageSize);
    return (
        <div className="flex flex-col gap-3">
            <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs font-black uppercase tracking-widest text-white">
                    2K26 Hair
                </span>
                <span className="text-[11px] font-mono text-neutral-400">
                    {DONOR_HAIRS.length} styles
                </span>
            </div>
            <div className="grid grid-cols-2 gap-2">
                {pageHairs.map((donor) => {
                    const active = donor.key === selectedKey;
                    return (
                        <button
                            key={donor.key}
                            type="button"
                            onClick={() => onPick(donor.key)}
                            title={donorHairItemId(donor.key)}
                            className="text-left border transition-colors cursor-pointer min-w-0 p-0 overflow-hidden"
                            style={tileStyle(active)}
                        >
                            <img
                                src={donor.thumb}
                                alt={`${donor.label}'s hair`}
                                loading="lazy"
                                className="w-full h-24 object-cover block"
                            />
                            <span className="block px-2 pt-2 pb-1 text-sm font-bold uppercase tracking-wide truncate">
                                {donor.label}
                            </span>
                            <span
                                className="block px-2 pb-2 text-[10px] font-mono truncate"
                                style={{ color: active ? 'rgba(255,255,255,0.75)' : K2_COLORS.faint }}
                            >
                                2K26 · Hair
                            </span>
                        </button>
                    );
                })}
            </div>
            <Pager page={safePage} pageCount={pageCount} from={from} to={to} total={DONOR_HAIRS.length} onPage={setPage} />
        </div>
    );
}

/** The four texture-beard styles as picture tiles. */
export function BeardStyleTiles({
    selectedStyle,
    onPick,
}: {
    /** The picked style, or null when the beard is a catalog/legacy pick. */
    selectedStyle: BeardStyleId | null;
    /** Called with the style (the parent stores beardStyleItemId(style)). */
    onPick: (style: BeardStyleId) => void;
}) {
    return (
        <div className="flex flex-col gap-3">
            <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs font-black uppercase tracking-widest text-white">
                    Beard Styles
                </span>
                <span className="text-[11px] font-mono text-neutral-400">2K26 texture</span>
            </div>
            <div className="grid grid-cols-2 gap-2">
                {BEARD_STYLE_IDS.map((style) => {
                    const active = style === selectedStyle;
                    return (
                        <button
                            key={style}
                            type="button"
                            onClick={() => onPick(style)}
                            title={beardStyleItemId(style)}
                            className="text-left border transition-colors cursor-pointer min-w-0 p-0 overflow-hidden"
                            style={tileStyle(active)}
                        >
                            <img
                                src={BEARD_SWATCHES[style]}
                                alt={BEARD_STYLE_LABELS[style]}
                                loading="lazy"
                                className="w-full h-20 object-contain block bg-neutral-800"
                            />
                            <span className="block px-2 py-2 text-sm font-bold uppercase tracking-wide truncate">
                                {BEARD_STYLE_LABELS[style]}
                            </span>
                        </button>
                    );
                })}
            </div>
        </div>
    );
}
