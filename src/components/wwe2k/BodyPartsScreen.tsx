// BodyPartsScreen.tsx — the BODY PARTS screen from the 2K26 screenshot.
//
// Left rows NECK / UPPER ARMS / LOWER ARMS / CHEST / STOMACH, each with its
// "N PART(S)" count, then Bannon's extras: SHOULDERS / HIPS / LEGS /
// LEG LENGTH / HEAD SIZE (the body sliders 2K doesn't show on this screen)
// and MENU POSE (Bannon's menu-screen posing). Pick a row and its slider (or
// the pose picker) appears underneath; ACCEPT saves.
//
// PS-8 adds 2K26's split morph regions (BACK / BUTTOCKS / ARMS / UPPER LEGS
// / LOWER LEGS — 2K26 morphs them separately), the body categories from the
// real catalog (SKIN COLOUR / SKIN TEXTURE / BODY HAIR / BODY PAINT /
// VEINS), and the BODY LAYERS stack.
import { useState } from 'react';
import { Check } from 'lucide-react';
import type { SuperstarProfile } from '../../types/character';
import {
    bodyLayersUsed,
    bodyZonePartCount,
    makeItem,
    type BodyZone,
} from '../../data/layers';
import { K2CategoryList, type K2CategoryItem } from './K2CategoryList';
import { K2_COLORS } from './k2Theme';
import { PartBrowser } from './PartBrowser';
import { LayerStackPanel } from './LayerStackPanel';
import type { Caw2k26Part } from '../../data/caw2k26';

type ProfilePatch = Partial<SuperstarProfile>;

type BodyRowKind = 'slider' | 'picker' | 'layers' | 'pose';

interface BodyRow {
    id: string;
    label: string;
    zone?: BodyZone;
    /** Which body slider this row moves (slider rows only). */
    slider?: keyof SuperstarProfile['bodySliders'];
    /** Extra sliders under the main one (the Arms row also carries arm length). */
    extraSliders?: Array<{ key: keyof SuperstarProfile['bodySliders']; label: string }>;
    /** Plain-words hint shown under the slider. */
    hint: string;
    kind: BodyRowKind;
    /** Picker rows: the categories to browse. */
    categories?: string[];
}

