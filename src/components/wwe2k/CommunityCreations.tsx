/**
 * CommunityCreations — the sharing hub for the whole creation suite.
 *
 * Everything you make in the creators saves to this browser's storage, and
 * this hub lists it all in one place. Search by creator name or tag, filter
 * by what kind of creation it is, and share:
 *
 * - UPLOAD (share yours): exports a creation as a .json file download. Send
 *   that file to anyone — they import it here and it lands in their game.
 * - DOWNLOAD (get theirs): import a .json creation file someone shared with
 *   you. It is checked for a known kind, then added to the matching creator's
 *   saved list.
 *
 * Right now sharing is local + file-based: your creations live in this
 * browser, and files are how they move between people. Cloud sharing comes
 * later (see the SUPABASE WIRING POINT below).
 *
 * ---------------------------------------------------------------------------
 * SUPABASE WIRING POINT — cloud sharing, owned by the data-layer agent.
 *
 * Do NOT write Supabase calls in this file. When the data layer is ready,
 * it replaces the two stub functions at the bottom of this file:
 *
 *   - uploadCreationToCloud(item): push one creation to the shared cloud
 *     library (table: community_creations). The "Share to cloud" button in
 *     this hub calls it.
 *   - fetchCloudCreations(): pull the cloud library listing (newest first,
 *     searchable by creator name or tag) so this hub can show other people's
 *     creations next to your local ones.
 *
 * Until then, both stubs throw a clear "not wired yet" error, and the cloud
 * buttons are hidden. This file stays dependency-free on purpose.
 * ---------------------------------------------------------------------------
 */

import { useMemo, useRef, useState } from 'react';
import {
  Briefcase,
  Crown,
  Download,
  Film,
  Globe,
  Images,
  Megaphone,
  Music,
  Share2,
  Swords,
  Trash2,
  Trophy,
  Tv,
  Upload,
} from 'lucide-react';
import { K2Shell } from './K2Shell';
import { K2CategoryList } from './K2CategoryList';
import { K2SearchSort } from './K2SearchSort';
import { K2_RED } from './k2Theme';

// ---------------------------------------------------------------------------
// The creation kinds this hub knows about + where each one lives in storage.
// ---------------------------------------------------------------------------

interface KindInfo {
  kind: string;
  label: string;
  storageKey: string;
  /** 'list' = the key holds an array of creations; 'single' = one object. */
  shape: 'list' | 'single';
}

const KINDS: KindInfo[] = [
  { kind: 'entrance', label: 'Entrances', storageKey: 'bannon_entrance_v1', shape: 'list' },
  { kind: 'show', label: 'Shows', storageKey: 'bannon_show_v1', shape: 'list' },
  { kind: 'mitb', label: 'Briefcases', storageKey: 'bannon_mitb_v1', shape: 'list' },
  { kind: 'video', label: 'Videos', storageKey: 'bannon_video_v1', shape: 'list' },
  { kind: 'image_group', label: 'Image Groups', storageKey: 'bannon_image_groups_v1', shape: 'list' },
  { kind: 'signs', label: 'Sign Sets', storageKey: 'bannon_signs_v1', shape: 'list' },
  { kind: 'match', label: 'Match Types', storageKey: 'bannon_match_v1', shape: 'list' },
  { kind: 'victory', label: 'Victory Scenes', storageKey: 'bannon_victory_v1', shape: 'list' },
  { kind: 'championship', label: 'Championships', storageKey: 'bannon_championship_v1', shape: 'list' }, // gitleaks:allow — localStorage key name, not a credential
  // The arena creator (ArenaCustomizer) saves one settings object under 'customArena'.
  { kind: 'arena', label: 'Arenas', storageKey: 'customArena', shape: 'single' },
];

const KIND_LABELS: Record<string, string> = Object.fromEntries(KINDS.map((k) => [k.kind, k.label]));

/** One creation, as this hub sees it — the common fields plus the full data. */
export interface CommunityItem {
  kind: string;
  id: string;
  name: string;
  creator: string;
  tags: string[];
  updatedAt: number;
  data: Record<string, unknown>;
}

