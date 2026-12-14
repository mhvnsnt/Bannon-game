// K2Options.tsx — Bannon's Options screen, in 2K26's Options shape:
// tabbed Gameplay / Presentation / Balancing / Controls / Audio, the way
// 2K26's Options > Gameplay / Presentation / Balancing tabs are laid out.
//
// 2K26 UI pull (workstream 4 of the FULL 2K26 PULL), 2026-11-20.
//
// Rows come from K26_SETTINGS_SCHEMA (src/data/wwe2k26_ui.ts). A row Bannon
// actually applies is a live control (cycle / toggle / slider); a row
// Bannon does not have yet is dimmed with its honest reason — the schema is
// the map for later lanes, not a set of fake controls. Values live in the
// parent (GameClient): it owns the localStorage copy and posts engine-side
// changes to the iframe as BANNON_SET_SETTINGS.
import { useState } from 'react';
import { K26_SETTINGS_SCHEMA, type K26Setting } from '../../data/wwe2k26_ui';
import { K2_COLORS, K2_RED, K2_SELECTED_ROW } from './k2Theme';
import { K2Shell } from './K2Shell';

export type K26SettingsValues = Record<string, string | boolean | number>;

const TABS = ['Gameplay', 'Presentation', 'Balancing', 'Controls', 'Audio'] as const;
type Tab = (typeof TABS)[number];

function statusLabel(s: K26Setting): string | null {
  if (s.status === 'wired') return null;
  if (s.status === 'planned') return 'Stored — not applied yet';
  return 'Not in Bannon';
}

function Row({
  setting,
  value,
  onChange,
}: {
  setting: K26Setting;
  value: string | boolean | number;
  onChange: (id: string, value: string | boolean | number) => void;
}) {
  const live = setting.status === 'wired';
  const label = statusLabel(setting);
  return (
    <div
      className="rounded-md px-4 py-3 flex items-center justify-between gap-4"
      style={{
        background: K2_COLORS.row,
        border: `1px solid ${K2_COLORS.panelBorder}`,
        opacity: live ? 1 : 0.55,
      }}
      title={setting.binding.apply}
    >
      <div className="min-w-0">
        <div className="text-[14px] font-black uppercase tracking-wider text-white leading-tight">
          {setting.label}
        </div>
        <div className="text-[11px] font-bold leading-snug mt-0.5" style={{ color: K2_COLORS.muted }}>
          {label ?? setting.binding.apply}
        </div>
      </div>
      <div className="shrink-0 flex items-center gap-2">
        {setting.type === 'toggle' && (
          <button
            type="button"
            disabled={!live}
            onClick={() => onChange(setting.id, !value)}
            className="px-3 py-1.5 rounded text-[12px] font-black uppercase tracking-wider"
            style={
              // A dimmed row never shows the red ON — red means "live and
              // on", and a not-in-Bannon row must not read as enabled.
              live && value
                ? { ...K2_SELECTED_ROW, color: '#fff' }
                : { background: K2_COLORS.panelDark, color: K2_COLORS.muted, border: `1px solid ${K2_COLORS.panelBorder}` }
            }
          >
            {value ? 'On' : 'Off'}
          </button>
        )}
        {setting.type === 'cycle' && setting.options && (
          <button
            type="button"
            disabled={!live}
            onClick={() => {
              const opts = setting.options as string[];
              const ix = opts.indexOf(String(value));
              onChange(setting.id, opts[(ix + 1) % opts.length]);
            }}
            className="px-3 py-1.5 rounded text-[12px] font-black uppercase tracking-wider"
            style={{ background: K2_COLORS.panelDark, color: '#fff', border: `1px solid ${K2_COLORS.panelBorder}` }}
          >
            {String(value)} {live ? '▸' : ''}
          </button>
        )}
        {setting.type === 'slider' && (
          <span className="flex items-center gap-2">
            <input
              type="range"
              min={setting.min ?? 0}
              max={setting.max ?? 100}
              value={Number(value)}
              disabled={!live}
              onChange={(e) => onChange(setting.id, Number(e.target.value))}
              className="w-28 accent-[#e31837]"
            />
            <span className="text-[12px] font-black w-8 text-right" style={{ color: K2_COLORS.text }}>
              {Number(value)}
            </span>
          </span>
        )}
      </div>
    </div>
  );
}

export function K2Options({
  values,
  onChange,
  onBack,
}: {
  values: K26SettingsValues;
  onChange: (id: string, value: string | boolean | number) => void;
  onBack: () => void;
}) {
  const [tab, setTab] = useState<Tab>('Gameplay');
  const rows = K26_SETTINGS_SCHEMA.filter((s) => s.tab === tab);
  return (
    <K2Shell
      title="Options"
      breadcrumb="EXTRAS / OPTIONS"
      brandSuffix={null}
      fullWidth
      prompts={[
        { key: 'A', color: 'green', label: 'Change' },
        { key: 'B', color: 'red', label: 'Back', onClick: onBack },
        { key: 'Y', color: 'yellow', label: 'Settings save as you change them' },
      ]}
    >
      <div className="flex gap-2 mb-4 flex-wrap">
        {TABS.map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className="px-4 py-2 rounded text-[12px] font-black uppercase tracking-widest"
            style={
              t === tab
                ? { ...K2_SELECTED_ROW, color: '#fff' }
                : { background: K2_COLORS.panel, color: K2_COLORS.muted, border: `1px solid ${K2_COLORS.panelBorder}` }
            }
          >
            {t}
          </button>
        ))}
      </div>
      <div className="space-y-2 pb-2">
        {rows.map((s) => (
          <Row
            key={s.id}
            setting={s}
            value={values[s.id] ?? s.default}
            onChange={onChange}
          />
        ))}
        {rows.length === 0 && (
          <div className="text-[13px] font-bold" style={{ color: K2_COLORS.faint }}>
            No settings on this tab yet.
          </div>
        )}
      </div>
    </K2Shell>
  );
}
