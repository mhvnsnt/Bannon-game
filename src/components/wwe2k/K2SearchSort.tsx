// K2SearchSort.tsx — search + sort + filter bar.
//
// THIS IS THE FLAW FIX. 2K's lists have no sorting and endless scrolling —
// players complain about it constantly (pick someone, change your mind, get
// kicked back to the top of an unfiltered list). Every long list in Bannon
// gets search + sort + filter from the start, so that never happens here.
import { ArrowUpDown, Search } from 'lucide-react';
import { K2_COLORS } from './k2Theme';

export interface K2SortOption {
    id: string;
    label: string;
}

export interface K2Filter {
    id: string;
    label: string;
    options: { id: string; label: string }[];
    value: string;
    onChange: (value: string) => void;
}

export function K2SearchSort({
    search,
    onSearch,
    sortOptions,
    sortId,
    onSort,
    filters,
    placeholder,
}: {
    search: string;
    onSearch: (value: string) => void;
    sortOptions: K2SortOption[];
    sortId: string;
    onSort: (id: string) => void;
    filters: K2Filter[];
    placeholder?: string;
}) {
    const selectStyle = {
        backgroundColor: K2_COLORS.panelDark,
        border: `1px solid ${K2_COLORS.panelBorder}`,
        color: K2_COLORS.text,
    } as const;

    return (
        <div className="flex flex-col gap-2">
            <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-500 pointer-events-none" />
                <input
                    type="text"
                    value={search}
                    onChange={(e) => onSearch(e.target.value)}
                    placeholder={placeholder ?? 'Search...'}
                    className="w-full rounded-none pl-9 pr-3 py-2 text-sm text-white placeholder:text-neutral-500 focus:outline-none"
                    style={{
                        backgroundColor: K2_COLORS.panelDark,
                        border: `1px solid ${K2_COLORS.panelBorder}`,
                    }}
                    onFocus={(e) => {
                        e.currentTarget.style.borderColor = K2_COLORS.red;
                    }}
                    onBlur={(e) => {
                        e.currentTarget.style.borderColor = K2_COLORS.panelBorder;
                    }}
                />
            </div>

            {(sortOptions.length > 0 || filters.length > 0) && (
                <div className="flex flex-wrap gap-2">
                    {sortOptions.length > 0 && (
                        <label className="flex items-center gap-2">
                            <span className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-widest text-neutral-400">
                                <ArrowUpDown className="w-3 h-3" /> Sort
                            </span>
                            <select
                                value={sortId}
                                onChange={(e) => onSort(e.target.value)}
                                className="px-2 py-1.5 text-xs font-bold uppercase tracking-wider focus:outline-none cursor-pointer"
                                style={selectStyle}
                            >
                                {sortOptions.map((option) => (
                                    <option key={option.id} value={option.id}>
                                        {option.label}
                                    </option>
                                ))}
                            </select>
                        </label>
                    )}

                    {filters.map((filter) => (
                        <label key={filter.id} className="flex items-center gap-2">
                            <span className="text-[10px] font-bold uppercase tracking-widest text-neutral-400">
                                {filter.label}
                            </span>
                            <select
                                value={filter.value}
                                onChange={(e) => filter.onChange(e.target.value)}
                                className="px-2 py-1.5 text-xs font-bold uppercase tracking-wider focus:outline-none cursor-pointer"
                                style={selectStyle}
                            >
                                {filter.options.map((option) => (
                                    <option key={option.id} value={option.id}>
                                        {option.label}
                                    </option>
                                ))}
                            </select>
                        </label>
                    ))}
                </div>
            )}
        </div>
    );
}