function readLocalItems(): CommunityItem[] {
  const items: CommunityItem[] = [];
  for (const k of KINDS) {
    try {
      const raw = localStorage.getItem(k.storageKey);
      if (!raw) continue;
      const parsed = JSON.parse(raw);
      if (k.shape === 'single') {
        // Arena: one settings object, not a list. Wrap it so it behaves like the rest.
        if (parsed && typeof parsed === 'object') {
          items.push({
            kind: 'arena',
            id: 'custom-arena',
            name: 'My Custom Arena',
            creator: localStorage.getItem('bannon_creator_name') || 'You',
            tags: ['arena'],
            updatedAt: Date.now(),
            data: parsed as Record<string, unknown>,
          });
        }
        continue;
      }
      if (!Array.isArray(parsed)) continue;
      for (const entry of parsed) {
        if (!entry || typeof entry !== 'object') continue;
        const e = entry as Record<string, unknown>;
        items.push({
          kind: typeof e.kind === 'string' ? e.kind : k.kind,
          id: typeof e.id === 'string' ? e.id : `${k.kind}-${items.length}`,
          name: typeof e.name === 'string' ? e.name : 'Unnamed creation',
          creator: typeof e.creator === 'string' ? e.creator : 'Unknown',
          tags: Array.isArray(e.tags) ? (e.tags as string[]) : [],
          updatedAt: typeof e.updatedAt === 'number' ? e.updatedAt : 0,
          data: e,
        });
      }
    } catch {
      // A broken storage entry for one kind should not hide all the others.
    }
  }
  return items;
}

function deleteLocalItem(item: CommunityItem) {
  const kind = KINDS.find((k) => k.kind === item.kind);
  if (!kind) return;
  try {
    if (kind.shape === 'single') {
      localStorage.removeItem(kind.storageKey);
      return;
    }
    const raw = localStorage.getItem(kind.storageKey);
    if (!raw) return;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return;
    localStorage.setItem(
      kind.storageKey,
      JSON.stringify(parsed.filter((e) => e && (e as Record<string, unknown>).id !== item.id)),
    );
  } catch {
    // Ignore — the item just stays where it is.
  }
}

function importItem(data: unknown): { ok: boolean; message: string } {
  if (!data || typeof data !== 'object') {
    return { ok: false, message: 'That file is not a creation — it has no data in it.' };
  }
  const e = data as Record<string, unknown>;
  const kindId = typeof e.kind === 'string' ? e.kind : '';
  const kind = KINDS.find((k) => k.kind === kindId);
  if (!kind) {
    return {
      ok: false,
      message: kindId
        ? `Unknown creation kind "${kindId}" — this file is not from a creator this game knows.`
        : 'That file has no creation kind in it — it is not a Bannon creation file.',
    };
  }
  if (typeof e.name !== 'string' || !e.name.trim()) {
    return { ok: false, message: 'That file has no name in it — it is not a complete creation.' };
  }
  try {
    if (kind.shape === 'single') {
      localStorage.setItem(kind.storageKey, JSON.stringify(e));
      return { ok: true, message: `Imported arena "${e.name}".` };
    }
    const raw = localStorage.getItem(kind.storageKey);
    const parsed = raw ? JSON.parse(raw) : [];
    const list = Array.isArray(parsed) ? parsed : [];
    const id = typeof e.id === 'string' && e.id ? e.id : `imported-${Date.now().toString(36)}`;
    const entry = { ...e, id, updatedAt: Date.now() };
    const next = [...list.filter((x) => x && (x as Record<string, unknown>).id !== id), entry];
    localStorage.setItem(kind.storageKey, JSON.stringify(next));
    return { ok: true, message: `Imported "${e.name}" — find it in its creator's Saved list.` };
  } catch {
    return { ok: false, message: 'Could not save the import — browser storage may be full.' };
  }
}

