# Audio wiring audit + landing — 2026-12-15

Method: GitHub API only (trees/blobs read as data, no clone, no code executed). Old repo `mhvnsnt/Bannon` main `bb9b2f83` (read-only archive) vs slim repo `mhvnsnt/Bannon-game` main `ca4c48fb` before this landing. Code references were grepped as plain text from `index.html` and `BANNON_v150.html` (identical audio reference sets in both), plus `src/components/JukeboxManager.tsx`.

## Inventory: assets/audio

| Repo | Files | Size |
|---|---|---|
| Bannon (archive) | 188 | 506.67 MB |
| Bannon-game (before) | 27 | 7.64 MB |
| Bannon-game (after this landing) | 144 | 137.33 MB |

Formats in archive: .ogg 149 files / 89.8 MB, .wav 14 / 346.1 MB, .m4a 13 / 32.9 MB, .mp3 9 / 37.9 MB, .json 2, .txt 1. Bannon-game before: .ogg 25, .m4a 1, .json 1.

Categories (archive / Bannon-game before): 2K26 entrance themes 40 files 69.48 MB / 0; 2K26 commentary 48 / 2.07 MB vs 3; 2K26 crowd bed/chant/pop 13 / 2.01 MB vs 10; 2K26 ring bell 8 vs 1; 2K26 hit SFX 7 vs 5; 2K26 superstar VO 6 vs 4; root music tracks + masters 43 files / 432.33 MB vs 3; Kenney SFX 21 files / 0.17 MB vs 0; clips-manifest.json present in both (identical blob).

## Code references

- Served HTML (`index.html` = `BANNON_v150.html` for audio): **138 unique audio files** referenced — 16 jukebox tracks at `assets/audio/` root (BANNON_JUKEBOX DEFAULT_TRACKS) + 122 clips at `assets/audio/2k26/` (BANNON_AUDIO_2K26 CLIPS; matches the 122 entries in `2k26/clips-manifest.json`).
- Before landing, only **26 of 138** referenced files existed in Bannon-game (7.60 MB); **112 were missing** and would 404 when served from Bannon-game on the web (relative paths). Note: both audio systems fall back to streaming from `raw.githubusercontent.com/mhvnsnt/Bannon/main/` under `file://` (packaged app) or `BANNON_AUDIO_CDN`, which is why this gap was masked there.
- **1 referenced file exists in neither repo: `assets/audio/dbz.m4a`** (jukebox track 'DBZ'). It cannot be landed from the archive; it needs the source file from the owner or the track entry removed/retargeted.
- `src/components/JukeboxManager.tsx` references 24 more root tracks; only 6 exist byte-exact in the archive (landed here too), 18 are broken references even against the archive (missing extensions, .mp3 names where only .wav masters exist, or absent tracks). Fixing those is a code edit, not a file landing — listed under Remaining.
- Present but unreferenced in Bannon-game before: only `2k26/clips-manifest.json` (the clip registry, kept). Unreferenced in archive: 51 files / 396.84 MB, mostly .wav masters (346.1 MB) and duplicate Mars FMMG takes, plus 20 Kenney SFX + licence and `wwe2k26-audio-registry.json`. These were deliberately NOT landed (repo stays lean; masters remain in the archive).

## Landed in this commit

**117 files, 129689920 bytes (129.69 MB)** — 111 referenced by the served HTML (102.24 MB: 40 entrance themes 69.48 MB, 12 jukebox tracks 30.32 MB, 45 commentary 1.94 MB, 14 other 2K26 clips 0.50 MB) + 6 referenced by src JukeboxManager (27.45 MB). Every file was transferred via the GitHub blob API and verified byte-exact: the blob SHA-1 created in Bannon-game equals the archive blob SHA-1 for all 117 files (table below).

