// k2Theme.ts — the WWE 2K look, in one place.
//
// Every screen in the Creation Suite reads its colours from here, so the whole
// suite matches the 2K screenshots: dark navy-black background, white type,
// and one loud red (#e31837) for the selected row, the brand mark, and the
// "accept" moments. Nothing else in the suite should invent its own red.
import type { CSSProperties } from 'react';

/** The 2K red — selected rows, brand mark, accept highlights. */
export const K2_RED = '#e31837';

export const K2_COLORS = {
    red: K2_RED,
    /** Darker red for the far edge of the selected-row gradient. */
    redDark: '#a8122a',
    /** The glow that bleeds off a selected row. */
    redGlow: 'rgba(227, 24, 55, 0.55)',
    /** Page background — near-black with a blue tint. */
    bg: '#0a0a0f',
    /** The full-page background wash (dark navy fading to black). */
    bgGradient: 'linear-gradient(180deg, #14141f 0%, #0a0a0f 55%, #050508 100%)',
    /** Panel background (cards, list rows). */
    panel: '#14141d',
    /** Darker panel (icon boxes, counters). */
    panelDark: '#0d0d14',
    /** Thin border around panels and rows. */
    panelBorder: 'rgba(255, 255, 255, 0.08)',
    /** Unselected list row. */
    row: '#16161f',
    /** Unselected list row on hover. */
    rowHover: '#1e1e2b',
    /** Main text. */
    text: '#f5f5f7',
    /** Secondary text (counts, sublabels). */
    muted: '#9a9aa8',
    /** Faint text (hints, empty states). */
    faint: '#6b6b78',
} as const;

/**
 * Controller-prompt button colours, exactly as 2K uses them at the bottom of
 * every screen: green = confirm/select, red = back, blue = extra action,
 * yellow = save, white = neutral (camera, rotate, zoom).
 */
export const K2_PROMPT_COLORS = {
    green: '#3fae5a',
    red: '#e31837',
    blue: '#2e9bd6',
    yellow: '#f5c518',
    white: '#e8e8ec',
} as const;

export type K2PromptColor = keyof typeof K2_PROMPT_COLORS;

/** The selected-row look: red gradient fill with a glow, like 2K's list. */
export const K2_SELECTED_ROW: CSSProperties = {
    background: 'linear-gradient(90deg, #c8102e 0%, #e31837 45%, #b3122c 100%)',
    boxShadow: '0 0 24px rgba(227, 24, 55, 0.55), inset 0 1px 0 rgba(255, 255, 255, 0.25), inset 0 -1px 0 rgba(0, 0, 0, 0.35)',
    border: '1px solid rgba(255, 255, 255, 0.35)',
};

/** The faint diagonal texture 2K puts on its dark list rows. */
export const K2_ROW_TEXTURE =
    'repeating-linear-gradient(115deg, transparent 0 14px, rgba(255, 255, 255, 0.02) 14px 15px)';
