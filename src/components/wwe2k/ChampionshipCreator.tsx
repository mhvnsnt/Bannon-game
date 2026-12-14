/**
 * ChampionshipCreator — the Custom Championship creator, WWE 2K style.
 *
 * Build your own title belt: the strap, the big front plate, the two side
 * plates, the title's name, and the nameplate that carries the champion's
 * name. The MITB Creator reads your saved championships — a briefcase can
 * cash in for one of these.
 *
 * Saved championships live in localStorage under 'bannon_championship_v1' so
 * the Community Creations hub can list and share them.
 */

import { useMemo, useState } from 'react';
import { Crown, Gem, Medal, Save, Trash2 } from 'lucide-react';
import { K2Shell } from './K2Shell';
import { K2CategoryList } from './K2CategoryList';
import { K2SearchSort } from './K2SearchSort';
import { K2_RED } from './k2Theme';

export interface Championship {
  kind: 'championship';
  id: string;
  name: string;
  creator: string;
  tags: string[];
  updatedAt: number;
  strapColor: string;
  strapMaterial: string;
  frontPlateShape: string;
  frontPlateMetal: string;
  frontPlateText: string;
  sidePlateDesign: string;
  sidePlateMetal: string;
  gemColor: string;
  nameplate: string;
  logoGroupId: string;
}

const STORAGE_KEY = 'bannon_championship_v1'; // gitleaks:allow — localStorage key name, not a credential

const STRAP_MATERIALS = [
  { id: 'leather', label: 'Leather', desc: 'Classic belt leather.' },
  { id: 'suede', label: 'Suede', desc: 'Soft, matte finish.' },
  { id: 'snakeskin', label: 'Snakeskin', desc: 'Textured, flashy.' },
  { id: 'metal-mesh', label: 'Metal Mesh', desc: 'A chain-link strap.' },
];

const PLATE_SHAPES = [
  { id: 'round', label: 'Round', desc: 'The classic big circle plate.' },
  { id: 'shield', label: 'Shield', desc: 'A crest shape, like a coat of arms.' },
  { id: 'eagle', label: 'Eagle', desc: 'Wings spread across the belt.' },
  { id: 'star', label: 'Star', desc: 'A big five-point star.' },
  { id: 'octagon', label: 'Octagon', desc: 'Eight-sided, modern and sharp.' },
  { id: 'crown', label: 'Crown', desc: 'A crown-shaped plate.' },
];

const PLATE_METALS = [
  { id: 'gold', label: 'Gold', color: '#ffd700' },
  { id: 'silver', label: 'Silver', color: '#c0c0c0' },
  { id: 'bronze', label: 'Bronze', color: '#cd7f32' },
  { id: 'black', label: 'Black Chrome', color: '#222222' },
  { id: 'rose-gold', label: 'Rose Gold', color: '#e0a899' },
];

const SIDE_PLATE_DESIGNS = [
  { id: 'globe', label: 'Globe', desc: 'A world map — the world title look.' },
  { id: 'wings', label: 'Wings', desc: 'Spread wings on each side.' },
  { id: 'stars', label: 'Stars', desc: 'A row of stars.' },
  { id: 'logo', label: 'My Logo', desc: 'Uses your picked image group.' },
  { id: 'plain', label: 'Plain', desc: 'Clean metal, no design.' },
];

