#!/usr/bin/env node
/**
 * verify_ue_includes.cjs — does every #include in unreal/Source resolve to a header that EXISTS?
 *
 *   UE_ROOT=/path/to/unrealengine node scripts/verify_ue_includes.cjs [--list]
 *
 * WHY. Nothing in this repo has ever compiled the Unreal C++ (no engine on any runner), and
 * scripts/verify_ue_api.sh only checks a curated list of symbols. On 2026-11-21 the flagship grapple
 * wrapper (BannonGrappleSceneComponent.cpp, committed as "STRUCTURALLY_VERIFIED") turned out to
 * #include "ContextualAnimManager.h" — a header that does not exist anywhere in UE 5.8.2. A file that
 * includes a nonexistent header cannot compile, and that is checkable WITHOUT building the engine:
 * the engine's full file tree is available from a blob-less clone (git ls-tree needs no file content).
 *
 * HOW. An include resolves if it is (a) generated (*.generated.h — UHT writes it), (b) one of our own
 * headers anywhere under unreal/Source or native/include, (c) a path-suffix match against the engine
 * tree ("GameFramework/Character.h" -> .../Classes/GameFramework/Character.h), or (d) a third-party
 * path the project vendors. NECESSARY, NOT SUFFICIENT: a resolved include can still fail to compile
 * (wrong module dependency, wrong symbols); an UNRESOLVED include certainly fails. Exit 1 if any.
 *
 * The engine tree is read with `git -C $UE_ROOT ls-tree -r --name-only HEAD`, so a sparse/blob-less
 * clone is enough (48 MB on disk for this repo's checks).
 */
'use strict';
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const UE_ROOT = process.env.UE_ROOT || '/workspace/unrealengine';
const LIST = process.argv.includes('--list');

let engineFiles;
try {
  engineFiles = execFileSync('git', ['-C', UE_ROOT, 'ls-tree', '-r', '--name-only', 'HEAD'],
    { encoding: 'utf8', maxBuffer: 1 << 30 }).split('\n');
} catch (_) {
  console.log(`SKIP: no Unreal Engine git tree at ${UE_ROOT} (set UE_ROOT). Not a failure.`);
  process.exit(0);
}
let ver = '?';
try {
  const bv = JSON.parse(execFileSync('git', ['-C', UE_ROOT, 'show', 'HEAD:Engine/Build/Build.version'], { encoding: 'utf8' }));
  ver = `${bv.MajorVersion}.${bv.MinorVersion}.${bv.PatchVersion}`;
} catch (_) { /* version is informational */ }

// every engine header, indexed by every path suffix ("Character.h", "GameFramework/Character.h", ...)
const engineSuffixes = new Set();
for (const f of engineFiles) {
  if (!/\.(h|hpp|inl)$/i.test(f)) continue;
  const parts = f.split('/');
  for (let i = parts.length - 1; i >= 0; i--) engineSuffixes.add(parts.slice(i).join('/'));
}

// our own headers (and native/include), by the same suffix rule
const ownSuffixes = new Set();
function indexOwn(dir) {
  if (!fs.existsSync(dir)) return;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) indexOwn(p);
    else if (/\.(h|hpp|inl)$/i.test(e.name)) {
      const parts = path.relative(ROOT, p).split(path.sep);
      for (let i = parts.length - 1; i >= 0; i--) ownSuffixes.add(parts.slice(i).join('/'));
    }
  }
}
indexOwn(path.join(ROOT, 'unreal'));
indexOwn(path.join(ROOT, 'native'));

