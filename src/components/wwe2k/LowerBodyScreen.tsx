// LowerBodyScreen.tsx — the LOWER BODY screen from the 2K screenshot.
//
// Rows BOTTOMS / TIGHTS / UNDERWEAR / KNEE PAD (LEFT/RIGHT) / SOCKS, ETC.
// / KICKPADS / BOOTS & SHOES, each with its "N PART(S)" count and a wrench
// or + box. Pick a row and its picker appears underneath. ACCEPT saves.
//
// PS-8 wires the pickers to the real 2K26 catalog: BOTTOMS (946), TIGHTS
// (612), UNDERWEAR (437) + UNDERWEAR_DESIGN (14), KNEE_PADS (752), SOCKS
// (109), KICKPADS (47), SHOES (1,713). The old hardcoded outfits stay as
// Legacy options. KICKPADS is unmapped (no mesh target known) — the
// browser shows that honestly instead of hiding the row.
import { useState } from 'react';
import { Check } from 'lucide-react';
import type { SuperstarProfile } from '../../types/character';
import {
    categoryItem,
    lowerBodyRowCount,
    setCategoryItem,
    type LowerBodyRow,
} from '../../data/layers';
import type { Caw2k26Part } from '../../data/caw2k26';
import { caw2k26DisplayName } from '../../data/caw2k26-parts-wiring';
import { K2CategoryList, type K2CategoryItem } from './K2CategoryList';
import { K2_COLORS } from './k2Theme';
import { PartBrowser } from './PartBrowser';

type ProfilePatch = Partial<SuperstarProfile>;

interface LowerRow {
    id: LowerBodyRow;
    label: string;
    hint: string;
    /** Catalog categories for this row's picker. */
    categories: string[];
    /** Where the pick lands. */
    target: 'lowerBody' | 'footwear' | 'accessories';
    /** Legacy ids for this slot (shown as Legacy options). */
    legacyOptions?: { id: string; label: string }[];
    /** Legacy id prefixes, replaced when a catalog part is picked. */
    legacyPrefixes: string[];
}

const LOWER_ROWS: LowerRow[] = [
    {
        id: 'bottoms',
        label: 'Bottoms',
        hint: 'Pants, trunks, shorts — everything below the waist.',
        categories: ['BOTTOMS'],
        target: 'lowerBody',
        legacyOptions: [
            { id: 'trunks_default', label: 'Trunks (legacy)' },
            { id: 'lower_pants', label: 'Pants (legacy)' },
            { id: 'lower_shorts', label: 'Shorts (legacy)' },
        ],
        legacyPrefixes: ['trunks_default', 'lower_pants', 'lower_shorts'],
    },
    {
        id: 'tights',
        label: 'Tights',
        hint: 'Full-length tights, worn under or instead of bottoms.',
        categories: ['TIGHTS'],
        target: 'lowerBody',
        legacyOptions: [{ id: 'lower_tights', label: 'Tights (legacy)' }],
        legacyPrefixes: ['lower_tights'],
    },
    {
        id: 'underwear',
        label: 'Underwear',
        hint: 'Underwear, plus the designs printed on it.',
        categories: ['UNDERWEAR', 'UNDERWEAR_DESIGN'],
        target: 'lowerBody',
        legacyPrefixes: [],
    },
    {
        id: 'kneeLeft',
        label: 'Knee Pad (Left)',
        hint: 'Knee pads come as a pair — switching one switches both.',
        categories: ['KNEE_PADS'],
        target: 'accessories',
        legacyOptions: [{ id: 'acc_kneepads', label: 'Knee Pads (legacy)' }],
        legacyPrefixes: ['acc_kneepads'],
    },
    {
        id: 'kneeRight',
        label: 'Knee Pad (Right)',
        hint: 'Knee pads come as a pair — switching one switches both.',
        categories: ['KNEE_PADS'],
        target: 'accessories',
        legacyOptions: [{ id: 'acc_kneepads', label: 'Knee Pads (legacy)' }],
        legacyPrefixes: ['acc_kneepads'],
    },
    {
        id: 'socks',
        label: 'Socks, Etc.',
        hint: 'Socks, worn under the boots.',
        categories: ['SOCKS'],
        target: 'footwear',
        legacyPrefixes: [],
    },
    {
        id: 'kickpads',
        label: 'Kickpads',
        hint: 'Padded boots for strikers. No mesh target is known for these yet — the parts are browsable, the swap is not proven.',
        categories: ['KICKPADS'],
        target: 'footwear',
        legacyOptions: [{ id: 'footwear_kickpads', label: 'Kickpads (legacy)' }],
        legacyPrefixes: ['footwear_kickpads'],
    },
    {
        id: 'boots',
        label: 'Boots & Shoes',
        hint: 'What goes on the feet.',
        categories: ['SHOES'],
        target: 'footwear',
        legacyOptions: [
            { id: 'footwear_boots_standard', label: 'Boots (legacy)' },
            { id: 'footwear_sneakers', label: 'Sneakers (legacy)' },
            { id: 'footwear_barefoot', label: 'Barefoot (legacy)' },
        ],
        legacyPrefixes: ['footwear_boots_standard', 'footwear_sneakers', 'footwear_barefoot'],
    },
];

