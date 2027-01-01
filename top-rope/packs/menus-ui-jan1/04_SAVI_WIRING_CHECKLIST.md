# 04 — Savi wiring checklist (attach order)

1. Boot: start attract/live match FIRST, mount menu over it
   (`TopRopeMenu.mount(el, menu_spec, {art, onSelect, sfx})`, link
   `menu.css`). Menu must never block the match render; world keeps moving.
2. Wire `onSelect`: PLAY→match setup, SELECT via PLAY rows, PAUSE from
   match, RESULTS after finish, OPTIONS/CONTROLS real settings (lane-3
   controls pack is the mapping base). Unbuilt modes: tile `disabled:true`
   with lock, never fake screens.
3. Fill art slots in order: `logo_main`, his fighter renders
   (`render_<fighter>`), arena previews, tile art, glyphs, fonts, sfx,
   `ad_banner`/`ad_endcard` (Marsnetwork/YouTube). Empty slot = transparent.
4. HUD: keep HUD2K in-match; pause dims it 40%; fighter count picks layout
   name from the 106 catalog map in `menu_spec.json`.
5. Proof gate before showing owner: boot film showing (a) live match behind
   HOME, (b) cursor light-up on every tile via pad + mouse, (c) PLAY →
   setup → select → match → pause → results → rematch, (d) words readable
   on brightest frame, phone + desktop widths. No burned-in labels.
6. Extraction next (own-copy, pre-done tools in `02_`): 2K26 UI `.jsfb`
   decode + tile/font DDS; Def Jam menu textures via defjam-tools;
   Backyard `GAMEDATA.WAD`/`PWF`; AKI AkiTexture menu graphics. Drop into
   slots, re-shoot proof. Retail bytes stay out of the public repo.

— Muse Fringe
