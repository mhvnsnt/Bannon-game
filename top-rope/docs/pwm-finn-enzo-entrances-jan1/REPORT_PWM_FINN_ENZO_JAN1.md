# PWM Finn Balor + Enzo & Cass entrance ports — pulled + inspected — Jan 1 2027 — Muse Fringe

## Verdict first
Both complete packages PULLED FREE, no login/paywall gate, payloads inspected file-by-file
with sha256, zip integrity clean (`testzip` = None for both). No installer or .asi was run.
These are complete donor packages: motion/camera clips+adefs, cutscene assembly/events,
lighting chases, Finn smoke particles + jacket cloth, Enzo mic prop + voiceover plugin +
GFX, characters, theme .wem. Attach-ready zip (pwm-finn-enzo-jan1.zip) holds this report + manifest/SHA256SUMS/
sources/raw/scripts; both original payload zips are loose in pwm-finn-enzo-jan1/downloads/
with hashes above — duplicating the 1.09 GB Enzo zip into an outer zip was cut twice by
disk quota (OSError 122 at 156 MB outer; zip store I/O error during Enzo entry; df 72%
42 GB avail, reflink not permitted), so single-copy loose payloads are the held form. Manifest/docs landed Bannon-game main, zero deletions
(commit recorded in MANIFEST.json / final report; binaries NOT committed to git).

