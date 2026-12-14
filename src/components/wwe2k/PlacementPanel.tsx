// PlacementPanel.tsx — per-part position/rotation/scale offsets (PS-8).
//
// 2K26's `parts_placement` screen, in Western Heart's MANIFEST offsets shape:
// a position (metres), rotation (degrees) and scale nudge per equipped part.
// The offsets live on the profile (caw2k26.placement, keyed by item id) and
// round-trip through the save profile — set them, save, reload, they're
// still there.
//
// Honest limit, stated in the UI: the CUSTOMIZE engine brick (v1.4.0) has
// no offset step yet, so the offsets don't move the 3D part today. They are
// stored now so the follow-up that reads them has real data to apply.
import { DEFAULT_PART_PLACEMENT, type PartPlacement } from '../../data/caw2k26';
import { K2_COLORS } from './k2Theme';

type Axis = 0 | 1 | 2;
type Group = 'position' | 'rotation' | 'scale';

const GROUPS: Array<{
    key: Group;
    label: string;
    unit: string;
    min: number;
    max: number;
    step: number;
    def: number;
}> = [
    { key: 'position', label: 'Position', unit: 'm', min: -0.5, max: 0.5, step: 0.005, def: 0 },
    { key: 'rotation', label: 'Rotation', unit: '°', min: -180, max: 180, step: 1, def: 0 },
    { key: 'scale', label: 'Scale', unit: '×', min: 0.5, max: 2, step: 0.01, def: 1 },
];

const AXES: Array<{ index: Axis; label: string }> = [
    { index: 0, label: 'X' },
    { index: 1, label: 'Y' },
    { index: 2, label: 'Z' },
];

function isDefault(placement: PartPlacement | undefined): boolean {
    if (!placement) return true;
    return (
        placement.position.every((v) => v === 0) &&
        placement.rotation.every((v) => v === 0) &&
        placement.scale.every((v) => v === 1)
    );
}

export function PlacementPanel({
    itemName,
    placement,
    onChange,
    onReset,
}: {
    /** Plain-words name of the part being moved (shown in the header). */
    itemName: string;
    /** Current offsets (undefined = default, no nudge stored). */
    placement: PartPlacement | undefined;
    onChange: (placement: PartPlacement) => void;
    /** Back to the default (removes the stored offsets). */
    onReset: () => void;
}) {
    const current: PartPlacement = placement ?? DEFAULT_PART_PLACEMENT;
    const modified = !isDefault(placement);

    const setValue = (group: Group, axis: Axis, value: number) => {
        const next: PartPlacement = {
            position: [...current.position] as [number, number, number],
            rotation: [...current.rotation] as [number, number, number],
            scale: [...current.scale] as [number, number, number],
        };
        next[group][axis] = value;
        onChange(next);
    };

    return (
        <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2 flex-wrap">
                <span className="text-xs font-black uppercase tracking-widest text-white">
                    Placement — {itemName}
                </span>
                {modified ? (
                    <span className="text-[10px] font-bold uppercase tracking-wider text-amber-300">
                        Offset stored
                    </span>
                ) : (
                    <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-500">
                        Default position
                    </span>
                )}
            </div>

            {GROUPS.map((group) => (
                <div key={group.key}>
                    <div className="text-[11px] font-bold uppercase tracking-wider text-neutral-300 mb-1.5">
                        {group.label}
                    </div>
                    <div className="flex flex-col gap-2">
                        {AXES.map((axis) => {
                            const value = current[group.key][axis.index];
                            return (
                                <label key={axis.label} className="flex items-center gap-2">
                                    <span className="w-4 text-[11px] font-black text-neutral-400">
                                        {axis.label}
                                    </span>
                                    <input
                                        type="range"
                                        min={group.min}
                                        max={group.max}
                                        step={group.step}
                                        value={value}
                                        onChange={(e) =>
                                            setValue(group.key, axis.index, parseFloat(e.target.value))
                                        }
                                        className="flex-1 cursor-pointer"
                                        style={{ accentColor: K2_COLORS.red }}
                                        aria-label={`${group.label} ${axis.label}`}
                                    />
                                    <span className="w-16 text-right text-[11px] font-mono text-neutral-300">
                                        {value.toFixed(group.key === 'position' ? 3 : group.key === 'scale' ? 2 : 0)}
                                        {group.unit}
                                    </span>
                                </label>
                            );
                        })}
                    </div>
                </div>
            ))}

            <div className="flex items-center gap-2 flex-wrap">
                <button
                    type="button"
                    onClick={onReset}
                    disabled={!modified}
                    className="px-2.5 py-1.5 text-[11px] font-bold uppercase tracking-wider border transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-default"
                    style={{
                        backgroundColor: K2_COLORS.panelDark,
                        borderColor: K2_COLORS.panelBorder,
                        color: K2_COLORS.text,
                    }}
                >
                    Reset to default
                </button>
                <p className="text-[11px] text-neutral-500 leading-relaxed flex-1 min-w-[200px]">
                    Offsets save with this wrestler and come back on load. They move the
                    part once the engine reads them — the swapper has no offset step yet.
                </p>
            </div>
        </div>
    );
}
