// K2Prompts.tsx — the bottom prompt bar from the 2K screenshots.
//
// A row of controller-style prompts: a coloured circle (or pill for two-letter
// keys like LT/RT) with the button letter inside, then an uppercase label.
// Green = select/confirm, red = back, blue = extra action, yellow = save,
// white = neutral (camera, rotate, zoom). Prompts with an onClick are real
// buttons; without one they are plain labels.
import { K2_PROMPT_COLORS, type K2PromptColor } from './k2Theme';

export interface K2Prompt {
    /** The button shown in the circle, e.g. 'A', 'B', 'X', 'Y', 'LT', 'RT'. */
    key: string;
    /** The action label, shown in uppercase, e.g. 'SELECT'. */
    label: string;
    color?: K2PromptColor;
    onClick?: () => void;
}

export function K2Prompts({ prompts }: { prompts: K2Prompt[] }) {
    if (prompts.length === 0) return null;

    return (
        <div className="flex items-center gap-6 flex-wrap">
            {prompts.map((prompt) => {
                const color = K2_PROMPT_COLORS[prompt.color ?? 'white'];
                const isPill = prompt.key.length > 1;
                const badge = (
                    <span
                        className="inline-flex items-center justify-center font-black shrink-0"
                        style={{
                            color,
                            border: `2px solid ${color}`,
                            borderRadius: isPill ? 5 : '50%',
                            width: isPill ? 'auto' : 22,
                            height: 22,
                            minWidth: 22,
                            padding: isPill ? '0 5px' : 0,
                            fontSize: 11,
                            lineHeight: 1,
                        }}
                    >
                        {prompt.key}
                    </span>
                );
                const label = (
                    <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-white/85">
                        {prompt.label}
                    </span>
                );

                if (prompt.onClick) {
                    return (
                        <button
                            key={`${prompt.key}-${prompt.label}`}
                            type="button"
                            onClick={prompt.onClick}
                            className="flex items-center gap-2 hover:opacity-70 transition-opacity cursor-pointer"
                        >
                            {badge}
                            {label}
                        </button>
                    );
                }

                return (
                    <span key={`${prompt.key}-${prompt.label}`} className="flex items-center gap-2">
                        {badge}
                        {label}
                    </span>
                );
            })}
        </div>
    );
}
