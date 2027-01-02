# Report — exact joins, counts, zero plain — Muse Fringe

## EntranceListData section 8, corrected schema
Source held: `Entrances/EntranceListData.jsfb` (bf02-full, 375,016 B, ident Entr)
as decoded in held-entrance-data/wwe2k26-entrance-assignments.json.
Section counts held: 1:2080 2:2080 3:2080 4:76 5:9 6:88 7:304 8:631.
Corrected map: AuroraForge entry-studio-service.js (its v116 extract: 754 rows,
18,096 light channels; not merged with the held 631).

| field | label | present | unique | range |
|---|---|---|---|---|
| f0 | wrestler_id | 631 | 631 | 1-13103 |
| f1 | entrance_name_sdb | 631 | 569 | 8156047-4292836233 |
| f2 | entrance_type | 234 | 5 | 0-5 |
| f3 | hide_id (held value) | 621 | 471 | 100-1881 |
| f4 | entrance_id | 621 | 459 | 102-1881 |
| f5 | title_entrance_id | 517 | 10 | 701-1203 |
| f6 | double_champion_ent_id | 516 | 15 | 26000-26019 |
| f7 | mitb_entrance_id | 609 | 463 | 17-2535 |
| f8 | music_index_id | 631 | 426 | 0-30006 |
| f9 | movie_wrestler_id (held value) | 18 | 15 | 425265229-4264757334 |
| f10 | unk_0 | 0 | 0 | absent in held decode |
| f11 | light_show | 0 | 0 | absent in held decode |
| f12/f13 | unk_1/unk_2 | 0 | 0 | absent in held decode |

Zero plain: SDB text held 0; f1 names resolved 0/631; preset names held 899
(singles 426, alt 110, tag 156, trio 45, quad 13, quint 7, title 63, double 7,
mitb 72) joined 0; music names 0; light_show rows 0; light channels 0;
raw EntranceListData.jsfb held locally 0 (find), GitHub code search
mhvnsnt/WWE-2k-repo + mhvnsnt/Bannon-game 0 indexed hits; WWE-2k-repo holds
tools/stringdb-cryptor, no SDB text found. Route to close: extract raw
EntranceListData.jsfb + ENG.sdb + MusicList.jsfb from bakedfile01/02 (Oracle /
Windows Aurora helper), then f11 + SDB + music joins decode for real.
Conflict flagged: held f7 range looks music-like and f8 looks gfx/movie-like
under old labels; corrected labels applied as instructed, conflict not hidden.
f3/f9 held values do not fit hide_id u64 / movie_wrestler u16 widths either —
raw re-decode is the fix, not relabeling guesses.

## SmartMenu focus graph (39 Screens, HUD 100/106)
39 Screens files, 932 id occurrences, 687 unique ids, 124 ids shared across
files. SmartMenu+SmartMenuBG: 60 id occurrences. Graph: 726 nodes, 1,075 edges
= 932 contains_id + 140 id-path parent/child + 3 naming-derived submenu edges
(MainMenu->2K23_MainMenu_Submenu->{_Roster, 2K23_MainMenu_CommunityCreations}).
Proven focus order / directional nav: 0 — no edge invented beyond ids.
HUD: catalog 106, missing raw 6 named (2K18_radial_menu, 2K18_rumble_select,
2K18_rumble_select_8man, 2K18_run_in, 2K18_run_in_weapon_select,
2K18_WWE_LIVE_show), held 100/106; 102 layout files listed (63 ingame_HUD +
37 2k22_HUD + 2 ingame_operationHUD outside the 106), 21,824 element strings,
147 focus-state elements (highlight/focus/selected/Default) in 15 layouts.

Sign: Muse Fringe
