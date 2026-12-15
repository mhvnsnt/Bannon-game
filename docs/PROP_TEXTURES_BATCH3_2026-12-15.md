# 2K19 prop textures batch 3 — 2026-12-15

Plain words: 28 more entrance props now have their own file-given DDS textures embedded (baseColor + normal `_n`), landed beside untouched originals as `<name>_textured.glb`, same route as 0091 Shinai pilot + batch 2. Prop textures 7/42 -> 35/42 (batch 3a first 14, batch 3b second 14 + this doc).

Route per prop: PAC from old Bannon `assets/2k19-packs/entrance-full/pac/prop/<pac>` (size-checked vs contents listing; 9121 re-fetched by blob SHA after a truncated raw fetch) unpacked with lane4 `tools-wwe/pac_unpack.py`; DDS names file-given in 000A folder; base DDS name verified present in the matching part YOBJ strings side by side; DDS->PNG; embedded with lane4 `embed_textures.py`. Only props whose PAC ships exactly one base texture set were embedded, so no material->texture mapping was guessed. `_g/_r/_p/_ao/_mr/_pm/_p2/_mask01/_mask02` DDS not embedded (purpose not decoded, same rule as Shinai_p; `_r` also fails PIL decode, DXGI 72). Source-identical DDS noted: 2072/3071 cap set identical SHA, 6081/6430/6431/6432/6433 h_other set identical SHA, each embedded from its own PAC. 0090/9004/9005/9006 YOBJ also names a `2553_2` set that their PACs do not ship; only shipped `2553_1` embedded.

| Prop PAC | Textured GLB landed | Bytes | Textures embedded (file-given DDS) |
|---|---|---:|---|
| 0090_ClaymoreSword.pac | assets/reference/wwe2k19/glb/props/0090_ClaymoreSword_0090_0000_textured.glb | 3,430,092 | baseColor=2553_1_bc7.dds 2048x1024, normal=2553_1_n.dds 2048x1024 |
| 2072_UndertakerHat(EntWithManager).pac | assets/reference/wwe2k19/glb/props/2072_UndertakerHatEntWithManager_2072_0000_textured.glb | 1,331,242 | baseColor=cap.dds 1024x1024, normal=cap_n.dds 1024x1024 |
| 2555_Hacksaw2X4.pac | assets/reference/wwe2k19/glb/props/2555_Hacksaw2X4_2555_0000_textured.glb | 1,307,153 | baseColor=6386.dds 512x1024, normal=6386_n.dds 512x1024 |
| 2649_IranianFlag(animated).pac | assets/reference/wwe2k19/glb/props/2649_IranianFlaganimated_2649_0000_textured.glb | 1,304,299 | baseColor=2769flag.dds 1024x1024, normal=2769flag_n.dds 1024x1024 |
| 2813_JohnCenaGreenHat.pac | assets/reference/wwe2k19/glb/props/2813_JohnCenaGreenHat_2813_0000_textured.glb | 1,217,100 | baseColor=cap.dds 1024x512, normal=cap_n.dds 1024x512 |
| 2822_paperEmitter(HBKShowcase).pac | assets/reference/wwe2k19/glb/props/2822_paperEmitterHBKShowcase_2822_0000_textured.glb | 225,237 | baseColor=2822_conf_cn.dds 512x512, normal=2822_conf_cn_n.dds 512x512 |
| 2828_Hogan02_FeatherBoa.pac | assets/reference/wwe2k19/glb/props/2828_Hogan02_FeatherBoa_2828_0000_textured.glb | 3,407,939 | baseColor=u_acce.dds 1024x2048, normal=u_acce_n.dds 1024x2048 |
| 2829_Hogan_Modern_Red_Shirt.pac | assets/reference/wwe2k19/glb/props/2829_Hogan_Modern_Red_Shirt_2829_0000_textured.glb | 1,500,636 | baseColor=tops.dds 1024x512, normal=tops_n.dds 1024x512 |
| 3071_UndertakerHat(Entwithmanager).pac | assets/reference/wwe2k19/glb/props/3071_UndertakerHatEntwithmanager_3071_0000_textured.glb | 1,331,246 | baseColor=cap.dds 1024x1024, normal=cap_n.dds 1024x1024 |
| 4001_Hogan_2k15_nWo_Shirt.pac | assets/reference/wwe2k19/glb/props/4001_Hogan_2k15_nWo_Shirt_4001_0000_textured.glb | 1,340,155 | baseColor=tops.dds 1024x512, normal=tops_n.dds 1024x512 |
| 6081_Asukamaskwwe2k17.pac | assets/reference/wwe2k19/glb/props/6081_Asukamaskwwe2k17_6081_0000_textured.glb | 1,319,821 | baseColor=h_other.dds 1024x512, normal=h_other_n.dds 1024x512 |
| 6430_CharlotteRobepropAtt2.pac | assets/reference/wwe2k19/glb/props/6430_CharlotteRobepropAtt2_6430_0000_textured.glb | 1,319,821 | baseColor=h_other.dds 1024x512, normal=h_other_n.dds 1024x512 |
| 6431_CharlotteRobepropAtt3.pac | assets/reference/wwe2k19/glb/props/6431_CharlotteRobepropAtt3_6431_0000_textured.glb | 1,319,821 | baseColor=h_other.dds 1024x512, normal=h_other_n.dds 1024x512 |
| 6432_CharlotteRobepropAtt4.pac | assets/reference/wwe2k19/glb/props/6432_CharlotteRobepropAtt4_6432_0000_textured.glb | 1,319,821 | baseColor=h_other.dds 1024x512, normal=h_other_n.dds 1024x512 |
| 6433_CharlotteRobepropAtt5.pac | assets/reference/wwe2k19/glb/props/6433_CharlotteRobepropAtt5_6066_0000_textured.glb | 1,319,821 | baseColor=h_other.dds 1024x512, normal=h_other_n.dds 1024x512 |
| 9002_FoldablefanAsuka.pac | assets/reference/wwe2k19/glb/props/9002_FoldablefanAsuka_9002_0000_textured.glb | 593,635 | baseColor=u_acce.dds 512x512, normal=u_acce_n.dds 512x512 |
| 9003_KairiSaneChest.pac | assets/reference/wwe2k19/glb/props/9003_KairiSaneChest_9003_0000_textured.glb | 632,636 | baseColor=case.dds 512x512, normal=case_n.dds 512x512 |
| 9004_GranMetallicpinata.pac | assets/reference/wwe2k19/glb/props/9004_GranMetallicpinata_9004_0000_textured.glb | 2,350,946 | baseColor=2553_1_bc7.dds 1024x1024, normal=2553_1_n.dds 1024x1024 |
| 9005_KalistoPinata.pac | assets/reference/wwe2k19/glb/props/9005_KalistoPinata_9005_0000_textured.glb | 713,856 | baseColor=2553_1_bc7.dds 512x512, normal=2553_1_n.dds 512x512 |
| 9006_linceDoradoPinata.pac | assets/reference/wwe2k19/glb/props/9006_linceDoradoPinata_9006_0000_textured.glb | 2,164,806 | baseColor=2553_1_bc7.dds 1024x1024, normal=2553_1_n.dds 1024x1024 |
| 9007_Noisemaker.pac | assets/reference/wwe2k19/glb/props/9007_Noisemaker_9007_0000_textured.glb | 555,332 | baseColor=Shinai.dds 512x512, normal=Shinai_n.dds 512x512 |
| 9011_spraycan.pac | assets/reference/wwe2k19/glb/props/9011_spraycan_9011_0000_textured.glb | 127,009 | baseColor=u_acce.dds 256x256, normal=u_acce_n.dds 256x256 |
| 9063_FrankenTable.pac | assets/reference/wwe2k19/glb/props/9063_FrankenTable_9063_0000_textured.glb | 2,367,559 | baseColor=stretcher.dds 1024x1024, normal=stretcher_n.dds 1024x1024 |
| 9108_PyroCanon.pac | assets/reference/wwe2k19/glb/props/9108_PyroCanon_9108_0000_textured.glb | 1,562,889 | baseColor=bike.dds 1024x2048, normal=bike_n.dds 1024x2048 |
| 9111_Red(MyCareer)list.pac | assets/reference/wwe2k19/glb/props/9111_RedMyCareerlist_9111_0000_textured.glb | 1,068,282 | baseColor=u_acce.dds 1024x1024, normal=u_acce_n.dds 1024x1024 |
| 9121_Candlewall.pac | assets/reference/wwe2k19/glb/props/9121_Candlewall_9121_0000_textured.glb | 1,392,322 | baseColor=u_acce.dds 1024x1024, normal=u_acce_n.dds 1024x1024 |
| 9136_Phone.pac | assets/reference/wwe2k19/glb/props/9136_Phone_9136_0000_textured.glb | 521,809 | baseColor=u_acce.dds 1024x1024, normal=u_acce_n.dds 1024x1024 |
| 9179_SwordStand.pac | assets/reference/wwe2k19/glb/props/9179_SwordStand_9179_0000_textured.glb | 547,729 | baseColor=u_acce.dds 512x512, normal=u_acce_n.dds 512x512 |