function newId(): string {
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

function loadAll(): Championship[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveAll(items: Championship[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  } catch {
    // Storage full — the save is lost.
  }
}

function loadImageGroups(): { id: string; name: string }[] {
  try {
    const raw = localStorage.getItem('bannon_image_groups_v1');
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

function blankChampionship(): Championship {
  return {
    kind: 'championship',
    id: newId(),
    name: 'New Championship',
    creator: creatorName(),
    tags: [],
    updatedAt: Date.now(),
    strapColor: '#1a1a1a',
    strapMaterial: 'leather',
    frontPlateShape: 'round',
    frontPlateMetal: 'gold',
    frontPlateText: 'CHAMPION',
    sidePlateDesign: 'globe',
    sidePlateMetal: 'gold',
    gemColor: '#e31837',
    nameplate: 'CHAMPION',
    logoGroupId: 'none',
  };
}

type Section = 'strap' | 'front' | 'side' | 'name' | 'saved';

const SECTIONS: { id: Section; label: string; sublabel: string }[] = [
  { id: 'strap', label: 'Strap', sublabel: 'Color + material' },
  { id: 'front', label: 'Front Plate', sublabel: 'The big plate' },
  { id: 'side', label: 'Side Plates', sublabel: 'The two small plates' },
  { id: 'name', label: 'Name', sublabel: 'Title + nameplate' },
  { id: 'saved', label: 'Saved', sublabel: 'Your championships' },
];

const SORT_OPTIONS = [
  { id: 'name-asc', label: 'Name A–Z' },
  { id: 'name-desc', label: 'Name Z–A' },
  { id: 'newest', label: 'Newest first' },
  { id: 'oldest', label: 'Oldest first' },
];

export function ChampionshipCreator() {
  const [draft, setDraft] = useState<Championship>(blankChampionship);
  const [section, setSection] = useState<Section>('strap');
  const [saved, setSaved] = useState<Championship[]>(loadAll);
  const [saveTags, setSaveTags] = useState('');
  const [search, setSearch] = useState('');
  const [sortId, setSortId] = useState('newest');
  const [notice, setNotice] = useState('');

  const imageGroups = useMemo(() => loadImageGroups(), [section]);
  const patch = (p: Partial<Championship>) => setDraft((d) => ({ ...d, ...p }));

  const saveCurrent = () => {
    const tags = saveTags.split(',').map((t) => t.trim()).filter(Boolean);
    const item: Championship = { ...draft, creator: creatorName(), tags, updatedAt: Date.now() };
    const next = [...saved.filter((s) => s.id !== item.id), item];
    saveAll(next);
    setSaved(next);
    setDraft(item);
    setNotice(`Saved "${item.name}".`);
    setTimeout(() => setNotice(''), 3000);
  };

  const loadSaved = (item: Championship) => {
    setDraft(item);
    setSaveTags(item.tags.join(', '));
    setSection('strap');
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

  const frontMetal = PLATE_METALS.find((m) => m.id === draft.frontPlateMetal);
  const sideMetal = PLATE_METALS.find((m) => m.id === draft.sidePlateMetal);
  const logoGroup = imageGroups.find((g) => g.id === draft.logoGroupId);
  const frontShape = PLATE_SHAPES.find((s) => s.id === draft.frontPlateShape);
  const sideDesign = SIDE_PLATE_DESIGNS.find((s) => s.id === draft.sidePlateDesign);

  const preview = (
    <div className="space-y-3">
      <div className="rounded-lg border border-neutral-800 bg-neutral-950 p-4">
        <div className="text-[10px] font-bold uppercase tracking-widest text-neutral-500">Belt preview</div>
        {/* Simple belt drawing: strap + side plates + front plate + nameplate */}
        <div className="mt-3 flex items-center justify-center">
          <div
            className="flex w-full items-center justify-between rounded-md px-2 py-2"
            style={{ background: draft.strapColor }}
          >
            <div
              className="flex h-10 w-10 items-center justify-center rounded-sm text-[8px] font-bold uppercase"
              style={{ background: sideMetal?.color ?? '#ffd700', color: '#111' }}
              title={`Side plate: ${sideDesign?.label ?? ''}`}
            >
              {sideDesign?.label ?? ''}
            </div>
            <div
              className="flex h-16 w-16 flex-col items-center justify-center rounded-full border-2 text-center"
              style={{
                background: frontMetal?.color ?? '#ffd700',
                borderColor: draft.gemColor,
                borderRadius: draft.frontPlateShape === 'round' ? '9999px' : '8px',
              }}
              title={`Front plate: ${frontShape?.label ?? ''}`}
            >
              <Crown className="w-5 h-5 text-black/70" />
              <span className="px-1 text-[7px] font-bold uppercase leading-tight text-black/80">
                {draft.frontPlateText || 'CHAMPION'}
              </span>
            </div>
            <div
              className="flex h-10 w-10 items-center justify-center rounded-sm text-[8px] font-bold uppercase"
              style={{ background: sideMetal?.color ?? '#ffd700', color: '#111' }}
              title={`Side plate: ${sideDesign?.label ?? ''}`}
            >
              {sideDesign?.label ?? ''}
            </div>
          </div>
        </div>
        <div className="mt-2 text-center">
          <span className="inline-block rounded-sm bg-neutral-800 px-2 py-0.5 text-[10px] font-bold uppercase tracking-widest text-neutral-300">
            {draft.nameplate || 'CHAMPION'}
          </span>
        </div>
        <div className="mt-3 space-y-1 text-xs text-neutral-300">
          <div className="font-bold text-white">{draft.name}</div>
          <div className="text-neutral-500">
            {STRAP_MATERIALS.find((m) => m.id === draft.strapMaterial)?.label} strap ·{' '}
            {frontShape?.label} front plate in {frontMetal?.label} · {sideDesign?.label} side plates
          </div>
          <div className="flex items-center gap-1.5 text-neutral-400">
            <Gem className="w-3.5 h-3.5" style={{ color: draft.gemColor }} />
            Gem: <span className="inline-block h-3 w-3 rounded-full border border-white/20" style={{ background: draft.gemColor }} />
            {logoGroup ? ` · Logo: ${logoGroup.name}` : ''}
          </div>
        </div>
      </div>
      <p className="text-[11px] leading-relaxed text-neutral-500">
        The belt is a flat preview for now — the 3D belt the champion wears uses
        these same plates, metals, and colors in the game.
      </p>
    </div>
  );

  return (
    <K2Shell
      panelWidth={760}
      title="CUSTOM CHAMPIONSHIP"
      breadcrumb="Creations / Championship"
      preview={preview}
      prompts={[
        { key: 'A', label: 'Save championship', color: 'green', onClick: saveCurrent },
        { key: 'Y', label: 'New championship', color: 'yellow', onClick: () => { setDraft(blankChampionship()); setSaveTags(''); } },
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

          {section === 'strap' && (
            <div className="space-y-4">
              <label className="block rounded-lg border border-neutral-800 bg-neutral-950 p-3">
                <span className="text-xs font-bold uppercase tracking-widest text-neutral-400">Strap color</span>
                <input
                  type="color"
                  value={draft.strapColor}
                  onChange={(e) => patch({ strapColor: e.target.value })}
                  className="mt-2 block h-10 w-full cursor-pointer rounded bg-transparent"
                />
              </label>
              <div>
                <h3 className="text-xs font-bold uppercase tracking-widest text-neutral-400 mb-2">Strap material</h3>
                <div className="space-y-1">
                  {STRAP_MATERIALS.map((m) => (
                    <button
                      key={m.id}
                      onClick={() => patch({ strapMaterial: m.id })}
                      className={`w-full text-left px-3 py-2 rounded border transition-colors ${
                        draft.strapMaterial === m.id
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
            </div>
          )}

          {section === 'front' && (
            <div className="space-y-4">
              <div>
                <h3 className="text-xs font-bold uppercase tracking-widest text-neutral-400 mb-2">Front plate shape</h3>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                  {PLATE_SHAPES.map((s) => (
                    <button
                      key={s.id}
                      onClick={() => patch({ frontPlateShape: s.id })}
                      className={`rounded border px-3 py-2.5 text-left transition-colors ${
                        draft.frontPlateShape === s.id
                          ? 'bg-red-600/20 border-red-600 text-white'
                          : 'border-neutral-800 bg-neutral-950 text-neutral-300 hover:border-neutral-700'
                      }`}
                      title={s.desc}
                    >
                      <span className="flex items-center gap-2 text-sm font-bold">
                        <Medal className="w-4 h-4" style={{ color: K2_RED }} /> {s.label}
                      </span>
                      <span className="block text-xs text-neutral-400">{s.desc}</span>
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <h3 className="text-xs font-bold uppercase tracking-widest text-neutral-400 mb-2">Front plate metal</h3>
                <div className="flex flex-wrap gap-2">
                  {PLATE_METALS.map((m) => (
                    <button
                      key={m.id}
                      onClick={() => patch({ frontPlateMetal: m.id })}
                      className={`flex items-center gap-2 rounded border px-3 py-1.5 text-sm font-bold transition-colors ${
                        draft.frontPlateMetal === m.id
                          ? 'bg-red-600/20 border-red-600 text-white'
                          : 'border-neutral-800 bg-neutral-950 text-neutral-300 hover:border-neutral-700'
                      }`}
                    >
                      <span className="inline-block h-3 w-3 rounded-full border border-white/20" style={{ background: m.color }} />
                      {m.label}
                    </button>
                  ))}
                </div>
              </div>
              <label className="block">
                <span className="text-xs font-bold uppercase tracking-widest text-neutral-400">
                  Words on the front plate
                </span>
                <input
                  value={draft.frontPlateText}
                  onChange={(e) => patch({ frontPlateText: e.target.value })}
                  placeholder="CHAMPION"
                  className="mt-1 w-full rounded border border-neutral-700 bg-neutral-900 px-3 py-2 text-sm text-white placeholder:text-neutral-500"
                />
              </label>
              <label className="block rounded-lg border border-neutral-800 bg-neutral-950 p-3">
                <span className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-neutral-400">
                  <Gem className="w-3.5 h-3.5" style={{ color: K2_RED }} /> Gem color
                </span>
                <input
                  type="color"
                  value={draft.gemColor}
                  onChange={(e) => patch({ gemColor: e.target.value })}
                  className="mt-2 block h-10 w-full cursor-pointer rounded bg-transparent"
                />
              </label>
            </div>
          )}

          {section === 'side' && (
            <div className="space-y-4">
              <div>
                <h3 className="text-xs font-bold uppercase tracking-widest text-neutral-400 mb-2">Side plate design</h3>
                <div className="space-y-1">
                  {SIDE_PLATE_DESIGNS.map((d) => (
                    <button
                      key={d.id}
                      onClick={() => patch({ sidePlateDesign: d.id })}
                      className={`w-full text-left px-3 py-2 rounded border transition-colors ${
                        draft.sidePlateDesign === d.id
                          ? 'bg-red-600/20 border-red-600 text-white'
                          : 'border-neutral-800 bg-neutral-950 text-neutral-300 hover:border-neutral-700'
                      }`}
                    >
                      <span className="text-sm font-bold">{d.label}</span>
                      <span className="block text-xs text-neutral-400">{d.desc}</span>
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <h3 className="text-xs font-bold uppercase tracking-widest text-neutral-400 mb-2">Side plate metal</h3>
                <div className="flex flex-wrap gap-2">
                  {PLATE_METALS.map((m) => (
                    <button
                      key={m.id}
                      onClick={() => patch({ sidePlateMetal: m.id })}
                      className={`flex items-center gap-2 rounded border px-3 py-1.5 text-sm font-bold transition-colors ${
                        draft.sidePlateMetal === m.id
                          ? 'bg-red-600/20 border-red-600 text-white'
                          : 'border-neutral-800 bg-neutral-950 text-neutral-300 hover:border-neutral-700'
                      }`}
                    >
                      <span className="inline-block h-3 w-3 rounded-full border border-white/20" style={{ background: m.color }} />
                      {m.label}
                    </button>
                  ))}
                </div>
              </div>
              <div className="rounded-lg border border-neutral-800 bg-neutral-950 p-3 space-y-2">
                <label className="block text-xs font-bold uppercase tracking-widest text-neutral-400">
                  Logo — from your image groups (used when the side design is "My Logo")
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
              </div>
            </div>
          )}

          {section === 'name' && (
            <div className="space-y-4">
              <label className="block">
                <span className="text-xs font-bold uppercase tracking-widest text-neutral-400">Title name</span>
                <input
                  value={draft.name}
                  onChange={(e) => patch({ name: e.target.value })}
                  placeholder="e.g. Kings Road Championship"
                  className="mt-1 w-full rounded border border-neutral-700 bg-neutral-900 px-3 py-2 text-sm text-white placeholder:text-neutral-500"
                />
              </label>
              <label className="block">
                <span className="text-xs font-bold uppercase tracking-widest text-neutral-400">
                  Nameplate — the champion's name on the belt
                </span>
                <input
                  value={draft.nameplate}
                  onChange={(e) => patch({ nameplate: e.target.value })}
                  placeholder="e.g. THE KING"
                  className="mt-1 w-full rounded border border-neutral-700 bg-neutral-900 px-3 py-2 text-sm text-white placeholder:text-neutral-500"
                />
                <span className="mt-1 block text-[11px] text-neutral-500">
                  The nameplate changes hands with the title — whoever holds the belt,
                  their name goes here.
                </span>
              </label>
            </div>
          )}

          {section === 'saved' && (
            <div className="space-y-4">
              <div className="rounded-lg border border-neutral-800 bg-neutral-950 p-3 space-y-2">
                <div className="text-xs font-bold uppercase tracking-widest text-neutral-400">Save this championship</div>
                <input
                  value={saveTags}
                  onChange={(e) => setSaveTags(e.target.value)}
                  placeholder="Tags, comma separated — e.g. world, gold"
                  className="w-full rounded border border-neutral-700 bg-neutral-900 px-3 py-2 text-sm text-white placeholder:text-neutral-500"
                />
                <button
                  onClick={saveCurrent}
                  className="flex items-center gap-2 rounded bg-red-600 px-4 py-2 text-xs font-bold uppercase tracking-widest text-white hover:bg-red-500"
                >
                  <Save className="w-4 h-4" /> Save championship
                </button>
              </div>
              <K2SearchSort
                search={search}
                onSearch={setSearch}
                sortOptions={SORT_OPTIONS}
                sortId={sortId}
                onSort={setSortId}
                placeholder="Search saved championships by name, creator, or tag…"
                filters={[]}
              />
              <div className="space-y-1">
                {filteredSaved.map((s) => (
                  <div key={s.id} className="flex items-center justify-between rounded border border-neutral-800 bg-neutral-950 px-3 py-2">
                    <button onClick={() => loadSaved(s)} className="text-left flex-1 min-w-0">
                      <span className="flex items-center gap-2 text-sm font-bold text-white">
                        <Crown className="w-4 h-4" style={{ color: K2_RED }} /> {s.name}
                      </span>
                      <span className="block text-[11px] text-neutral-500">
                        by {s.creator}
                        {s.tags.length > 0 && ` · ${s.tags.map((t) => `#${t}`).join(' ')}`}
                      </span>
                    </button>
                    <button
                      onClick={() => deleteSaved(s.id)}
                      className="ml-3 p-1 text-neutral-500 hover:text-red-400"
                      title="Delete this championship"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
                {filteredSaved.length === 0 && (
                  <p className="text-sm text-neutral-500 py-4">
                    {saved.length === 0
                      ? 'No saved championships yet — build one and save it here.'
                      : 'No saved championships match that search.'}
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
