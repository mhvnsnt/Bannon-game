# Xbox / Steam / modding-community registry — Bannon (2026-12-20)

Owner order Dec 20 22:11 CST: connect Xbox + Steam, inventory owned games,
pull extracted/decrypted modding-community files/code for owned games relevant
to Bannon (WWE 2K26 / GTA / UFC / Tekken etc.), wire into repos, land verified.

## Account state (checked 2026-12-20)
- Secure Vault: NO saved login for xbox.com, microsoft.com, or steampowered.com
  (credentials.list returned empty for all three). No password was asked for or
  recorded. Library inventory therefore needs the live browser session
  (parent-agent browser task) signed into Xbox / Steam, or the owner saving
  those logins to the vault. This is a routing fact, not a refusal: every
  route below is ready to run the moment a session exists.
- Confirmed owned / held from owner context and repos (not invented):
  - Xbox Series X; GTA VI on Xbox (Save Garage work, manual slot SARC0014).
  - WWE 2K26 material held in repos: `mhvnsnt/Bannon` (archive),
    `mhvnsnt/Bannon-game` (working), `mhvnsnt/WWE-2k-repo`,
    `mhvnsnt/WWE-2k26-bf100-wave2`, `mhvnsnt/wwe-wrestler-models`.
  - Tekken: `mhvnsnt/teardown-tekken7`, Tekken 7 SK_CH_* character GLBs held.
  - GTA/Chimera: `mhvnsnt/chimera-save-garage`, `chimera-windows-probe`,
    `chimera-female-models`, `dress-to-impress-gta`. Held GTA VI material is
    saves/layout/catalogue/schema only — 0 RAGE code/meshes/clips held; never
    claim otherwise.
  - M-Endorphin: `mhvnsnt/M-Endorphin` (registry 2,479; wireable 2,315).
  - UFC: no held retail files verified in repos yet.

## Fetch / extraction routes per game (community tools, own-copy extraction)
- WWE 2K26 (PC/Steam): CakeTools/CakeHook/CakeView + Tribute 26 are the
  community installers (.pac injection via _mods folder, .cak mods);
  Pro Wrestling Mods hosts free mods. Open tool found:
  https://github.com/detourneme/WWE2k26-Backporter
  Route: Steam copy -> CakeView bake/extract -> pac/ch, arena, anim26 banks
  -> Bannon-game manifest + cleanliness/route gates before wiring.
- Tekken 7/8 (Steam): FModel / UModel (UE Viewer) export mesh glTF/PSK +
  textures; u4pak/UnrealPak packing; Tekken 7 extracting/packing tools:
  https://github.com/a5tronomy/Tekken-7-Extracting-Packing-Tools
  Tekken 8 tutorial + glTF plugin: https://www.nexusmods.com/tekken8/mods/435
  tkdata.bin moveset loader: https://github.com/umin135/Polaris_TKDataModLoader
  Route: own Steam pak files -> FModel JSON + UModel glTF (all weights) ->
  Blender/Godot, skeleton-exact, never guessed mapping.
- GTA V (Steam) / GTA VI (Xbox): CodeWalker (RPF explorer, ymap/ytyp, XML),
  OpenIV (Legacy mods folder), Sollumz (Blender ydr/ydd/yft/ybn/ytd/ycd),
  OpenRAGE (open-source, keys from own copy at runtime, no game files/keys
  bundled). GTA VI Xbox: save/layout route only until a readable own-copy
  install exists; no RPF9 archive held.
- EA Sports UFC 5/6 (Frostbite): Frosty Toolsuite / Frostbite Modding Tool
  (FMT) / Frostbite-Scripts for EBX/superbundle extraction from own copy:
  https://github.com/NicknineTheEagle/Frostbite-Scripts
  https://github.com/fmtdev/fmt.releases/blob/HEAD/README.md
  Note: FMT supported-games table does not list UFC; UFC extraction is
  unverified until tested against an owned install — label estimates.

## Wiring law (standing owner rules)
- Source-exact first, physics/variants on top; exact pairing/facing/contact
  from files; only file-given names; unknown stays unknown.
- Models stay clean every frame (crush/twist/volume/stretch/handcuff gate);
  gate FAIL is never shown as progress.
- Land in repo main same session with manifests/hashes; nothing in downloads
  or temp; no passwords/keys/credential values in repos, ever.
- Rainbow crowd palette kept until owner says otherwise.

## Next actions in order
1. Parent browser task: Xbox + Steam signed-in library inventory (owned
   titles + platform), save logins to vault if owner approves the card.
2. For each owned relevant title, run its route above on the owner's copy /
   community tools, land extracted manifests + converted data in Bannon-game
   (big raw packs in their own storage repos per registry decision).
3. bf01 motion-bank extraction (bakedfile01.cak + Oodle + Aurora + key) to
   raise bound past 7,098/14,999.
4. UFC route test only against an owned install; report exact result.
