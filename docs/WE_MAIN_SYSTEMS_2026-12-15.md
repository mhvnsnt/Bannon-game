# Wrestling Empire main systems census — 2026-12-15 (lane C)

Plain words: StreamingAssets was already fully converted (world 107 +
sprites 132 textures, music 93, sound 261, costumes 748 PNG + 88 GLB).
This batch catalogues the main Unity data that remained, so the next
conversion batches work from exact counts, not guesses.

Source: old `mhvnsnt/Bannon` (read-only, #718)
`alt-sources/wrestling-empire/Wrestling.Empire.v1.77/game/Wrestling Empire_Data/`
(319 files / 428,845,853 B whole tree). UnityPy 1.25.4 census of the 52
main-data files (resources.assets, sharedassets0-24.assets, level0-24,
globalgamemanagers.assets; 47,568,297 B), every source blob SHA verified.

Landed: `assets/data/wrestling-empire/main_census.json` with per-file
object counts, type totals, file-given names, MonoScript class list,
AnimationClip/AudioClip/TextAsset metadata.

Counts (exact denominators): 19,453 objects total. GameObject 3,909,
MonoBehaviour 2,911, Mesh 967, Texture2D 704, Material 423, Sprite 197,
AnimationClip 67 (Standard00-13, Execute01-13, Receive01-13, Assist11,
Take 001 x22, crowd/sign frames), AnimatorController 29, AudioClip 13
(ambience: Aircraft, Backstage, Bathroom, City, Crowd, Fire Loop, Quiet,
Ringtone, Social, Sound x2, Swamp, Train), Avatar 6, TextAsset 4
(BillingMode JSON landed in census; DefaultData 1,316,207-char
BinaryFormatter SaveData, header fields savedChars/savedFeds/wrestler/
booker/progress, raw payload not landed).
MonoScripts 1,270, of which Assembly-CSharp 238 classes = the main
systems list (Match, Roster, Characters, Character, Anims, Costume,
Weapons/Weapon, Contract, Progress, SaveData/SaveSystem, World, Shop,
Scene_Game and 25 other Scene_* classes, all named in census).

Not yet converted (next ranked): resources.assets Mesh 967 + Texture2D 438
(needs resources.assets.resS, split 99,000,000 + 65,074,928 B parts),
AnimationClip 67 curve extraction, sharedassets Texture2D 266/Sprite 188,
DefaultData decode, level MonoBehaviour wiring. Board % moves only on
in-game play proof, still owed.
