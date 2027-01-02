# EntranceListData section-8 re-decode + SmartMenu focus graph — Jan 1 2027

- `entrance_section8_redecoded.json` — 631 held section-8 rows under the corrected
  Aurora field map: f0 wrestler_id, f1 entrance_name_sdb, f2 entrance_type,
  f4 entrance_id, f5 title, f6 double, f7 mitb, f8 music_index_id, f11 light_show.
  Held decode is 10 columns wide, so f10-f13 (incl. f11 light_show) = 0 decoded.
- `smartmenu_focus_graph.json` — 39 Screens files, 932 id occurrences, 687 unique
  ids, 726 nodes, 1,075 edges (932 contains_id, 140 id-path parent/child,
  3 naming-derived submenu). Proven focus order: 0.
- `hud_focus_index.json` — HUD catalog held 100/106 (6 missing named);
  102 layout files listed incl. 2 operationHUD outside the 106 count;
  21,824 element strings, 147 focus-state elements across 15 layouts.
- SDB join: 0. No .sdb/ENG text held; f1 unresolved on all 631 rows;
  899 preset names (426/110/156/45/13/7/63/7/72) joined: 0. Nothing guessed.
- Music names resolved: 0. Light channels decoded: 0.
- `tools/build_pack.py` rebuilds the three JSONs from
  `workspace/top-rope-hardsearch-jan1` held packs.

Sign: Muse Fringe
