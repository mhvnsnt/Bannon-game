# Oracle lines banks — still unreachable, pipeline fixed + one dispatch ready (2026-12-23b)

Lane A, Muse Fringe. Base: slim mhvnsnt/Bannon-game origin/main e12c5ac
(commentary generic12/title5/specific29 context-wired, comm_10+12
quarantined, gate PASS). Old Bannon archive untouched. Work clone
~/workspace/bannon-oracle-lines-dec23b (sparse partial clone of e12c5ac),
NOT pushed, coordinator integrates. Zero file deletions.

## Live Oracle check, proven 2026-12-23 20:39-20:48 CST (02:39-02:48Z)
- `oracle-bannon` (mhvnsnt/Bannon): **offline**, busy false,
  labels self-hosted,Linux,X64,oracle,bannon. Queued keepalive/drive-sync
  runs piling up behind it (latest 51481282200, 2026-12-24T01:19Z).
- `oracle-ppp` (mhvnsnt/physics-playground-pwa): **offline**, busy false,
  labels self-hosted,Linux,X64,oracle. No queued runs there.
- mhvnsnt/Bannon-game: 0 runners registered, no workflows except Pages.
- No lines release assets in physics-playground-pwa (checked 50 releases);
  nothing already extracted to pull.
- Tailscale on this VM: Not connected. No ~/.ssh/config, no Oracle host
  alias/key/user held here. Historical record (Dec 20): VM root disk 100%
  full (290G, ~0-15M free), runner services active/enabled but starved,
  Run Command user has no passwordless sudo, no SSH key/password held.
  That is why reboot alone did not revive the runners.
- gh token scopes: gist, read:org, repo — no workflow scope, so
  .github/workflows/* cannot be pushed from here by git.
- Local: no lines_*.pck / ssvo_lines_*.pck / fg-0*.bin under ~/workspace
  (find maxdepth 4). Held sample only: 48 comm + 6 VO across lines_1/2/3,
  lines_bs, lines_ps_1, lines_psms_1, lines_ts, lines_tses, lines_tsms,
  ssvo_lines_1 (4-8 clips each); "hardware" in 0 held transcripts.
- Disk here 59% (88G/150G), under sweep threshold; nothing deleted.
- Conclusion: **0 new lines decoded, no fake decode.** The exact
  "chance to compete for some real hardware" bank/wem cannot be named
  until a bank is in hand; the finder for it is now built and gated.

## Pipeline defects found + fixed this pass
1. `tools/audio/lines_bank_decode.py --transcribe` was a stub: it printed
   instructions and wrote empty transcripts. Now it runs faster-whisper
   for real, and hard-errors with the exact install command when the
   module is missing (it is missing on this VM; no transcripts faked).
   `--transcripts-json` also accepts an external whisper run.
2. `label()` defaulted unknown lines to **generic** — a team-specific
   line ("A defeat for Fraxiom") would have played in any match. Now
   generic requires an explicit any-match phrase; unknown lines go to
   `quarantine_unlabeled`; title words (incl. hardware) -> title pool,
   title matches only; match-type words -> specific.
3. Carve accepted any RIFF bytes; now validates RIFF/WAVE + size, records
   bank/index/offset/bytes/sha256/duplicate_of/duration/convert tool+error,
   resume-safe conversion, `--limit` pilot, `--search` (default
   "real hardware") writing hardware-candidates.json with exact bank/wem.
4. Workflow (new copy in this folder) vs Dec 23 version: root-disk guard
   (>=2GB free, the Dec 20 runner killer), case-insensitive bank listing,
   AKPK magic hard gate, streaming sha256 (no whole-bank read into RAM),
   >1.9GB banks split .partNN for the GitHub 2GB release-asset cap,
   size-mismatched assets re-uploaded --clobber instead of skipped stale,
   dry_run list-only input, timeout 360 > per-bank 7200s.
5. New `tools/audio/oracle_lines_dispatch_check.py`: one read-only command
   that re-proves runner/release/token/Tailscale/SSH/local-bank state and
   prints the exact next command (exit 0 ready, exit 3 offline).
6. New `tools/audio/test_lines_bank_decode.py`: synthetic AKPK gate.

## Gates (docs/evidence/lines-oracle-dec23b/gate.log)
- LINES DECODE GATE PASS (14 checks: labeling, carve validity/exactness,
  hardware exact hit naming bank+wem, transcribe-absent hard error).
- COMM LABEL GATE PASS on e12c5ac (generic12, title-only 19,21-24,
  specific 29 context clips, quarantined 10+12; node context tests PASS).
- Workflow YAML parse OK, runs-on [self-hosted, oracle], embedded bash
  `bash -n` rc 0, embedded python compiles.
- Dispatch check live: exit 3, both runners offline (evidence above).

## Exact next command sequence (when Oracle VM is revived)
1. Oracle console: start bannon-oracle-vm AND free root-disk space first
   (100% root Dec 20 is the root cause; runner services are enabled and
   should self-start once disk breathes). Browser/tenancy route, not
   available to this subagent.
2. `python3 tools/audio/oracle_lines_dispatch_check.py` -> exit 0.
3. Land this folder's oracle-lines-extract.yml as
   .github/workflows/oracle-lines-extract.yml in
   mhvnsnt/physics-playground-pwa (browser upload; token lacks workflow
   scope), then one dispatch:
   `gh workflow run oracle-lines-extract.yml -R mhvnsnt/physics-playground-pwa -f release_tag=oracle-lines-pck-2026-12-23`
   (optional first: add `-f dry_run=true` to list banks only).
4. Pull + decode + find hardware line + wire title-only:
   `gh release download oracle-lines-pck-2026-12-23 -R mhvnsnt/physics-playground-pwa -D ~/workspace/bannon-lines-pck`
   (cat any .partNN in order, verify manifest sha256)
   `python3 -m pip install faster-whisper` (once; not installed here)
   `python3 tools/audio/lines_bank_decode.py ~/workspace/bannon-lines-pck ~/workspace/bannon-lines-decoded --transcribe`
   -> hardware-candidates.json names the exact bank/wem; add it to
   comm-labels.json pool title + COMM_TITLE, run
   `python3 tools/audio/comm_label_gate.py`, land verified.

— Muse Fringe
