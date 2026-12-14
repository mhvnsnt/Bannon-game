/**
 * MatchCreator — the Custom Matches creator, WWE 2K style.
 *
 * Build your own match types: the rules (time limit, disqualifications,
 * count-outs, falls count anywhere), how you win, and the 6-slot weapon
 * wheel — which weapons are hidden under the ring, 2K's setup. Save the
 * match type and load it when you set up a match in Exhibition or Universe.
 *
 * Saved match types live in localStorage under 'bannon_match_v1' so the
 * Community Creations hub can list and share them.
 *
 * WIRING POINT: match setup reads a saved match type by id and applies its
 * rules + weapon wheel to the match. The match engine picks weapons from
 * `weaponWheel` when a wrestler goes under the ring.
 */

import { useMemo, useState } from 'react';
import { Clock, Save, Shield, Swords, Trash2, Trophy } from 'lucide-react';
import { K2Shell } from './K2Shell';
import { K2CategoryList } from './K2CategoryList';
import { K2SearchSort } from './K2SearchSort';
import { K2_RED } from './k2Theme';

export interface MatchType {
  kind: 'match';
  id: string;
  name: string;
  creator: string;
  tags: string[];
  updatedAt: number;
  // Rules
  timeLimitMinutes: number; // 0 = no time limit
  disqualifications: boolean;
  countOut: boolean;
  countOutSeconds: number;
  ropeBreaks: boolean;
  fallsCountAnywhere: boolean;
  elimination: boolean;
  koEnabled: boolean;
  // Win conditions — at least one must be on
  winPinfall: boolean;
  winSubmission: boolean;
  winKo: boolean;
  winEscape: boolean;
  winLastManStanding: boolean;
  // Weapon wheel — 6 slots, 2K's setup
  weaponWheel: string[]; // 6 weapon ids, or 'none'
}

const STORAGE_KEY = 'bannon_match_v1';

const WEAPONS: { id: string; name: string; desc: string }[] = [
  { id: 'none', name: 'Empty slot', desc: 'Nothing hidden here.' },
  { id: 'chair', name: 'Steel Chair', desc: 'The classic. Swings fast, hurts plenty.' },
  { id: 'table', name: 'Table', desc: 'Put them through it.' },
  { id: 'ladder', name: 'Ladder', desc: 'Climb it, swing it, drop it on them.' },
  { id: 'kendo', name: 'Kendo Stick', desc: 'Fast shots, stings like crazy.' },
  { id: 'sledgehammer', name: 'Sledgehammer', desc: 'Slow, heavy, devastating.' },
  { id: 'bat', name: 'Baseball Bat', desc: 'Wrapped in barbed wire if you are feeling mean.' },
  { id: 'trashcan', name: 'Trash Can', desc: 'Loud, dented, and everywhere.' },
  { id: 'guitar', name: 'Guitar', desc: 'Smashes over the back in one hit.' },
  { id: 'stopsign', name: 'Stop Sign', desc: 'Ripped off a post somewhere.' },
  { id: 'brass', name: 'Brass Knuckles', desc: 'Hidden in the fist. Risky if the ref sees it.' },
  { id: 'hammer', name: 'Mallet', desc: 'A big wooden hammer. Cartoonish, painful.' },
];

const TIME_LIMITS = [
  { minutes: 0, label: 'No limit' },
  { minutes: 5, label: '5 minutes' },
  { minutes: 10, label: '10 minutes' },
  { minutes: 15, label: '15 minutes' },
  { minutes: 20, label: '20 minutes' },
  { minutes: 30, label: '30 minutes' },
  { minutes: 60, label: '60 minutes (Iron Man)' },
];

