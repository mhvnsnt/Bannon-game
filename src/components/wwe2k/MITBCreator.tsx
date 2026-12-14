/**
 * MITBCreator — the Custom Money In The Bank creator, WWE 2K style.
 *
 * Build your own version of the briefcase: its colors, what it's made of,
 * the logos on it, and which championship it goes with. The winner of the
 * ladder match carries this case — and can cash it in for a title shot
 * any time, anywhere.
 *
 * Saved briefcases live in localStorage under 'bannon_mitb_v1' so the
 * Community Creations hub can list and share them.
 */

import { useMemo, useState } from 'react';
import { Briefcase, Crown, Palette, Save, Trash2 } from 'lucide-react';
import { K2Shell } from './K2Shell';
import { K2CategoryList } from './K2CategoryList';
import { K2SearchSort } from './K2SearchSort';
import { K2_RED } from './k2Theme';

export interface MitbCase {
  kind: 'mitb';
  id: string;
  name: string;
  creator: string;
  tags: string[];
  updatedAt: number;
  caseColor: string;
  trimColor: string;
  material: string;
  latchStyle: string;
  logoGroupId: string;
  championshipId: string;
  engraving: string;
}

const STORAGE_KEY = 'bannon_mitb_v1';

const MATERIALS = [
  { id: 'leather', label: 'Leather', desc: 'Classic. Looks like the real thing.' },
  { id: 'metal', label: 'Brushed Metal', desc: 'Cold, hard, industrial.' },
  { id: 'carbon', label: 'Carbon Fiber', desc: 'Dark weave, modern and light.' },
  { id: 'gold', label: 'Gold Plated', desc: 'Shiny. Says "champion" before you open it.' },
  { id: 'croc', label: 'Crocodile Skin', desc: 'Expensive-looking, textured.' },
];

const LATCH_STYLES = ['Classic Clasp', 'Combination Lock', 'Gold Buckles', 'Magnetic Seal'];

const BUILTIN_TITLES = [
  { id: 'title-world', name: 'World Championship' },
  { id: 'title-kings', name: 'Kings Road Championship' },
  { id: 'title-inter', name: 'Intercontinental Championship' },
  { id: 'title-tag', name: 'Tag Team Championship' },
  { id: 'title-women', name: "Women's Championship" },
];

