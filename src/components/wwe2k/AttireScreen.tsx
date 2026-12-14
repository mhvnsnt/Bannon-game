// AttireScreen.tsx — the ATTIRES screen from the 2K screenshot.
//
// Four cards in a row, grouped ATTIRE SLOT 1 / ATTIRE SLOT 2: Ring Attire and
// Entrance in each slot. The selected card is red with a glow; the others are
// dark. Every slot is live: Ring Attire 1 reads the wrestler's outfit from
// profile.clothing, and the other three read profile.extraAttires. An empty
// slot shows a + card — pick it to start building that look. Picking any card
// calls onSelectSlot and the parent opens the parts list for that slot.
import { useState } from 'react';
import { Plus, Shirt } from 'lucide-react';
import type { ClothingSlots, SuperstarProfile } from '../../types/character';
import {
    ATTIRE_SLOTS,
    attireLayersUsed,
    attirePartItems,
    formatCount,
    LAYER_MAX_ATTIRE,
    prettyItemName,
    type AttireSlotId,
} from '../../data/layers';
import { K2_COLORS, K2_RED } from './k2Theme';

export function AttireScreen({
    profile,
    onSelectSlot,
}: {
    profile: SuperstarProfile;
    onSelectSlot: (slotId: AttireSlotId) => void;
}) {
    const [activeId, setActiveId] = useState<AttireSlotId>('ring1');

    // The outfit for one slot, as a profile the layer helpers can read.
    // Ring Attire 1 is the profile's own outfit; slots 2-4 come from
    // profile.extraAttires (empty outfit when the slot was never built).
    const EMPTY_CLOTHING: ClothingSlots = { upperBody: [], lowerBody: [] };
    const slotProfile = (slotId: AttireSlotId): SuperstarProfile => {
        if (slotId === 'ring1') return profile;
        const data = profile.extraAttires?.[slotId];
        return {
            ...profile,
            clothing: data?.clothing ?? EMPTY_CLOTHING,
            accessories: data?.accessories ?? [],
        };
    };

    const handleCardClick = (slotId: AttireSlotId) => {
        setActiveId(slotId);
        onSelectSlot(slotId);
    };

    const renderCard = (slotId: AttireSlotId) => {
        const slot = ATTIRE_SLOTS.find((s) => s.id === slotId)!;
        const selected = activeId === slotId;
        const items = attirePartItems(slotProfile(slotId));
        const layers = attireLayersUsed(slotProfile(slotId));
        const isFilled = items.length > 0;
        const isDefault = slotId === 'ring1';

        return (
            <button
                key={slotId}
                type="button"
                onClick={() => handleCardClick(slotId)}
                className="flex-1 flex flex-col text-left cursor-pointer transition-all min-w-0"
                style={{
                    backgroundColor: selected ? '#3d0a14' : K2_COLORS.panelDark,
                    border: selected ? `1px solid ${K2_RED}` : `1px solid ${K2_COLORS.panelBorder}`,
                    boxShadow: selected ? `0 0 28px rgba(227, 24, 55, 0.5)` : 'none',
                }}
            >
                {/* Portrait area */}
                <div
                    className="relative flex-1 min-h-[240px] flex flex-col items-center justify-center gap-3 px-3 py-6"
                    style={{
                        background: selected
                            ? 'radial-gradient(ellipse at center, rgba(227,24,55,0.35) 0%, rgba(0,0,0,0.6) 75%)'
                            : 'radial-gradient(ellipse at center, rgba(255,255,255,0.08) 0%, rgba(0,0,0,0.6) 75%)',
                    }}
                >
                    {isFilled ? (
                        <>
                            <Shirt className="w-14 h-14 text-white/80" strokeWidth={1.25} />
                            <div className="text-center">
                                <div className="text-xs font-bold uppercase tracking-wider text-white">
                                    {items.length} part{items.length === 1 ? '' : 's'} · {formatCount(layers, LAYER_MAX_ATTIRE)} layers
                                </div>
                                <div className="mt-2 space-y-0.5">
                                    {items.length === 0 && (
                                        <div className="text-[11px] text-neutral-400">No clothes on yet</div>
                                    )}
                                    {items.slice(0, 4).map((item) => (
                                        <div key={item.ItemID} className="text-[11px] text-neutral-300">
                                            {prettyItemName(item.ItemID)}
                                        </div>
                                    ))}
                                    {items.length > 4 && (
                                        <div className="text-[11px] text-neutral-500">
                                            +{items.length - 4} more
                                        </div>
                                    )}
                                </div>
                            </div>
                        </>
                    ) : (
                        <>
                            <span className="flex items-center justify-center w-14 h-14 border border-dashed border-white/25">
                                <Plus className="w-7 h-7 text-white/40" />
                            </span>
                            <div className="text-[11px] font-bold uppercase tracking-widest text-neutral-400 text-center">
                                Empty slot
                            </div>
                        </>
                    )}
                </div>

                {/* Label bar */}
                <div
                    className="px-3 py-2.5 text-center shrink-0"
                    style={{
                        backgroundColor: selected ? K2_RED : 'rgba(0,0,0,0.55)',
                        borderTop: `1px solid ${selected ? 'rgba(255,255,255,0.35)' : K2_COLORS.panelBorder}`,
                    }}
                >
                    <div className="text-[13px] font-black uppercase tracking-wider text-white">
                        {slot.label}
                    </div>
                    {isDefault && (
                        <div className="text-[10px] font-bold uppercase tracking-widest text-white/70">
                            Default
                        </div>
                    )}
                </div>
            </button>
        );
    };

    const activeSlot = ATTIRE_SLOTS.find((s) => s.id === activeId)!;
    const activeItems = attirePartItems(slotProfile(activeId));
    const activeLayers = attireLayersUsed(slotProfile(activeId));

    return (
        <div className="flex flex-col gap-6 pb-4">
            <div className="flex gap-8">
                {[1, 2].map((slotNumber) => (
                    <div key={slotNumber} className="flex-1 flex flex-col gap-2 min-w-0">
                        <div className="flex gap-3">
                            {ATTIRE_SLOTS.filter((s) => s.slot === slotNumber).map((s) => renderCard(s.id))}
                        </div>
                        <div className="text-center text-[11px] font-black uppercase tracking-[0.25em] text-neutral-300">
                            Attire Slot {slotNumber}
                        </div>
                    </div>
                ))}
            </div>

            <div className="border border-white/10 bg-black/50 px-4 py-3">
                <p className="text-xs text-neutral-300 leading-relaxed">
                    <span className="font-bold text-white uppercase">
                        {activeSlot.label} (Slot {activeSlot.slot})
                    </span>{' '}
                    {activeItems.length === 0 ? (
                        <>
                            is empty — pick it to build this look from scratch (upper body,
                            lower body, headwear, footwear, and accessories).
                        </>
                    ) : (
                        <>
                            has {activeItems.length} part{activeItems.length === 1 ? '' : 's'} on{' '}
                            {formatCount(activeLayers, LAYER_MAX_ATTIRE)} layers — pick it to edit the upper
                            body, lower body, headwear, footwear, and accessories.
                        </>
                    )}
                </p>
            </div>
        </div>
    );
}
