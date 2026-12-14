// LayerStackPanel.tsx — the layer-stack UI (PS-8).
//
// WH-style per-item ops on the layers the wrestler is wearing: layer
// up/down (render order), delete, hide/show, recolor, reposition
// (placement offsets). The stack operates on the profile's equipped items
// directly — LayerOrder IS the stack order (bottom = 1, top = highest),
// Opacity 0 = hidden, ColorOverride = recolor. No separate stack store:
// the equipped items ARE the stack.
//
// Two surfaces: 'attire' (the active slot's clothes, pads, masks,
// headwear) and 'body' (face paint + makeup + scars + blemishes + body
// paint). The 2K numbers (60 attire / 40 body) are shown as REFERENCE
// ONLY — Bannon doesn't cap layers (Mars, 2026-11-21).
//
// Known limits, stated honestly: scars/blemishes/body-paint entries are
// plain strings on the profile (no LayerOrder, no opacity, no colour),
// so they support delete + reorder-within-their-own-list only. Masks are
// wrestler-level, not per-slot, so the same masks show in every slot's
// stack. Swap (replace with another part in the same slot) is one tap
// away in the row browsers — this panel doesn't duplicate it. Material
// (fabric/leather/metal) has no data model on items yet.
import { useMemo, useState } from 'react';
import type { SuperstarProfile } from '../../types/character';
import type { FEquippedItem } from '../../data/schemas';
import {
    isRealItem,
    LAYER_2K_ATTIRE,
    LAYER_2K_BODY,
    removeEquippedItem,
    rgbToHex,
    setEquippedItemColor,
    setEquippedItemOpacity,
} from '../../data/layers';
import { caw2k26SlotStatus, type PartPlacement } from '../../data/caw2k26';
import { caw2k26PartByItemId } from '../../data/caw2k26-parts-wiring';
import { K2_COLORS } from './k2Theme';
import { partCategoryLabelForItemId, partNameForItemId } from './PartBrowser';
import { PlacementPanel } from './PlacementPanel';

type ProfilePatch = Partial<SuperstarProfile>;
type ItemList =
    | 'masks'
    | 'headwear'
    | 'upperBody'
    | 'lowerBody'
    | 'footwear'
    | 'accessories'
    | 'paintLayers'
    | 'makeupLayers';
type StringList = 'paintArm' | 'paintBack' | 'paintFront' | 'paintLeg' | 'scars' | 'blemishes';

interface StackLayer {
    key: string;
    itemId: string;
    name: string;
    categoryLabel: string | null;
    kind: 'item' | 'string';
    list: ItemList | StringList;
    item?: FEquippedItem;
}


const STRING_LIST_ORDER: StringList[] = [
    'paintArm',
    'paintBack',
    'paintFront',
    'paintLeg',
    'scars',
    'blemishes',
];

const STRING_LIST_LABEL: Record<StringList, string> = {
    paintArm: 'Arm Paint',
    paintBack: 'Back Paint',
    paintFront: 'Chest Paint',
    paintLeg: 'Leg Paint',
    scars: 'Scars',
    blemishes: 'Blemishes',
};

function buildLayers(profile: SuperstarProfile, surface: 'body' | 'attire'): StackLayer[] {
    if (surface === 'attire') {
        const lists: Array<[ItemList, FEquippedItem[] | undefined]> = [
            ['masks', profile.masks],
            ['headwear', profile.clothing.headwear],
            ['upperBody', profile.clothing.upperBody],
            ['lowerBody', profile.clothing.lowerBody],
            ['footwear', profile.clothing.footwear],
            ['accessories', profile.accessories],
        ];
        const layers = lists.flatMap(([list, items]) =>
            (items ?? []).filter(isRealItem).map((item) => ({
                key: `${list}:${item.ItemID}`,
                itemId: item.ItemID,
                name: partNameForItemId(item.ItemID),
                categoryLabel: partCategoryLabelForItemId(item.ItemID),
                kind: 'item' as const,
                list,
                item,
            })),
        );
        // Top first: highest LayerOrder on top. Ties keep list order
        // (Array.sort is stable).
        return layers.sort((a, b) => b.item!.LayerOrder - a.item!.LayerOrder);
    }

    const itemLayers = [...(profile.face.paintLayers ?? []), ...(profile.face.makeupLayers ?? [])]
        .filter(isRealItem)
        .map((item) => ({
            key: `face:${item.ItemID}`,
            itemId: item.ItemID,
            name: partNameForItemId(item.ItemID),
            categoryLabel: partCategoryLabelForItemId(item.ItemID),
            kind: 'item' as const,
            list: ((profile.face.paintLayers ?? []).some((p) => p.ItemID === item.ItemID)
                ? 'paintLayers'
                : 'makeupLayers') as ItemList,
            item,
        }))
        .sort((a, b) => b.item!.LayerOrder - a.item!.LayerOrder);

    const bodyArt = profile.caw2k26?.bodyArt;
    const stringSources: Record<StringList, string[] | undefined> = {
        paintArm: bodyArt?.paintArm,
        paintBack: bodyArt?.paintBack,
        paintFront: bodyArt?.paintFront,
        paintLeg: bodyArt?.paintLeg,
        scars: profile.face.scars,
        blemishes: profile.face.blemishes,
    };
    const stringLayers = STRING_LIST_ORDER.flatMap((list) =>
        (stringSources[list] ?? []).map((itemId, index) => ({
            key: `str:${list}:${index}:${itemId}`,
            itemId,
            name: partNameForItemId(itemId),
            categoryLabel: partCategoryLabelForItemId(itemId) ?? STRING_LIST_LABEL[list],
            kind: 'string' as const,
            list,
        })),
    );
    return [...itemLayers, ...stringLayers];
}