Checked and NOT embedded (7/42 remaining), exact reasons:
- 2049_WaterbottleDX2K15_2049_0004.glb: 2 texture sets (bottle+water) in 0004 YOBJ, 2 submeshes, per-submesh mapping not file-proven.
- 2636_AlbertoDelRioCar_2636_0000.glb: 2 texture sets (Black_car+Blk_car_gls) named in both 0000 and 0004 YOBJ, per-submesh mapping not file-proven.
- 2636_AlbertoDelRioCar_2636_0004.glb: 2 texture sets (Black_car+Blk_car_gls) named in both 0000 and 0004 YOBJ, per-submesh mapping not file-proven.
- 2818_FiendHeadlantern_2818_0000.glb: 3 sets (truss, 2816_02, 2816_03_i) + 2816_01 named in 0004/0007 YOBJ but not shipped in PAC; per-part mapping not file-proven.
- 2818_FiendHeadlantern_2818_0004.glb: 3 sets (truss, 2816_02, 2816_03_i) + 2816_01 named in 0004/0007 YOBJ but not shipped in PAC; per-part mapping not file-proven.
- 2818_FiendHeadlantern_2818_0007.glb: 3 sets (truss, 2816_02, 2816_03_i) + 2816_01 named in 0004/0007 YOBJ but not shipped in PAC; per-part mapping not file-proven.
- 9012_ToniStormglasses_9012_0000.glb: PAC ships no DDS at all.

ch textures still 0/7: `pac/ch/ch10002.pac` + `ch10102.pac` are not held in either repo (entrance-full pac/ = audio, evt, gimmick, menu, mov, particle, prop; no ch/), so no ch DDS pull was possible this lane; nothing substituted. No entrance wiring/play claim; board % unchanged.