## Exact pages / downloads (browser.search + browser.open + curl only, no live browser)
### 1. Finn Bálor WWE 2K19-2K20 Entrance Port -> WWE 2K26
- Page: https://www.prowrestlingmods.io/file/20261026211625205845
  (author Foltzyyy, platform WWE 2K26, category animation, uploaded 2026-10-26 21:16:25,
  427 downloads / 1,475 views at pull; preview https://foltzyyy.com/mod/finn-balor — JS-only, no text)
- Download: https://dl.foltzyyy.com/mods/finn-balor-2k20/FinnBalorEntrancePort.zip
  86,993,417 B, Last-Modified Mon, 02 Nov 2026 23:29:44 GMT,
  ETag "d60ead7502818f45e8f0fd08fdbe7c12-2"
  sha256 c9a59f48e44cc7ed22987de2c28752f7e2c7ce06eb572fe831174178b921657d
- Page claim, verbatim scope: entire motion ported with camera, lighting, smoke,
  jacket physics (custom), events and commentary; .wem theme included for timing.
- Payload proof: 114 entries incl. dirs, 84 files, 148,200,490 B uncompressed.
  - Motion/camera: Files/Animation/CaeAdvanced/{1031961,1131961,1231961,1331961,1431961}
    .adefs+.clips (5 segments). Cutscene/CaeAdvanced same 5 IDs .jsfb +
    CutsceneAssembly/31961.jsfb strings: Intro=1031961, Stage=1131961, Ramp=1231961,
    RingIn=1331961, Ring=1431961. Entrance ID 31961.
  - Donor template paths in jsfb strings: Intro-RingIn
    `434_ENT_SINGLE_Finn_Balor_Demon_17_M_Face`, Ring
    `118_ENT_SINGLE_Chris_Jericho_18_M_Face` (face/template donor structure;
    .clips payload is the ported motion — do not read donor name as motion source).
  - Lighting: LightShow/Chases/Chase8961-8963.jsfb (3),
    LightShow/PostProcess/PostProcess_8961-8962.jsfb (2),
    Cutscene/ListData/PostProcessArenaLockWhitelist.jsfb.
  - Smoke: Particle/Popcorn/.../Superstar/31961/finn20_mist.pkfx (169,332 B) +
    finn20_smokeup.pkfx (320,094 B) + .jsfb stubs + 3 FX textures;
    Particle/Superstar/31961.jsfb (event binding).
  - Character/jacket physics: Files/Characters/576_Finn_Balor_2019/
    576_Default_Attire/576_Attire.mcd (11,948,772 B) + 576_Attire.ycl cloth (865,296 B)
    + jacket.jmtl + textures; BaseModel/baseModel.mcd (6,761,220 B). 49 character files.
    README credit: Finn Balor model JoeMashups' LEVIATHAN Pack.
  - Commentary: Files/plugins/CustomCommentary.asi (224,256 B, NOT run) +
    CustomCommentary.ini mapping `31961 = 426`.
  - Audio: `Finn Balor Theme.wem` 8,960,555 B.
  - EntranceInstaller.exe 13,811,506 B — NOT RUN, inspect-only. Install route per README:
    installer next to Files/, pick Tribute BakeMe / Meta data baking folder, bake,
    pick Finn template in Create An Entrance. Undo via installer.

### 2. Enzo Amore & Big Cass WWE 2K18 Entrance & Victory Ports -> WWE 2K26
- Page: https://www.prowrestlingmods.io/file/20261101023445981891
  (author Foltzyyy, WWE 2K26, animation, uploaded 2026-11-01 02:34:46,
  462 downloads / 2,135 views at pull; preview https://foltzyyy.com/mod/enzo-and-cass — JS-only)
- Download: https://dl.foltzyyy.com/mods/enzo-and-cass/EnzoAndCassPorts.zip
  1,087,078,576 B, Last-Modified Mon, 02 Nov 2026 23:11:19 GMT,
  ETag "68f945587c8ed8391d9ef5fbd2cf6680-17"
  sha256 60d97ffc59fa00dd4c1a48c1646f8db2ae3d66531a7fd003fa0a548c33e94348
- Page claim: tag entrance+victory, Enzo solo entrance+victory from 2K18, lights,
  cheetah-print mic, custom voiceovers, crowd cues + audio fade, both characters,
  GFX with intro, .wem theme.
- Payload proof: 181 entries = 181 files (no dir entries), 1,162,126,091 B uncompressed.
  - Motion/camera: Files/Animation/CaeAdvanced 12 .adefs+.clips pairs:
    tag entrance 31962 segments 1031962/1131962/1231962/1331962/1431962,
    solo entrance 31963 segments 1031963/1131963/1231963/1331963/1431963,
    tag victory 30962 = 1030962, solo victory 30963 = 1030963.
    Cutscene/CaeAdvanced 12 .jsfb + CutsceneAssembly/{31962,31963,30962,30963}.jsfb;
    assembly strings name `31962_ENT_TAG_Enzo_Amore_Big_Cass_2K18_MF` and
    `550_ENT_SINGLE_Enzo_Amore_2K18_MF_RT`, RingIn segment labelled.
  - Donor template paths: tag Intro-Ramp `1367_ENT_TAG_Bludgeon_Brothers_CAE_M_Heel`,
    tag RingIn/Ring `1414_ENT_TAG_Hayes_and_Williams_CAE_M_Face`;
    solo `550_ENT_SINGLE_R_Truth_Rapper_M_Face` except RingIn
    `718_ENT_SINGLE_Trick_Williams_CAE_M_Face`; tag victory
    `6706_VIC_TAG_The_Usos_M_Face`; solo victory `6122_VIC_SINGLE_Devon_Dudley_M_Face`.
    Prop channels o6092 (mic) + ringmat o2755 present in strings.
  - Lighting: LightShow/Chases/Chase8964-8973.jsfb (10) +
    Cutscene/Lights/{31962,31963}/lightObjects.jsfb. No smoke/particle files (0 .pkfx) —
    Enzo package is lights, not smoke. Exact.
  - Mic prop: Files/Props/7962_Enzo_Cass_Microphone/ .mcd+.mtls+textures +
    havok/0159.hkt + 0159_v2019.hkt (25,684 B each).
  - Voiceover/crowd: Files/plugins/CustomSSVO.asi (275,968 B, NOT run) +
    CustomSSVO.pck 38,144,454 B + CustomSSVO.lines + CustomSSVO.ini
    (`31962 = 910001@INTRO+0`, `31963 = 910003@INTRO+0`, RingAnnouncer/Commentary
    Silent = 31962, 31963; sections INTRO/STAGE/RAMP/RINGIN/RING).
  - Characters: Characters/EnzoAmore 71 files (575_Default_Attire .mcd 9,979,952 B +
    .ycl 281,344 B + BaseModel 6,526,704 B), Characters/BigCass 40 files
    (Attire.mcd 10,088,504 B + BaseModel 6,771,832 B).
  - GFX: GFX/EnzoAndCass/{Titantron,Stage,Apron,Barricade,Banner}.bk2,
    156,945,336-198,471,540 B each (~951 MB total — the bulk of the 1.09 GB zip).
  - Audio: Theme.wem 8,853,204 B.
  - EntranceInstaller.exe — NOT RUN. README route: add Characters + GFX via Meta/Tribute
    first, note character IDs, installer next to Files/, enter IDs (mic speeches bind to
    them; blank = everybody), bake, templates ENZO AMORE & BIG CASS / ENZO AMORE.

## Download route notes (exhausted, exact)
- PWM page is a Nuxt SPA; public API record at api.prowrestlingmods.io/api/mod/<token>
  exposed the direct dl.foltzyyy.com zip URL. No login, no paywall, no Discord/Patreon gate.
- Finn: single curl, exact Content-Length, sha above.
- Enzo: Cloudflare intermittently ignores Range (200 full-file instead of 206) on large
  ranges and workspace quota cut overshot duplicates. Final file assembled from a
  single-stream partial (774,500,352 B) + verified 16 MiB 206 chunks (status checked
  before body read, retry on 200) to exact 1,087,078,576 B; zip testzip clean and every
  inner file CRC/sha256 read back in inspect_payloads.py — assembly proven, not assumed.
- Raw page HTML in pack has the public page API token redacted before packing.

## How Top Rope uses this (next, ranked)
1. Decode .clips/.adefs segment banks (31961 Finn; 31962/31963/30962/30963 Enzo) with
   held Aurora clips tooling into Top Rope motion/camera/event tracks — Intro/Stage/
   Ramp/RingIn/Ring segmentation is already the entrance state machine.
2. Lighting: Chase8961-8963 + PostProcess8961-8962 (Finn), Chase8964-8973 +
   lightObjects (Enzo) decode to synced light cues; Finn pkfx smoke + Particle jsfb
   to smoke events; CustomCommentary/CustomSSVO ini mappings to commentary/VO cue IDs.
3. Jacket .ycl + mic .hkt as cloth/prop physics donors; GFX .bk2 as titantron/stage/
   apron/barricade/banner donor (transcode, do not ship raw).
4. Installer/ASI binaries stay unrun on this VM; if owner wants in-2K26 proof, that is a
   Windows/Tribute bake step on a PC copy, named as such — payload inspection here is
   the complete proof obtainable without running them.

## Files in this pack
- downloads/FinnBalorEntrancePort.zip, downloads/EnzoAndCassPorts.zip (originals loose, hashes above;
  docs attach zip is ../pwm-finn-enzo-jan1.zip)
- payload-manifest.json (every inner file: size, compressed size, CRC32, sha256, category,
  README/ini text, jsfb donor strings), SHA256SUMS (267 lines), SOURCES.json,
  inspect_payloads.py, resume_enzo.py, raw/ (page HTML token-redacted, API JSON, headers)
Sign: Muse Fringe
