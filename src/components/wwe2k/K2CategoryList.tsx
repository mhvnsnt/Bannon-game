// K2CategoryList.tsx — the left-hand list from the 2K screenshots.
//
// Two shapes, picked automatically from the item data:
//  - Slim rows (FACE / BODY / ATTIRE on the CAW main menu): label only.
//  - Tall rows (BODY PARTS / UPPER BODY): label + "N PART(S)" sublabel, with a
//    thumbnail and a wrench (edit) or + (add) box on the right.
// The selected row is the red gradient with a glow, exactly like 2K.
import { Plus, Wrench } from 'lucide-react';
import { K2_COLORS, K2_ROW_TEXTURE, K2_SELECTED_ROW } from './k2Theme';

export interface K2CategoryItem {
    id: string;
    label: string;
    /** Second line under the label, e.g. "1 PART(S)". */
    sublabel?: string;
    /** Optional thumbnail image shown on the right of the row. */
    thumbnail?: string;
    /** Right-side icon box: 'wrench' = something is equipped (edit it),
        'plus' = empty slot (add something), 'none' = no icon box. */
    icon?: 'wrench' | 'plus' | 'none';
}

export function K2CategoryList({
    items,
    activeId,
    onSelect,
    dense,
}: {
    items: K2CategoryItem[];
    activeId: string;
    onSelect: (id: string) => void;
    /** Tighter rows (32px instead of 40px) for long lists — the moveset's 14
     *  categories all fit on screen at once, the way 2K shows them. */
    dense?: boolean;
}) {
    const slimHeight = dense ? 32 : 40;
    return (
        <div className="flex flex-col gap-1">
            {items.map((item) => {
                const selected = item.id === activeId;
                const icon = item.icon ?? 'none';
                const tall = Boolean(item.thumbnail) || icon !== 'none';

                return (
                    <button
                        key={item.id}
                        type="button"
                        onClick={() => onSelect(item.id)}
                        className="w-full text-left transition-all cursor-pointer"
                        style={
                            selected
                                ? { ...K2_SELECTED_ROW, minHeight: tall ? 88 : slimHeight }
                                : {
                                      backgroundColor: K2_COLORS.row,
                                      backgroundImage: K2_ROW_TEXTURE,
                                      border: `1px solid ${K2_COLORS.panelBorder}`,
                                      minHeight: tall ? 88 : slimHeight,
                                  }
                        }
                        onMouseEnter={(e) => {
                            if (!selected) e.currentTarget.style.backgroundColor = K2_COLORS.rowHover;
                        }}
                        onMouseLeave={(e) => {
                            if (!selected) e.currentTarget.style.backgroundColor = K2_COLORS.row;
                        }}
                    >
                        <span className={`flex items-center justify-between gap-3 px-4 h-full ${dense ? 'py-1.5' : 'py-2.5'}`}>
                            <span className="flex flex-col justify-center min-w-0">
                                <span className="text-[13px] font-black uppercase tracking-wide text-white leading-tight truncate">
                                    {item.label}
                                </span>
                                {item.sublabel && (
                                    <span
                                        className="text-[11px] font-bold uppercase tracking-wider mt-0.5"
                                        style={{ color: selected ? 'rgba(255,255,255,0.85)' : K2_COLORS.muted }}
                                    >
                                        {item.sublabel}
                                    </span>
                                )}
                            </span>

                            {tall && (
                                <span className="flex items-center gap-2 shrink-0">
                                    {item.thumbnail && (
                                        <span className="block w-14 h-[72px] bg-black/60 border border-white/20 overflow-hidden">
                                            <img
                                                src={item.thumbnail}
                                                alt=""
                                                className="w-full h-full object-cover"
                                            />
                                        </span>
                                    )}
                                    {icon !== 'none' && (
                                        <span
                                            className="flex items-center justify-center w-12 h-12 border border-white/15"
                                            style={{ backgroundColor: '#000' }}
                                        >
                                            {icon === 'wrench' ? (
                                                <Wrench className="w-5 h-5 text-white" />
                                            ) : (
                                                <Plus className="w-6 h-6 text-white" />
                                            )}
                                        </span>
                                    )}
                                </span>
                            )}
                        </span>
                    </button>
                );
            })}
        </div>
    );
}
