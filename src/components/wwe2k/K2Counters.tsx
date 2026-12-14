// K2Counters.tsx — the black counters box from the bottom-right of the 2K
// screenshots: "PART(S): 85 / 128", "IMAGES: 0 / 96", "LAYERS: 19 / 60".
// A number over its limit shows in red. NO CAPS (Mars, 2026-11-21): layers
// are uncapped and images go to 2,000 — an uncapped counter shows just the
// used number, never red, never "/ Infinity".
import { K2_COLORS } from './k2Theme';
import { formatCount } from '../../data/layers';

export function K2Counters({
    parts,
    images,
    layers,
}: {
    /** [used, max] — total equipped pieces, max 128. */
    parts?: [number, number];
    /** [used, max] — uploaded images/logos, max 2,000 (2K26's registry size). */
    images?: [number, number];
    /** [used, max] — stacked decal layers, uncapped (max Infinity). */
    layers?: [number, number];
}) {
    const rows: { label: string; value: [number, number] }[] = [];
    if (parts) rows.push({ label: 'PART(S)', value: parts });
    if (images) rows.push({ label: 'IMAGES', value: images });
    if (layers) rows.push({ label: 'LAYERS', value: layers });

    if (rows.length === 0) return null;

    return (
        <div
            className="px-4 py-2.5 min-w-[170px]"
            style={{ backgroundColor: 'rgba(0, 0, 0, 0.85)', border: `1px solid ${K2_COLORS.panelBorder}` }}
        >
            {rows.map((row) => {
                const [used, max] = row.value;
                const over = Number.isFinite(max) && used > max;
                return (
                    <div key={row.label} className="flex items-center justify-between gap-6 py-0.5">
                        <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-neutral-400">
                            {row.label}:
                        </span>
                        <span
                            className="text-xs font-mono font-bold"
                            style={{ color: over ? K2_COLORS.red : '#fff' }}
                        >
                            {formatCount(used, max)}
                        </span>
                    </div>
                );
            })}
        </div>
    );
}