const BODY_ROWS: BodyRow[] = [
    { id: 'neck', label: 'Neck', zone: 'neck', slider: 'neck', hint: 'Thicker or thinner neck.', kind: 'slider' },
    { id: 'shoulders', label: 'Shoulders', zone: 'shoulders', slider: 'shoulders', hint: 'Wider or narrower shoulders. (Bannon extra)', kind: 'slider' },
    { id: 'chest', label: 'Chest', zone: 'chest', slider: 'chest', hint: 'Broader or narrower chest.', kind: 'slider' },
    { id: 'stomach', label: 'Stomach', zone: 'stomach', slider: 'waist', hint: 'Thicker or slimmer waist.', kind: 'slider' },
    { id: 'back', label: 'Back', zone: 'back', slider: 'back', hint: 'Broader or narrower back. (2K26 split region)', kind: 'slider' },
    { id: 'buttocks', label: 'Buttocks', zone: 'buttocks', slider: 'buttocks', hint: 'Bigger or smaller buttocks. (2K26 split region)', kind: 'slider' },
    {
        id: 'arms',
        label: 'Arms',
        zone: 'arms',
        slider: 'arms',
        extraSliders: [{ key: 'armLength', label: 'Arm Length' }],
        hint: 'Bigger or smaller arms overall — upper and lower arms have their own rows below.',
        kind: 'slider',
    },
    { id: 'upperArms', label: 'Upper Arms', zone: 'upperArms', slider: 'armsUpper', hint: 'Bigger or smaller upper arms. (2K26 split region)', kind: 'slider' },
    { id: 'lowerArms', label: 'Lower Arms', zone: 'lowerArms', slider: 'armsLower', hint: 'Bigger or smaller forearms. (2K26 split region)', kind: 'slider' },
    { id: 'hips', label: 'Hips', zone: 'hips', slider: 'hips', hint: 'Wider or narrower hips. (Bannon extra)', kind: 'slider' },
    { id: 'legs', label: 'Legs', zone: 'legs', slider: 'legs', hint: 'Thicker or thinner legs. (Bannon extra)', kind: 'slider' },
    { id: 'upperLegs', label: 'Upper Legs', zone: 'upperLegs', slider: 'legsUpper', hint: 'Bigger or smaller thighs. (2K26 split region)', kind: 'slider' },
    { id: 'lowerLegs', label: 'Lower Legs', zone: 'lowerLegs', slider: 'legsLower', hint: 'Bigger or smaller calves. (2K26 split region)', kind: 'slider' },
    { id: 'legLength', label: 'Leg Length', zone: 'legLength', slider: 'legLength', hint: 'Longer or shorter legs. (Bannon extra)', kind: 'slider' },
    { id: 'head', label: 'Head Size', zone: 'head', slider: 'headSize', hint: 'Bigger or smaller head. (Bannon extra)', kind: 'slider' },
    {
        id: 'skinColor',
        label: 'Skin Colour',
        hint: 'The skin tone, from 2K26\u2019s skin colours.',
        kind: 'picker',
        categories: ['SkinColors'],
    },
    {
        id: 'skinTexture',
        label: 'Skin Texture',
        hint: 'The skin texture (which body part the texture covers).',
        kind: 'picker',
        categories: ['CASTextures'],
    },
    {
        id: 'bodyHair',
        label: 'Body Hair',
        hint: 'Arm, back, chest and leg hair, from the 2K26 tables.',
        kind: 'picker',
        categories: ['BODY_HAIR_ARM', 'BODY_HAIR_BACK', 'BODY_HAIR_FRONT', 'BODY_HAIR_LEG'],
    },
    {
        id: 'bodyPaint',
        label: 'Body Paint',
        hint: 'Paint on the arms, back, chest and legs — each one a body layer. Tap a design to add it, tap again to take it off.',
        kind: 'picker',
        categories: ['BODY_PAINT_ARM', 'BODY_PAINT_BACK', 'BODY_PAINT_FRONT', 'BODY_PAINT_LEG'],
    },
    {
        id: 'veins',
        label: 'Veins',
        hint: 'Visible veins, from the 2K26 table.',
        kind: 'picker',
        categories: ['BODY_VEIN'],
    },
    {
        id: 'layers',
        label: 'Body Layers',
        hint: 'Everything stacked on the body — paint, scars, blemishes — in render order.',
        kind: 'layers',
    },
    { id: 'pose', label: 'Menu Pose', hint: 'How the wrestler stands on the menu screens. (Bannon extra)', kind: 'pose' },
];

const POSES = [
    { id: 'pose_ready', label: 'Ready' },
    { id: 'pose_idle', label: 'Idle' },
    { id: 'pose_taunt', label: 'Taunt' },
    { id: 'pose_flex', label: 'Flex' },
    { id: 'pose_entrance', label: 'Entrance' },
];

// Body-hair / body-paint category -> the caw2k26 field it lands in.
const HAIR_FIELD: Record<string, 'hairArm' | 'hairBack' | 'hairFront' | 'hairLeg'> = {
    BODY_HAIR_ARM: 'hairArm',
    BODY_HAIR_BACK: 'hairBack',
    BODY_HAIR_FRONT: 'hairFront',
    BODY_HAIR_LEG: 'hairLeg',
};
const PAINT_FIELD: Record<string, 'paintArm' | 'paintBack' | 'paintFront' | 'paintLeg'> = {
    BODY_PAINT_ARM: 'paintArm',
    BODY_PAINT_BACK: 'paintBack',
    BODY_PAINT_FRONT: 'paintFront',
    BODY_PAINT_LEG: 'paintLeg',
};

