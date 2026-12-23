# Lane BG wire everything — 2026-12-23
Root gap: 13 pulled modules existed in src/modules but were never spliced into playable (positions, modpack94, oldanim145, morepacks114, crossgame Tekken/DefJam, AQ Urban/AllStars/Empire, Backyard52, arenas82, modes140, universe, GM, RPG, dive headbutt). MODPACK/OLDANIM were ESM `export const`, would break classic script — transformed to window globals on splice.
Built `BANNON_WIRE_ALL.js`: unified catalog 459 moves (94 clip-held, 365 slot-only), resolve() attaches targeting plan + contact + replay, feedPreviewer() pushes into ?moveset=1 entries, ?wire=1 overlay counts. Spliced bundle into index.html/BANNON_v150.html/public/index.html parity.
Gate 9/9 (tools/wire/wire_gate.cjs), bundle syntax OK.
Honest: slot-only = selectable/previewer/targeting/contact wired, clip extraction owed (modpack/morepacks/backyard/AQ 0 clip-held; oldanim 94/145 local pack). Tekken 2665/2787 clip-held via registry counts. Pages status errored at check — headed proof owed when live, parent browser lane.
— Muse Cape (lane BG)
