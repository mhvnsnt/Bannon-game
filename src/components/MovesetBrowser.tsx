import { useState, useEffect, useMemo } from 'react';
import { Activity, Play, Plus, Save, Share2, Check, X, Zap, Star, Flame, AlertTriangle, Copy, Trash2, ChevronRight } from 'lucide-react';
import { UMovesetLibraryAsset } from '../data/schemas';
import { K2CategoryList } from './wwe2k/K2CategoryList';
import { K2SearchSort } from './wwe2k/K2SearchSort';
import { K2Shell } from './wwe2k/K2Shell';
import { K2_RED } from './wwe2k/k2Theme';
import {
    AI_PRIORITY_OPTIONS, AI_REPETITION_OPTIONS, AI_TIMING_OPTIONS,
    COMBO_COUNT, COMBO_ENDER_TYPES, COMBO_MAX_STEPS, ComboChain, ComboEnderType, ComboStep,
    createDefaultMoveset, createEmptyCombo, FINISHER_STOCKS,
    MAX_FINISHERS, MAX_SIGNATURES, Move2KCategoryId, MOVESET_2K_CATEGORIES,
    MOVESET_SLOT_MAP, MovesetSlotDef, MovesetState, movesetFromDNA, movesetToDNA,
    PAYBACKS_2K, PAYBACK_MAP, slotsForCategory, slotsForSubpanel,
    SUBCATEGORY_TO_2K_CATEGORY, validateMoveset,
} from '../data/moveset2k';
import { MOVE_LIBRARY, MOVE_LIBRARY_BY_ID, MOVE_STYLES, getMoveById, moveIdSet, slugifyMoveName } from '../data/moveLibrary';
import {
    groupSlotsBySituation, loadMoveset2K26, MOVESET_2K26_ROSTER, movesetLabel,
    nameStatusLabel, slotAt, wrestlerLabel, type Moveset2K26,
} from '../data/moveset2k26';
import {
    aiSettingsFor, comboChainLabel, comboEnderLabel, countFilledSlots,
    finisherCounterLabel, movesForComboEnder, movesForSlot, setAISettings,
    signatureCounterLabel, slotAssignmentError, validateCombo,
} from '../lib/movesetUtils';

// FROZEN: the old subcategory -> class map. Kept exactly as it was — the
// library (browse-all) view still uses it for its class pills.
const SUBTABS_MAP: Record<string, string[]> = {
    'moves_standing': ['Light Strikes', 'Heavy Strikes', 'Grapples Front', 'Grapples Rear'],
    'moves_running': ['Running Strikes', 'Running Grapples', 'Running Special'],
    'moves_ground': ['Face Up', 'Face Down', 'Seated (Snapmare)', 'Submissions'],
    'moves_corner': ['Standing Corner', 'Middle Rope', 'Top Rope', 'Tree of Woe', 'Avalanche Front', 'Avalanche Rear', 'Corner Run-In'],
    'moves_rope': ['Leaning on Ropes', 'Opponent on Apron', 'Player on Apron'],
    'moves_springboard': ['Standing Springboard', 'Running Springboard', 'Corner Springboard', 'Dive to Outside'],
    'moves_outside': ['Guardrail', 'Announcer Table', 'Ring Post', 'Floor Ground Offense'],
    'moves_signatures': ['Signatures', 'Finishers', 'Comebacks'],
    'moves_paybacks': ['Resiliency', 'Low Blow', 'Poison Mist', 'Run-In', 'Possum'],
    'moves_taunts': ['Wake-up Taunt', 'Crowd Taunt', 'Opponent Taunt'],
    'library': ['All Moves'],
    'editor': ['Move Editor']
};

const STORAGE_KEY = 'bannon_moveset_2k_v1';
const CUSTOM_FINISHERS_KEY = 'bannon_custom_finishers_v1';

type SortId = 'name' | 'power' | 'stamina';

const SORT_OPTIONS = [
    { id: 'name', label: 'Name A–Z' },
    { id: 'power', label: 'Power (high to low)' },
    { id: 'stamina', label: 'Stamina (low to high)' },
];

function loadSavedMoveset(): MovesetState {
    try {
        if (typeof localStorage === 'undefined') return createDefaultMoveset();
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) return createDefaultMoveset();
        const parsed = JSON.parse(raw) as MovesetState;
        if (parsed.version !== 1 || typeof parsed.slots !== 'object') return createDefaultMoveset();
        return parsed;
    } catch {
        return createDefaultMoveset();
    }
}

function moveName(move: UMovesetLibraryAsset | null | undefined): string {
    if (!move) return 'Empty';
    return move.DisplayName ?? move.MoveID;
}

/** Which move id is assigned to a slot — signatures/finishers live in their
 * own arrays, everything else in state.slots. */
function assignedMoveId(state: MovesetState, slotId: string): string | null {
    if (slotId.startsWith('sig_')) {
        const n = parseInt(slotId.slice(4), 10);
        return state.signatures[n - 1] ?? null;
    }
    if (slotId.startsWith('fin_')) {
        const n = parseInt(slotId.slice(4), 10);
        return state.finishers[n - 1] ?? null;
    }
    if (slotId === 'super_finisher') return state.superFinisher;
    return state.slots[slotId] ?? null;
}

function assignToSlot(state: MovesetState, slotId: string, moveId: string | null): MovesetState {
    if (slotId.startsWith('sig_')) {
        const n = parseInt(slotId.slice(4), 10);
        const signatures = [...state.signatures];
        signatures[n - 1] = moveId;
        return { ...state, signatures };
    }
    if (slotId.startsWith('fin_')) {
        const n = parseInt(slotId.slice(4), 10);
        const finishers = [...state.finishers];
        finishers[n - 1] = moveId;
        return { ...state, finishers };
    }
    if (slotId === 'super_finisher') return { ...state, superFinisher: moveId };
    return { ...state, slots: { ...state.slots, [slotId]: moveId } };
}