// C++ / C standard library headers come from the COMPILER, not the engine tree. (The first run of this
// tool reported 24 "unresolved" <algorithm>/<vector>/<cmath> includes — false positives, fixed here.)
const STDLIB = new Set(('algorithm any array atomic bit bitset cassert cctype cerrno cfenv cfloat charconv chrono ' +
  'cinttypes climits clocale cmath compare complex concepts condition_variable csetjmp csignal cstdarg cstddef ' +
  'cstdint cstdio cstdlib cstring ctime cuchar cwchar cwctype deque exception execution filesystem format ' +
  'forward_list fstream functional future initializer_list iomanip ios iosfwd iostream istream iterator limits ' +
  'list locale map memory memory_resource mutex new numbers numeric optional ostream queue random ranges ratio ' +
  'regex scoped_allocator set shared_mutex source_location span sstream stack stdexcept streambuf string ' +
  'string_view system_error thread tuple type_traits typeindex typeinfo unordered_map unordered_set utility ' +
  'valarray variant vector version assert.h ctype.h errno.h float.h inttypes.h limits.h math.h stdarg.h ' +
  'stddef.h stdint.h stdio.h stdlib.h string.h time.h wchar.h').split(/\s+/));

// Third-party SDKs vendored as git SUBMODULES (gitlinks) whose include roots BannonCore.Build.cs adds.
// They resolve once `git submodule update --init` has run; we only require the submodule to be DECLARED.
const SUBMODULE_HEADERS = [
  { test: (inc) => inc.startsWith('Jolt/'), module: 'unreal/ThirdParty/JoltPhysics' },
  { test: (inc) => inc === 'ggponet.h', module: 'unreal/ThirdParty/GGPO' },
  { test: (inc) => inc === 'llama.h' || inc === 'ggml.h', module: 'unreal/ThirdParty/llama.cpp' },
];
const gitlinks = new Set(execFileSync('git', ['-C', ROOT, 'ls-files', '-s'], { encoding: 'utf8', maxBuffer: 1 << 30 })
  .split('\n').filter((l) => l.startsWith('160000 ')).map((l) => l.split('\t')[1]));
const viaSubmodule = [];

const SRC = path.join(ROOT, 'unreal', 'Source');
const unresolved = [];
let total = 0;
function scan(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) { scan(p); continue; }
    if (!/\.(cpp|h|hpp|inl)$/i.test(e.name)) continue;
    const lines = fs.readFileSync(p, 'utf8').split(/\r?\n/);
    lines.forEach((line, i) => {
      const m = line.match(/^\s*#\s*include\s*[<"]([^>"]+)[>"]/);
      if (!m) return;
      const inc = m[1].replace(/\\/g, '/');
      total++;
      if (/\.generated\.h$/.test(inc)) return;
      if (STDLIB.has(inc)) return;
      if (ownSuffixes.has(inc) || engineSuffixes.has(inc)) return;
      const sm = SUBMODULE_HEADERS.find((s) => s.test(inc));
      if (sm && gitlinks.has(sm.module)) { viaSubmodule.push({ inc, module: sm.module }); return; }
      // relative includes ("../x.h") against the including file
      const rel = path.relative(ROOT, path.resolve(path.dirname(p), inc));
      if (!rel.startsWith('..') && fs.existsSync(path.join(ROOT, rel))) return;
      unresolved.push({ file: path.relative(ROOT, p), line: i + 1, inc });
    });
  }
}
scan(SRC);

const files = new Set(unresolved.map((u) => u.file));
console.log(`UE INCLUDE RESOLUTION against Unreal Engine ${ver} (${engineFiles.length.toLocaleString()} engine files)`);
console.log(`  #include lines scanned: ${total}`);
const subs = [...new Set(viaSubmodule.map((v) => v.module))];
if (subs.length) console.log(`  via declared submodules (run git submodule update --init): ${viaSubmodule.length} include(s) -> ${subs.join(', ')}`);
console.log(`  unresolved: ${unresolved.length} in ${files.size} file(s) — each of these files CANNOT compile`);
const byInc = {};
for (const u of unresolved) (byInc[u.inc] = byInc[u.inc] || []).push(u);
for (const [inc, us] of Object.entries(byInc).sort((a, b) => b[1].length - a[1].length)) {
  console.log(`   ${String(us.length).padStart(3)}x  "${inc}"   e.g. ${us[0].file}:${us[0].line}`);
  if (LIST) for (const u of us.slice(1)) console.log(`          ${u.file}:${u.line}`);
}
if (unresolved.length) process.exit(1);
console.log('ALL INCLUDES RESOLVE.');
