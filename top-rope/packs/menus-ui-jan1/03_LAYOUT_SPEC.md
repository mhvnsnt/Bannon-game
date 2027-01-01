# 03 — Layout spec: transparent menus over live in-match action

Owner locks (Jan 1 2027): main menu **starts in-match action** (keep his
intention — boot lands in a live match with the menu over it, attract-mode
style, never a dead terminal screen); menus **transparent**, action visible
behind; **words readable**; layout **like WWE 2K26**; human substance from
2K26 / Def Jam / Backyard / Japanese decomps, reskinned to Bannon/Marsnetwork.

## Layer stack (bottom → top)
1. **Live match** — full-screen, always rendering behind menus (AI vs AI
   attract match on boot; player's paused/live match under pause menu).
   Menu open never stops the world except explicit pause.
2. **Readability scrim** — transparent gradient only behind text zones
   (left column + bottom prompt bar), max 55% black at text edge fading to
   0. No full-screen opaque panel, ever. Action stays visible center/right.
3. **Art slots** — hero render, tile art, logo (named slots below).
4. **Tiles / list + cursor** — the interactive layer.
5. **Overlays** — top bar (logo left, profile/currency right), bottom
   controller-prompt bar, toast/song-notification corner (Def Jam lesson),
   advertising banner slot (Marsnetwork/YouTube, owner Jan 1 order) kept
   clear of tiles and prompt bar.

## Screens (2K26 structure, his universe)
### HOME (main menu, over live match)
- Top-left: `logo_main` slot (BANNON / TOP ROPE). Top-right: profile chip.
- Hero zone right 55%: live match is the hero (his intention) — optional
  `hero_render` slot overlays only when attract match is off.
- Tile grid left/bottom-left, 2K26 HOME order reskinned:
  PLAY (highlighted default, accent light-up), STORY, SHOWCASE→`LEGENDS`,
  THE ISLAND→`MARSNETWORK HUB`, UNIVERSE, MyGM→`BOOKER`, CREATION,
  ONLINE section row: LOBBIES, LEADERBOARDS, LOCKER CODES, OPTIONS,
  COMMUNITY, CONTROLS. Locked/unbuilt tiles show dimmed with lock glyph —
  never fake-working.
- Each tile: art slot + label + one-line sublabel (VPG instructions-panel
  lesson: highlighted tile shows its description in the info strip).

### PLAY → match setup (Fire Pro split)
Left list (match type, fighters 2-8, arena, rules, difficulty), right
preview (arena preview art slot + selected fighters' renders), bottom
prompt bar. Arena list feeds from held `ArenaData.jsfb` names once decoded;
until then his arena names. Fighter count picks HUD layout from the held
106 catalog (`2K18_1on1` … `2K18_8man` base map).

### SELECT (roster)
Grid of render slots + name plate; cursor light-up + scale 1.04; selected
fighter steps into live scene (Gorilla MAIN MENU 3D precedent: walk-in,
taunt, walk back) when model route allows; render slot is the fallback.

### PAUSE (in-match)
Transparent left column over frozen/live match: RESUME, RESTART, CONTROLS,
OPTIONS, QUIT TO HOME. Match HUD (HUD2K) stays visible, dimmed 40%.

### RESULTS / END CARD
Winner render slot + name in display type, match rating stars, REMATCH /
CHANGE FIGHTERS / HOME tiles, advertising end-card slot (owner order).

### OPTIONS / CONTROLS
Left category list, right settings rows, value light-up on change;
CONTROLS shows the 2K26-base mapping with his layer on top (lane-3 pack),
button-glyph slots (VPG lesson).

## Type + readability (hard rules)
- Display: condensed heavy uppercase, letter-spacing 0.02em; interim stack
  `Archivo Expanded/ Oswald/ Arial Narrow` system fallbacks until extracted
  2K26 font lands in `font_display` slot. Body: clean grotesque.
- Sizes at 1080p reference, scale by viewport: tile label 28-34px,
  screen title 56-72px, sublabel/info 16-18px, prompt bar 15px. Nothing
  under 14px at 720p. Phone (Spawn): tiles min 48px touch height.
- Contrast: white text on scrim ≥ 4.5:1 measured against brightest match
  frame; text-shadow 0 2px 12px rgba(0,0,0,.65) always. Accent = Mars red/
  orange light-up (his branding), never blue 2K copy.
- Words never over faces/ring center: text zones are left column + bottom
  bar by construction.

## Cursor + light-up states (the v1082 failure, fixed by spec)
Every interactive element has 5 states, all animated, none bare:
`idle` (art 85% brightness, label 90% white) → `hover/focus` (accent edge
glow + art 100% + label full white + scale 1.03 + info strip updates +
move sound slot) → `press` (scale .98, accent flash, confirm sound slot) →
`selected/locked-in` (persistent accent bar) → `disabled` (40% + lock).
Keyboard arrows/WASD, gamepad d-pad/left stick, mouse hover all drive the
**same** focus cursor (VPG virtual-pad lesson); focus is always visible.
Wrap-around navigation; focus memory per screen; Esc/B = back one level.

## Transitions / flair (Def Jam + 2K26, no hand art)
- Screen in: tiles stagger-rise 24px + fade, 60ms apart, 220ms ease-out;
  scrim fades 180ms; match camera slow orbit continues underneath.
- Screen out: 140ms fade/slide toward travel direction.
- Tile focus: glow pulse once (not looping strobe), info strip crossfade.
- Confirm: accent sweep across tile 160ms, then transition.
- Toasts (unlocks, song change, ad rotation): slide from bottom-right,
  hold 3.5s, never steal focus.
- Reduced-motion setting: all of the above become 80ms fades.

## Art slots (extracted/his art drops in; empty = transparent, never fake)
`logo_main`, `hero_render`, `tile_play`, `tile_story`, `tile_legends`,
`tile_hub`, `tile_universe`, `tile_booker`, `tile_creation`, `tile_online`,
`render_<fighter>`, `arena_<name>`, `glyph_a/b/x/y/lb/rb/dpad/start`,
`font_display`, `font_body`, `sfx_move`, `sfx_confirm`, `sfx_back`,
`ad_banner`, `ad_endcard`, `grit_overlay` (Backyard alternate skin:
tape/marker/chain-link textures over same layout, toggle in OPTIONS).
Slot fill order: his renders/logo first, extracted 2K26 structure textures
reskinned second, Def Jam/Backyard/Japanese dressing third.

## Spawn limit
Module + CSS + spec < 60 KB total, zero dependencies, zero external fonts/
images required to run. Art slots lazy-load; menu works artless-but-styled
(scrim+type+states) and only gets richer as slots fill.

— Muse Fringe