export function LayerStackPanel({
    profile,
    surface,
    onChange,
}: {
    /** The profile to read — the ACTIVE slot's view for attire, the whole
     *  profile for body. */
    profile: SuperstarProfile;
    surface: 'body' | 'attire';
    /** Patch the profile (attire: the slot-routed handler; body: setProfile). */
    onChange: (patch: ProfilePatch) => void;
}) {
    const [selectedKey, setSelectedKey] = useState<string | null>(null);

    const layers = useMemo(() => buildLayers(profile, surface), [profile, surface]);
    const reference = surface === 'body' ? LAYER_2K_BODY : LAYER_2K_ATTIRE;
    const selected = layers.find((l) => l.key === selectedKey) ?? null;

    // --- list access: read/write one equipped-item list by name ---
    const getItemList = (list: ItemList): FEquippedItem[] => {
        switch (list) {
            case 'masks':
                return profile.masks ?? [];
            case 'headwear':
                return profile.clothing.headwear ?? [];
            case 'upperBody':
                return profile.clothing.upperBody;
            case 'lowerBody':
                return profile.clothing.lowerBody;
            case 'footwear':
                return profile.clothing.footwear ?? [];
            case 'accessories':
                return profile.accessories ?? [];
            case 'paintLayers':
                return profile.face.paintLayers ?? [];
            case 'makeupLayers':
                return profile.face.makeupLayers ?? [];
        }
    };

    const patchItemLists = (updates: Partial<Record<ItemList, FEquippedItem[]>>) => {
        const patch: ProfilePatch = {};
        const clothing = { ...profile.clothing };
        let clothingTouched = false;
        if (updates.headwear !== undefined) {
            clothing.headwear = updates.headwear;
            clothingTouched = true;
        }
        if (updates.upperBody !== undefined) {
            clothing.upperBody = updates.upperBody;
            clothingTouched = true;
        }
        if (updates.lowerBody !== undefined) {
            clothing.lowerBody = updates.lowerBody;
            clothingTouched = true;
        }
        if (updates.footwear !== undefined) {
            clothing.footwear = updates.footwear;
            clothingTouched = true;
        }
        if (clothingTouched) patch.clothing = clothing;
        if (updates.masks !== undefined) patch.masks = updates.masks;
        if (updates.accessories !== undefined) patch.accessories = updates.accessories;
        if (updates.paintLayers !== undefined || updates.makeupLayers !== undefined) {
            patch.face = {
                ...profile.face,
                paintLayers: updates.paintLayers ?? profile.face.paintLayers,
                makeupLayers: updates.makeupLayers ?? profile.face.makeupLayers,
            };
        }
        onChange(patch);
    };

    const getStringList = (list: StringList): string[] => {
        switch (list) {
            case 'scars':
                return profile.face.scars ?? [];
            case 'blemishes':
                return profile.face.blemishes ?? [];
            case 'paintArm':
                return profile.caw2k26?.bodyArt?.paintArm ?? [];
            case 'paintBack':
                return profile.caw2k26?.bodyArt?.paintBack ?? [];
            case 'paintFront':
                return profile.caw2k26?.bodyArt?.paintFront ?? [];
            case 'paintLeg':
                return profile.caw2k26?.bodyArt?.paintLeg ?? [];
        }
    };

    const patchStringList = (list: StringList, next: string[]) => {
        if (list === 'scars' || list === 'blemishes') {
            onChange({ face: { ...profile.face, [list]: next } });
            return;
        }
        onChange({
            caw2k26: {
                ...profile.caw2k26,
                bodyArt: { ...profile.caw2k26?.bodyArt, [list]: next },
            },
        });
    };

    // --- ops ---
    const moveLayer = (layer: StackLayer, direction: 'up' | 'down') => {
        if (layer.kind === 'string') {
            // String layers move within their own list only.
            const siblings = layers.filter((l) => l.kind === 'string' && l.list === layer.list);
            const at = siblings.findIndex((l) => l.key === layer.key);
            const swapWith = direction === 'up' ? at - 1 : at + 1;
            if (swapWith < 0 || swapWith >= siblings.length) return;
            const list = getStringList(layer.list as StringList);
            const next = [...list];
            const a = next.indexOf(siblings[at].itemId);
            const b = next.indexOf(siblings[swapWith].itemId);
            [next[a], next[b]] = [next[b], next[a]];
            patchStringList(layer.list as StringList, next);
            return;
        }
        // Item layers: move in the global display order (top first), then
        // reassign LayerOrder 1..n across the whole stack so the order is
        // real, not a tie between a dozen LayerOrder-1 defaults.
        const itemLayers = layers.filter((l) => l.kind === 'item');
        const at = itemLayers.findIndex((l) => l.key === layer.key);
        const swapWith = direction === 'up' ? at - 1 : at + 1;
        if (swapWith < 0 || swapWith >= itemLayers.length) return;
        const next = [...itemLayers];
        [next[at], next[swapWith]] = [next[swapWith], next[at]];
        const updates: Partial<Record<ItemList, FEquippedItem[]>> = {};
        const total = next.length;
        next.forEach((entry, displayIndex) => {
            const list = entry.list as ItemList;
            const updated = { ...entry.item!, LayerOrder: total - displayIndex };
            (updates[list] ??= []).push(updated);
        });
        // Lists the move didn't touch keep their items — but every item in
        // a touched list must be written back, including ones the display
        // order didn't include (none: the display lists all real items).
        patchItemLists(updates);
    };

    const removeLayer = (layer: StackLayer) => {
        if (layer.kind === 'string') {
            const list = getStringList(layer.list as StringList);
            patchStringList(
                layer.list as StringList,
                list.filter((id) => id !== layer.itemId),
            );
        } else {
            const list = layer.list as ItemList;
            patchItemLists({ [list]: removeEquippedItem(getItemList(list), layer.itemId) });
        }
        if (selectedKey === layer.key) setSelectedKey(null);
    };

    const toggleVisible = (layer: StackLayer) => {
        if (layer.kind !== 'item' || !layer.item) return;
        const list = layer.list as ItemList;
        const hidden = (layer.item.Opacity ?? 1) === 0;
        patchItemLists({
            [list]: setEquippedItemOpacity(getItemList(list), layer.itemId, hidden ? 1 : 0),
        });
    };

    const recolorLayer = (layer: StackLayer, hex: string) => {
        if (layer.kind !== 'item') return;
        const list = layer.list as ItemList;
        patchItemLists({ [list]: setEquippedItemColor(getItemList(list), layer.itemId, hex) });
    };

    const placementFor = (itemId: string): PartPlacement | undefined =>
        profile.caw2k26?.placement?.[itemId];

    const setPlacement = (itemId: string, placement: PartPlacement) => {
        onChange({
            caw2k26: {
                ...profile.caw2k26,
                placement: { ...profile.caw2k26?.placement, [itemId]: placement },
            },
        });
    };

    const resetPlacement = (itemId: string) => {
        const next = { ...profile.caw2k26?.placement };
        delete next[itemId];
        onChange({ caw2k26: { ...profile.caw2k26, placement: next } });
    };

    const selectedIsMesh =
        selected?.kind === 'item' &&
        (() => {
            const part = caw2k26PartByItemId(selected.itemId);
            if (!part) return false;
            return caw2k26SlotStatus(part.category)?.kind === 'mesh';
        })();

    const actionButton: React.CSSProperties = {
        backgroundColor: K2_COLORS.panelDark,
        border: `1px solid ${K2_COLORS.panelBorder}`,
        color: K2_COLORS.text,
    };

    return (
        <div className="flex flex-col gap-4">
            <div
                className="p-4"
                style={{ backgroundColor: K2_COLORS.panel, border: `1px solid ${K2_COLORS.panelBorder}` }}
            >
                <div className="flex items-center justify-between gap-2 flex-wrap mb-1">
                    <span className="text-xs font-black uppercase tracking-widest text-white">
                        {surface === 'body' ? 'Body Layers' : 'Attire Layers'}
                    </span>
                    <span className="text-xs font-mono font-bold text-white">
                        {layers.length} layer{layers.length === 1 ? '' : 's'} · 2K: {reference}
                    </span>
                </div>
                <p className="text-[11px] text-neutral-400 leading-relaxed mb-3">
                    Top of the list renders on top. 2K allows {reference} layers here —
                    Bannon doesn&apos;t cap layers, so the number is for reference only.
                </p>

                {layers.length === 0 ? (
                    <p className="text-[11px] text-neutral-500 leading-relaxed">
                        Nothing on yet — pick parts from the rows to build this stack.
                    </p>
                ) : (
                    <div className="flex flex-col gap-1">
                        {layers.map((layer) => {
                            const isSelected = layer.key === selectedKey;
                            const hidden =
                                layer.kind === 'item' && (layer.item?.Opacity ?? 1) === 0;
                            return (
                                <div
                                    key={layer.key}
                                    onClick={() => setSelectedKey(isSelected ? null : layer.key)}
                                    className="flex items-center gap-2 px-3 py-2 border cursor-pointer transition-colors"
                                    style={{
                                        backgroundColor: isSelected ? '#2a0a12' : K2_COLORS.row,
                                        borderColor: isSelected ? K2_COLORS.red : K2_COLORS.panelBorder,
                                        opacity: hidden ? 0.55 : 1,
                                    }}
                                >
                                    <span className="flex flex-col min-w-0 flex-1">
                                        <span className="text-[12px] font-bold uppercase tracking-wide text-white truncate">
                                            {layer.name}
                                            {hidden ? ' · Hidden' : ''}
                                        </span>
                                        <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 truncate">
                                            {layer.categoryLabel ?? 'Legacy'}
                                            {layer.kind === 'string' ? ' · texture' : ''}
                                        </span>
                                    </span>

                                    {/* Hide / show (items only — string layers are on or off). */}
                                    {layer.kind === 'item' && (
                                        <button
                                            type="button"
                                            title={hidden ? 'Show' : 'Hide'}
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                toggleVisible(layer);
                                            }}
                                            className="px-2 py-1 text-[11px] font-bold border cursor-pointer"
                                            style={actionButton}
                                        >
                                            {hidden ? 'Show' : 'Hide'}
                                        </button>
                                    )}

                                    {/* Recolor (items only). */}
                                    {layer.kind === 'item' && layer.item && (
                                        <input
                                            type="color"
                                            title="Recolor"
                                            value={rgbToHex(layer.item.ColorOverride)}
                                            onClick={(e) => e.stopPropagation()}
                                            onChange={(e) => recolorLayer(layer, e.target.value)}
                                            className="w-7 h-7 shrink-0 cursor-pointer bg-transparent border-0 p-0"
                                        />
                                    )}

                                    {/* Layer up / down. */}
                                    <button
                                        type="button"
                                        title="Move up (renders on top)"
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            moveLayer(layer, 'up');
                                        }}
                                        className="px-2 py-1 text-[11px] font-bold border cursor-pointer"
                                        style={actionButton}
                                    >
                                        ↑
                                    </button>
                                    <button
                                        type="button"
                                        title="Move down (renders underneath)"
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            moveLayer(layer, 'down');
                                        }}
                                        className="px-2 py-1 text-[11px] font-bold border cursor-pointer"
                                        style={actionButton}
                                    >
                                        ↓
                                    </button>

                                    {/* Delete. */}
                                    <button
                                        type="button"
                                        title="Delete"
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            removeLayer(layer);
                                        }}
                                        className="px-2 py-1 text-[11px] font-bold border cursor-pointer"
                                        style={{
                                            backgroundColor: '#2a0a12',
                                            border: `1px solid ${K2_COLORS.red}`,
                                            color: '#fff',
                                        }}
                                    >
                                        ✕
                                    </button>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>

            {/* Placement for the selected layer (mesh parts only). */}
            {selected && (
                <div
                    className="p-4"
                    style={{ backgroundColor: K2_COLORS.panel, border: `1px solid ${K2_COLORS.panelBorder}` }}
                >
                    {selectedIsMesh ? (
                        <PlacementPanel
                            itemName={selected.name}
                            placement={placementFor(selected.itemId)}
                            onChange={(p) => setPlacement(selected.itemId, p)}
                            onReset={() => resetPlacement(selected.itemId)}
                        />
                    ) : (
                        <p className="text-[11px] text-neutral-400 leading-relaxed">
                            {selected.kind === 'string'
                                ? 'Texture layers sit on the body texture — there is no 3D offset to move.'
                                : 'This part has no 3D placement — only proven mesh parts can be repositioned.'}
                        </p>
                    )}
                </div>
            )}
        </div>
    );
}