function newId(): string {
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

function loadAll(): MatchType[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveAll(items: MatchType[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  } catch {
    // Storage full — the save is lost.
  }
}

function creatorName(): string {
  return localStorage.getItem('bannon_creator_name') || 'You';
}

function blankMatch(): MatchType {
  return {
    kind: 'match',
    id: newId(),
    name: 'New Match Type',
    creator: creatorName(),
    tags: [],
    updatedAt: Date.now(),
    timeLimitMinutes: 20,
    disqualifications: true,
    countOut: true,
    countOutSeconds: 10,
    ropeBreaks: true,
    fallsCountAnywhere: false,
    elimination: false,
    koEnabled: false,
    winPinfall: true,
    winSubmission: true,
    winKo: false,
    winEscape: false,
    winLastManStanding: false,
    weaponWheel: ['chair', 'table', 'kendo', 'none', 'none', 'none'],
  };
}

type Section = 'rules' | 'wins' | 'weapons' | 'saved';

const SECTIONS: { id: Section; label: string; sublabel: string }[] = [
  { id: 'rules', label: 'Rules', sublabel: 'Time, DQs, count-outs' },
  { id: 'wins', label: 'Win Conditions', sublabel: 'How the match ends' },
  { id: 'weapons', label: 'Weapon Wheel', sublabel: '6 slots under the ring' },
  { id: 'saved', label: 'Saved', sublabel: 'Your match types' },
];

const SORT_OPTIONS = [
  { id: 'name-asc', label: 'Name A–Z' },
  { id: 'name-desc', label: 'Name Z–A' },
  { id: 'newest', label: 'Newest first' },
  { id: 'oldest', label: 'Oldest first' },
];

export function MatchCreator() {
  const [draft, setDraft] = useState<MatchType>(blankMatch);
  const [section, setSection] = useState<Section>('rules');
  const [saved, setSaved] = useState<MatchType[]>(loadAll);
  const [saveTags, setSaveTags] = useState('');
  const [search, setSearch] = useState('');
  const [sortId, setSortId] = useState('newest');
  const [notice, setNotice] = useState('');

  const patch = (p: Partial<MatchType>) => setDraft((d) => ({ ...d, ...p }));
  const weaponsFilled = draft.weaponWheel.filter((w) => w !== 'none').length;
  const winCount = [draft.winPinfall, draft.winSubmission, draft.winKo, draft.winEscape, draft.winLastManStanding].filter(Boolean).length;

  const saveCurrent = () => {
    if (winCount === 0) {
      setNotice('Pick at least one way to win first.');
      setTimeout(() => setNotice(''), 3000);
      return;
    }
    const tags = saveTags.split(',').map((t) => t.trim()).filter(Boolean);
    const item: MatchType = { ...draft, creator: creatorName(), tags, updatedAt: Date.now() };
    const next = [...saved.filter((s) => s.id !== item.id), item];
    saveAll(next);
    setSaved(next);
    setDraft(item);
    setNotice(`Saved "${item.name}".`);
    setTimeout(() => setNotice(''), 3000);
  };

  const loadSaved = (item: MatchType) => {
    setDraft({ ...item, weaponWheel: [...item.weaponWheel, 'none', 'none', 'none', 'none', 'none', 'none'].slice(0, 6) });
    setSaveTags(item.tags.join(', '));
    setSection('rules');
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

  const winLabels = [
    draft.winPinfall && 'Pinfall',
    draft.winSubmission && 'Submission',
    draft.winKo && 'Knockout',
    draft.winEscape && 'Escape',
    draft.winLastManStanding && 'Last Man Standing',
  ].filter(Boolean);

  const preview = (
    <div className="space-y-3">
      <div className="rounded-lg border border-neutral-800 bg-neutral-950 p-4">
        <div className="text-[10px] font-bold uppercase tracking-widest text-neutral-500">Match card</div>
        <div className="mt-2 text-lg font-bold text-white">{draft.name}</div>
        <div className="mt-3 space-y-1.5 text-xs text-neutral-300">
          <div className="flex items-center gap-2">
            <Clock className="w-3.5 h-3.5" style={{ color: K2_RED }} />
            {draft.timeLimitMinutes === 0 ? 'No time limit' : `${draft.timeLimitMinutes} minute limit`}
          </div>
          <div className="flex items-center gap-2">
            <Trophy className="w-3.5 h-3.5" style={{ color: K2_RED }} />
            Win by: {winLabels.length > 0 ? winLabels.join(', ') : '— pick one —'}
          </div>
          <div className="flex items-center gap-2">
            <Shield className="w-3.5 h-3.5" style={{ color: K2_RED }} />
            {draft.disqualifications ? 'DQs on' : 'No DQs'}
            {draft.countOut ? ` · Count-out ${draft.countOutSeconds}s` : ' · No count-out'}
            {draft.fallsCountAnywhere ? ' · Falls anywhere' : ''}
            {draft.elimination ? ' · Elimination' : ''}
            {draft.koEnabled ? ' · KO on' : ''}
          </div>
          <div className="flex items-center gap-2">
            <Swords className="w-3.5 h-3.5" style={{ color: K2_RED }} />
            {weaponsFilled} of 6 weapon slots filled
          </div>
        </div>
        {/* Weapon wheel mini-view */}
        <div className="mt-3 grid grid-cols-3 gap-1.5">
          {draft.weaponWheel.map((w, i) => {
            const weapon = WEAPONS.find((x) => x.id === w);
            return (
              <div
                key={i}
                className={`rounded border px-2 py-1.5 text-center text-[11px] font-bold ${
                  w === 'none' ? 'border-neutral-800 bg-neutral-900 text-neutral-600' : 'border-red-900 bg-red-950/40 text-white'
                }`}
              >
                {weapon ? weapon.name : 'Empty'}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );

  return (
    <K2Shell
      panelWidth={760}
      title="CUSTOM MATCH"
      breadcrumb="Creations / Match"
      preview={preview}
      prompts={[
        { key: 'A', label: 'Save match type', color: 'green', onClick: saveCurrent },
        { key: 'Y', label: 'New match type', color: 'yellow', onClick: () => { setDraft(blankMatch()); setSaveTags(''); } },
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

          {section === 'rules' && (
            <div className="space-y-4">
              <label className="block">
                <span className="text-xs font-bold uppercase tracking-widest text-neutral-400">Match type name</span>
                <input
                  value={draft.name}
                  onChange={(e) => patch({ name: e.target.value })}
                  placeholder="e.g. Street Fight"
                  className="mt-1 w-full rounded border border-neutral-700 bg-neutral-900 px-3 py-2 text-sm text-white placeholder:text-neutral-500"
                />
              </label>

              <div>
                <h3 className="text-xs font-bold uppercase tracking-widest text-neutral-400 mb-2">Time limit</h3>
                <div className="flex flex-wrap gap-2">
                  {TIME_LIMITS.map((t) => (
                    <button
                      key={t.minutes}
                      onClick={() => patch({ timeLimitMinutes: t.minutes })}
                      className={`px-3 py-1.5 rounded border text-sm font-bold transition-colors ${
                        draft.timeLimitMinutes === t.minutes
                          ? 'bg-red-600/20 border-red-600 text-white'
                          : 'border-neutral-800 bg-neutral-950 text-neutral-300 hover:border-neutral-700'
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <RuleToggle
                  label="Disqualifications"
                  desc="The ref can throw the match out for cheating — low blows, weapons in front of the ref, outside help."
                  checked={draft.disqualifications}
                  onChange={(v) => patch({ disqualifications: v })}
                />
                <RuleToggle
                  label="Count-out"
                  desc="Stay outside the ring too long and you lose by count-out."
                  checked={draft.countOut}
                  onChange={(v) => patch({ countOut: v })}
                />
                {draft.countOut && (
                  <label className="block pl-1">
                    <span className="text-xs font-bold uppercase tracking-widest text-neutral-400">
                      Count-out at {draft.countOutSeconds} seconds
                    </span>
                    <input
                      type="range"
                      min={5}
                      max={20}
                      value={draft.countOutSeconds}
                      onChange={(e) => patch({ countOutSeconds: Number(e.target.value) })}
                      className="mt-1 w-full max-w-xs"
                    />
                  </label>
                )}
                <RuleToggle
                  label="Rope breaks"
                  desc="Grabbing the ropes breaks a pin or a submission hold."
                  checked={draft.ropeBreaks}
                  onChange={(v) => patch({ ropeBreaks: v })}
                />
                <RuleToggle
                  label="Falls count anywhere"
                  desc="Pins and submissions count outside the ring too — the whole arena is fair game."
                  checked={draft.fallsCountAnywhere}
                  onChange={(v) => patch({ fallsCountAnywhere: v })}
                />
                <RuleToggle
                  label="Elimination"
                  desc="Multi-person match: losers leave one by one until one wrestler is left."
                  checked={draft.elimination}
                  onChange={(v) => patch({ elimination: v })}
                />
                <RuleToggle
                  label="Knockouts"
                  desc="A beaten-down wrestler can be knocked out cold — the Danger warning shows on the HUD."
                  checked={draft.koEnabled}
                  onChange={(v) => patch({ koEnabled: v })}
                />
              </div>
            </div>
          )}

          {section === 'wins' && (
            <div className="space-y-3">
              <p className="text-sm text-neutral-400">
                How the match can end. Pick at least one — a match with no way to win
                never ends.
              </p>
              <RuleToggle
                label="Pinfall"
                desc="Hold their shoulders down for the three-count."
                checked={draft.winPinfall}
                onChange={(v) => patch({ winPinfall: v })}
              />
              <RuleToggle
                label="Submission"
                desc="Make them tap out or pass out in a hold."
                checked={draft.winSubmission}
                onChange={(v) => patch({ winSubmission: v })}
              />
              <RuleToggle
                label="Knockout"
                desc="Knock them out cold. Needs Knockouts turned on in Rules."
                checked={draft.winKo}
                onChange={(v) => patch({ winKo: v, koEnabled: v ? true : draft.koEnabled })}
              />
              <RuleToggle
                label="Escape"
                desc="Win by getting out — over the top of the cage or through the door."
                checked={draft.winEscape}
                onChange={(v) => patch({ winEscape: v })}
              />
              <RuleToggle
                label="Last Man Standing"
                desc="Beat them down so they cannot answer the ref's 10-count."
                checked={draft.winLastManStanding}
                onChange={(v) => patch({ winLastManStanding: v })}
              />
              {winCount === 0 && (
                <div className="rounded bg-amber-900/40 border border-amber-700 px-3 py-2 text-xs font-bold text-amber-200">
                  No way to win picked — this match can never end. Turn one on.
                </div>
              )}
            </div>
          )}

          {section === 'weapons' && (
            <div className="space-y-4">
              <p className="text-sm text-neutral-400">
                Six slots under the ring — pick which weapons are hidden there. When a
                wrestler reaches under the ring, they pull one of these out.
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {draft.weaponWheel.map((slot, i) => (
                  <label key={i} className="block rounded-lg border border-neutral-800 bg-neutral-950 p-3">
                    <span className="text-xs font-bold uppercase tracking-widest text-neutral-400">
                      Slot {i + 1}
                    </span>
                    <select
                      value={slot}
                      onChange={(e) => {
                        const next = [...draft.weaponWheel];
                        next[i] = e.target.value;
                        patch({ weaponWheel: next });
                      }}
                      className="mt-1 w-full rounded border border-neutral-700 bg-neutral-900 px-2 py-2 text-sm text-white"
                    >
                      {WEAPONS.map((w) => (
                        <option key={w.id} value={w.id}>{w.name}</option>
                      ))}
                    </select>
                    <span className="mt-1 block text-[11px] text-neutral-500">
                      {WEAPONS.find((w) => w.id === slot)?.desc}
                    </span>
                  </label>
                ))}
              </div>
              <p className="text-xs text-neutral-500">
                {weaponsFilled} of 6 slots filled. Empty slots mean sometimes there is
                nothing under the ring to grab.
              </p>
            </div>
          )}

          {section === 'saved' && (
            <div className="space-y-4">
              <div className="rounded-lg border border-neutral-800 bg-neutral-950 p-3 space-y-2">
                <div className="text-xs font-bold uppercase tracking-widest text-neutral-400">Save this match type</div>
                <input
                  value={saveTags}
                  onChange={(e) => setSaveTags(e.target.value)}
                  placeholder="Tags, comma separated — e.g. hardcore, cage"
                  className="w-full rounded border border-neutral-700 bg-neutral-900 px-3 py-2 text-sm text-white placeholder:text-neutral-500"
                />
                <button
                  onClick={saveCurrent}
                  className="flex items-center gap-2 rounded bg-red-600 px-4 py-2 text-xs font-bold uppercase tracking-widest text-white hover:bg-red-500"
                >
                  <Save className="w-4 h-4" /> Save match type
                </button>
              </div>
              <K2SearchSort
                search={search}
                onSearch={setSearch}
                sortOptions={SORT_OPTIONS}
                sortId={sortId}
                onSort={setSortId}
                placeholder="Search saved match types by name, creator, or tag…"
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
                      title="Delete this match type"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
                {filteredSaved.length === 0 && (
                  <p className="text-sm text-neutral-500 py-4">
                    {saved.length === 0
                      ? 'No saved match types yet — build one and save it here.'
                      : 'No saved match types match that search.'}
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

function RuleToggle({
  label,
  desc,
  checked,
  onChange,
}: {
  label: string;
  desc: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <label className="flex items-start gap-3 rounded-lg border border-neutral-800 bg-neutral-950 p-3 cursor-pointer hover:border-neutral-700">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="mt-0.5 h-4 w-4 shrink-0 accent-red-600"
      />
      <span>
        <span className="block text-sm font-bold text-white">{label}</span>
        <span className="block text-xs leading-relaxed text-neutral-400">{desc}</span>
      </span>
    </label>
  );
}
