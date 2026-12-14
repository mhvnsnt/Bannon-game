/**
 * ImageCreator — the Custom Image creator, WWE 2K style.
 *
 * This is the logo system the whole creation suite runs on. Upload your own
 * images, group them together, and name the group — then the other creators
 * (attire, arena, signs, shows, briefcases, championships) pick a group and
 * use its images as logos.
 *
 * Images are read with FileReader and stored as data URLs in localStorage
 * under 'bannon_image_groups_v1'. localStorage only holds about 5 MB, so keep
 * uploads small — a handful of small logos, not big photos. If a save fails
 * because storage is full, the group is kept on screen but not saved, and a
 * warning shows. Moving images to real file storage is follow-up work.
 */

import { useMemo, useRef, useState } from 'react';
import { FolderPlus, Image as ImageIcon, Images, Save, Trash2, Upload } from 'lucide-react';
import { K2Shell } from './K2Shell';
import { K2CategoryList } from './K2CategoryList';
import { K2SearchSort } from './K2SearchSort';
import { K2Counters } from './K2Counters';
import { K2_RED } from './k2Theme';

export interface StoredImage {
  id: string;
  name: string;
  dataUrl: string; // FileReader result — the whole image, as text
}

export interface ImageGroup {
  kind: 'image_group';
  id: string;
  name: string;
  creator: string;
  tags: string[];
  updatedAt: number;
  images: StoredImage[];
}

const STORAGE_KEY = 'bannon_image_groups_v1';