export function MovesetBrowser({ activeSubcategoryId, onAssignMove, onBack }: { activeSubcategoryId?: string, onAssignMove?: (move: UMovesetLibraryAsset) => void, onBack?: () => void }) {
    const [moveset, setMoveset] = useState<MovesetState>(() => loadSavedMoveset());
    const [categoryId, setCategoryId] = useState<Move2KCategoryId>(() =>
        (activeSubcategoryId ? SUBCATEGORY_TO_2K_CATEGORY[activeSubcategoryId] : undefined) ?? 'standing');
    const [subpanel, setSubpanel] = useState<string>('FRONT');
    const [activeSlotId, setActiveSlotId] = useState<string | null>(null);
    const [search, setSearch] = useState('');
    const [sortId, setSortId] = useState<SortId>('name');
    const [styleFilter, setStyleFilter] = useState('all');
    const [typeFilter, setTypeFilter] = useState('all');
    const [previewMove, setPreviewMove] = useState<UMovesetLibraryAsset | null>(null);
    const [selectedComboId, setSelectedComboId] = useState('combo_01');
    const [paybackSlot, setPaybackSlot] = useState<0 | 1>(0);
    const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'success' | 'error'>('idle');
    const [notice, setNotice] = useState<string | null>(null);
    const [showDna, setShowDna] = useState(false);
    const [dnaInput, setDnaInput] = useState('');
    const [libraryClass, setLibraryClass] = useState('All Moves');
    const [isFullscreen, setIsFullscreen] = useState(false);
    const [editorSegments, setEditorSegments] = useState<string[]>(['stiff_palm', 'shoulder_reckoning', 'broken_architect_bomb']);

    // --- 2K26 full movesets: the real 2K26 data layer (673 wrestlers x 358
    // slots) shown read-only, with one button to copy the derived curated
    // 109 into this editor where the move exists in Bannon's library. ---
    const [show2K26, setShow2K26] = useState(false);
    const [twok26CharId, setTwok26CharId] = useState(312);
    const [twok26Moveset, setTwok26Moveset] = useState<Moveset2K26 | null>(null);
    const [twok26Loading, setTwok26Loading] = useState(false);
    const [twok26Error, setTwok26Error] = useState<string | null>(null);

    const isEditor = activeSubcategoryId === 'editor';
    const isLibrary = activeSubcategoryId === 'library';

    const category = MOVESET_2K_CATEGORIES.find((c) => c.id === categoryId) ?? MOVESET_2K_CATEGORIES[0];
    const isCombos = categoryId === 'combos';
    const isPaybacks = categoryId === 'paybacks';
    const isSigFin = categoryId === 'signatures' || categoryId === 'finisher';

    // Land on the matching 2K row when the parent switches subcategory.
    useEffect(() => {
        if (!activeSubcategoryId) return;
        const mapped = SUBCATEGORY_TO_2K_CATEGORY[activeSubcategoryId];
        if (mapped) {
            setCategoryId(mapped);
            setPreviewMove(null);
            setSearch('');
        }
    }, [activeSubcategoryId]);

    // Keep the subpanel valid when the category changes.
    useEffect(() => {
        if (!category.subpanels.includes(subpanel)) {
            setSubpanel(category.subpanels[0]);
        }
    }, [categoryId]); // eslint-disable-line react-hooks/exhaustive-deps

    // Load the picked wrestler's full 2K26 moveset when the 2K26 panel is open.
    useEffect(() => {
        if (!show2K26) return;
        let cancelled = false;
        setTwok26Loading(true);
        setTwok26Error(null);
        loadMoveset2K26(twok26CharId)
            .then((ms) => { if (!cancelled) setTwok26Moveset(ms); })
            .catch((e) => { if (!cancelled) setTwok26Error(String((e as Error)?.message ?? e)); })
            .finally(() => { if (!cancelled) setTwok26Loading(false); });
        return () => { cancelled = true; };
    }, [show2K26, twok26CharId]);

    const slotsInSubpanel = useMemo(
        () => (isCombos || isPaybacks ? [] : slotsForSubpanel(categoryId, subpanel)),
        [categoryId, subpanel, isCombos, isPaybacks],
    );

    const activeSlot: MovesetSlotDef | null = useMemo(() => {
        if (isCombos || isPaybacks || slotsInSubpanel.length === 0) return null;
        if (activeSlotId) {
            const found = slotsInSubpanel.find((s) => s.id === activeSlotId);
            if (found) return found;
        }
        return slotsInSubpanel[0];
    }, [activeSlotId, slotsInSubpanel, isCombos, isPaybacks]);

    // The move list for the active slot: slot rules first, then the user's
    // search, style filter, type filter, and sort. Sorting is Bannon beating
    // 2K — 2K's lists have no sorting at all.
    const slotMoves = useMemo(() => {
        if (!activeSlot) return [];
        let list = movesForSlot(MOVE_LIBRARY, activeSlot);
        const q = search.trim().toLowerCase();
        if (q) {
            list = list.filter((m) =>
                (m.DisplayName ?? m.MoveID).toLowerCase().includes(q) ||
                m.MoveClass.toLowerCase().includes(q));
        }
        if (styleFilter !== 'all') {
            list = list.filter((m) => (m.Styles ?? []).includes(styleFilter));
        }
        if (typeFilter !== 'all') {
            list = list.filter((m) => m.EngineKind === typeFilter);
        }
        const sorted = [...list];
        if (sortId === 'power') sorted.sort((a, b) => (b.Power ?? 0) - (a.Power ?? 0));
        else if (sortId === 'stamina') sorted.sort((a, b) => a.StaminaCost - b.StaminaCost);
        else sorted.sort((a, b) => (a.DisplayName ?? a.MoveID).localeCompare(b.DisplayName ?? b.MoveID));
        return sorted;
    }, [activeSlot, search, styleFilter, typeFilter, sortId]);

    const libraryMoves = useMemo(() => {
        let list = MOVE_LIBRARY;
        if (libraryClass !== 'All Moves') {
            list = list.filter((m) => m.MoveClass === libraryClass);
        }
        const q = search.trim().toLowerCase();
        if (q) {
            list = list.filter((m) => (m.DisplayName ?? m.MoveID).toLowerCase().includes(q));
        }
        if (styleFilter !== 'all') {
            list = list.filter((m) => (m.Styles ?? []).includes(styleFilter));
        }
        if (typeFilter !== 'all') {
            list = list.filter((m) => m.EngineKind === typeFilter);
        }
        const sorted = [...list];
        if (sortId === 'power') sorted.sort((a, b) => (b.Power ?? 0) - (a.Power ?? 0));
        else if (sortId === 'stamina') sorted.sort((a, b) => a.StaminaCost - b.StaminaCost);
        else sorted.sort((a, b) => (a.DisplayName ?? a.MoveID).localeCompare(b.DisplayName ?? b.MoveID));
        return sorted;
    }, [libraryClass, search, styleFilter, typeFilter, sortId]);

    const filled = useMemo(() => countFilledSlots(moveset), [moveset]);
    const issues = useMemo(() => validateMoveset(moveset, moveIdSet()), [moveset]);

    const twok26Groups = useMemo(
        () => (twok26Moveset ? groupSlotsBySituation(twok26Moveset) : []),
        [twok26Moveset],
    );

    const categoryCounts = useMemo(() => {
        const counts: Record<string, string> = {};
        for (const cat of MOVESET_2K_CATEGORIES) {
            if (cat.id === 'signatures') {
                counts[cat.id] = `${moveset.signatures.filter(Boolean).length}/${MAX_SIGNATURES}`;
            } else if (cat.id === 'finisher') {
                counts[cat.id] = `${moveset.finishers.filter(Boolean).length}/${MAX_FINISHERS}`;
            } else if (cat.id === 'combos') {
                counts[cat.id] = `${moveset.combos.filter((c) => c.steps.length > 0).length}/${COMBO_COUNT} built`;
            } else if (cat.id === 'paybacks') {
                counts[cat.id] = `${moveset.paybacks.filter(Boolean).length}/2`;
            } else {
                const slots = slotsForCategory(cat.id);
                const done = slots.filter((s) => assignedMoveId(moveset, s.id)).length;
                counts[cat.id] = `${done}/${slots.length}`;
            }
        }
        return counts;
    }, [moveset]);

    const selectCategory = (id: Move2KCategoryId) => {
        setCategoryId(id);
        const cat = MOVESET_2K_CATEGORIES.find((c) => c.id === id);
        setSubpanel(cat?.subpanels[0] ?? 'SLOTS');
        setActiveSlotId(null);
        setPreviewMove(null);
        setSearch('');
        setShowDna(false);
    };

    const handleAssign = (move: UMovesetLibraryAsset) => {
        if (!activeSlot) return;
        const error = slotAssignmentError(move, activeSlot);
        if (error) {
            setNotice(error);
            return;
        }
        setMoveset((prev) => assignToSlot(prev, activeSlot.id, move.MoveID));
        onAssignMove?.(move);
        setNotice(`${moveName(move)} assigned to ${activeSlot.label}.`);
    };

    const handleClearSlot = () => {
        if (!activeSlot) return;
        setMoveset((prev) => assignToSlot(prev, activeSlot.id, null));
        setNotice(`${activeSlot.label} cleared.`);
    };

    const handleSave = () => {
        setSaveStatus('saving');
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(moveset));
            setSaveStatus('success');
        } catch {
            setSaveStatus('error');
        }
        setTimeout(() => setSaveStatus('idle'), 3000);
    };

    const handleReset = () => {
        setMoveset(createDefaultMoveset());
        setPreviewMove(null);
        setNotice('Moveset reset to default.');
    };

    const handlePractice = () => {
        setNotice('Practice Play opens the match engine — that hook-up is not built yet.');
    };

    const handleImportDna = () => {
        const imported = movesetFromDNA(dnaInput);
        if (!imported) {
            setNotice('That DNA string did not work — check it was copied in full.');
            return;
        }
        setMoveset(imported);
        setDnaInput('');
        setShowDna(false);
        setNotice('Moveset imported from DNA.');
    };

    const handleCopyCurated109 = () => {
        if (!twok26Moveset) return;
        const curated = twok26Moveset.moveset_2k26_shape.curated_109;
        let matched = 0;
        let missing = 0;
        let next = moveset;
        for (const [bannonSlot, slotIndex] of Object.entries(curated)) {
            const slot = slotAt(twok26Moveset, slotIndex);
            const name = slot?.display_name;
            if (!name) { missing += 1; continue; }
            const libMove = MOVE_LIBRARY_BY_ID[slugifyMoveName(name)];
            if (!libMove) { missing += 1; continue; }
            next = assignToSlot(next, bannonSlot, libMove.MoveID);
            matched += 1;
        }
        setMoveset(next);
        setNotice(`Copied ${matched} moves from ${movesetLabel(twok26Moveset)} into the editor. ${missing} had no match in Bannon's ${MOVE_LIBRARY.length}-move library yet — the 2K26 moves land in the library as their clips do.`);
    };

    const searchSortFilters = [
        {
            id: 'style',
            label: 'Style',
            options: [{ id: 'all', label: 'All styles' }, ...MOVE_STYLES.map((s) => ({ id: s, label: s }))],
            value: styleFilter,
            onChange: setStyleFilter,
        },
        {
            id: 'type',
            label: 'Type',
            options: [
                { id: 'all', label: 'All types' },
                { id: 'strike', label: 'Strikes' },
                { id: 'pos', label: 'Grapples' },
                { id: 'dive', label: 'Dives' },
                { id: 'sub', label: 'Submissions' },
                { id: 'pin', label: 'Pins' },
                { id: 'taunt', label: 'Taunts' },
                { id: 'position', label: 'Position' },
            ],
            value: typeFilter,
            onChange: setTypeFilter,
        },
    ];

    const shellPrompts = [
        { key: 'A', label: 'SELECT', color: 'green' as const, onClick: () => { if (previewMove) handleAssign(previewMove); } },
        { key: 'B', label: 'BACK', color: 'red' as const, onClick: () => { if (previewMove) setPreviewMove(null); else onBack?.(); } },
        { key: 'X', label: 'RESET TO DEFAULT', color: 'blue' as const, onClick: handleReset },
        { key: 'Y', label: 'PRACTICE PLAY', color: 'white' as const, onClick: handlePractice },
        { key: 'LT', label: 'SHARE DNA', color: 'yellow' as const, onClick: () => setShowDna((v) => !v) },
        { key: 'RT', label: 'SAVE', color: 'green' as const, onClick: handleSave },
    ];

    const moveDetail = (move: UMovesetLibraryAsset | null, slot: MovesetSlotDef | null) => {
        if (!move) {
            return (
                <div className="w-80 shrink-0 border-l border-neutral-800 bg-neutral-950 p-6 flex flex-col items-center justify-center text-center">
                    <Play className="w-12 h-12 mx-auto mb-3 opacity-20 text-neutral-500" />
                    <p className="text-neutral-500 text-sm">Select a move to see the details</p>
                </div>
            );
        }
        const ai = slot ? aiSettingsFor(moveset, slot.id) : null;
        return (
            <div className="w-80 shrink-0 border-l border-neutral-800 bg-neutral-950 p-5 overflow-y-auto">
                <div className="aspect-video bg-neutral-900 border border-neutral-800 rounded-lg mb-4 flex items-center justify-center relative overflow-hidden">
                    <div className="flex flex-col items-center">
                        <Play className="w-10 h-10 mb-2" style={{ color: K2_RED }} />
                        <span className="text-xs font-bold uppercase tracking-wider text-neutral-400">Previewing Animation</span>
                        <span className="text-xs text-neutral-500 mt-1">{move.MoveMontage}</span>
                    </div>
                </div>
                <h3 className="text-lg font-bold text-white leading-tight">{moveName(move)}</h3>
                <p className="text-xs text-neutral-400 mt-1">{move.MoveClass} • {move.PositionGroup}</p>
                {move.Description && <p className="text-xs text-neutral-400 mt-2 italic">{move.Description}</p>}
                {typeof move.Power === 'number' && (
                    <div className="mt-4">
                        <div className="flex justify-between text-xs text-neutral-400 mb-1"><span>Power</span><span className="text-white font-bold">{move.Power}</span></div>
                        <div className="h-2 bg-neutral-800 rounded-full overflow-hidden">
                            <div className="h-full rounded-full" style={{ width: `${move.Power}%`, background: K2_RED }} />
                        </div>
                    </div>
                )}
                <div className="flex gap-4 mt-3 text-xs text-neutral-400">
                    <span>Stamina <b className="text-white">{move.StaminaCost}</b></span>
                    {move.EngineKey && <span>Engine <b className="text-white font-mono">{move.EngineKey}</b></span>}
                </div>
                {(move.Styles ?? []).length > 0 && (
                    <div className="flex flex-wrap gap-1 mt-3">
                        {(move.Styles ?? []).map((s) => (
                            <span key={s} className="px-2 py-0.5 bg-neutral-800 text-neutral-300 rounded-full text-[10px] font-bold uppercase">{s}</span>
                        ))}
                    </div>
                )}
                {move.bDirty && (
                    <div className="mt-3 flex items-start gap-2 text-xs text-yellow-300 bg-yellow-950/50 border border-yellow-800/50 rounded p-2">
                        <AlertTriangle className="w-4 h-4 shrink-0" />
                        <span>Dirty move — the referee may catch you and it can cost you the match.</span>
                    </div>
                )}
                {slot && ai && (
                    <div className="mt-5 border-t border-neutral-800 pt-4">
                        <div className="text-xs font-bold text-neutral-300 uppercase tracking-widest mb-1">How the computer uses it</div>
                        <p className="text-[11px] text-neutral-500 mb-3">These three settings tell the computer how to wrestle in character with this move.</p>
                        {([
                            { label: 'Priority', key: 'priority' as const, options: AI_PRIORITY_OPTIONS },
                            { label: 'Repetition', key: 'repetition' as const, options: AI_REPETITION_OPTIONS },
                            { label: 'Timing', key: 'timing' as const, options: AI_TIMING_OPTIONS },
                        ]).map(({ label, key, options }) => (
                            <label key={key} className="block mb-3">
                                <span className="text-xs text-neutral-400 font-bold uppercase">{label}</span>
                                <select
                                    value={ai[key]}
                                    onChange={(e) => setMoveset((prev) => setAISettings(prev, slot.id, { [key]: e.target.value } as Partial<typeof ai>))}
                                    className="mt-1 w-full bg-neutral-900 border border-neutral-700 rounded px-2 py-2 text-sm text-white focus:outline-none"
                                >
                                    {options.map((o) => (
                                        <option key={o.id} value={o.id}>{o.label} — {o.plain}</option>
                                    ))}
                                </select>
                            </label>
                        ))}
                    </div>
                )}
                {slot && (
                    <div className="mt-4 space-y-2">
                        <button
                            onClick={() => handleAssign(move)}
                            className="w-full py-3 text-white rounded-lg font-bold uppercase tracking-wider text-sm flex items-center justify-center gap-2 transition-colors hover:brightness-110"
                            style={{ background: K2_RED }}
                        >
                            <Plus className="w-5 h-5" /> Assign to {slot.label}
                        </button>
                        <button
                            onClick={handleClearSlot}
                            className="w-full py-2 bg-neutral-800 hover:bg-neutral-700 text-neutral-300 rounded-lg font-bold uppercase tracking-wider text-xs flex items-center justify-center gap-2 transition-colors"
                        >
                            <Trash2 className="w-4 h-4" /> Clear slot
                        </button>
                    </div>
                )}
                {!slot && (
                    <button
                        onClick={() => onAssignMove?.(move)}
                        className="w-full mt-4 py-3 text-white rounded-lg font-bold uppercase tracking-wider text-sm flex items-center justify-center gap-2 transition-colors hover:brightness-110"
                        style={{ background: K2_RED }}
                    >
                        <Plus className="w-5 h-5" /> Assign Move
                    </button>
                )}
            </div>
        );
    };

    // --- Combo helpers ---
    const selectedCombo: ComboChain = moveset.combos.find((c) => c.id === selectedComboId) ?? moveset.combos[0];
    const [comboSearch, setComboSearch] = useState('');

    const updateCombo = (id: string, patch: Partial<ComboChain>) => {
        setMoveset((prev) => ({
            ...prev,
            combos: prev.combos.map((c) => (c.id === id ? { ...c, ...patch } : c)),
        }));
    };

    const enderMoves = useMemo(() => {
        let list = movesForComboEnder(MOVE_LIBRARY, selectedCombo.ender);
        const q = comboSearch.trim().toLowerCase();
        if (q) list = list.filter((m) => (m.DisplayName ?? m.MoveID).toLowerCase().includes(q));
        return [...list].sort((a, b) => (b.Power ?? 0) - (a.Power ?? 0));
    }, [selectedCombo.ender, comboSearch]);

    const comboIssues = validateCombo(selectedCombo);

    // --- Payback helpers ---
    const assignPayback = (paybackId: string) => {
        setMoveset((prev) => {
            const paybacks: (string | null)[] = [...prev.paybacks];
            // One payback cannot sit in both slots.
            const other = paybackSlot === 0 ? 1 : 0;
            if (paybacks[other] === paybackId) paybacks[other] = null;
            paybacks[paybackSlot] = paybackId;
            return { ...prev, paybacks };
        });
        setNotice(`${PAYBACK_MAP[paybackId]?.name ?? paybackId} equipped as ${paybackSlot === 0 ? 'primary' : 'secondary'} payback.`);
    };

    // --- Create-A-Finisher (editor) helpers — offline: the recipe is saved
    // to localStorage and the impact move becomes Finisher 1. ---
    const handleSaveCustomFinisher = () => {
        const impact = getMoveById(editorSegments[2]);
        try {
            const raw = localStorage.getItem(CUSTOM_FINISHERS_KEY);
            const list = raw ? (JSON.parse(raw) as unknown[]) : [];
            list.push({
                id: `custom_${Date.now()}`,
                segments: editorSegments.map((id) => getMoveById(id)?.DisplayName ?? id),
                created_at: new Date().toISOString(),
            });
            localStorage.setItem(CUSTOM_FINISHERS_KEY, JSON.stringify(list));
        } catch {
            setSaveStatus('error');
            setTimeout(() => setSaveStatus('idle'), 3000);
            return;
        }
        if (impact) {
            setMoveset((prev) => ({ ...prev, finishers: [impact.MoveID, prev.finishers[1], prev.finishers[2], prev.finishers[3], prev.finishers[4]] }));
            onAssignMove?.(impact);
        }
        setSaveStatus('success');
        setTimeout(() => setSaveStatus('idle'), 3000);
    };

    // ============================ EDITOR VIEW ============================
    if (isEditor) {
        const segmentLabels = ['1. Setup', '2. Lift', '3. Impact'];
        const segmentMoves = (i: number) =>
            MOVE_LIBRARY.filter((m) => (i === 0 ? m.EngineKind === 'strike' : m.EngineKind === 'pos' || m.EngineKind === 'dive'));
        return (
            <K2Shell title="CUSTOM MOVE-SET" breadcrumb="MOVE EDITOR" prompts={shellPrompts} fullWidth>
                <div className={`flex flex-col bg-neutral-900 border border-neutral-800 rounded-xl overflow-hidden min-h-[400px] transition-all duration-300 ${isFullscreen ? 'fixed inset-4 z-50 shadow-2xl' : 'h-full'}`}>
                    <div className="p-4 border-b border-neutral-800 flex justify-between items-center">
                        <div>
                            <h2 className="text-lg font-bold text-white tracking-tight uppercase">Create-A-Finisher</h2>
                            <p className="text-neutral-400 text-xs mt-1">Stitch together move segments — the impact move becomes your Finisher 1</p>
                        </div>
                        <div className="flex items-center gap-3">
                            {saveStatus === 'success' && <span className="text-green-500 text-xs font-bold uppercase flex items-center gap-1"><Check className="w-3 h-3" /> Saved — Impact is now Finisher 1</span>}
                            {saveStatus === 'error' && <span className="text-red-500 text-xs font-bold uppercase">Save failed</span>}
                            <button
                                onClick={handleSaveCustomFinisher}
                                className="px-4 py-2 text-white rounded text-xs font-bold uppercase tracking-wider transition-colors flex items-center gap-2 hover:brightness-110"
                                style={{ background: K2_RED }}
                            >
                                <Share2 className="w-4 h-4" /> Save Finisher
                            </button>
                            <button
                                onClick={() => setIsFullscreen(!isFullscreen)}
                                className="p-2 bg-neutral-800 hover:bg-neutral-700 text-neutral-400 hover:text-white rounded transition-colors"
                            >
                                {isFullscreen ? <span className="text-xs font-bold">EXIT FULL</span> : <span className="text-xs font-bold">FULL SCREEN</span>}
                            </button>
                        </div>
                    </div>
                    <div className="flex-1 flex flex-col">
                        <div className="flex-1 bg-black relative flex items-center justify-center border-b border-neutral-800 min-h-[200px]">
                            <div className="absolute inset-0 opacity-20 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-red-900 to-transparent" />
                            <div className="text-center z-10">
                                <Activity className={`text-neutral-600 mx-auto mb-2 opacity-50 ${isFullscreen ? 'w-24 h-24' : 'w-12 h-12'}`} />
                                <span className="text-neutral-500 text-xs font-mono uppercase tracking-widest">Animation Viewport {isFullscreen && '(Full Screen)'}</span>
                                <div className="text-neutral-300 text-sm mt-2">
                                    {editorSegments.map((id) => moveName(getMoveById(id))).join(' → ')}
                                </div>
                            </div>
                            <button className="absolute bottom-4 right-4 p-3 bg-neutral-800 hover:bg-neutral-700 rounded-full transition-colors group">
                                <Play className="w-5 h-5 text-red-400 group-hover:text-white" />
                            </button>
                        </div>
                        <div className="bg-neutral-950 p-4">
                            <div className="flex items-center justify-between mb-4">
                                <span className="text-xs font-bold text-neutral-400 uppercase tracking-widest">Timeline Segments</span>
                                <span className="text-xs font-mono text-red-400">3 segments</span>
                            </div>
                            <div className="flex gap-2 items-stretch">
                                {segmentLabels.map((label, i) => (
                                    <div key={label} className="flex-1 bg-neutral-900 border border-neutral-800 rounded flex flex-col p-2">
                                        <span className="text-[10px] font-bold text-neutral-500 uppercase tracking-wider mb-1">{label}</span>
                                        <select
                                            value={editorSegments[i]}
                                            onChange={(e) => setEditorSegments((prev) => prev.map((v, j) => (j === i ? e.target.value : v)))}
                                            className="w-full bg-neutral-950 border border-neutral-700 rounded px-2 py-2 text-xs text-white focus:outline-none"
                                        >
                                            {segmentMoves(i).map((m) => (
                                                <option key={m.MoveID} value={m.MoveID}>{moveName(m)}</option>
                                            ))}
                                        </select>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>
            </K2Shell>
        );
    }

    // ============================ MAIN 2K VIEW ============================
    // Fill counts ride inline in the label (e.g. "STANDING · 27/27") so the
    // rows stay slim — all 17 categories fit on screen like 2K's list.
    const categoryItems = MOVESET_2K_CATEGORIES.map((c) => ({
        id: c.id,
        label: `${c.label} · ${categoryCounts[c.id]}`,
        icon: 'none' as const,
    }));

    const secondPanelItems = isCombos
        ? moveset.combos.map((c) => ({
            id: c.id,
            label: c.name,
            sublabel: c.steps.length === 0 ? 'Empty' : `${comboChainLabel(c)} → ${comboEnderLabel(c.ender)}`,
            icon: 'none' as const,
        }))
        : isPaybacks
            ? ([
                { id: 'primary', label: 'PRIMARY PAYBACK', sublabel: moveset.paybacks[0] ? PAYBACK_MAP[moveset.paybacks[0]]?.name ?? 'Empty' : 'Empty', icon: 'none' as const },
                { id: 'secondary', label: 'SECONDARY PAYBACK', sublabel: moveset.paybacks[1] ? PAYBACK_MAP[moveset.paybacks[1]]?.name ?? 'Empty' : 'Empty', icon: 'none' as const },
            ])
            : category.subpanels.map((sp) => ({ id: sp, label: sp, icon: 'none' as const }));

    const secondPanelActiveId = isCombos ? selectedComboId : isPaybacks ? (paybackSlot === 0 ? 'primary' : 'secondary') : subpanel;

    const handleSecondPanelSelect = (id: string) => {
        if (isCombos) { setSelectedComboId(id); setPreviewMove(null); return; }
        if (isPaybacks) { setPaybackSlot(id === 'primary' ? 0 : 1); return; }
        setSubpanel(id);
        setActiveSlotId(null);
        setPreviewMove(null);
    };

    const dnaPanel = showDna && (
        <div className="border-b border-neutral-800 bg-neutral-950 p-4">
            <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold text-white uppercase tracking-widest">Share this moveset — Moveset DNA</span>
                <button onClick={() => setShowDna(false)} className="text-neutral-400 hover:text-white"><X className="w-4 h-4" /></button>
            </div>
            <p className="text-xs text-neutral-400 mb-2">Copy this code and send it to anyone — they paste it in and get your whole moveset: slots, combos, signatures, finishers, paybacks, AI settings.</p>
            <div className="flex gap-2">
                <input readOnly value={movesetToDNA(moveset)} className="flex-1 bg-neutral-900 border border-neutral-700 rounded px-2 py-2 text-xs text-neutral-200 font-mono truncate" />
                <button
                    onClick={() => { navigator.clipboard?.writeText(movesetToDNA(moveset)).then(() => setNotice('DNA copied.')).catch(() => setNotice('Copy failed — select the text and copy it by hand.')); }}
                    className="px-3 py-2 bg-neutral-800 hover:bg-neutral-700 text-white rounded text-xs font-bold uppercase flex items-center gap-1"
                >
                    <Copy className="w-3 h-3" /> Copy
                </button>
            </div>
            <div className="flex gap-2 mt-2">
                <input
                    value={dnaInput}
                    onChange={(e) => setDnaInput(e.target.value)}
                    placeholder="Paste someone else's DNA code here to import it..."
                    className="flex-1 bg-neutral-900 border border-neutral-700 rounded px-2 py-2 text-xs text-white placeholder:text-neutral-500"
                />
                <button onClick={handleImportDna} className="px-3 py-2 text-white rounded text-xs font-bold uppercase hover:brightness-110" style={{ background: K2_RED }}>
                    Import
                </button>
            </div>
        </div>
    );

    const combosView = (
        <div className="flex-1 flex flex-col min-h-0">
            <div className="p-4 border-b border-neutral-800">
                <div className="flex items-center justify-between gap-2">
                    <input
                        value={selectedCombo.name}
                        onChange={(e) => updateCombo(selectedCombo.id, { name: e.target.value })}
                        className="bg-neutral-900 border border-neutral-700 rounded px-3 py-2 text-white font-bold flex-1 focus:outline-none"
                    />
                    <button
                        onClick={() => updateCombo(selectedCombo.id, createEmptyCombo(moveset.combos.findIndex((c) => c.id === selectedCombo.id)))}
                        className="px-3 py-2 bg-neutral-800 hover:bg-neutral-700 text-neutral-300 rounded text-xs font-bold uppercase flex items-center gap-1"
                    >
                        <Trash2 className="w-3 h-3" /> Clear chain
                    </button>
                </div>
                <p className="text-xs text-neutral-400 mt-2">A combo starts with a light attack, then chains light and heavy hits — 2 to 4 hits — and ends with an ender move.</p>
                <div className="flex items-center gap-2 mt-3 flex-wrap">
                    {selectedCombo.steps.map((step, i) => (
                        <button
                            key={i}
                            onClick={() => updateCombo(selectedCombo.id, { steps: selectedCombo.steps.filter((_, j) => j !== i) })}
                            className={`px-3 py-2 rounded-lg text-xs font-bold uppercase ${step === 'light' ? 'bg-neutral-700 text-white' : 'text-white'}`}
                            style={step === 'heavy' ? { background: K2_RED } : undefined}
                            title="Click to remove this hit"
                        >
                            {i + 1}. {step === 'light' ? 'Light' : 'Heavy'} ×
                        </button>
                    ))}
                    {selectedCombo.steps.length < COMBO_MAX_STEPS && (
                        <>
                            <button onClick={() => updateCombo(selectedCombo.id, { steps: [...selectedCombo.steps, 'light' as ComboStep] })} className="px-3 py-2 bg-neutral-800 hover:bg-neutral-700 text-white rounded-lg text-xs font-bold uppercase">+ Light</button>
                            <button
                                onClick={() => updateCombo(selectedCombo.id, { steps: [...selectedCombo.steps, 'heavy' as ComboStep] })}
                                disabled={selectedCombo.steps.length === 0}
                                className="px-3 py-2 bg-neutral-800 hover:bg-neutral-700 disabled:opacity-40 text-white rounded-lg text-xs font-bold uppercase"
                                title={selectedCombo.steps.length === 0 ? 'A combo must start with a light attack' : 'Add a heavy hit'}
                            >
                                + Heavy
                            </button>
                        </>
                    )}
                </div>
                {comboIssues.length > 0 && (
                    <div className="mt-3 text-xs text-yellow-300 space-y-1">
                        {comboIssues.map((issue) => <div key={issue} className="flex items-start gap-1"><AlertTriangle className="w-3 h-3 mt-0.5 shrink-0" />{issue}</div>)}
                    </div>
                )}
            </div>
            <div className="p-4 border-b border-neutral-800">
                <div className="text-xs font-bold text-neutral-300 uppercase tracking-widest mb-2">Ender type — what the last hit does</div>
                <div className="flex flex-wrap gap-2">
                    {COMBO_ENDER_TYPES.map((t) => (
                        <button
                            key={t.id}
                            onClick={() => updateCombo(selectedCombo.id, { ender: t.id as ComboEnderType, enderMoveId: null })}
                            className={`px-3 py-2 rounded-lg text-xs font-bold uppercase ${selectedCombo.ender === t.id ? 'text-white' : 'bg-neutral-800 text-neutral-300 hover:bg-neutral-700'}`}
                            style={selectedCombo.ender === t.id ? { background: K2_RED } : undefined}
                            title={t.plain}
                        >
                            {t.label}
                        </button>
                    ))}
                </div>
                <p className="text-xs text-neutral-500 mt-2">{COMBO_ENDER_TYPES.find((t) => t.id === selectedCombo.ender)?.plain}</p>
            </div>
            <div className="p-4 border-b border-neutral-800">
                <div className="text-xs font-bold text-neutral-300 uppercase tracking-widest mb-2">
                    Ender move {selectedCombo.enderMoveId ? `— ${moveName(getMoveById(selectedCombo.enderMoveId))}` : '— none picked yet'}
                </div>
                <input
                    value={comboSearch}
                    onChange={(e) => setComboSearch(e.target.value)}
                    placeholder="Search ender moves..."
                    className="w-full bg-neutral-900 border border-neutral-700 rounded px-3 py-2 text-sm text-white placeholder:text-neutral-500 focus:outline-none"
                />
            </div>
            <div className="flex-1 overflow-y-auto p-2 space-y-1">
                {enderMoves.map((m) => (
                    <div
                        key={m.MoveID}
                        onClick={() => updateCombo(selectedCombo.id, { enderMoveId: m.MoveID })}
                        className={`flex items-center justify-between p-3 rounded-lg cursor-pointer transition-colors ${selectedCombo.enderMoveId === m.MoveID ? 'bg-red-900/40 border border-red-500/50' : 'hover:bg-neutral-800 border border-transparent'}`}
                    >
                        <div>
                            <div className="text-sm font-medium text-white">{moveName(m)}</div>
                            <div className="text-xs text-neutral-500">{m.MoveClass} • {typeof m.Power === 'number' ? `${m.Power} PWR • ` : ''}{m.StaminaCost} STM</div>
                        </div>
                        {selectedCombo.enderMoveId === m.MoveID && <Check className="w-4 h-4 text-red-400" />}
                    </div>
                ))}
                {enderMoves.length === 0 && <div className="p-4 text-center text-sm text-neutral-500">No moves fit this ender type.</div>}
            </div>
        </div>
    );

    const paybacksView = (
        <div className="flex-1 flex flex-col min-h-0 overflow-y-auto">
            <div className="p-4 border-b border-neutral-800">
                <p className="text-xs text-neutral-400">Pick two comeback abilities. The <b className="text-white">primary</b> one is the one ready in the match — you can switch which is primary mid-match. Click a payback to put it in the {paybackSlot === 0 ? 'primary' : 'secondary'} slot.</p>
                <div className="flex gap-2 mt-3">
                    {([0, 1] as const).map((slot) => (
                        <div key={slot} className={`flex-1 border rounded-lg p-3 ${moveset.primaryPayback === slot ? 'border-red-500/60 bg-red-950/20' : 'border-neutral-800 bg-neutral-900'}`}>
                            <div className="text-[10px] font-bold text-neutral-400 uppercase tracking-widest">{slot === 0 ? 'Primary' : 'Secondary'} {moveset.primaryPayback === slot && '★'}</div>
                            <div className="text-sm font-bold text-white mt-1">{moveset.paybacks[slot] ? PAYBACK_MAP[moveset.paybacks[slot]!]?.name : 'Empty'}</div>
                            <div className="flex gap-2 mt-2">
                                <button onClick={() => setMoveset((prev) => ({ ...prev, primaryPayback: slot }))} className="text-[10px] font-bold uppercase text-neutral-300 bg-neutral-800 hover:bg-neutral-700 rounded px-2 py-1">Make primary</button>
                                <button onClick={() => setMoveset((prev) => { const p = [...prev.paybacks]; p[slot] = null; return { ...prev, paybacks: p }; })} className="text-[10px] font-bold uppercase text-neutral-400 bg-neutral-800 hover:bg-neutral-700 rounded px-2 py-1">Remove</button>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
            <div className="p-2 space-y-1">
                {PAYBACKS_2K.map((p) => {
                    const equipped = moveset.paybacks.includes(p.id);
                    return (
                        <div
                            key={p.id}
                            onClick={() => assignPayback(p.id)}
                            className={`p-3 rounded-lg cursor-pointer transition-colors border ${equipped ? 'bg-red-900/40 border-red-500/50' : 'hover:bg-neutral-800 border-transparent'}`}
                        >
                            <div className="flex items-center justify-between">
                                <div className="text-sm font-bold text-white flex items-center gap-2">
                                    {p.name}
                                    {p.dqRisk && (
                                        <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-yellow-950 border border-yellow-800 text-yellow-300 rounded-full text-[10px] font-bold uppercase">
                                            <AlertTriangle className="w-3 h-3" /> DQ risk
                                        </span>
                                    )}
                                    {equipped && <span className="text-red-400 text-xs">EQUIPPED</span>}
                                </div>
                                <Zap className="w-4 h-4 text-neutral-500" />
                            </div>
                            <div className="text-xs text-neutral-400 mt-1">{p.plain}</div>
                            <div className="text-[11px] text-neutral-500 mt-1">When: {p.trigger}</div>
                        </div>
                    );
                })}
            </div>
        </div>
    );

    const metersView = isSigFin && (
        <div className="p-4 border-b border-neutral-800 bg-neutral-950">
            <div className="flex items-center gap-3 flex-wrap">
                <span className="inline-flex items-center gap-1 text-sm font-bold text-white"><Star className="w-4 h-4 text-yellow-400" /> {signatureCounterLabel(moveset)}</span>
                <span className="text-neutral-600">·</span>
                <span className="inline-flex items-center gap-1 text-sm font-bold text-white"><Flame className="w-4 h-4 text-red-400" /> {finisherCounterLabel(moveset)}</span>
                <span className="text-neutral-600">·</span>
                <span className="text-xs text-neutral-400">Super Finisher: {moveset.superFinisher ? moveName(getMoveById(moveset.superFinisher)) : 'not set'}</span>
            </div>
            <div className="grid grid-cols-2 gap-4 mt-3">
                <div>
                    <div className="flex justify-between text-[11px] text-neutral-400 mb-1"><span className="font-bold uppercase">Signature meter</span><span>fills during a match</span></div>
                    <div className="h-2 bg-neutral-800 rounded-full overflow-hidden"><div className="h-full w-0 bg-yellow-400" /></div>
                    <p className="text-[11px] text-neutral-500 mt-1">Fills as you build momentum. A full meter lets you hit a Signature.</p>
                </div>
                <div>
                    <div className="flex justify-between text-[11px] text-neutral-400 mb-1"><span className="font-bold uppercase">Finisher meter — {FINISHER_STOCKS} stocks</span><span>fills during a match</span></div>
                    <div className="flex gap-1">
                        {Array.from({ length: FINISHER_STOCKS }).map((_, i) => (
                            <div key={i} className="flex-1 h-2 bg-neutral-800 rounded-full" />
                        ))}
                    </div>
                    <p className="text-[11px] text-neutral-500 mt-1">Spend 1 stock for a Finisher — or all 3 at once for the Super Finisher.</p>
                </div>
            </div>
        </div>
    );

    const slotsView = !isCombos && !isPaybacks && (
        <div className="flex-1 flex flex-col min-h-0">
            {metersView}
            <div className="p-3 border-b border-neutral-800 flex gap-2 overflow-x-auto">
                {slotsInSubpanel.map((slot) => {
                    const assigned = getMoveById(assignedMoveId(moveset, slot.id));
                    const isActive = activeSlot?.id === slot.id;
                    return (
                        <button
                            key={slot.id}
                            onClick={() => { setActiveSlotId(slot.id); setPreviewMove(null); }}
                            className={`shrink-0 px-3 py-2 rounded-lg text-left border transition-colors ${isActive ? 'text-white border-red-500/60 bg-red-950/40' : 'bg-neutral-900 border-neutral-800 text-neutral-300 hover:bg-neutral-800'}`}
                            title={slot.plain}
                        >
                            <div className="text-xs font-bold uppercase whitespace-nowrap">{slot.label}</div>
                            <div className="text-[11px] text-neutral-400 whitespace-nowrap flex items-center gap-1">
                                {assigned ? moveName(assigned) : 'Empty'}
                                <ChevronRight className="w-3 h-3" />
                            </div>
                        </button>
                    );
                })}
            </div>
            {activeSlot && (
                <div className="px-4 pt-3 pb-1">
                    <p className="text-xs text-neutral-400">{activeSlot.plain}</p>
                </div>
            )}
            <div className="p-3">
                <K2SearchSort
                    search={search}
                    onSearch={setSearch}
                    sortOptions={SORT_OPTIONS}
                    sortId={sortId}
                    onSort={(id: string) => setSortId(id as SortId)}
                    filters={searchSortFilters}
                    placeholder="Search moves..."
                />
            </div>
            <div className="flex-1 flex min-h-0">
                <div className="flex-1 overflow-y-auto p-2 space-y-1">
                    {slotMoves.map((m) => (
                        <div
                            key={m.MoveID}
                            onClick={() => setPreviewMove(m)}
                            onDoubleClick={() => handleAssign(m)}
                            className={`flex items-center justify-between p-3 rounded-lg cursor-pointer transition-colors ${previewMove?.MoveID === m.MoveID ? 'bg-red-900/40 border border-red-500/50' : 'hover:bg-neutral-800 border border-transparent'}`}
                        >
                            <div>
                                <div className="text-sm font-medium text-white">{moveName(m)}</div>
                                <div className="text-xs text-neutral-500">{m.MoveClass} • {typeof m.Power === 'number' ? `${m.Power} PWR • ` : ''}{m.StaminaCost} STM</div>
                            </div>
                            <Play className={`w-4 h-4 ${previewMove?.MoveID === m.MoveID ? 'text-red-400' : 'text-neutral-600'}`} />
                        </div>
                    ))}
                    {slotMoves.length === 0 && (
                        <div className="p-4 text-center text-sm text-neutral-500">No moves fit this slot with these filters — try clearing the search or filters.</div>
                    )}
                </div>
                {moveDetail(previewMove, activeSlot)}
            </div>
        </div>
    );

    const libraryView = (
        <div className="flex-1 flex flex-col min-h-0">
            <div className="p-3 border-b border-neutral-800 flex gap-2 overflow-x-auto">
                {[SUBTABS_MAP['library'][0], ...Array.from(new Set(MOVE_LIBRARY.map((m) => m.MoveClass))).sort()].map((tab) => (
                    <button
                        key={tab}
                        onClick={() => setLibraryClass(tab)}
                        className={`px-3 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider whitespace-nowrap transition-colors ${libraryClass === tab ? 'text-white' : 'bg-neutral-800 text-neutral-400 hover:bg-neutral-700'}`}
                        style={libraryClass === tab ? { background: K2_RED } : undefined}
                    >
                        {tab}
                    </button>
                ))}
            </div>
            <div className="p-3">
                <K2SearchSort
                    search={search}
                    onSearch={setSearch}
                    sortOptions={SORT_OPTIONS}
                    sortId={sortId}
                    onSort={(id: string) => setSortId(id as SortId)}
                    filters={searchSortFilters}
                    placeholder="Search the whole catalogue..."
                />
            </div>
            <div className="flex-1 flex min-h-0">
                <div className="flex-1 overflow-y-auto p-2 space-y-1">
                    {libraryMoves.map((m) => (
                        <div
                            key={m.MoveID}
                            onClick={() => setPreviewMove(m)}
                            className={`flex items-center justify-between p-3 rounded-lg cursor-pointer transition-colors ${previewMove?.MoveID === m.MoveID ? 'bg-red-900/40 border border-red-500/50' : 'hover:bg-neutral-800 border border-transparent'}`}
                        >
                            <div>
                                <div className="text-sm font-medium text-white">{moveName(m)}</div>
                                <div className="text-xs text-neutral-500">{m.MoveClass} • {m.PositionGroup} • {typeof m.Power === 'number' ? `${m.Power} PWR • ` : ''}{m.StaminaCost} STM</div>
                            </div>
                            <Play className={`w-4 h-4 ${previewMove?.MoveID === m.MoveID ? 'text-red-400' : 'text-neutral-600'}`} />
                        </div>
                    ))}
                    {libraryMoves.length === 0 && <div className="p-4 text-center text-sm text-neutral-500">No moves found.</div>}
                </div>
                {moveDetail(previewMove, null)}
            </div>
        </div>
    );

    const twok26View = (
        <div className="flex-1 flex flex-col min-h-0">
            <div className="p-4 border-b border-neutral-800">
                <div className="flex items-center gap-3 flex-wrap">
                    <select
                        value={twok26CharId}
                        onChange={(e) => setTwok26CharId(parseInt(e.target.value, 10))}
                        className="bg-neutral-900 border border-neutral-700 rounded px-3 py-2 text-sm text-white focus:outline-none max-w-xs"
                    >
                        {MOVESET_2K26_ROSTER.map((r) => (
                            <option key={r.char_id} value={r.char_id}>
                                {wrestlerLabel(r)} — {r.slots_assigned}/358 moves
                            </option>
                        ))}
                    </select>
                    <button
                        onClick={handleCopyCurated109}
                        disabled={!twok26Moveset}
                        className="px-3 py-2 text-white rounded text-xs font-bold uppercase tracking-wider transition-colors disabled:opacity-40 hover:brightness-110"
                        style={{ background: K2_RED }}
                    >
                        Copy curated 109 into editor
                    </button>
                    <button
                        onClick={() => setShow2K26(false)}
                        className="px-3 py-2 bg-neutral-800 hover:bg-neutral-700 text-neutral-300 rounded text-xs font-bold uppercase"
                    >
                        Back to editor
                    </button>
                </div>
                {twok26Moveset && (
                    <p className="text-xs text-neutral-400 mt-2">
                        {movesetLabel(twok26Moveset)} — {twok26Moveset.moveset_2k26_shape.slots_assigned} of 358 slots filled in 2K26&apos;s real files
                        · curated 109: {twok26Moveset.moveset_2k26_shape.curated_109_filled}/109
                        · 2K26 charId {twok26Moveset.char_id_2k26}.
                        Moves marked &ldquo;name not in the files yet&rdquo; are real 2K26 moves whose display names live in a string table we haven&apos;t pulled.
                    </p>
                )}
            </div>
            <div className="flex-1 overflow-y-auto p-4 space-y-5">
                {twok26Loading && <div className="text-sm text-neutral-400">Loading the full moveset…</div>}
                {twok26Error && <div className="text-sm text-red-400">Could not load this moveset: {twok26Error}</div>}
                {!twok26Loading && !twok26Error && twok26Groups.map((g) => (
                    <div key={g.situation}>
                        <div className="text-xs font-bold text-neutral-300 uppercase tracking-widest mb-2">
                            {g.situation} · {g.slots.length}
                        </div>
                        <div className="space-y-1">
                            {g.slots.map((s) => (
                                <div key={s.slot} className="flex items-center justify-between px-3 py-2 bg-neutral-900 border border-neutral-800 rounded-lg">
                                    <div className="flex items-center gap-3 min-w-0">
                                        <span className="text-[11px] font-mono text-neutral-500 w-8 shrink-0">#{s.slot}</span>
                                        <span className="text-sm text-white truncate">{s.display_name ?? `Move #${s.move_id}`}</span>
                                        {s.name_status !== 'named' && (
                                            <span className="text-[10px] text-yellow-300 bg-yellow-950/50 border border-yellow-800/50 rounded-full px-2 py-0.5 shrink-0">
                                                {nameStatusLabel(s.name_status)}
                                            </span>
                                        )}
                                    </div>
                                    <span className="text-[11px] text-neutral-500 font-mono shrink-0">ID {s.move_id}</span>
                                </div>
                            ))}
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );

    return (
        <K2Shell title="CUSTOM MOVE-SET" breadcrumb="NORMAL EDIT" prompts={shellPrompts} fullWidth>
            <div className="flex flex-col h-full min-h-[500px] bg-neutral-900">
                {notice && (
                    <div className="flex items-center justify-between px-4 py-2 bg-neutral-950 border-b border-neutral-800 text-xs text-neutral-200">
                        <span>{notice}</span>
                        <button onClick={() => setNotice(null)} className="text-neutral-400 hover:text-white"><X className="w-4 h-4" /></button>
                    </div>
                )}
                {issues.length > 0 && (
                    <div className="px-4 py-2 bg-yellow-950/40 border-b border-yellow-800/40 text-xs text-yellow-200 flex items-start gap-2">
                        <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                        <span>{issues.length} thing{issues.length === 1 ? '' : 's'} to fix in this moveset — {issues[0]}</span>
                    </div>
                )}
                {dnaPanel}
                <div className="flex flex-1 min-h-0">
                    {/* Left list: the 2K categories, exactly like the screenshot. */}
                    <div className="w-52 shrink-0 border-r border-neutral-800 flex flex-col p-2 gap-2">
                        <div className="px-2 py-1 flex items-baseline gap-2">
                            <span className="text-sm font-bold text-white tracking-widest">MOVES</span>
                            <span className="text-[11px] text-neutral-400">{filled.filled}/{filled.total} filled · {MOVE_LIBRARY.length} moves</span>
                        </div>
                        <button
                            onClick={() => setShow2K26((v) => !v)}
                            className={`mx-2 mb-1 px-3 py-2 rounded-lg text-xs font-bold uppercase tracking-wider text-left transition-colors ${show2K26 ? 'text-white' : 'bg-neutral-800 text-neutral-300 hover:bg-neutral-700'}`}
                            style={show2K26 ? { background: K2_RED } : undefined}
                        >
                            2K26 full movesets · 673 wrestlers
                        </button>
                        <div className="flex-1 overflow-y-auto">
                            <K2CategoryList dense items={categoryItems} activeId={categoryId} onSelect={(id: string) => selectCategory(id as Move2KCategoryId)} />
                        </div>
                    </div>
                    {/* Second panel: sub-groups (FRONT / REAR / CARRY...), chains, or payback slots. */}
                    {!isLibrary && !show2K26 && (
                        <div className="w-56 shrink-0 border-r border-neutral-800 p-2 overflow-y-auto">
                            <div className="px-2 pt-1 pb-2">
                                <div className="text-sm font-bold text-white tracking-widest">{category.label}</div>
                                <div className="text-[11px] text-neutral-400 leading-snug">{category.plain}</div>
                            </div>
                            <K2CategoryList items={secondPanelItems} activeId={secondPanelActiveId} onSelect={handleSecondPanelSelect} />
                        </div>
                    )}
                    {/* Main area: slots + move list, combos, paybacks, or the library. */}
                    <div className="flex-1 flex flex-col min-w-0">
                        {show2K26 ? twok26View : isLibrary ? libraryView : isCombos ? combosView : isPaybacks ? paybacksView : slotsView}
                    </div>
                </div>
            </div>
        </K2Shell>
    );
}
