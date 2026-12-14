// PersonasScreen.tsx — the PERSONAS screen from the 2K screenshot.
//
// A 3x2 grid of persona cards on the left; the big preview of the selected
// persona lives on the right (the parent renders it through the shell's
// preview area, same as every other screen here).
//
// A persona is an alternate look for the SAME wrestler with its OWN moveset —
// Bannon's persona-slot design (WWE-style: one character, different moveset
// per persona). The grid gets search + sort from the start, so a long persona
// list never turns into 2K's endless scrolling.
import { useMemo, useState } from 'react';
import { Plus, User } from 'lucide-react';
import { K2SearchSort } from './K2SearchSort';
import { K2_COLORS, K2_RED } from './k2Theme';

export interface Persona {
    id: string;
    name: string;
    /** Which look this persona wears, e.g. "Ring Attire 1". */
    attireLabel: string;
    /** The moveset this persona fights with. */
    movesetId: string;
    /** Optional portrait for the card. */
    thumbnail?: string;
    /** Friendly moveset name shown on the card (falls back to movesetId). */
    movesetName?: string;
}

export function PersonasScreen({
    personas,
    activeId,
    onSelect,
    onAdd,
}: {
    personas: Persona[];
    activeId: string;
    onSelect: (id: string) => void;
    /** When provided, an "add persona" card appears at the end of the grid. */
    onAdd?: () => void;
}) {
    const [search, setSearch] = useState('');
    const [sortId, setSortId] = useState('default');

    const visible = useMemo(() => {
        const query = search.trim().toLowerCase();
        const filtered =
            query.length === 0
                ? [...personas]
                : personas.filter(
                      (p) =>
                          p.name.toLowerCase().includes(query) ||
                          p.attireLabel.toLowerCase().includes(query) ||
                          (p.movesetName ?? p.movesetId).toLowerCase().includes(query),
                  );
        if (sortId === 'az') {
            filtered.sort((a, b) => a.name.localeCompare(b.name));
        }
        return filtered;
    }, [personas, search, sortId]);

    return (
        <div className="flex flex-col gap-4">
            <K2SearchSort
                search={search}
                onSearch={setSearch}
                sortOptions={[
                    { id: 'default', label: 'Default order' },
                    { id: 'az', label: 'Name A–Z' },
                ]}
                sortId={sortId}
                onSort={setSortId}
                filters={[]}
                placeholder="Search personas..."
            />

            {visible.length === 0 && personas.length === 0 ? (
                <p className="text-xs text-neutral-400 leading-relaxed">
                    No personas yet. A persona is an alternate look for this wrestler with its own
                    moveset — add one to start.
                </p>
            ) : visible.length === 0 ? (
                <p className="text-xs text-neutral-400 leading-relaxed">
                    No personas match that search.
                </p>
            ) : null}

            <div className="grid grid-cols-3 gap-3">
                {visible.map((persona) => {
                    const selected = persona.id === activeId;
                    return (
                        <button
                            key={persona.id}
                            type="button"
                            onClick={() => onSelect(persona.id)}
                            className="flex flex-col text-left cursor-pointer transition-all"
                            style={{
                                backgroundColor: selected ? '#3d0a14' : K2_COLORS.panelDark,
                                border: selected ? `1px solid ${K2_RED}` : `1px solid ${K2_COLORS.panelBorder}`,
                                boxShadow: selected ? '0 0 20px rgba(227, 24, 55, 0.5)' : 'none',
                            }}
                        >
                            <span
                                className="relative block aspect-square w-full overflow-hidden"
                                style={{
                                    background: selected
                                        ? 'radial-gradient(ellipse at center, rgba(227,24,55,0.35) 0%, rgba(0,0,0,0.6) 75%)'
                                        : 'radial-gradient(ellipse at center, rgba(255,255,255,0.08) 0%, rgba(0,0,0,0.6) 75%)',
                                }}
                            >
                                {persona.thumbnail ? (
                                    <img
                                        src={persona.thumbnail}
                                        alt=""
                                        className="absolute inset-0 w-full h-full object-cover"
                                    />
                                ) : (
                                    <span className="absolute inset-0 flex items-center justify-center">
                                        <User className="w-12 h-12 text-white/40" strokeWidth={1.25} />
                                    </span>
                                )}
                            </span>
                            <span className="px-2.5 py-2 block">
                                <span className="block text-[12px] font-black uppercase tracking-wide text-white truncate">
                                    {persona.name}
                                </span>
                                <span className="block text-[10px] font-bold uppercase tracking-wider text-neutral-400 truncate mt-0.5">
                                    {persona.attireLabel}
                                </span>
                                <span className="block text-[10px] font-bold uppercase tracking-wider text-neutral-500 truncate">
                                    {persona.movesetName ?? persona.movesetId}
                                </span>
                            </span>
                        </button>
                    );
                })}

                {onAdd && (
                    <button
                        type="button"
                        onClick={onAdd}
                        className="flex flex-col items-center justify-center gap-2 aspect-square cursor-pointer hover:border-white/40 transition-colors"
                        style={{ border: `1px dashed ${K2_COLORS.panelBorder}`, backgroundColor: 'transparent' }}
                    >
                        <Plus className="w-7 h-7 text-white/50" />
                        <span className="text-[10px] font-black uppercase tracking-widest text-neutral-400">
                            Add persona
                        </span>
                    </button>
                )}
            </div>

            <p className="text-[11px] text-neutral-500 leading-relaxed">
                Each persona is the same wrestler with a different look and its own moveset. The
                moveset link is stored per persona; wiring each persona to its own moveset editor
                is the next step.
            </p>
        </div>
    );
}
