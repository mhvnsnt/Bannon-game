# Closer camera + voice line trace Dec 22

## Closer full match
- Camera dist 5.0/4.4/4.6 -> 4.7/4.1/4.3 m (ring/down/edge) in match.gd _place_cam.
- Full demo route ran entrance->prematch(Marks)->bell->match->pin/count/win/rematch/bell, 6290 frames, referee count 1-2-3, then OOM at telemetry flush under shared load; telemetry file 0 bytes, no finished full-match mp4 claimed. Marks/Cody/Bob/invasion/ref-bump landed a44b70e/085ec29 previously, segment gates PASS there.

## Voice line: "chance to compete for some real hardware, yeah you do"
Exact trace, no guessing:
- NOT in any wired Bannon voice clip. All 48 commentary clips + 6 superstar VO clips transcribed (faster-whisper tiny.en) Dec 22; none contains the line. Transcripts: comm_1-8 match-start lines (lines_1.pck), comm_9-16 move calls (lines_psms_1/lines_tsms), comm_17-20 lines_2, comm_21-24 title-match intros (lines_bs), comm_25-28 team lines (lines_ts), comm_29-36 lines_3, comm_37-40 lines_ps_1 (Otis/Dom, legends, Lesnar, Rey/Eddie), comm_41-48 lines_tses (Hart Foundation, Nash, nWo, Los Garza, Afa/Sika, hostile takeover, Islanders). vo_1-6 ssvo_lines_1: shouts only (Whoo/Woooo/Come on/Oh my god).
- Wired source: WWE 2K26 FitGirl fg-03 sound banks, Wwise .wem decoded to assets/audio/2k26/comm_*.ogg + vo_*.ogg, manifest assets/audio/2k26/clips-manifest.json (wem ids per clip).
- Trigger in Bannon web game (src/modules/BANNON_ARENA_2K26.js BANNON_AUDIO_2K26): commentary stingers are content-unlabeled, picked RANDOMLY from all 48, fired on finisher connect, 25% of heavy connects, or huge crowd pop (intensity>=0.8), 8s cooldown. VO random on entrances. So any line heard in Bannon web play came from that random pool, not a mode-specific trigger; the hardware line is not in the pool, so it did not play from Bannon wired audio.
- Remaining exact source: undecoded remainder of fg-03 lines_*.pck banks (only 48 of thousands of lines extracted, picked by duration/energy). Next: decode full lines banks, transcribe, label by meaning, wire title-match lines only to title matches.
