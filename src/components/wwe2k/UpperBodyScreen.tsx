// UpperBodyScreen.tsx — the UPPER BODY screen from the 2K26 screenshot.
//
// Rows TOPS / TOPS 2 / JACKETS / OUTFITS / ELBOW PAD (LEFT) / ELBOW PAD
// (RIGHT), each with its "N PART(S)" count and a wrench (something equipped)
// or + (empty) box. Pick a row and its picker appears underneath: tops,
// vests, and jackets are separate layers, so a shirt and a jacket can be
// worn together — the 2K layering way. ACCEPT saves.
//
// PS-8 wires the pickers to the real 2K26 catalog: TOPS (1,074), BRASSIERE
// (279) on the Tops 2 row, JACKETS (1,291), OUTFITS (432) + COMBINATION
// (173), ELBOW_PADS (325). The old one-item placeholders stay as Legacy
// options so old profiles keep working.
import { useState } from 'react';
import { Check } from 'lucide-react';
import type { SuperstarProfile } from '../../types/character';
import {
    categoryItem,
    setCategoryItem,
    upperBodyRowCount,
    type UpperBodyRow,
} from '../../data/layers';
import type { Caw2k26Part } from '../../data/caw2k26';
import { K2CategoryList, type K2CategoryItem } from './K2CategoryList';
import { K2_COLORS } from './k2Theme';
import { PartBrowser } from './PartBrowser';

type ProfilePatch = Partial<SuperstarProfile>;

interface UpperRow {
    id: UpperBodyRow;
    label: string;
    hint: string;
    /** Catalog categories for this row's picker. */
    categories: string[];
    /** Where the pick lands. */
    target: 'upperBody' | 'accessories';
    /** Legacy ids for this slot (shown as Legacy options). */
    legacyOptions?: { id: string; label: string }[];
    /** Legacy id prefixes, replaced when a catalog part is picked. */
    legacyPrefixes: string[];
}

const UPPER_ROWS: UpperRow[] = [
    {
        id: 'tops',
        label: 'Tops',
        hint: 'The main shirt or singlet. Worn under a jacket.',
        categories: ['TOPS'],
        target: 'upperBody',
        legacyOptions: [{ id: 'upper_shirt', label: 'Shirt (legacy)' }],
        legacyPrefixes: ['upper_shirt'],
    },
    {
        id: 'tops2',
        label: 'Tops 2',
        hint: 'A second layer over the top — a brassiere or vest.',
        categories: ['BRASSIERE'],
        target: 'upperBody',
        legacyOptions: [{ id: 'upper_vest', label: 'Vest (legacy)' }],
        legacyPrefixes: ['upper_vest'],
    },
    {
        id: 'jackets',
        label: 'Jackets',
        hint: 'The outer layer, worn over everything else.',
        categories: ['JACKETS'],
        target: 'upperBody',
        legacyOptions: [{ id: 'upper_jacket', label: 'Jacket (legacy)' }],
        legacyPrefixes: ['upper_jacket'],
    },
    {
        id: 'outfits',
        label: 'Outfits',
        hint: 'Full one-piece outfits, plus combinations (matched top + bottom sets).',
        categories: ['OUTFITS', 'COMBINATION'],
        target: 'upperBody',
        legacyPrefixes: [],
    },
    {
        id: 'elbowLeft',
        label: 'Elbow Pad (Left)',
        hint: 'Elbow pads come as a pair — switching one switches both.',
        categories: ['ELBOW_PADS'],
        target: 'accessories',
        legacyOptions: [{ id: 'acc_elbowpads', label: 'Elbow Pads (legacy)' }],
        legacyPrefixes: ['acc_elbowpads'],
    },
    {
        id: 'elbowRight',
        label: 'Elbow Pad (Right)',
        hint: 'Elbow pads come as a pair — switching one switches both.',
        categories: ['ELBOW_PADS'],
        target: 'accessories',
        legacyOptions: [{ id: 'acc_elbowpads', label: 'Elbow Pads (legacy)' }],
        legacyPrefixes: ['acc_elbowpads'],
    },
];

export function UpperBodyScreen({
    profile,
    onChange,
    onAccept,
}: {
    profile: SuperstarProfile;
    onChange: (patch: ProfilePatch) => void;
    onAccept?: () => void;
}) {
    const [activeId, setActiveId] = useState<UpperBodyRow>('tops');
    const [pickerCategoryByRow, setPickerCategoryByRow] = useState<Record<string, string>>({});

    const items: K2CategoryItem[] = UPPER_ROWS.map((row) => {
        const count = upperBodyRowCount(profile, row.id);
        return {
            id: row.id,
            label: row.label,
            sublabel: `${count} PART(S)`,
            icon: count > 0 ? 'wrench' : 'plus',
        };
    });

    const activeRow = UPPER_ROWS.find((r) => r.id === activeId) ?? UPPER_ROWS[0];
    const activeCategory = pickerCategoryByRow[activeRow.id] ?? activeRow.categories[0];

    const targetList =
        activeRow.target === 'upperBody'
            ? profile.clothing.upperBody
            : (profile.accessories ?? []);

    const selectedId =
        categoryItem(targetList, activeCategory)?.ItemID ??
        targetList.find((i) => activeRow.legacyPrefixes.some((p) => i.ItemID.startsWith(p)))
            ?.ItemID ??
        null;

    const applyPick = (category: string, itemId: string | null) => {
        const next = setCategoryItem(targetList, category, itemId, activeRow.legacyPrefixes);
        if (activeRow.target === 'upperBody') {
            onChange({ clothing: { ...profile.clothing, upperBody: next } });
        } else {
            onChange({ accessories: next });
        }
    };

    return (
        <div className="flex flex-col gap-4">
            <K2CategoryList items={items} activeId={activeId} onSelect={(id) => setActiveId(id as UpperBodyRow)} />

            {/* Detail panel for the selected row */}
            <div
                className="p-4"
                style={{ backgroundColor: K2_COLORS.panel, border: `1px solid ${K2_COLORS.panelBorder}` }}
            >
                <div className="text-xs font-black uppercase tracking-widest text-white mb-1">
                    {activeRow.label}
                </div>
                <p className="text-[11px] text-neutral-400 leading-relaxed mb-3">{activeRow.hint}</p>

                <PartBrowser
                    categories={activeRow.categories}
                    activeCategory={activeCategory}
                    onCategoryChange={(next) =>
                        setPickerCategoryByRow((prev) => ({ ...prev, [activeRow.id]: next }))
                    }
                    selectedId={selectedId}
                    onPick={(part: Caw2k26Part | null) => applyPick(activeCategory, part?.itemId ?? null)}
                    showNone
                    legacyOptions={activeRow.legacyOptions}
                    onPickLegacy={(id) => applyPick(activeCategory, id)}
                />
            </div>

            {onAccept && (
                <button
                    type="button"
                    onClick={onAccept}
                    className="flex items-center gap-3 px-4 py-2.5 text-left cursor-pointer hover:brightness-125 transition-all"
                    style={{ backgroundColor: K2_COLORS.panelDark, border: `1px solid ${K2_COLORS.panelBorder}` }}
                >
                    <span className="flex items-center justify-center w-5 h-5 rounded-full border-2 border-white/70">
                        <Check className="w-3 h-3 text-white" strokeWidth={3} />
                    </span>
                    <span className="text-[13px] font-black uppercase tracking-wider text-white">
                        Accept
                    </span>
                </button>
            )}
        </div>
    );
}