| File | Bytes | Blob SHA-1 (both repos) | Referenced by |
|---|---|---|---|
| `assets/audio/2k26/bell_1.ogg` | 42398 | `85728e790a11f9f666854585eebac37b87f4410d` | index.html / BANNON_v150.html |
| `assets/audio/2k26/bell_2.ogg` | 23726 | `4ac8cacfd07fc90a30a3c00d00bbece1a210a4cd` | index.html / BANNON_v150.html |
| `assets/audio/2k26/bell_3.ogg` | 42825 | `c6f5c945e0d80d7fa6827d4f990bb7b6991c3b1c` | index.html / BANNON_v150.html |
| `assets/audio/2k26/bell_4.ogg` | 49231 | `03a314f503fe2ac1edfafe1a94ba0e462f8ffa5f` | index.html / BANNON_v150.html |
| `assets/audio/2k26/bell_5.ogg` | 32536 | `618547ea83c2d3c5ff7b0f9448758a7abfe78225` | index.html / BANNON_v150.html |
| `assets/audio/2k26/bell_6.ogg` | 54349 | `4df85b93933e5ef021c058b0c52c329765a0b63e` | index.html / BANNON_v150.html |
| `assets/audio/2k26/bell_7.ogg` | 47079 | `73832346d3e9e0d15cae8995b76e41cf5166d364` | index.html / BANNON_v150.html |
| `assets/audio/2k26/chant_pop_1.ogg` | 30681 | `1de891511b8ef3d181f2a30a83d2b16d76d0af3f` | index.html / BANNON_v150.html |
| `assets/audio/2k26/chant_pop_2.ogg` | 91651 | `907708262e4086baecaba110b170f35c1c132b40` | index.html / BANNON_v150.html |
| `assets/audio/2k26/comm_1.ogg` | 19995 | `c1f635153f5ffd36d0a076bbc516cd7cd0ad2b6c` | index.html / BANNON_v150.html |
| `assets/audio/2k26/comm_10.ogg` | 19791 | `a87588dda696f26ad2d0a564169ccbccad461a75` | index.html / BANNON_v150.html |
| `assets/audio/2k26/comm_11.ogg` | 24880 | `87fc728a60fbfa2a12657e45acf178cff80c35bf` | index.html / BANNON_v150.html |
| `assets/audio/2k26/comm_12.ogg` | 30255 | `ac3738c6b21ef2a9ad3852eea2af60fb61de38b8` | index.html / BANNON_v150.html |
| `assets/audio/2k26/comm_13.ogg` | 14055 | `975f5ac597c849e3b52939fdb3615f437968f03f` | index.html / BANNON_v150.html |
| `assets/audio/2k26/comm_14.ogg` | 19798 | `104a39afd376df602b4613bbacf231b1aa69f868` | index.html / BANNON_v150.html |
| `assets/audio/2k26/comm_15.ogg` | 28403 | `27cf060aaf1fee1edf071a0bebd614790c31cc8c` | index.html / BANNON_v150.html |
| `assets/audio/2k26/comm_17.ogg` | 14507 | `c5f54817243959786bb1f6e4064f81f2cd6ae8a0` | index.html / BANNON_v150.html |
| `assets/audio/2k26/comm_18.ogg` | 36920 | `3030767b26255084e8bdfece31860f69641ba003` | index.html / BANNON_v150.html |
| `assets/audio/2k26/comm_19.ogg` | 53539 | `7131ed332e692a5d07ffbfc68fe4138a2f822c12` | index.html / BANNON_v150.html |
| `assets/audio/2k26/comm_20.ogg` | 64636 | `e1b8bdd58890afd0c5f9407cb30a7dff82fc5edb` | index.html / BANNON_v150.html |
| `assets/audio/2k26/comm_21.ogg` | 24139 | `f214f3130c0a312b0857d110d58ca5106d1a5eeb` | index.html / BANNON_v150.html |
| `assets/audio/2k26/comm_22.ogg` | 43781 | `7289adc1f9f2a5d6aae5132e83aee4a3092f42b7` | index.html / BANNON_v150.html |
| `assets/audio/2k26/comm_23.ogg` | 51365 | `5388eaf4c04978e93402558f2644f5396e021238` | index.html / BANNON_v150.html |
| `assets/audio/2k26/comm_24.ogg` | 65960 | `70ab6126236f1f91fe64d3e7d64dc608313b2356` | index.html / BANNON_v150.html |
| `assets/audio/2k26/comm_25.ogg` | 20174 | `32fbdf7c58ad042a748424eff613eb884ec30024` | index.html / BANNON_v150.html |
| `assets/audio/2k26/comm_26.ogg` | 34069 | `91e7cb9b4077d34e5d3fbb7685e80226b28a07e8` | index.html / BANNON_v150.html |
| `assets/audio/2k26/comm_27.ogg` | 51900 | `1cdbbe981633e52b3d848e56f9879e2a9d394b52` | index.html / BANNON_v150.html |
| `assets/audio/2k26/comm_28.ogg` | 68972 | `6a973b2f1a0777c5b5e97a86ea47bc77e4e18aea` | index.html / BANNON_v150.html |
| `assets/audio/2k26/comm_29.ogg` | 14105 | `44a44f47bdacdc9633713590199416872d6ea9e4` | index.html / BANNON_v150.html |
| `assets/audio/2k26/comm_3.ogg` | 34397 | `a75a9b6b915f13f77124fe06f6b2b61f4bcdbbef` | index.html / BANNON_v150.html |
| `assets/audio/2k26/comm_30.ogg` | 27603 | `c65ff2c281a56646d8122ae2635526c20333baa6` | index.html / BANNON_v150.html |
| `assets/audio/2k26/comm_31.ogg` | 33824 | `326c07cf1d28141b785d6b20dc0f6470d7934257` | index.html / BANNON_v150.html |
| `assets/audio/2k26/comm_32.ogg` | 39483 | `b29d03af56dfeab9cb288a7d9dcf32915aea94c3` | index.html / BANNON_v150.html |
| `assets/audio/2k26/comm_33.ogg` | 44782 | `af4fd08b3d21e8949168500c077d4561d90cb243` | index.html / BANNON_v150.html |
| `assets/audio/2k26/comm_34.ogg` | 50365 | `c1a19b709c84b8c664ec239cf6ab58103fbf1ac8` | index.html / BANNON_v150.html |
| `assets/audio/2k26/comm_35.ogg` | 59746 | `f2d9e23ab0c0684783453393d837d9c76ea455cd` | index.html / BANNON_v150.html |
| `assets/audio/2k26/comm_36.ogg` | 70516 | `f727117dbdfc74206ef01e5784c22f31806455f8` | index.html / BANNON_v150.html |
| `assets/audio/2k26/comm_37.ogg` | 83519 | `538509b15300183ff59741c9a61f6a5ddbccd8b3` | index.html / BANNON_v150.html |
| `assets/audio/2k26/comm_38.ogg` | 50941 | `1bd759c1d34fafa3b96dae21a531fdb55c8d3662` | index.html / BANNON_v150.html |
| `assets/audio/2k26/comm_39.ogg` | 42918 | `4eee36504b372b05cc638f1f5dd4cb064f8ec83a` | index.html / BANNON_v150.html |
| `assets/audio/2k26/comm_4.ogg` | 41521 | `aa069322967788bc9bfbd4aee76e2ac185a48fe5` | index.html / BANNON_v150.html |
| `assets/audio/2k26/comm_40.ogg` | 72206 | `9a98955362e3927c31fefaee1546e31127d5dcb1` | index.html / BANNON_v150.html |
| `assets/audio/2k26/comm_41.ogg` | 19564 | `b090571d01f6404a7ce053f18c634b6c89f460e9` | index.html / BANNON_v150.html |
| `assets/audio/2k26/comm_42.ogg` | 21230 | `ae1e7df0a9876a37a437140d0404e80007103aa0` | index.html / BANNON_v150.html |
| `assets/audio/2k26/comm_43.ogg` | 48136 | `9d586010ab4bc83c0bcf07bf0873210d551aab4c` | index.html / BANNON_v150.html |
| `assets/audio/2k26/comm_44.ogg` | 50156 | `8fa70a2043a2187d8e3b053f65db6ab12eb692f2` | index.html / BANNON_v150.html |
| `assets/audio/2k26/comm_45.ogg` | 61934 | `1569e6745e3274f97cb7b224bc1189a300717148` | index.html / BANNON_v150.html |
| `assets/audio/2k26/comm_46.ogg` | 31618 | `cd942901dfa7952c4a7a9357def8b0742b99dd67` | index.html / BANNON_v150.html |
| `assets/audio/2k26/comm_48.ogg` | 75803 | `d45bc23dcd2fd891cde456932cf304df69257cb2` | index.html / BANNON_v150.html |
| `assets/audio/2k26/comm_5.ogg` | 52023 | `3719ce7dc67a954c15f43e126c82227d07b58ec9` | index.html / BANNON_v150.html |
| `assets/audio/2k26/comm_6.ogg` | 64348 | `8334d7c6dd45fe9634f8e8ddab403993fedb6098` | index.html / BANNON_v150.html |
| `assets/audio/2k26/comm_7.ogg` | 73107 | `7ea1357aa9541b055eaff4274e3e1eed84b62f47` | index.html / BANNON_v150.html |
| `assets/audio/2k26/comm_8.ogg` | 77504 | `2489e0444baaee5d2810e7eac1e872e731621f90` | index.html / BANNON_v150.html |
| `assets/audio/2k26/comm_9.ogg` | 13301 | `22a0ec9b1ad358af27c8a5b87a01253a1f672a89` | index.html / BANNON_v150.html |
| `assets/audio/2k26/hit_light_1.ogg` | 6736 | `2a252af723a4cd6ecbc77afb8caccc0e17f4ba0e` | index.html / BANNON_v150.html |
| `assets/audio/2k26/hit_med_2.ogg` | 6795 | `bd074b727569aa38b1c431d3eb54a69102bc6a54` | index.html / BANNON_v150.html |
| `assets/audio/2k26/pop_4.ogg` | 33187 | `5923cd2391172bae8540d11cb3789d45498e6413` | index.html / BANNON_v150.html |
| `assets/audio/2k26/theme_2k26_01.ogg` | 2251640 | `9b5e195d44756802d4952ef70015171d753b99ff` | index.html / BANNON_v150.html |
| `assets/audio/2k26/theme_2k26_02.ogg` | 749069 | `64edfe8fa751f48c931739909939449f1ed09e1a` | index.html / BANNON_v150.html |
| `assets/audio/2k26/theme_2k26_03.ogg` | 1515986 | `26544b065c43d6de5ece62b45196a832a0196907` | index.html / BANNON_v150.html |
| `assets/audio/2k26/theme_2k26_04.ogg` | 1464479 | `eeaefc4289d0bf7381da8663de185d0a85992180` | index.html / BANNON_v150.html |
| `assets/audio/2k26/theme_2k26_05.ogg` | 1174790 | `2e1059a155dee8c09effff3901dd8b58e5f5ede4` | index.html / BANNON_v150.html |
| `assets/audio/2k26/theme_2k26_06.ogg` | 1493724 | `5af3e25db44cf62d34a08e8cd391af3d9c467b1e` | index.html / BANNON_v150.html |
| `assets/audio/2k26/theme_2k26_07.ogg` | 1560764 | `d0d7f201fcc69951d97e9978752e05c45eecaab6` | index.html / BANNON_v150.html |
| `assets/audio/2k26/theme_2k26_08.ogg` | 1605754 | `9c77ecf1e1c28f1d560535bc2adb64449064597a` | index.html / BANNON_v150.html |
| `assets/audio/2k26/theme_2k26_09.ogg` | 1469725 | `f7c857e302fadbf61b5438c5daff70492ed0596a` | index.html / BANNON_v150.html |
| `assets/audio/2k26/theme_2k26_10.ogg` | 1086259 | `35e759a1ad8c2dff4a01397fe16640a97933deb2` | index.html / BANNON_v150.html |
| `assets/audio/2k26/theme_2k26_11.ogg` | 1176567 | `d6f6f2820239338b0b25968cb62e2988299dd6f2` | index.html / BANNON_v150.html |
| `assets/audio/2k26/theme_2k26_12.ogg` | 1119342 | `f4c35a7cb38463fbe7c9a4f62b49f6ca3fddea6d` | index.html / BANNON_v150.html |
| `assets/audio/2k26/theme_2k26_13.ogg` | 1962377 | `8ed30c820d0852556894e947f14148ea90b397fb` | index.html / BANNON_v150.html |
| `assets/audio/2k26/theme_2k26_14.ogg` | 1277932 | `235d2e3a68ddf8658b3cf27df2412d3a730d9de7` | index.html / BANNON_v150.html |
| `assets/audio/2k26/theme_2k26_15.ogg` | 1612527 | `8394139a8a29b8224f1c2f54770d35b2ad1cb70b` | index.html / BANNON_v150.html |
| `assets/audio/2k26/theme_2k26_16.ogg` | 2272910 | `7438248a49ccd913409b2628aa7332fb26fc6115` | index.html / BANNON_v150.html |
| `assets/audio/2k26/theme_2k26_17.ogg` | 2296063 | `f880771e029b134739ab56d9c8b11db2baa1d5b0` | index.html / BANNON_v150.html |
| `assets/audio/2k26/theme_2k26_18.ogg` | 2126427 | `aedf4756e048c5ffb192cf843645657057a95782` | index.html / BANNON_v150.html |
| `assets/audio/2k26/theme_2k26_19.ogg` | 3035490 | `3b101b879960f9b5afd017f991db737d661dcff3` | index.html / BANNON_v150.html |
| `assets/audio/2k26/theme_2k26_20.ogg` | 1030513 | `99ed44cd6917a39d55e74103ab92ee868c52af6b` | index.html / BANNON_v150.html |
| `assets/audio/2k26/theme_2k26_21.ogg` | 937547 | `cef6712573e899dbad170890ff2e2eb101893de4` | index.html / BANNON_v150.html |
| `assets/audio/2k26/theme_2k26_22.ogg` | 2012369 | `a55dc775109af0b40b15cee483333db909f538bd` | index.html / BANNON_v150.html |
| `assets/audio/2k26/theme_2k26_23.ogg` | 1496611 | `c0bb8da0c72f6033071a66e99e175a10348df7c7` | index.html / BANNON_v150.html |
| `assets/audio/2k26/theme_2k26_24.ogg` | 1874050 | `15354e430fc6085d8d4dd64f33e0c74923c35dc9` | index.html / BANNON_v150.html |
| `assets/audio/2k26/theme_2k26_25.ogg` | 1875758 | `5e8c19c539cca85fd4e8d8aa7947ff97987b42c2` | index.html / BANNON_v150.html |
| `assets/audio/2k26/theme_2k26_26.ogg` | 1651658 | `06125a557ef2e32a941be3204ca158359a59a5cc` | index.html / BANNON_v150.html |
| `assets/audio/2k26/theme_2k26_27.ogg` | 1755371 | `4b1b02228eb540c39691285cc491ee55d8a02bda` | index.html / BANNON_v150.html |
| `assets/audio/2k26/theme_2k26_28.ogg` | 1445082 | `f768c1a58f51e35fa865ebbbe413d15e81511385` | index.html / BANNON_v150.html |
| `assets/audio/2k26/theme_2k26_29.ogg` | 2111480 | `ed506fd777a043021705f7f10e594946f28530f7` | index.html / BANNON_v150.html |
| `assets/audio/2k26/theme_2k26_30.ogg` | 1899913 | `1d0d8ad488be1bf3e4228fa30c4ee439cf88ab2a` | index.html / BANNON_v150.html |
| `assets/audio/2k26/theme_2k26_31.ogg` | 2978453 | `6741461c4410b67b3e8469a8a2be83876bd1874e` | index.html / BANNON_v150.html |
| `assets/audio/2k26/theme_2k26_32.ogg` | 2017610 | `d398cc567cbc10b0af1caf3721a5ebd32b1a37a2` | index.html / BANNON_v150.html |
| `assets/audio/2k26/theme_2k26_33.ogg` | 2074370 | `fd1d246d5b93e49b70fd967ec9d04efa344fcdba` | index.html / BANNON_v150.html |
| `assets/audio/2k26/theme_2k26_34.ogg` | 2924843 | `afdc6151b96b18656903c7d53d0f2641e33f939e` | index.html / BANNON_v150.html |
| `assets/audio/2k26/theme_2k26_35.ogg` | 2116140 | `d6a154622b878776e37c753ea8f38cef8f8b7a4a` | index.html / BANNON_v150.html |
| `assets/audio/2k26/theme_2k26_36.ogg` | 1795254 | `245f792f68f178229eb53b121fc6a50941e3f8db` | index.html / BANNON_v150.html |
| `assets/audio/2k26/theme_2k26_37.ogg` | 734516 | `ff890c90b89d610e7c349f7afd66ea95054c0af9` | index.html / BANNON_v150.html |
| `assets/audio/2k26/theme_2k26_38.ogg` | 1780043 | `a458a21b94c448d13f095365cfa6a8a8cb280592` | index.html / BANNON_v150.html |
| `assets/audio/2k26/theme_2k26_39.ogg` | 1781861 | `f0db1ee731eab39e592477ea21c543e031868f61` | index.html / BANNON_v150.html |
| `assets/audio/2k26/theme_2k26_40.ogg` | 1934917 | `f5008dfa6a6410bff3dd68a70976287dc0e096d4` | index.html / BANNON_v150.html |
| `assets/audio/2k26/vo_2.ogg` | 18541 | `38b96472c45007e3f175147853b57875def6e306` | index.html / BANNON_v150.html |
| `assets/audio/2k26/vo_6.ogg` | 18578 | `9c19e0ec69bd14a879d8ceb0c89df668850d00f5` | index.html / BANNON_v150.html |
| `assets/audio/4RTMS - HIRUZEN.mp3` | 4447559 | `2c92b56ee32e32a453bf53734eb4c744401931e4` | src JukeboxManager |
| `assets/audio/Mars FMMG - Zumbando.m4a` | 2285993 | `ec714eef9497a7e9227ef8ba8226c17af2058bef` | src JukeboxManager |
| `assets/audio/caution.ogg` | 1660292 | `b613725af9ccc5b92c8489a9d3b857f7bb60c974` | index.html / BANNON_v150.html |
| `assets/audio/cult.ogg` | 2332654 | `7104092a3c35ce5bacea724616b0ef43c3af4a84` | index.html / BANNON_v150.html |
| `assets/audio/dungeon m_2 fin_1.mp3` | 8145023 | `717d2fbc278e88ae98ecd4b9ce3d79bc9f2e3b1d` | src JukeboxManager |
| `assets/audio/dx.ogg` | 1758007 | `b1f460267045147eeaf7662170a5fc1097bebb75` | index.html / BANNON_v150.html |
| `assets/audio/final_master_switch.mp3` | 3786517 | `f25d43d3cbe1d45c949755ed049650c278c040fa` | src JukeboxManager |
| `assets/audio/gmg m act like ya know_2.mp3` | 3824370 | `5aa21495fe3c5174cfbd54049c78758b070e0316` | src JukeboxManager |
| `assets/audio/jeans.ogg` | 2500973 | `6f8384d2ef7142f7a37fc3548c7661064e7a5502` | index.html / BANNON_v150.html |
| `assets/audio/m finxsse gmg business that pays_3 nrw.mp3` | 4960395 | `a0d547c7d0e177b73397b7f60b7c39ec6ec18481` | src JukeboxManager |
| `assets/audio/mars_dio.m4a` | 2855943 | `26e7544f62f0415937a049714ce9af3721802059` | index.html / BANNON_v150.html |
| `assets/audio/mars_japanese_denim.m4a` | 2536540 | `bb60c98d0614eab8a5662e23b091002af32130e8` | index.html / BANNON_v150.html |
| `assets/audio/mars_obscuro.m4a` | 2807853 | `0b29a65a5fb4e33dd177e9a566e0d9cd8383b9ea` | index.html / BANNON_v150.html |
| `assets/audio/mars_picadero.m4a` | 2267209 | `532c9d4ec0a858e6657af850b6009ccc3cf4dd80` | index.html / BANNON_v150.html |
| `assets/audio/mars_zumbando.m4a` | 2285993 | `ec714eef9497a7e9227ef8ba8226c17af2058bef` | index.html / BANNON_v150.html |
| `assets/audio/opps_fallin.ogg` | 2565230 | `3fa7e6e199f24d8dcdba128db0e1d59f2ece9ae4` | index.html / BANNON_v150.html |
| `assets/audio/sickness.mp3` | 5556811 | `2447c8aee61cba899453ec62f7c7ea2bd5d2ba6d` | index.html / BANNON_v150.html |
| `assets/audio/slo_burn.mp3` | 1192272 | `2a2fed73d6692bec6e7a13842b37c6c667713f23` | index.html / BANNON_v150.html |

