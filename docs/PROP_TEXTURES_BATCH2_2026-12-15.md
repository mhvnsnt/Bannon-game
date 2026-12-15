# 2K19 prop textures batch 2 — 2026-12-15

Plain words: 6 more entrance props now have their own file-given DDS textures embedded (baseColor, plus normal where the PAC ships a `_n` DDS), landed beside the untouched originals as `<name>_textured.glb`, same route as the 0091 Shinai pilot (docs/LANE4_RETARGETED_2K19_2026-12-15.md). Prop textures 1/42 -> 7/42.

Route per prop: PAC from old Bannon `assets/2k19-packs/entrance-full/pac/prop/<pac>` unpacked with lane4 `tools-wwe/pac_unpack.py`, DDS names file-given in the SOBJ/000A folder, DDS->PNG, embedded with lane4 `embed_textures.py` into a copy of the landed GLB. Only single-material GLBs in this batch, so no material->texture mapping was guessed. `_g/_r/_p/_ao/_mr/_pm` DDS in the PACs were not embedded (purpose not decoded, same rule as Shinai_p).

| Prop PAC | Textured GLB landed | Bytes | Textures embedded (file-given DDS) |
|---|---|---:|---|
| 2474_dxsticks.pac | assets/reference/wwe2k19/glb/props/2474_dxsticks_2474_0000_textured.glb | 5,531 | baseColor=2474.dds 32x32 |
| 6060_ToniStormglasses.pac | assets/reference/wwe2k19/glb/props/6060_ToniStormglasses_6060_0000_textured.glb | 136,593 | baseColor=glasses.dds 512x512, normal=glasses_n.dds 512x512 |
| 2115_BeerCan.pac | assets/reference/wwe2k19/glb/props/2115_BeerCan_2115_0000_textured.glb | 373,121 | baseColor=can.dds 512x512, normal=can_n.dds 512x512 |
| 4104_plushSword.pac | assets/reference/wwe2k19/glb/props/4104_plushSword_4104_0000_textured.glb | 364,871 | baseColor=Plush_Sword.dds 512x1024 |
| 9009_JerryLawlerCrown.pac | assets/reference/wwe2k19/glb/props/9009_JerryLawlerCrown_9009_0000_textured.glb | 221,242 | baseColor=cap.dds 512x256, normal=cap_n.dds 256x256 |
| 4003_SethWandererTorch.pac | assets/reference/wwe2k19/glb/props/4003_SethWandererTorch_4003_0000_textured.glb | 741,197 | baseColor=6011.dds 512x1024, normal=6011_n.dds 256x512 |

Checked and NOT embedded, exact reasons: 9012_ToniStormglasses.pac unpacks to YOBJ + bins with no DDS at all (its texture is not in its own PAC; not substituted from 6060). 2049_WaterbottleDX2K15 GLB (0004 part) has 2 materials and the PAC ships bottle + water DDS sets; which material takes which set is not file-proven here, so it stays untextured until the YOBJ material mapping is decoded. Remaining: 35/42 props untextured. No entrance wiring/play claim; board % unchanged.

