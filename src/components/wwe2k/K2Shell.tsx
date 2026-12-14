// K2Shell.tsx — the full-screen frame every 2K-style screen sits in.
//
// Matches the screenshots: a dark screen, the brand + breadcrumb top-left,
// the wrestler card top-right, the working list on the left (~440px) with the
// live preview on the right, the counters box bottom-right above the prompt
// bar, and the coloured prompts along the very bottom.
//
// `fullWidth` is an extra for screens with no left list (the ATTIRES screen's
// four cards, the creator editors): the children take the whole main area.
import type { CSSProperties, ReactNode } from 'react';
import { K2_COLORS, K2_RED } from './k2Theme';
import { K2Counters } from './K2Counters';
import { K2Prompts, type K2Prompt } from './K2Prompts';

export interface K2ShellCounters {
    parts?: [number, number];
    images?: [number, number];
    layers?: [number, number];
}

export function K2Shell({
    title,
    breadcrumb,
    brandSuffix = 'Creations',
    wrestlerName,
    wrestlerInfo,
    prompts,
    counters,
    children,
    preview,
    fullWidth,
    panelWidth = 440,
}: {
    /** Big white title at the top of the list, e.g. "UPPER BODY". */
    title: string;
    /** Path shown top-left after CREATIONS, e.g. "SUPERSTAR / ATTIRE". */
    breadcrumb?: string;
    /** Second brand word after BANNON (default 'Creations'). Pass null for
     *  screens that are not under Creations (main menu, options) — the
     *  breadcrumb then follows BANNON directly. */
    brandSuffix?: string | null;
    /** Wrestler name for the top-right card. */
    wrestlerName?: string;
    /** Small lines under the wrestler name (weight class, height/weight...). */
    wrestlerInfo?: string[];
    /** Bottom prompt bar. */
    prompts: K2Prompt[];
    /** Bottom-right counters box (parts / images / layers). */
    counters?: K2ShellCounters;
    /** The working panel: the list and its detail controls. */
    children: ReactNode;
    /** The live preview on the right (3D model, moveset browser...). */
    preview?: ReactNode;
    /** When true, children take the whole main area instead of the left panel. */
    fullWidth?: boolean;
    /** Width of the left working panel in pixels. 440 matches 2K's CAW list;
     *  the creator editors pass 760 so their list + content fit side by side. */
    panelWidth?: number;
}) {
    return (
        <div
            className="relative flex flex-col h-full overflow-hidden text-white font-sans"
            style={{ background: K2_COLORS.bgGradient }}
        >
            {/* Top bar: brand + breadcrumb left, wrestler card right. Phone:
             *  stacked — the single row doesn't fit 412px (the wrestler
             *  card was clipped off-screen). */}
            <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-1 md:gap-0 px-3 md:px-6 pt-4 pb-1 shrink-0">
                <div className="flex items-center flex-wrap gap-2 text-[11px] font-black tracking-[0.22em] uppercase">
                    <span style={{ color: K2_RED }}>Bannon</span>
                    {brandSuffix && <span className="text-white/90">{brandSuffix}</span>}
                    {breadcrumb && (
                        <>
                            <span className="text-neutral-500 font-bold">/</span>
                            <span className="text-neutral-400 font-bold">{breadcrumb}</span>
                        </>
                    )}
                </div>

                {wrestlerName && (
                    <div className="text-right shrink-0 self-end md:self-auto">
                        <div
                            className="text-sm font-black uppercase tracking-wider inline-block pb-1"
                            style={{ borderBottom: `2px solid ${K2_RED}` }}
                        >
                            {wrestlerName}
                        </div>
                        {wrestlerInfo && wrestlerInfo.length > 0 && (
                            <div className="mt-1 space-y-0.5">
                                {wrestlerInfo.map((line) => (
                                    <div
                                        key={line}
                                        className="text-[11px] font-bold uppercase tracking-wider text-neutral-300"
                                    >
                                        {line}
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                )}
            </div>

            {/* Main area — desktop: list left (fixed panel width) + preview
             *  right. Phone (PS-8b): stacked — preview on top at a fixed
             *  height, panel full-width below. The old fixed 440px panel +
             *  px-6 padding overflowed a 412px phone and crushed the
             *  preview to nothing. */}
            <div className="flex-1 flex flex-col md:flex-row min-h-0 px-3 md:px-6 pb-2 gap-3 md:gap-6">
                {fullWidth ? (
                    <div className="flex-1 flex flex-col min-w-0 min-h-0">
                        <h1 className="text-[22px] md:text-[26px] leading-none font-black uppercase tracking-wide mb-4 shrink-0">
                            {title}
                        </h1>
                        <div className="flex-1 min-h-0 overflow-y-auto pb-2">{children}</div>
                    </div>
                ) : (
                    <>
                        <div
                            className="shrink-0 flex flex-col min-h-0 order-2 md:order-none w-full md:w-[var(--k2-panel-width)]"
                            style={{ '--k2-panel-width': `${panelWidth}px` } as CSSProperties}
                        >
                            <h1 className="text-[22px] md:text-[26px] leading-none font-black uppercase tracking-wide mb-4 shrink-0">
                                {title}
                            </h1>
                            <div className="flex-1 min-h-0 overflow-y-auto pr-1 pb-4">{children}</div>
                        </div>
                        <div className="relative min-w-0 w-full h-[300px] shrink-0 order-1 md:order-none md:flex-1 md:h-auto md:w-auto">
                            {preview}
                        </div>
                    </>
                )}
            </div>

            {/* Counters box, bottom-right above the prompt bar */}
            {counters && (
                <div className="absolute right-3 md:right-6 bottom-[60px] z-20 pointer-events-none">
                    <K2Counters parts={counters.parts} images={counters.images} layers={counters.layers} />
                </div>
            )}

            {/* Bottom prompt bar */}
            <div
                className="shrink-0 px-3 md:px-6 py-3"
                style={{ borderTop: `1px solid ${K2_COLORS.panelBorder}`, backgroundColor: 'rgba(0, 0, 0, 0.4)' }}
            >
                <K2Prompts prompts={prompts} />
            </div>
        </div>
    );
}