function newId(): string {
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

function loadAll(): MitbCase[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveAll(items: MitbCase[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  } catch {
    // Storage full — the save is lost.
  }
}

function loadNamed(key: string): { id: string; name: string }[] {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((x) => x && typeof x.id === 'string' && typeof x.name === 'string');
  } catch {
    return [];
  }
}

function creatorName(): string {
  return localStorage.getItem('bannon_creator_name') || 'You';
}

function blankCase(): MitbCase {
  return {
    kind: 'mitb',
    id: newId(),
    name: 'New Briefcase',
    creator: creatorName(),
    tags: [],
    updatedAt: Date.now(),
    caseColor: '#1a1a1a',
    trimColor: '#ffd700',
    material: 'leather',
    latchStyle: 'Classic Clasp',
    logoGroupId: 'none',
    championshipId: 'title-world',
    engraving: 'MONEY IN THE BANK',
  };
}

type Section = 'case' | 'colors' | 'logos' | 'title' | 'saved';

const SECTIONS: { id: Section; label: string; sublabel: string }[] = [
  { id: 'case', label: 'Case', sublabel: 'Material + latches' },
  { id: 'colors', label: 'Colors', sublabel: 'Case + trim' },
  { id: 'logos', label: 'Logos', sublabel: 'What is on the case' },
  { id: 'title', label: 'Title', sublabel: 'Which championship it goes with' },
  { id: 'saved', label: 'Saved', sublabel: 'Your briefcases' },
];

const SORT_OPTIONS = [
  { id: 'name-asc', label: 'Name A–Z' },
  { id: 'name-desc', label: 'Name Z–A' },
  { id: 'newest', label: 'Newest first' },
  { id: 'oldest', label: 'Oldest first' },
];

export function MITBCreator() {
  const [draft, setDraft] = useState<MitbCase>(blankCase);
  const [section, setSection] = useState<Section>('case');
  const [saved, setSaved] = useState<MitbCase[]>(loadAll);
  const [saveTags, setSaveTags] = useState('');
  const [search, setSearch] = useState('');
  const [sortId, setSortId] = useState('newest');
  const [notice, setNotice] = useState('');

  const imageGroups = useMemo(() => loadNamed('bannon_image_groups_v1'), [section]);
  const customTitles = useMemo(() => loadNamed('bannon_championship_v1'), [section]);
  const patch = (p: Partial<MitbCase>) => setDraft((d) => ({ ...d, ...p }));

  const saveCurrent = () => {
    const tags = saveTags.split(',').map((t) => t.trim()).filter(Boolean);
    const item: MitbCase = { ...draft, creator: creatorName(), tags, updatedAt: Date.now() };
    const next = [...saved.filter((s) => s.id !== item.id), item];
    saveAll(next);
    setSaved(next);
    setDraft(item);
    setNotice(`Saved "${item.name}".`);
    setTimeout(() => setNotice(''), 3000);
  };

  const loadSaved = (item: MitbCase) => {
    setDraft(item);
    setSaveTags(item.tags.join(', '));
    setSection('case');
  };

  const deleteSaved = (id: string) => {
    const next = saved.filter((s) => s.id !== id);
    saveAll(next);
    setSaved(next);
  };

  const filteredSaved = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = saved.filter((s) => {
      if (!q) return true;
      return (
        s.name.toLowerCase().includes(q) ||
        s.creator.toLowerCase().includes(q) ||
        s.tags.some((t) => t.toLowerCase().includes(q))
      );
    });
    const sorted = [...list];
    if (sortId === 'name-asc') sorted.sort((a, b) => a.name.localeCompare(b.name));
    if (sortId === 'name-desc') sorted.sort((a, b) => b.name.localeCompare(a.name));
    if (sortId === 'newest') sorted.sort((a, b) => b.updatedAt - a.updatedAt);
    if (sortId === 'oldest') sorted.sort((a, b) => a.updatedAt - b.updatedAt);
    return sorted;
  }, [saved, search, sortId]);

  const material = MATERIALS.find((m) => m.id === draft.material);
  const titleName =
    BUILTIN_TITLES.find((t) => t.id === draft.championshipId)?.name ??
    customTitles.find((t) => t.id === draft.championshipId)?.name ??
    'No title picked';
  const logoGroup = imageGroups.find((g) => g.id === draft.logoGroupId);

  const preview = (
    <div className="space-y-3">
      <div className="rounded-lg border border-neutral-800 bg-neutral-950 p-4">
        <div className="text-[10px] font-bold uppercase tracking-widest text-neutral-500">Briefcase preview</div>
        {/* Simple briefcase drawing: body + handle + trim + engraving */}
        <div className="mt-3 flex flex-col items-center">
          <div
            className="w-24 h-3 rounded-t-lg border-2 border-b-0"
            style={{ borderColor: draft.trimColor, background: draft.caseColor }}
          />
          <div
            className="w-44 h-28 rounded-md border-2 flex flex-col items-center justify-center gap-1 px-3 text-center"
            style={{ background: draft.caseColor, borderColor: draft.trimColor }}
          >
            <Briefcase className="w-6 h-6" style={{ color: draft.trimColor }} />
            <span className="text-[10px] font-bold uppercase tracking-widest" style={{ color: draft.trimColor }}>
              {draft.engraving || 'MONEY IN THE BANK'}
            </span>
            {logoGroup && (
              <span className="text-[9px] text-white/70">Logo: {logoGroup.name}</span>
            )}
          </div>
          <div className="mt-1 flex gap-6">
            <div className="w-4 h-3 rounded-sm" style={{ background: draft.trimColor }} />
            <div className="w-4 h-3 rounded-sm" style={{ background: draft.trimColor }} />
          </div>
        </div>
        <div className="mt-3 space-y-1 text-xs text-neutral-300">
          <div>{draft.name}</div>
          <div className="text-neutral-500">
            {material ? material.label : draft.material} · {draft.latchStyle}
          </div>
          <div className="flex items-center gap-1.5 text-neutral-400">
            <Crown className="w-3.5 h-3.5" style={{ color: K2_RED }} />
            Cashes in for: {titleName}
          </div>
        </div>
      </div>
      <p className="text-[11px] leading-relaxed text-neutral-500">
        The case is a flat preview for now — the 3D briefcase the winner carries
        uses these same colors, material, and logos in the game.
      </p>
    </div>
  );

  return (
    <K2Shell
      panelWidth={760}
      title="CUSTOM MONEY IN THE BANK"
      breadcrumb="Creations / Money in the Bank"
      preview={preview}
      prompts={[
        { key: 'A', label: 'Save briefcase', color: 'green', onClick: saveCurrent },
        { key: 'Y', label: 'New briefcase', color: 'yellow', onClick: () => { setDraft(blankCase()); setSaveTags(''); } },
        { key: 'B', label: 'Back', color: 'red' },
      ]}
    >
      <div className="flex gap-4">
        <div className="w-64 shrink-0">
          <K2CategoryList
            items={SECTIONS.map((s) => ({ id: s.id, label: s.label, sublabel: s.sublabel }))}
            activeId={section}
            onSelect={(id: string) => setSection(id as Section)}
          />
        </div>

        <div className="flex-1 min-w-0 space-y-4">
          {notice && (
            <div className="rounded bg-emerald-900/40 border border-emerald-700 px-3 py-2 text-xs font-bold text-emerald-200">
              {notice}
            </div>
          )}

          {section === 'case' && (
            <div className="space-y-4">
              <label className="block">
                <span className="text-xs font-bold uppercase tracking-widest text-neutral-400">Briefcase name</span>
                <input
                  value={draft.name}
                  onChange={(e) => patch({ name: e.target.value })}
                  placeholder="e.g. The Golden Case"
                  className="mt-1 w-full rounded border border-neutral-700 bg-neutral-900 px-3 py-2 text-sm text-white placeholder:text-neutral-500"
                />
              </label>
              <div>
                <h3 className="text-xs font-bold uppercase tracking-widest text-neutral-400 mb-2">Material</h3>
                <div className="space-y-1">
                  {MATERIALS.map((m) => (
                    <button
                      key={m.id}
                      onClick={() => patch({ material: m.id })}
                      className={`w-full text-left px-3 py-2 rounded border transition-colors ${
                        draft.material === m.id
                          ? 'bg-red-600/20 border-red-600 text-white'
                          : 'border-neutral-800 bg-neutral-950 text-neutral-300 hover:border-neutral-700'
                      }`}
                    >
                      <span className="text-sm font-bold">{m.label}</span>
                      <span className="block text-xs text-neutral-400">{m.desc}</span>
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <h3 className="text-xs font-bold uppercase tracking-widest text-neutral-400 mb-2">Latch style</h3>
                <div className="flex flex-wrap gap-2">
                  {LATCH_STYLES.map((l) => (
                    <button
                      key={l}
                      onClick={() => patch({ latchStyle: l })}
                      className={`px-3 py-1.5 rounded border text-sm font-bold transition-colors ${
                        draft.latchStyle === l
                          ? 'bg-red-600/20 border-red-600 text-white'
                          : 'border-neutral-800 bg-neutral-950 text-neutral-300 hover:border-neutral-700'
                      }`}
                    >
                      {l}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {section === 'colors' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <label className="block rounded-lg border border-neutral-800 bg-neutral-950 p-3">
                <span className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-neutral-400">
                  <Palette className="w-3.5 h-3.5" style={{ color: K2_RED }} /> Case color
                </span>
                <input
                  type="color"
                  value={draft.caseColor}
                  onChange={(e) => patch({ caseColor: e.target.value })}
                  className="mt-2 block h-10 w-full cursor-pointer rounded bg-transparent"
                />
              </label>
              <label className="block rounded-lg border border-neutral-800 bg-neutral-950 p-3">
                <span className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-neutral-400">
                  <Palette className="w-3.5 h-3.5" style={{ color: K2_RED }} /> Trim color
                </span>
                <input
                  type="color"
                  value={draft.trimColor}
                  onChange={(e) => patch({ trimColor: e.target.value })}
                  className="mt-2 block h-10 w-full cursor-pointer rounded bg-transparent"
                />
              </label>
            </div>
          )}

          {section === 'logos' && (
            <div className="space-y-4">
              <div className="rounded-lg border border-neutral-800 bg-neutral-950 p-3 space-y-2">
                <label className="block text-xs font-bold uppercase tracking-widest text-neutral-400">
                  Logo — from your image groups
                </label>
                <select
                  value={draft.logoGroupId}
                  onChange={(e) => patch({ logoGroupId: e.target.value })}
                  className="w-full rounded border border-neutral-700 bg-neutral-900 px-2 py-2 text-sm text-white"
                >
                  <option value="none">No logo</option>
                  {imageGroups.map((g) => (
                    <option key={g.id} value={g.id}>{g.name}</option>
                  ))}
                </select>
                <p className="text-[11px] text-neutral-500">
                  Logos come from the Image Creator — group your uploaded images there, then
                  pick the group here.
                </p>
              </div>
              <label className="block">
                <span className="text-xs font-bold uppercase tracking-widest text-neutral-400">
                  Engraving — the words stamped on the case
                </span>
                <input
                  value={draft.engraving}
                  onChange={(e) => patch({ engraving: e.target.value })}
                  placeholder="MONEY IN THE BANK"
                  className="mt-1 w-full rounded border border-neutral-700 bg-neutral-900 px-3 py-2 text-sm text-white placeholder:text-neutral-500"
                />
              </label>
            </div>
          )}

          {section === 'title' && (
            <div className="space-y-3">
              <p className="text-sm text-neutral-400">
                Which championship this case cashes in for. Pick a built-in title, or one
                of your own custom championships (Championship Creator).
              </p>
              <div className="space-y-1">
                <div className="text-xs font-bold uppercase tracking-widest text-neutral-500 pt-1">Built-in titles</div>
                {BUILTIN_TITLES.map((t) => (
                  <button
                    key={t.id}
                    onClick={() => patch({ championshipId: t.id })}
                    className={`w-full text-left px-3 py-2 rounded border transition-colors ${
                      draft.championshipId === t.id
                        ? 'bg-red-600/20 border-red-600 text-white'
                        : 'border-neutral-800 bg-neutral-950 text-neutral-300 hover:border-neutral-700'
                    }`}
                  >
                    <span className="flex items-center gap-2 text-sm font-bold">
                      <Crown className="w-4 h-4" style={{ color: K2_RED }} /> {t.name}
                    </span>
                  </button>
                ))}
                {customTitles.length > 0 && (
                  <>
                    <div className="text-xs font-bold uppercase tracking-widest text-neutral-500 pt-2">My custom championships</div>
                    {customTitles.map((t) => (
                      <button
                        key={t.id}
                        onClick={() => patch({ championshipId: t.id })}
                        className={`w-full text-left px-3 py-2 rounded border transition-colors ${
                          draft.championshipId === t.id
                            ? 'bg-red-600/20 border-red-600 text-white'
                            : 'border-neutral-800 bg-neutral-950 text-neutral-300 hover:border-neutral-700'
                        }`}
                      >
                        <span className="flex items-center gap-2 text-sm font-bold">
                          <Crown className="w-4 h-4" style={{ color: K2_RED }} /> {t.name}
                        </span>
                      </button>
                    ))}
                  </>
                )}
              </div>
            </div>
          )}

          {section === 'saved' && (
            <div className="space-y-4">
              <div className="rounded-lg border border-neutral-800 bg-neutral-950 p-3 space-y-2">
                <div className="text-xs font-bold uppercase tracking-widest text-neutral-400">
                  Save this briefcase
                </div>
                <input
                  value={saveTags}
                  onChange={(e) => setSaveTags(e.target.value)}
                  placeholder="Tags, comma separated — e.g. gold, ladder"
                  className="w-full rounded border border-neutral-700 bg-neutral-900 px-3 py-2 text-sm text-white placeholder:text-neutral-500"
                />
                <button
                  onClick={saveCurrent}
                  className="flex items-center gap-2 rounded bg-red-600 px-4 py-2 text-xs font-bold uppercase tracking-widest text-white hover:bg-red-500"
                >
                  <Save className="w-4 h-4" /> Save briefcase
                </button>
              </div>
              <K2SearchSort
                search={search}
                onSearch={setSearch}
                sortOptions={SORT_OPTIONS}
                sortId={sortId}
                onSort={setSortId}
                placeholder="Search saved briefcases by name, creator, or tag…"
                filters={[]}
              />
              <div className="space-y-1">
                {filteredSaved.map((s) => (
                  <div key={s.id} className="flex items-center justify-between rounded border border-neutral-800 bg-neutral-950 px-3 py-2">
                    <button onClick={() => loadSaved(s)} className="text-left flex-1 min-w-0">
                      <span className="text-sm font-bold text-white">{s.name}</span>
                      <span className="ml-2 text-xs text-neutral-500">by {s.creator}</span>
                      {s.tags.length > 0 && (
                        <span className="block text-[11px] text-neutral-500 truncate">
                          {s.tags.map((t) => `#${t}`).join(' ')}
                        </span>
                      )}
                    </button>
                    <button
                      onClick={() => deleteSaved(s.id)}
                      className="ml-3 p-1 text-neutral-500 hover:text-red-400"
                      title="Delete this briefcase"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
                {filteredSaved.length === 0 && (
                  <p className="text-sm text-neutral-500 py-4">
                    {saved.length === 0
                      ? 'No saved briefcases yet — build one and save it here.'
                      : 'No saved briefcases match that search.'}
                  </p>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </K2Shell>
  );
}