## Coverage after landing (honest denominators)

- Served-HTML referenced audio present in Bannon-game: **137 of 138 files (99.3%)**, 109.84 MB of referenced audio; the only gap is `dbz.m4a`, absent from both repos.
- src JukeboxManager referenced tracks present: 6 of 24 exact paths (25%); 18 broken references need code fixes or source files (see Remaining).
- Archive audio deliberately not landed: 44 files (51 unreferenced minus the 6 src tracks and clips-manifest already present), ~369 MB of .wav masters/duplicates/Kenney SFX. Audio *wiring* is therefore ~99% for the served game; audio *archival* in the slim repo is intentionally partial.
- Not yet proven: in-game playback. No code was run for this audit (execution-risk hold); boot/play proof needs owner approval to run the game.

## Remaining / next steps

1. `dbz.m4a`: owner supplies the DBZ track file, or the jukebox entry is retargeted/removed.
2. Fix the 18 broken `src/components/JukeboxManager.tsx` audioUrls (add extensions / point at the landed .ogg/.m4a versions / supply missing tracks) — code edit lane.
3. After execution approval: boot the served game, confirm zero audio 404s in network log, hear menu music, entrance theme, crowd bed, bell, hits and commentary in a match (video proof).
4. Optional: point the `file://` CDN fallback at Bannon-game instead of the archive repo, now that the referenced set lives here.