export function BodyPartsScreen({
    profile,
    onChange,
    onAccept,
}: {
    profile: SuperstarProfile;
    onChange: (patch: ProfilePatch) => void;
    onAccept?: () => void;
}) {
    const [activeId, setActiveId] = useState('upperArms');
    // Each picker row remembers its last-browsed category.
    const [pickerCategoryByRow, setPickerCategoryByRow] = useState<Record<string, string>>({});

    const activeRow = BODY_ROWS.find((r) => r.id === activeId) ?? BODY_ROWS[0];

    const rowCount = (row: BodyRow): number => {
        if (row.kind === 'pose') return 0;
        if (row.kind === 'layers') return bodyLayersUsed(profile);
        if (row.kind === 'picker') {
            const detail = profile.caw2k26?.bodyDetail;
            const art = profile.caw2k26?.bodyArt;
            switch (row.id) {
                case 'skinColor':
                    return profile.torso.base.ItemID.startsWith('skin_2k26_') ? 1 : 0;
                case 'skinTexture':
                    return detail?.skinTexture ? 1 : 0;
                case 'bodyHair':
                    return [detail?.hairArm, detail?.hairBack, detail?.hairFront, detail?.hairLeg].filter(Boolean).length;
                case 'bodyPaint':
                    return (
                        (art?.paintArm?.length ?? 0) +
                        (art?.paintBack?.length ?? 0) +
                        (art?.paintFront?.length ?? 0) +
                        (art?.paintLeg?.length ?? 0)
                    );
                case 'veins':
                    return detail?.veins ? 1 : 0;
                default:
                    return 0;
            }
        }
        return bodyZonePartCount(profile, row.zone!);
    };

    const items: K2CategoryItem[] = BODY_ROWS.map((row) => {
        if (row.id === 'pose') {
            return {
                id: row.id,
                label: row.label,
                sublabel: profile.pose.replace('pose_', '').toUpperCase(),
                icon: 'wrench',
            };
        }
        const count = rowCount(row);
        return {
            id: row.id,
            label: row.label,
            sublabel: `${count} PART(S)`,
            icon: count > 0 ? 'wrench' : 'plus',
        };
    });

    const sliderValue = (key: keyof SuperstarProfile['bodySliders']): number =>
        profile.bodySliders[key] ?? 50;

    const setSlider = (key: keyof SuperstarProfile['bodySliders'], value: number) => {
        onChange({ bodySliders: { ...profile.bodySliders, [key]: value } });
    };

    // --- picker wiring: where each row's pick lands ---
    const pickerCategory = (row: BodyRow): string =>
        pickerCategoryByRow[row.id] ?? row.categories?.[0] ?? '';
    const setPickerCategory = (row: BodyRow, category: string) => {
        setPickerCategoryByRow((prev) => ({ ...prev, [row.id]: category }));
    };

    const pickSkinColor = (part: Caw2k26Part | null) => {
        onChange({
            torso: {
                ...profile.torso,
                base: part ? makeItem(part.itemId) : makeItem('skin_default'),
            },
        });
    };

    const pickBodyDetail = (
        field: 'skinTexture' | 'veins' | 'hairArm' | 'hairBack' | 'hairFront' | 'hairLeg',
        part: Caw2k26Part | null,
    ) => {
        onChange({
            caw2k26: {
                ...profile.caw2k26,
                bodyDetail: { ...profile.caw2k26?.bodyDetail, [field]: part?.itemId },
            },
        });
    };

    const toggleBodyPaint = (category: string, part: Caw2k26Part) => {
        const field = PAINT_FIELD[category];
        if (!field) return;
        const current = profile.caw2k26?.bodyArt?.[field] ?? [];
        const next = current.includes(part.itemId)
            ? current.filter((id) => id !== part.itemId)
            : [...current, part.itemId];
        onChange({
            caw2k26: {
                ...profile.caw2k26,
                bodyArt: { ...profile.caw2k26?.bodyArt, [field]: next },
            },
        });
    };

    const renderPicker = (row: BodyRow) => {
        const category = pickerCategory(row);
        const common = {
            categories: row.categories ?? [],
            activeCategory: category,
            onCategoryChange: (next: string) => setPickerCategory(row, next),
            showNone: true,
        };
        switch (row.id) {
            case 'skinColor':
                return (
                    <PartBrowser
                        {...common}
                        selectedId={
                            profile.torso.base.ItemID.startsWith('skin_2k26_')
                                ? profile.torso.base.ItemID
                                : null
                        }
                        onPick={pickSkinColor}
                    />
                );
            case 'skinTexture':
                return (
                    <PartBrowser
                        {...common}
                        selectedId={profile.caw2k26?.bodyDetail?.skinTexture ?? null}
                        onPick={(part) => pickBodyDetail('skinTexture', part)}
                    />
                );
            case 'veins':
                return (
                    <PartBrowser
                        {...common}
                        selectedId={profile.caw2k26?.bodyDetail?.veins ?? null}
                        onPick={(part) => pickBodyDetail('veins', part)}
                    />
                );
            case 'bodyHair': {
                const field = HAIR_FIELD[category];
                return (
                    <PartBrowser
                        {...common}
                        selectedId={field ? (profile.caw2k26?.bodyDetail?.[field] ?? null) : null}
                        onPick={(part) => field && pickBodyDetail(field, part)}
                    />
                );
            }
            case 'bodyPaint': {
                const field = PAINT_FIELD[category];
                return (
                    <PartBrowser
                        {...common}
                        mode="toggle"
                        showNone={false}
                        selectedIds={field ? (profile.caw2k26?.bodyArt?.[field] ?? []) : []}
                        onToggle={(part) => toggleBodyPaint(category, part)}
                    />
                );
            }
            default:
                return null;
        }
    };

    const renderSlider = (key: keyof SuperstarProfile['bodySliders'], label: string) => (
        <div key={key}>
            <div className="flex items-center justify-between mb-1">
                <span className="text-xs font-black uppercase tracking-widest text-white">{label}</span>
                <span className="text-xs font-mono font-bold text-white">{sliderValue(key)}</span>
            </div>
            <input
                type="range"
                min="0"
                max="100"
                step="1"
                value={sliderValue(key)}
                onChange={(e) => setSlider(key, parseInt(e.target.value, 10))}
                className="w-full cursor-pointer"
                style={{ accentColor: K2_COLORS.red }}
                aria-label={label}
            />
        </div>
    );

    return (
        <div className="flex flex-col gap-4">
            <K2CategoryList items={items} activeId={activeId} onSelect={setActiveId} dense />

            {/* Detail panel for the selected row */}
            <div
                className="p-4"
                style={{ backgroundColor: K2_COLORS.panel, border: `1px solid ${K2_COLORS.panelBorder}` }}
            >
                <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-black uppercase tracking-widest text-white">
                        {activeRow.label}
                    </span>
                </div>
                <p className="text-[11px] text-neutral-400 leading-relaxed mb-3">{activeRow.hint}</p>

                {activeRow.kind === 'slider' && activeRow.slider !== undefined ? (
                    <div className="flex flex-col gap-3">
                        {renderSlider(activeRow.slider, activeRow.label)}
                        {activeRow.extraSliders?.map((extra) => renderSlider(extra.key, extra.label))}
                    </div>
                ) : activeRow.kind === 'picker' ? (
                    renderPicker(activeRow)
                ) : activeRow.kind === 'layers' ? (
                    <LayerStackPanel profile={profile} surface="body" onChange={onChange} />
                ) : (
                    <div>
                        <div className="grid grid-cols-3 gap-2">
                            {POSES.map((pose) => (
                                <button
                                    key={pose.id}
                                    type="button"
                                    onClick={() => onChange({ pose: pose.id })}
                                    className="px-2 py-2 text-[11px] font-bold uppercase tracking-wider border transition-colors cursor-pointer"
                                    style={
                                        profile.pose === pose.id
                                            ? { backgroundColor: K2_COLORS.red, borderColor: K2_COLORS.red, color: '#fff' }
                                            : {
                                                  backgroundColor: K2_COLORS.panelDark,
                                                  borderColor: K2_COLORS.panelBorder,
                                                  color: K2_COLORS.muted,
                                              }
                                    }
                                >
                                    {pose.label}
                                </button>
                            ))}
                        </div>
                        <p className="text-[11px] text-neutral-500 leading-relaxed mt-3">
                            Ready is the pose the game knows best. The other poses need the pose
                            pack wired up before they show in the preview.
                        </p>
                    </div>
                )}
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