function newId(): string {
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

function loadAll(): ImageGroup[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

/** Returns true when the save actually landed. False = storage full (or blocked). */
function saveAll(items: ImageGroup[]): boolean {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    return true;
  } catch {
    return false;
  }
}

function creatorName(): string {
  return localStorage.getItem('bannon_creator_name') || 'You';
}

type Section = 'groups' | 'upload' | 'saved';

const SECTIONS: { id: Section; label: string; sublabel: string }[] = [
  { id: 'groups', label: 'My Groups', sublabel: 'Logo groups you made' },
  { id: 'upload', label: 'Upload', sublabel: 'Add images to a group' },
  { id: 'saved', label: 'Saved', sublabel: 'Search + manage groups' },
];

const SORT_OPTIONS = [
  { id: 'name-asc', label: 'Name A–Z' },
  { id: 'name-desc', label: 'Name Z–A' },
  { id: 'newest', label: 'Newest first' },
  { id: 'oldest', label: 'Oldest first' },
  { id: 'most-images', label: 'Most images first' },
];

export function ImageCreator() {
  const [groups, setGroups] = useState<ImageGroup[]>(loadAll);
  const [section, setSection] = useState<Section>('groups');
  const [activeGroupId, setActiveGroupId] = useState<string>('');
  const [newGroupName, setNewGroupName] = useState('');
  const [saveTags, setSaveTags] = useState('');
  const [search, setSearch] = useState('');
  const [sortId, setSortId] = useState('newest');
  const [notice, setNotice] = useState('');
  const [warning, setWarning] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  const activeGroup = groups.find((g) => g.id === activeGroupId);
  const totalImages = groups.reduce((sum, g) => sum + g.images.length, 0);

  const persist = (next: ImageGroup[]) => {
    const ok = saveAll(next);
    setGroups(next);
    if (!ok) {
      setWarning(
        'Storage is full — this change is on screen but NOT saved. Delete some images or groups, then try again. (Browser storage holds about 5 MB of images.)',
      );
    } else {
      setWarning('');
    }
  };

  const createGroup = () => {
    const name = newGroupName.trim() || 'New Group';
    const group: ImageGroup = {
      kind: 'image_group',
      id: newId(),
      name,
      creator: creatorName(),
      tags: saveTags.split(',').map((t) => t.trim()).filter(Boolean),
      updatedAt: Date.now(),
      images: [],
    };
    persist([...groups, group]);
    setActiveGroupId(group.id);
    setNewGroupName('');
    setNotice(`Group "${name}" created — now add images to it.`);
    setTimeout(() => setNotice(''), 3000);
    setSection('upload');
  };

  const addFiles = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    if (!activeGroup) {
      setWarning('Pick or create a group first — images live inside a group.');
      return;
    }
    const readers = Array.from(files).map(
      (file) =>
        new Promise<StoredImage>((resolve) => {
          const reader = new FileReader();
          reader.onload = () =>
            resolve({ id: newId(), name: file.name, dataUrl: String(reader.result || '') });
          reader.onerror = () => resolve({ id: newId(), name: file.name, dataUrl: '' });
          reader.readAsDataURL(file);
        }),
    );
    Promise.all(readers).then((images) => {
      const good = images.filter((img) => img.dataUrl);
      if (good.length === 0) {
        setWarning('Those files could not be read as images. Try a PNG or JPG.');
        return;
      }
      const next = groups.map((g) =>
        g.id === activeGroupId
          ? { ...g, images: [...g.images, ...good], updatedAt: Date.now() }
          : g,
      );
      persist(next);
      setNotice(`Added ${good.length} image${good.length === 1 ? '' : 's'} to "${activeGroup.name}".`);
      setTimeout(() => setNotice(''), 3000);
    });
  };

  const removeImage = (groupId: string, imageId: string) => {
    persist(
      groups.map((g) =>
        g.id === groupId
          ? { ...g, images: g.images.filter((img) => img.id !== imageId), updatedAt: Date.now() }
          : g,
      ),
    );
  };

  const deleteGroup = (id: string) => {
    persist(groups.filter((g) => g.id !== id));
    if (activeGroupId === id) setActiveGroupId('');
  };

  const renameGroup = (id: string, name: string) => {
    persist(groups.map((g) => (g.id === id ? { ...g, name, updatedAt: Date.now() } : g)));
  };

  const filteredGroups = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = groups.filter((g) => {
      if (!q) return true;
      return (
        g.name.toLowerCase().includes(q) ||
        g.creator.toLowerCase().includes(q) ||
        g.tags.some((t) => t.toLowerCase().includes(q)) ||
        g.images.some((img) => img.name.toLowerCase().includes(q))
      );
    });
    const sorted = [...list];
    if (sortId === 'name-asc') sorted.sort((a, b) => a.name.localeCompare(b.name));
    if (sortId === 'name-desc') sorted.sort((a, b) => b.name.localeCompare(a.name));
    if (sortId === 'newest') sorted.sort((a, b) => b.updatedAt - a.updatedAt);
    if (sortId === 'oldest') sorted.sort((a, b) => a.updatedAt - b.updatedAt);
    if (sortId === 'most-images') sorted.sort((a, b) => b.images.length - a.images.length);
    return sorted;
  }, [groups, search, sortId]);

  const preview = (
    <div className="space-y-3">
      <div className="rounded-lg border border-neutral-800 bg-neutral-950 p-4">
        <div className="text-[10px] font-bold uppercase tracking-widest text-neutral-500">Logo system</div>
        <div className="mt-2 text-lg font-bold text-white">
          {groups.length} group{groups.length === 1 ? '' : 's'} · {totalImages} image{totalImages === 1 ? '' : 's'}
        </div>
        <p className="mt-2 text-xs leading-relaxed text-neutral-400">
          Groups made here show up as logo picks in the other creators — attire,
          arena, signs, shows, briefcases, and championships all read this list.
        </p>
        {activeGroup && (
          <div className="mt-3">
            <div className="text-xs font-bold text-white">Active group: {activeGroup.name}</div>
            <div className="mt-2 grid grid-cols-4 gap-1.5">
              {activeGroup.images.slice(0, 8).map((img) => (
                <img
                  key={img.id}
                  src={img.dataUrl}
                  alt={img.name}
                  title={img.name}
                  className="aspect-square w-full rounded border border-neutral-800 object-cover"
                />
              ))}
            </div>
            {activeGroup.images.length > 8 && (
              <div className="mt-1 text-[11px] text-neutral-500">
                +{activeGroup.images.length - 8} more in this group
              </div>
            )}
          </div>
        )}
      </div>
      <div className="rounded-lg border border-neutral-800 bg-neutral-950 p-3">
        <K2Counters images={[totalImages, 0]} />
        <p className="mt-1 text-[11px] leading-relaxed text-neutral-500">
          Images are stored in the browser (about 5 MB total). Keep uploads small —
          logos and icons, not big photos.
        </p>
      </div>
    </div>
  );

  return (
    <K2Shell
      panelWidth={760}
      title="CUSTOM IMAGE"
      breadcrumb="Creations / Image"
      preview={preview}
      prompts={[
        { key: 'A', label: 'Upload images', color: 'green', onClick: () => fileRef.current?.click() },
        { key: 'Y', label: 'New group', color: 'yellow', onClick: () => setSection('groups') },
        { key: 'B', label: 'Back', color: 'red' },
      ]}
    >
      {/* Hidden file picker — opened by the Upload prompt and the Upload section button */}
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        multiple
        className="hidden"
        onChange={(e) => {
          addFiles(e.target.files);
          e.target.value = '';
        }}
      />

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
          {warning && (
            <div className="rounded bg-amber-900/40 border border-amber-700 px-3 py-2 text-xs font-bold text-amber-200">
              {warning}
            </div>
          )}

          {section === 'groups' && (
            <div className="space-y-4">
              <div className="rounded-lg border border-neutral-800 bg-neutral-950 p-3 space-y-2">
                <div className="text-xs font-bold uppercase tracking-widest text-neutral-400">
                  New group
                </div>
                <input
                  value={newGroupName}
                  onChange={(e) => setNewGroupName(e.target.value)}
                  placeholder="Group name — e.g. King Logos"
                  className="w-full rounded border border-neutral-700 bg-neutral-900 px-3 py-2 text-sm text-white placeholder:text-neutral-500"
                />
                <input
                  value={saveTags}
                  onChange={(e) => setSaveTags(e.target.value)}
                  placeholder="Tags, comma separated — e.g. logo, gold"
                  className="w-full rounded border border-neutral-700 bg-neutral-900 px-3 py-2 text-sm text-white placeholder:text-neutral-500"
                />
                <button
                  onClick={createGroup}
                  className="flex items-center gap-2 rounded bg-red-600 px-4 py-2 text-xs font-bold uppercase tracking-widest text-white hover:bg-red-500"
                >
                  <FolderPlus className="w-4 h-4" /> Create group
                </button>
              </div>

              <K2SearchSort
                search={search}
                onSearch={setSearch}
                sortOptions={SORT_OPTIONS}
                sortId={sortId}
                onSort={setSortId}
                placeholder="Search groups by name, creator, tag, or image name…"
                filters={[]}
              />

              <div className="space-y-2">
                {filteredGroups.map((g) => (
                  <div
                    key={g.id}
                    className={`rounded-lg border p-3 transition-colors ${
                      activeGroupId === g.id ? 'border-red-600 bg-red-600/10' : 'border-neutral-800 bg-neutral-950'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <button
                        onClick={() => {
                          setActiveGroupId(g.id);
                          setSection('upload');
                        }}
                        className="flex flex-1 min-w-0 items-center gap-2 text-left"
                      >
                        <Images className="w-4 h-4 shrink-0" style={{ color: K2_RED }} />
                        <span className="truncate text-sm font-bold text-white">{g.name}</span>
                        <span className="shrink-0 text-xs text-neutral-500">
                          {g.images.length} image{g.images.length === 1 ? '' : 's'} · by {g.creator}
                        </span>
                      </button>
                      <button
                        onClick={() => deleteGroup(g.id)}
                        className="p-1 text-neutral-500 hover:text-red-400"
                        title="Delete this group and its images"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    {g.images.length > 0 && (
                      <div className="mt-2 grid grid-cols-6 gap-1.5">
                        {g.images.slice(0, 6).map((img) => (
                          <img
                            key={img.id}
                            src={img.dataUrl}
                            alt={img.name}
                            title={img.name}
                            className="aspect-square w-full rounded border border-neutral-800 object-cover"
                          />
                        ))}
                      </div>
                    )}
                    {g.tags.length > 0 && (
                      <div className="mt-1 text-[11px] text-neutral-500">
                        {g.tags.map((t) => `#${t}`).join(' ')}
                      </div>
                    )}
                  </div>
                ))}
                {filteredGroups.length === 0 && (
                  <p className="text-sm text-neutral-500 py-4">
                    {groups.length === 0
                      ? 'No groups yet — create one above, then upload images into it.'
                      : 'No groups match that search.'}
                  </p>
                )}
              </div>
            </div>
          )}

          {section === 'upload' && (
            <div className="space-y-4">
              <div className="rounded-lg border border-neutral-800 bg-neutral-950 p-3 space-y-2">
                <label className="block text-xs font-bold uppercase tracking-widest text-neutral-400">
                  Upload into this group
                </label>
                <select
                  value={activeGroupId}
                  onChange={(e) => setActiveGroupId(e.target.value)}
                  className="w-full rounded border border-neutral-700 bg-neutral-900 px-2 py-2 text-sm text-white"
                >
                  <option value="">— pick a group —</option>
                  {groups.map((g) => (
                    <option key={g.id} value={g.id}>{g.name} ({g.images.length} images)</option>
                  ))}
                </select>
                <button
                  onClick={() => fileRef.current?.click()}
                  disabled={!activeGroupId}
                  className="flex items-center gap-2 rounded bg-red-600 px-4 py-2 text-xs font-bold uppercase tracking-widest text-white hover:bg-red-500 disabled:opacity-40"
                >
                  <Upload className="w-4 h-4" /> Choose images
                </button>
                <p className="text-[11px] text-neutral-500">
                  PNG or JPG, small files work best. You can pick more than one at once.
                </p>
              </div>

              {activeGroup && (
                <div className="space-y-3">
                  <label className="block">
                    <span className="text-xs font-bold uppercase tracking-widest text-neutral-400">Group name</span>
                    <input
                      value={activeGroup.name}
                      onChange={(e) => renameGroup(activeGroup.id, e.target.value)}
                      className="mt-1 w-full rounded border border-neutral-700 bg-neutral-900 px-3 py-2 text-sm text-white"
                    />
                  </label>
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                    {activeGroup.images.map((img) => (
                      <div key={img.id} className="rounded-lg border border-neutral-800 bg-neutral-950 p-2">
                        {img.dataUrl ? (
                          <img src={img.dataUrl} alt={img.name} className="aspect-square w-full rounded object-cover" />
                        ) : (
                          <div className="flex aspect-square w-full items-center justify-center rounded bg-neutral-900">
                            <ImageIcon className="w-8 h-8 text-neutral-600" />
                          </div>
                        )}
                        <div className="mt-1 flex items-center justify-between gap-1">
                          <span className="min-w-0 truncate text-[11px] text-neutral-400" title={img.name}>
                            {img.name}
                          </span>
                          <button
                            onClick={() => removeImage(activeGroup.id, img.id)}
                            className="shrink-0 p-1 text-neutral-500 hover:text-red-400"
                            title="Remove this image"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                  {activeGroup.images.length === 0 && (
                    <p className="text-sm text-neutral-500 py-2">No images in this group yet.</p>
                  )}
                  <button
                    onClick={() => {
                      if (saveAll(groups)) setNotice('All groups saved.');
                      else setWarning('Storage is full — could not save. Delete some images first.');
                      setTimeout(() => setNotice(''), 3000);
                    }}
                    className="flex items-center gap-2 rounded bg-red-600 px-4 py-2 text-xs font-bold uppercase tracking-widest text-white hover:bg-red-500"
                  >
                    <Save className="w-4 h-4" /> Save all groups
                  </button>
                </div>
              )}
              {!activeGroup && (
                <p className="text-sm text-neutral-500">
                  Pick a group above (or create one in My Groups) before uploading.
                </p>
              )}
            </div>
          )}

          {section === 'saved' && (
            <div className="space-y-4">
              <p className="text-sm text-neutral-400">
                Groups save automatically as you work. This list is for finding and
                managing them — search, sort, open, or delete.
              </p>
              <K2SearchSort
                search={search}
                onSearch={setSearch}
                sortOptions={SORT_OPTIONS}
                sortId={sortId}
                onSort={setSortId}
                placeholder="Search groups by name, creator, tag, or image name…"
                filters={[]}
              />
              <div className="space-y-1">
                {filteredGroups.map((g) => (
                  <div key={g.id} className="flex items-center justify-between rounded border border-neutral-800 bg-neutral-950 px-3 py-2">
                    <button
                      onClick={() => {
                        setActiveGroupId(g.id);
                        setSection('upload');
                      }}
                      className="text-left flex-1 min-w-0"
                    >
                      <span className="text-sm font-bold text-white">{g.name}</span>
                      <span className="ml-2 text-xs text-neutral-500">by {g.creator}</span>
                      <span className="block text-[11px] text-neutral-500">
                        {g.images.length} image{g.images.length === 1 ? '' : 's'}
                        {g.tags.length > 0 && ` · ${g.tags.map((t) => `#${t}`).join(' ')}`}
                      </span>
                    </button>
                    <button
                      onClick={() => deleteGroup(g.id)}
                      className="ml-3 p-1 text-neutral-500 hover:text-red-400"
                      title="Delete this group and its images"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
                {filteredGroups.length === 0 && (
                  <p className="text-sm text-neutral-500 py-4">
                    {groups.length === 0
                      ? 'No groups yet — create one in My Groups.'
                      : 'No groups match that search.'}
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
