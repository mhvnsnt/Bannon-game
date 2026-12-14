/**
 * SignsCreator — the Custom Signs creator, WWE 2K style.
 *
 * Make the signs the crowd holds up: the words on the sign, the colors, and
 * optionally one of your own logos (from the Image Creator's groups). Signs
 * are saved as a SET — a bunch of signs that show up together in the crowd.
 *
 * Saved sign sets live in localStorage under 'bannon_signs_v1' so the
 * Community Creations hub can list and share them.
 */

import { useMemo, useState } from 'react';
import { Megaphone, Plus, Save, Trash2 } from 'lucide-react';
import { K2Shell } from './K2Shell';
import { K2CategoryList } from './K2CategoryList';
import { K2SearchSort } from './K2SearchSort';
import { K2_RED } from './k2Theme';

export interface CrowdSign {
  id: string;
  text: string;
  bgColor: string;
  textColor: string;
  logoGroupId: string; // 'none' or an Image Creator group id
  logoImageId: string; // 'none' or an image id inside that group
  style: 'plain' | 'bold' | 'outline';
}

export interface SignSet {
  kind: 'signs';
  id: string;
  name: string;
  creator: string;
  tags: string[];
  updatedAt: number;
  signs: CrowdSign[];
}

const STORAGE_KEY = 'bannon_signs_v1';

const SIGN_STYLES: { id: CrowdSign['style']; label: string; desc: string }[] = [
  { id: 'plain', label: 'Plain', desc: 'Simple words on a colored board.' },
  { id: 'bold', label: 'Bold', desc: 'Big thick letters that read from far away.' },
  { id: 'outline', label: 'Outline', desc: 'Letters with a thick outline around them.' },
];

