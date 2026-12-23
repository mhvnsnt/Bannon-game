# WWE lines banks: transcribe, label by meaning, title lines title-only — Dec 22

## Held clips done (all of them)
All 48 commentary + 6 superstar VO clips held in Bannon-game transcribed
(faster-whisper tiny.en, Dec 22) and meaning-labeled in
`assets/audio/2k26/comm-labels.json` (clip, wem id, source bank, transcript,
meaning, pool). Pools: generic 12, title 5, specific 31 quarantined,
entrance VO 6.

Title lines (title matches ONLY): comm_19 championship gold on the line,
comm_21 North American Champion entrance, comm_22 NXT Women's title,
comm_23 NXT UK Tag Team Championship, comm_24 WWE Universal Championship.

Wiring (`src/modules/BANNON_ARENA_2K26.js` BANNON_AUDIO_2K26): random pool
was all 48 unlabeled; now generic 12 any match, +title 5 only when
`MATCH_SETUP.isTitleMatch/titleMatch/championship/title`,
`window.BANNON_TITLE_MATCH`, or `BANNON_AUDIO_2K26.setTitleMatch(true)`.
Specific lines (cage/chamber/Iron Man/triple threat/mixed tag/team/superstar
names) quarantined from random pool until their context is wired.
Gate `tools/audio/comm_label_gate.py` PASS.

## "Chance to compete for some real hardware" line
Not in any held clip (transcripts prove it). It lives in the undecoded
remainder of the fg-03 `lines_*.pck` banks: only 48 of thousands of lines
were ever extracted. Full banks are inside fg-03.bin on the Oracle VM
(/data/2k/downloads/2k26fg/); Oracle runners oracle-ppp/oracle-bannon
checked offline Dec 22, no fg-02/fg-03 parts in any repo, no .pck on disk.
Ready pipeline `tools/audio/lines_bank_decode.py` (AKPK carve .wem ->
vgmstream/ffmpeg -> transcribe -> meaning label, title pool title-only),
self-test PASS. When a runner is online or fg-03 parts land: decode full
banks, transcribe, label, wire title lines title-only, find hardware line
exact bank/wem.

## Render
Quiet full-match render (load 0.2): see full-match-lines-dec22 proof +
telemetry in this folder / out dir. Gates re-run on telemetry.

Render attempts Dec 22 night: full 640x360/60 reached prematch/bell then
killed for time under shared load; 480x270/30 partial; headless full route
reached t=67.58 (grapple reversal) then OOM exit 137; downpin segment OOM.
No finished full-match mp4 claimed. Labels/gate landed main 20bf683.
Full banks exact: fg-03.bin 25,617,425,603 B on Oracle VM
/data/2k/downloads/2k26fg/, lines banks 149-516 MB each in registry
assets/audio/wwe2k26-audio-registry.json; selective extract on Oracle is
the fetch route, runners offline.