export function LowerBodyScreen({
    profile,
    onChange,
    onAccept,
}: {
    profile: SuperstarProfile;
    onChange: (patch: ProfilePatch) => void;
    onAccept?: () => void;
}) {
    const [activeId, setActiveId] = useState<LowerBodyRow>('bottoms');
    const [pickerCategoryByRow, setPickerCategoryByRow] = useState<Record<string, string>>({});
    const [status, setStatus] = useState<string>('');

    const items: K2CategoryItem[] = LOWER_ROWS.map((row) => {
        const count = lowerBodyRowCount(profile, row.id);
        return {
            id: row.id,
            label: row.label,
            sublabel: `${count} PART(S)`,
            icon: count > 0 ? 'wrench' : 'plus',
        };
    });

    const activeRow = LOWER_ROWS.find((r) => r.id === activeId) ?? LOWER_ROWS[0];
    const activeCategory = pickerCategoryByRow[activeRow.id] ?? activeRow.categories[0];

    const targetList =
        activeRow.target === 'lowerBody'
            ? profile.clothing.lowerBody
            : activeRow.target === 'footwear'
              ? (profile.clothing.footwear ?? [])
              : (profile.accessories ?? []);

    const selectedId =
        categoryItem(targetList, activeCategory)?.ItemID ??
        targetList.find((i) => activeRow.legacyPrefixes.some((p) => i.ItemID.startsWith(p)))
            ?.ItemID ??
        null;

    const applyPick = (category: string, itemId: string | null, label: string | null) => {
        const next = setCategoryItem(targetList, category, itemId, activeRow.legacyPrefixes);
        if (activeRow.target === 'lowerBody') {
            onChange({ clothing: { ...profile.clothing, lowerBody: next } });
        } else if (activeRow.target === 'footwear') {
            onChange({ clothing: { ...profile.clothing, footwear: next } });
        } else {
            onChange({ accessories: next });
        }
        setStatus(itemId ? `${label ?? itemId} on.` : `${activeRow.label} cleared.`);
    };

    return (
        <div className="flex flex-col gap-4">
            <K2CategoryList
                items={items}
                activeId={activeId}
                onSelect={(id) => {
                    setActiveId(id as LowerBodyRow);
                    setStatus('');
                }}
            />

            {/* Detail panel for the selected row */}
            <div
                className="p-4"
                style={{ backgroundColor: K2_COLORS.panel, border: `1px solid ${K2_COLORS.panelBorder}` }}
            >
                <div className="text-xs font-black uppercase tracking-widest text-white mb-1">
                    {activeRow.label}
                </div>
                <p className="text-[11px] text-neutral-400 leading-relaxed mb-3">{activeRow.hint}</p>

                {status && <p className="text-[11px] font-bold text-green-400 mb-3">{status}</p>}

                <PartBrowser
                    categories={activeRow.categories}
                    activeCategory={activeCategory}
                    onCategoryChange={(next) =>
                        setPickerCategoryByRow((prev) => ({ ...prev, [activeRow.id]: next }))
                    }
                    selectedId={selectedId}
                    onPick={(part: Caw2k26Part | null) =>
                        applyPick(activeCategory, part?.itemId ?? null, part ? caw2k26DisplayName(part) : null)
                    }
                    showNone
                    legacyOptions={activeRow.legacyOptions}
                    onPickLegacy={(id) =>
                        applyPick(
                            activeCategory,
                            id,
                            id ? (activeRow.legacyOptions?.find((o) => o.id === id)?.label ?? id) : null,
                        )
                    }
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