function downloadJson(item: CommunityItem) {
  const blob = new Blob([JSON.stringify(item.data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const safeName = item.name.replace(/[^a-z0-9-_]+/gi, '-').toLowerCase() || 'creation';
  a.href = url;
  a.download = `bannon-${item.kind}-${safeName}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

// ---------------------------------------------------------------------------
// Supabase wiring point — STUBS. The data-layer agent owns these.
// See the big comment block at the top of this file. No Supabase imports here.
// ---------------------------------------------------------------------------

export async function uploadCreationToCloud(_item: CommunityItem): Promise<void> {
  throw new Error(
    'Cloud sharing is not wired yet — the data-layer agent owns the Supabase upload. Use "Export as file" for now.',
  );
}

export async function fetchCloudCreations(): Promise<CommunityItem[]> {
  throw new Error(
    'Cloud sharing is not wired yet — the data-layer agent owns the Supabase fetch.',
  );
}

/** Flip this to true when the data layer wires the two stubs above. */
const CLOUD_ENABLED = false;

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

const SORT_OPTIONS = [
  { id: 'name-asc', label: 'Name A–Z' },
  { id: 'name-desc', label: 'Name Z–A' },
  { id: 'newest', label: 'Newest first' },
  { id: 'oldest', label: 'Oldest first' },
  { id: 'creator', label: 'Creator A–Z' },
];

function KindIcon({ kind }: { kind: string }) {
  const props = { className: 'w-4 h-4', style: { color: K2_RED } };
  switch (kind) {
    case 'entrance':
      return <Music {...props} />;
    case 'show':
      return <Tv {...props} />;
    case 'mitb':
      return <Briefcase {...props} />;
    case 'video':
      return <Film {...props} />;
    case 'image_group':
      return <Images {...props} />;
    case 'signs':
      return <Megaphone {...props} />;
    case 'match':
      return <Swords {...props} />;
    case 'victory':
      return <Trophy {...props} />;
    case 'championship':
      return <Crown {...props} />;
    case 'arena':
      return <Globe {...props} />;
    default:
      return <Share2 {...props} />;
  }
}

export function CommunityCreations() {
  const [items, setItems] = useState<CommunityItem[]>(readLocalItems);
  const [kindFilter, setKindFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [sortId, setSortId] = useState('newest');
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  const refresh = () => setItems(readLocalItems());

  const counts = useMemo(() => {
    const map = new Map<string, number>();
    for (const item of items) map.set(item.kind, (map.get(item.kind) ?? 0) + 1);
    return map;
  }, [items]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = items.filter((item) => {
      if (kindFilter !== 'all' && item.kind !== kindFilter) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.creator.toLowerCase().includes(q) ||
        item.tags.some((t) => t.toLowerCase().includes(q))
      );
    });
    const sorted = [...list];
    if (sortId === 'name-asc') sorted.sort((a, b) => a.name.localeCompare(b.name));
    if (sortId === 'name-desc') sorted.sort((a, b) => b.name.localeCompare(a.name));
    if (sortId === 'newest') sorted.sort((a, b) => b.updatedAt - a.updatedAt);
    if (sortId === 'oldest') sorted.sort((a, b) => a.updatedAt - b.updatedAt);
    if (sortId === 'creator') sorted.sort((a, b) => a.creator.localeCompare(b.creator));
    return sorted;
  }, [items, kindFilter, search, sortId]);

  const handleImportFiles = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const file = files[0];
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || ''));
        const result = importItem(parsed);
        if (result.ok) {
          setNotice(result.message);
          setError('');
          refresh();
        } else {
          setError(result.message);
          setNotice('');
        }
      } catch {
        setError('That file is not a creation file — it is not valid JSON.');
        setNotice('');
      }
      setTimeout(() => {
        setNotice('');
        setError('');
      }, 5000);
    };
    reader.onerror = () => setError('Could not read that file.');
    reader.readAsText(file);
  };

  const handleDelete = (item: CommunityItem) => {
    deleteLocalItem(item);
    refresh();
    setNotice(`Deleted "${item.name}".`);
    setTimeout(() => setNotice(''), 3000);
  };

  const handleCloudShare = async (item: CommunityItem) => {
    try {
      await uploadCreationToCloud(item);
      setNotice(`Shared "${item.name}" to the cloud.`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Cloud sharing failed.');
    }
    setTimeout(() => {
      setNotice('');
      setError('');
    }, 5000);
  };

  const preview = (
    <div className="space-y-3">
      <div className="rounded-lg border border-neutral-800 bg-neutral-950 p-4">
        <div className="text-[10px] font-bold uppercase tracking-widest text-neutral-500">Sharing hub</div>
        <div className="mt-2 text-lg font-bold text-white">
          {items.length} creation{items.length === 1 ? '' : 's'} on this device
        </div>
        <div className="mt-3 space-y-1">
          {KINDS.map((k) => {
            const n = counts.get(k.kind) ?? 0;
            if (n === 0) return null;
            return (
              <div key={k.kind} className="flex items-center justify-between text-xs text-neutral-400">
                <span className="flex items-center gap-2">
                  <KindIcon kind={k.kind} /> {k.label}
                </span>
                <span className="font-bold text-white">{n}</span>
              </div>
            );
          })}
          {items.length === 0 && (
            <p className="text-xs text-neutral-500">
              Nothing here yet — make something in any creator and it shows up here.
            </p>
          )}
        </div>
      </div>
      <div className="rounded-lg border border-neutral-800 bg-neutral-950 p-3">
        <div className="text-xs font-bold text-white">How sharing works right now</div>
        <p className="mt-1 text-[11px] leading-relaxed text-neutral-500">
          Export a creation as a file and send it to anyone; they import the file
          here. Cloud sharing (browse everyone else's creations in the game) comes
          later, once the data layer wires it up.
        </p>
      </div>
    </div>
  );

  return (
    <K2Shell
      panelWidth={760}
      title="COMMUNITY CREATIONS"
      breadcrumb="Creations / Community"
      preview={preview}
      prompts={[
        { key: 'A', label: 'Import a file', color: 'green', onClick: () => fileRef.current?.click() },
        { key: 'X', label: 'Refresh list', color: 'blue', onClick: refresh },
        { key: 'B', label: 'Back', color: 'red' },
      ]}
    >
      <input
        ref={fileRef}
        type="file"
        accept=".json,application/json"
        className="hidden"
        onChange={(e) => {
          handleImportFiles(e.target.files);
          e.target.value = '';
        }}
      />

      <div className="flex gap-4">
        <div className="w-64 shrink-0">
          <K2CategoryList
            items={[
              { id: 'all', label: 'All Creations', sublabel: `${items.length} total` },
              ...KINDS.map((k) => ({
                id: k.kind,
                label: k.label,
                sublabel: `${counts.get(k.kind) ?? 0} saved`,
              })),
            ]}
            activeId={kindFilter}
            onSelect={(id: string) => setKindFilter(id)}
          />
        </div>

        <div className="flex-1 min-w-0 space-y-4">
          {notice && (
            <div className="rounded bg-emerald-900/40 border border-emerald-700 px-3 py-2 text-xs font-bold text-emerald-200">
              {notice}
            </div>
          )}
          {error && (
            <div className="rounded bg-red-900/40 border border-red-700 px-3 py-2 text-xs font-bold text-red-200">
              {error}
            </div>
          )}

          <K2SearchSort
            search={search}
            onSearch={setSearch}
            sortOptions={SORT_OPTIONS}
            sortId={sortId}
            onSort={setSortId}
            placeholder="Search by name, creator, or tag…"
            filters={[
              {
                id: 'kind',
                label: 'Type',
                options: [
                  { id: 'all', label: 'All types' },
                  ...KINDS.map((k) => ({ id: k.kind, label: k.label })),
                ],
                value: kindFilter,
                onChange: setKindFilter,
              },
            ]}
          />

          <div className="space-y-1">
            {filtered.map((item) => (
              <div key={`${item.kind}-${item.id}`} className="flex items-center gap-3 rounded border border-neutral-800 bg-neutral-950 px-3 py-2">
                <KindIcon kind={item.kind} />
                <div className="flex-1 min-w-0">
                  <span className="text-sm font-bold text-white">{item.name}</span>
                  <span className="ml-2 text-[10px] font-bold uppercase tracking-wider text-neutral-500">
                    {KIND_LABELS[item.kind] ?? item.kind}
                  </span>
                  <span className="block truncate text-[11px] text-neutral-500">
                    by {item.creator}
                    {item.tags.length > 0 && ` · ${item.tags.map((t) => `#${t}`).join(' ')}`}
                  </span>
                </div>
                <button
                  onClick={() => downloadJson(item)}
                  className="flex shrink-0 items-center gap-1 rounded bg-red-600 px-2.5 py-1.5 text-[11px] font-bold uppercase tracking-wider text-white hover:bg-red-500"
                  title="Export this creation as a file to share"
                >
                  <Download className="w-3.5 h-3.5" /> Export
                </button>
                {CLOUD_ENABLED && (
                  <button
                    onClick={() => handleCloudShare(item)}
                    className="flex shrink-0 items-center gap-1 rounded border border-neutral-700 px-2.5 py-1.5 text-[11px] font-bold uppercase tracking-wider text-neutral-200 hover:border-neutral-500"
                    title="Share this creation to the cloud library"
                  >
                    <Upload className="w-3.5 h-3.5" /> Cloud
                  </button>
                )}
                <button
                  onClick={() => handleDelete(item)}
                  className="shrink-0 p-1 text-neutral-500 hover:text-red-400"
                  title="Delete this creation from this device"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
            {filtered.length === 0 && (
              <p className="text-sm text-neutral-500 py-4">
                {items.length === 0
                  ? 'No creations on this device yet. Make something in any creator — or import a creation file someone shared with you.'
                  : 'No creations match that search or filter.'}
              </p>
            )}
          </div>
        </div>
      </div>
    </K2Shell>
  );
}
