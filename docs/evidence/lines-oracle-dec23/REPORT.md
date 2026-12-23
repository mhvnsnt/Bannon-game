# Oracle lines banks — runners still offline, one-dispatch extract ready (2026-12-23)

Owner order Dec 23 00:54 CST: keep pulling everything from WWE 2K26, wiring
everything up, getting it all into the repo. This lane: full `lines_*.pck`
commentary banks (held state Dec 22, main 20bf683/e3b8733: 48 comm + 6 VO
transcribed/labeled generic12/title5/specific31-quarantined/entranceVO6,
gate PASS, title lines title-matches ONLY; "chance to compete for some real
hardware" line NOT in held clips, lives in undecoded fg-03 banks).

## Oracle check, proven live 2026-12-23T06:55-06:57Z
- `oracle-bannon` (mhvnsnt/Bannon): status **offline**, busy false.
- `oracle-ppp` (mhvnsnt/physics-playground-pwa): status **offline**, busy false.
- Bannon-game / Bannon-play / WWE-2k-repo: 0 runners.
- No SSH host config on this VM; historical record: SSH egress blocked, no
  key/user for bannon-oracle-vm here. Runner is the only route.
- No `lines_*.pck`, no `.pck`, no `fg-0*.bin` anywhere under ~/workspace
  (find maxdepth 4, Dec 23). Nothing held to decode; no fake decode claimed.
- Disk 58% (86G/150G), under sweep threshold; nothing deleted.

## Landed this pass (real wiring, ready to fire)
`oracle-lines-extract.yml` in this folder, mirroring the proven
oracle-bf01-138 pattern (wine unarc_cmd, no checkout, disk guard,
skip-if-identical release upload):
1. Hard size gate: fg-03.bin must be exactly 25,617,425,603 B at
   `/data/2k/downloads/2k26fg/WWE 2K26 [FitGirl HV Repack]/fg-03.bin`.
2. `unarc l` listing captured; exact file-given `lines_*.pck` names parsed
   (no invented bank names); zero found = honest FAIL with listing tail.
3. Selective extract of each named bank only into
   `/data/2k/extracted/2k26-lines-pck/` (rerun-safe skip existing).
4. sha256 + size + magic manifest `manifest-lines-pck.tsv`.
5. Banks + manifest + listing uploaded as prerelease assets
   (default tag `oracle-lines-pck-2026-12-23`) in physics-playground-pwa.
YAML validated locally (parse OK). gh token lacks workflow scope, so the
file lands here in evidence like the bf01-138 workflow, not in
`.github/workflows/`.

## Exact remaining gap / next step (one dispatch once VM is up)
1. Start Oracle VM (browser, tenancy route) until `oracle-ppp` online.
2. Land `oracle-lines-extract.yml` into physics-playground-pwa
   `.github/workflows/` (browser upload or workflow-scoped token), dispatch.
3. Pull release assets here; run `tools/audio/lines_bank_decode.py`
   (AKPK carve .wem -> vgmstream/ffmpeg -> faster-whisper transcribe ->
   meaning label; title pool title-matches ONLY, specific quarantined).
4. Find exact bank/wem for "chance to compete for some real hardware",
   wire labeled pools into BANNON_AUDIO_2K26, run comm_label_gate, land
   verified main, comment mhvnsnt/Bannon issue #718.
Until step 1: 0 new lines decoded, held 48+6 labels unchanged and wired.