function newId(): string {
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

function loadAll(): SignSet[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveAll(items: SignSet[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  } catch {
    // Storage full — the save is lost.
  }
}

interface ImageGroupLite {
  id: string;
  name: string;
  images: { id: string; name: string; dataUrl: string }[];
}

function loadImageGroups(): ImageGroupLite[] {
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

function blankSign(): CrowdSign {
  return {
    id: newId(),
    text: '',
    bgColor: '#ffffff',
    textColor: '#111111',
    logoGroupId: 'none',
    logoImageId: 'none',
    style: 'bold',
  };
}

function blankSet(): SignSet {
  return {
    kind: 'signs',
    id: newId(),
    name: 'New Sign Set',
    creator: creatorName(),
    tags: [],
    updatedAt: Date.now(),
    signs: [],
  };
}

type Section = 'signs' | 'saved';

const SECTIONS: { id: Section; label: string; sublabel: string }[] = [
  { id: 'signs', label: 'Signs', sublabel: 'Build your sign set' },
  { id: 'saved', label: 'Saved', sublabel: 'Your sign sets' },
];

const SORT_OPTIONS = [
  { id: 'name-asc', label: 'Name A–Z' },
  { id: 'name-desc', label: 'Name Z–A' },
  { id: 'newest', label: 'Newest first' },
  { id: 'oldest', label: 'Oldest first' },
];

export function SignsCreator() {
  const [draft, setDraft] = useState<SignSet>(blankSet);
  const [section, setSection] = useState<Section>('signs');
  const [saved, setSaved] = useState<SignSet[]>(loadAll);
  const [saveTags, setSaveTags] = useState('');
  const [search, setSearch] = useState('');
  const [sortId, setSortId] = useState('newest');
  const [notice, setNotice] = useState('');
  const [editing, setEditing] = useState<CrowdSign>(blankSign);

  const imageGroups = useMemo(() => loadImageGroups(), [section]);
  const patch = (p: Partial<SignSet>) => setDraft((d) => ({ ...d, ...p }));

  const editingGroup = imageGroups.find((g) => g.id === editing.logoGroupId);
  const editingLogo = editingGroup?.images.find((img) => img.id === editing.logoImageId);

  const saveCurrent = () => {
    const tags = saveTags.split(',').map((t) => t.trim()).filter(Boolean);
    const item: SignSet = { ...draft, creator: creatorName(), tags, updatedAt: Date.now() };
    const next = [...saved.filter((s) => s.id !== item.id), item];
    saveAll(next);
    setSaved(next);
    setDraft(item);
    setNotice(`Saved "${item.name}".`);
    setTimeout(() => setNotice(''), 3000);
  };

  const loadSaved = (item: SignSet) => {
    setDraft(item);
    setSaveTags(item.tags.join(', '));
    setSection('signs');
  };

  const deleteSaved = (id: string) => {
    const next = saved.filter((s) => s.id !== id);
    saveAll(next);
    setSaved(next);
  };

  const addSign = () => {
    if (!editing.text.trim() && editing.logoImageId === 'none') return;
    patch({ signs: [...draft.signs, { ...editing, id: newId() }] });
    setEditing(blankSign());
  };

  const filteredSaved = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = saved.filter((s) => {
      if (!q) return true;
      return (
        s.name.toLowerCase().includes(q) ||
        s.creator.toLowerCase().includes(q) ||
        s.tags.some((t) => t.toLowerCase().includes(q)) ||
        s.signs.some((sg) => sg.text.toLowerCase().includes(q))
      );
    });
    const sorted = [...list];
    if (sortId === 'name-asc') sorted.sort((a, b) => a.name.localeCompare(b.name));
    if (sortId === 'name-desc') sorted.sort((a, b) => b.name.localeCompare(a.name));
    if (sortId === 'newest') sorted.sort((a, b) => b.updatedAt - a.updatedAt);
    if (sortId === 'oldest') sorted.sort((a, b) => a.updatedAt - b.updatedAt);
    return sorted;
  }, [saved, search, sortId]);

  const preview = (
    <div className="space-y-3">
      <div className="rounded-lg border border-neutral-800 bg-neutral-950 p-4">
        <div className="text-[10px] font-bold uppercase tracking-widest text-neutral-500">Crowd preview</div>
        <div className="mt-2 text-lg font-bold text-white">{draft.name}</div>
        <div className="mt-1 text-xs text-neutral-400">
          {draft.signs.length} sign{draft.signs.length === 1 ? '' : 's'} in this set
        </div>
        <div className="mt-3 space-y-2">
          {draft.signs.slice(0, 4).map((s) => (
            <SignCard key={s.id} sign={s} imageGroups={imageGroups} />
          ))}
          {draft.signs.length === 0 && (
            <p className="text-xs text-neutral-500">No signs yet — make one on the left.</p>
          )}
          {draft.signs.length > 4 && (
            <div className="text-[11px] text-neutral-500">+{draft.signs.length - 4} more signs</div>
          )}
        </div>
      </div>
      <p className="text-[11px] leading-relaxed text-neutral-500">
        The crowd holds these signs up during matches — the set you pick is the
        set the audience waves around.
      </p>
    </div>
  );

  return (
    <K2Shell
      panelWidth={760}
      title="CUSTOM SIGNS"
      breadcrumb="Creations / Signs"
      preview={preview}
      prompts={[
        { key: 'A', label: 'Save sign set', color: 'green', onClick: saveCurrent },
        { key: 'Y', label: 'New sign set', color: 'yellow', onClick: () => { setDraft(blankSet()); setSaveTags(''); setEditing(blankSign()); } },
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

          {section === 'signs' && (
            <div className="space-y-4">
              <label className="block">
                <span className="text-xs font-bold uppercase tracking-widest text-neutral-400">Sign set name</span>
                <input
                  value={draft.name}
                  onChange={(e) => patch({ name: e.target.value })}
                  placeholder="e.g. King Night Signs"
                  className="mt-1 w-full rounded border border-neutral-700 bg-neutral-900 px-3 py-2 text-sm text-white placeholder:text-neutral-500"
                />
              </label>

              {/* Sign builder */}
              <div className="rounded-lg border border-neutral-800 bg-neutral-950 p-3 space-y-3">
                <div className="text-xs font-bold uppercase tracking-widest text-neutral-400">
                  Make a sign
                </div>
                <label className="block">
                  <span className="text-xs font-bold uppercase tracking-widest text-neutral-400">Words on the sign</span>
                  <input
                    value={editing.text}
                    onChange={(e) => setEditing({ ...editing, text: e.target.value })}
                    placeholder="e.g. THE KING IS HERE"
                    maxLength={60}
                    className="mt-1 w-full rounded border border-neutral-700 bg-neutral-900 px-3 py-2 text-sm text-white placeholder:text-neutral-500"
                  />
                </label>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <label className="block">
                    <span className="text-xs font-bold uppercase tracking-widest text-neutral-400">Board color</span>
                    <input
                      type="color"
                      value={editing.bgColor}
                      onChange={(e) => setEditing({ ...editing, bgColor: e.target.value })}
                      className="mt-1 block h-9 w-full cursor-pointer rounded bg-transparent"
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs font-bold uppercase tracking-widest text-neutral-400">Letter color</span>
                    <input
                      type="color"
                      value={editing.textColor}
                      onChange={(e) => setEditing({ ...editing, textColor: e.target.value })}
                      className="mt-1 block h-9 w-full cursor-pointer rounded bg-transparent"
                    />
                  </label>
                </div>
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-widest text-neutral-400 mb-2">Letter style</h4>
                  <div className="flex flex-wrap gap-2">
                    {SIGN_STYLES.map((s) => (
                      <button
                        key={s.id}
                        onClick={() => setEditing({ ...editing, style: s.id })}
                        className={`px-3 py-1.5 rounded border text-sm font-bold transition-colors ${
                          editing.style === s.id
                            ? 'bg-red-600/20 border-red-600 text-white'
                            : 'border-neutral-800 bg-neutral-900 text-neutral-300 hover:border-neutral-700'
                        }`}
                        title={s.desc}
                      >
                        {s.label}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <label className="block">
                    <span className="text-xs font-bold uppercase tracking-widest text-neutral-400">
                      Logo group (optional)
                    </span>
                    <select
                      value={editing.logoGroupId}
                      onChange={(e) => setEditing({ ...editing, logoGroupId: e.target.value, logoImageId: 'none' })}
                      className="mt-1 w-full rounded border border-neutral-700 bg-neutral-900 px-2 py-2 text-sm text-white"
                    >
                      <option value="none">No logo</option>
                      {imageGroups.map((g) => (
                        <option key={g.id} value={g.id}>{g.name}</option>
                      ))}
                    </select>
                  </label>
                  <label className="block">
                    <span className="text-xs font-bold uppercase tracking-widest text-neutral-400">
                      Logo image (optional)
                    </span>
                    <select
                      value={editing.logoImageId}
                      onChange={(e) => setEditing({ ...editing, logoImageId: e.target.value })}
                      disabled={!editingGroup}
                      className="mt-1 w-full rounded border border-neutral-700 bg-neutral-900 px-2 py-2 text-sm text-white disabled:opacity-40"
                    >
                      <option value="none">No logo image</option>
                      {editingGroup?.images.map((img) => (
                        <option key={img.id} value={img.id}>{img.name}</option>
                      ))}
                    </select>
                  </label>
                </div>
                {editingLogo && (
                  <img src={editingLogo.dataUrl} alt={editingLogo.name} className="h-12 w-12 rounded border border-neutral-700 object-cover" />
                )}
                {imageGroups.length === 0 && (
                  <p className="text-[11px] text-neutral-500">
                    No image groups yet — upload logos in the Image Creator and they show up here.
                  </p>
                )}
                {/* Live mini-preview of the sign being built */}
                <div>
                  <div className="text-xs font-bold uppercase tracking-widest text-neutral-400 mb-1">Preview</div>
                  <SignCard sign={editing} imageGroups={imageGroups} />
                </div>
                <button
                  onClick={addSign}
                  disabled={!editing.text.trim() && editing.logoImageId === 'none'}
                  className="flex items-center gap-2 rounded bg-red-600 px-4 py-2 text-xs font-bold uppercase tracking-widest text-white hover:bg-red-500 disabled:opacity-40"
                >
                  <Plus className="w-4 h-4" /> Add sign to the set
                </button>
              </div>

              {/* Signs in this set */}
              <div>
                <h3 className="text-xs font-bold uppercase tracking-widest text-neutral-400 mb-2">
                  Signs in this set ({draft.signs.length})
                </h3>
                <div className="space-y-2">
                  {draft.signs.map((s) => (
                    <div key={s.id} className="flex items-center gap-2">
                      <div className="flex-1 min-w-0">
                        <SignCard sign={s} imageGroups={imageGroups} />
                      </div>
                      <button
                        onClick={() => patch({ signs: draft.signs.filter((x) => x.id !== s.id) })}
                        className="p-1 text-neutral-500 hover:text-red-400"
                        title="Remove this sign"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                  {draft.signs.length === 0 && (
                    <p className="text-sm text-neutral-500 py-2">No signs in this set yet.</p>
                  )}
                </div>
              </div>
            </div>
          )}

          {section === 'saved' && (
            <div className="space-y-4">
              <div className="rounded-lg border border-neutral-800 bg-neutral-950 p-3 space-y-2">
                <div className="text-xs font-bold uppercase tracking-widest text-neutral-400">Save this sign set</div>
                <input
                  value={saveTags}
                  onChange={(e) => setSaveTags(e.target.value)}
                  placeholder="Tags, comma separated — e.g. crowd, funny"
                  className="w-full rounded border border-neutral-700 bg-neutral-900 px-3 py-2 text-sm text-white placeholder:text-neutral-500"
                />
                <button
                  onClick={saveCurrent}
                  className="flex items-center gap-2 rounded bg-red-600 px-4 py-2 text-xs font-bold uppercase tracking-widest text-white hover:bg-red-500"
                >
                  <Save className="w-4 h-4" /> Save sign set
                </button>
              </div>
              <K2SearchSort
                search={search}
                onSearch={setSearch}
                sortOptions={SORT_OPTIONS}
                sortId={sortId}
                onSort={setSortId}
                placeholder="Search saved sign sets by name, creator, tag, or sign text…"
                filters={[]}
              />
              <div className="space-y-1">
                {filteredSaved.map((s) => (
                  <div key={s.id} className="flex items-center justify-between rounded border border-neutral-800 bg-neutral-950 px-3 py-2">
                    <button onClick={() => loadSaved(s)} className="text-left flex-1 min-w-0">
                      <span className="flex items-center gap-2 text-sm font-bold text-white">
                        <Megaphone className="w-4 h-4" style={{ color: K2_RED }} /> {s.name}
                      </span>
                      <span className="block text-[11px] text-neutral-500">
                        by {s.creator} · {s.signs.length} sign{s.signs.length === 1 ? '' : 's'}
                        {s.tags.length > 0 && ` · ${s.tags.map((t) => `#${t}`).join(' ')}`}
                      </span>
                    </button>
                    <button
                      onClick={() => deleteSaved(s.id)}
                      className="ml-3 p-1 text-neutral-500 hover:text-red-400"
                      title="Delete this sign set"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
                {filteredSaved.length === 0 && (
                  <p className="text-sm text-neutral-500 py-4">
                    {saved.length === 0
                      ? 'No saved sign sets yet — build one and save it here.'
                      : 'No saved sign sets match that search.'}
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

function SignCard({ sign, imageGroups }: { sign: CrowdSign; imageGroups: ImageGroupLite[] }) {
  const group = imageGroups.find((g) => g.id === sign.logoGroupId);
  const logo = group?.images.find((img) => img.id === sign.logoImageId);
  const fontWeight = sign.style === 'plain' ? 500 : 800;
  const textShadow =
    sign.style === 'outline' ? '1px 0 0 #000, -1px 0 0 #000, 0 1px 0 #000, 0 -1px 0 #000' : undefined;
  return (
    <div
      className="flex min-h-[52px] items-center justify-center gap-2 rounded border border-neutral-700 px-3 py-2 text-center"
      style={{ background: sign.bgColor }}
    >
      {logo && (
        <img src={logo.dataUrl} alt={logo.name} className="h-8 w-8 shrink-0 rounded object-cover" />
      )}
      <span
        className="text-sm leading-tight"
        style={{ color: sign.textColor, fontWeight, textShadow }}
      >
        {sign.text || 'Your words here'}
      </span>
    </div>
  );
}
