import json, collections, pathlib, hashlib, re
home=pathlib.Path.home()
base=home/"workspace/top-rope-hardsearch-jan1"
out=home/"workspace/top-rope-entrance-smartmenu-jan1/top-rope/packs/entrance-smartmenu-redecode-jan1"
a=json.loads((base/"held-entrance-data/wwe2k26-entrance-assignments.json").read_text())
names=json.loads((base/"held-entrance-data/wwe2k26-entrance-names.json").read_text())
rows=a['sections']['8']
# Corrected schema per task/Aurora entry-studio-service.js f0..f13; held decode is 10 cols wide.
labels={0:'wrestler_id',1:'entrance_name_sdb',2:'entrance_type',3:'hide_id_or_held_f3',4:'entrance_id',5:'title_entrance_id',6:'double_champion_ent_id',7:'mitb_entrance_id',8:'music_index_id',9:'movie_wrestler_id_or_held_f9',10:'unk_0',11:'light_show',12:'unk_1',13:'unk_2'}
def stats(i):
    vals=[r[i] for r in rows if i<len(r) and r[i] is not None]
    return {'field':i,'label':labels[i],'present_in_held_decode':len(vals),'null_or_absent':len(rows)-len(vals),
            'unique':len(set(vals)),'min':min(vals) if vals else None,'max':max(vals) if vals else None}
field_stats=[stats(i) for i in range(14)]
rede=[]
for idx,r in enumerate(rows):
    rede.append({'row_index':idx,'f0_wrestler_id':r[0],'f1_entrance_name_sdb':r[1],'f1_name_resolved':None,
      'f2_entrance_type':r[2],'f3_held_value':r[3],'f4_entrance_id':r[4],'f5_title_entrance_id':r[5],
      'f6_double_champion_ent_id':r[6],'f7_mitb_entrance_id':r[7],'f8_music_index_id':r[8],
      'f9_held_value':r[9],'f10_unk_0':None,'f11_light_show':None,'f12_unk_1':None,'f13_unk_2':None,
      'raw_held_10col':r})
entrance={'schema':'top-rope/entrance-listdata-section8-redecoded/v1','signed':'Muse Fringe','date':'2027-01-01',
 'source':a['source'],'held_schema_superseded':a['schema'],
 'corrected_schema_source':'AuroraForge entry-studio-service.js measured field map (754 rows / 18096 light channels on its v116 extract); applied here to held 631-row bf02 decode',
 'section_counts_held':a['section_counts'],'section8_rows':len(rows),
 'field_map':{str(k):v for k,v in labels.items()},'field_stats':field_stats,
 'joins':{'sdb_text_held':0,'f1_name_resolved':0,'preset_names_held':names['total'],
   'preset_name_categories':{k:len(v) for k,v in names['categories'].items()},
   'preset_names_joined_to_rows':0,'music_names_resolved':0,'light_show_rows_decoded':0,
   'light_channels_decoded':0,'raw_entrancelistdata_jsfb_held_locally':0},
 'conflicts_plain':[
   'Held decode is 10 columns wide: f10-f13 absent, so f11 light_show = 0 rows decoded here; raw EntranceListData.jsfb not held locally (find: 0) and GitHub code search in mhvnsnt/WWE-2k-repo + mhvnsnt/Bannon-game returned 0 indexed hits.',
   'Aurora measured extract has 754 section-8 rows; held bf02 decode has 631. Counts are not merged.',
   'Value ranges: held f7 (609 present, 17-2535) looks music-like and held f8 (631 present, 0-30006, 426 unique) looks gfx/movie-like under the old labels; corrected-schema labels above are applied exactly as instructed (f4 entrance_id, f8 music_index_id) and the range conflict is flagged, not hidden. Music names resolved: 0.',
   'SDB join: no .sdb / ENG text held locally (find: 0); WWE-2k-repo holds tools/stringdb-cryptor only. f1 stays an unresolved u32 SDB id on all 631 rows; 899 preset names joined: 0. No name guessed.'],
 'rows':rede}
(out/'entrance_section8_redecoded.json').write_text(json.dumps(entrance,indent=1))

st=json.loads((base/"stage/top-rope/packs/menus-hud-camera-hardsearch-jan1/screen_tree.json").read_text())
hud=json.loads((base/"stage/top-rope/packs/menus-hud-camera-hardsearch-jan1/hud_bindings.json").read_text())
nodes=[]; edges=[]
for f in st['files']:
    fid='file:'+f['screen_file']
    nodes.append({'id':fid,'kind':'screen_file','size':f['size'],'sha256':f['sha256'],'screen_id_count':len(f['screen_ids'])})
    for sid in f['screen_ids']:
        edges.append({'from':fid,'to':'screen:'+sid,'kind':'contains_id','evidence':'screen_tree.json screen_ids'})
        if '\\' in sid:
            parent=sid.rsplit('\\',1)[0]
            edges.append({'from':'screen:'+parent,'to':'screen:'+sid,'kind':'id_path_parent_child','evidence':'backslash path inside screen id'})
uniq=sorted({sid for f in st['files'] for sid in f['screen_ids']})
for sid in uniq: nodes.append({'id':'screen:'+sid,'kind':'screen_id'})
# naming-derived SmartMenu submenu edges, labelled derived, not proven navigation
smart=[f for f in st['files'] if 'SmartMenu' in f['screen_file']]
smart_ids=[sid for f in smart for sid in f['screen_ids']]
derived=[]
for sid in smart_ids:
    if sid.startswith('2K23_MainMenu_') and sid!='2K23_MainMenu_Submenu':
        derived.append({'from':'screen:2K23_MainMenu_Submenu','to':'screen:'+sid,'kind':'derived_from_id_name','evidence':'id prefix; NOT proven navigation/focus order'})
    elif sid=='2K23_MainMenu_Submenu':
        derived.append({'from':'screen:MainMenu','to':'screen:'+sid,'kind':'derived_from_id_name','evidence':'id name; NOT proven navigation/focus order'})
edges+=derived
shared=collections.Counter(sid for f in st['files'] for sid in set(f['screen_ids']))
graph={'schema':'top-rope/smartmenu-focus-graph/v1','signed':'Muse Fringe','date':'2027-01-01',
 'source':st['source'],'screen_files':len(st['files']),'screen_id_occurrences':sum(len(f['screen_ids']) for f in st['files']),
 'unique_screen_ids':len(uniq),'smartmenu_files':[f['screen_file'] for f in smart],
 'smartmenu_id_occurrences':len(smart_ids),'smartmenu_unique_ids':len(set(smart_ids)),
 'shared_ids_across_files':sum(1 for v in shared.values() if v>1),
 'nodes':nodes,'edges':edges,
 'edge_counts':dict(collections.Counter(e['kind'] for e in edges)),
 'focus_order_proven':0,
 'zero_plain':'Proven focus order / directional nav edges: 0. Edges here are contains_id, id_path_parent_child, and naming-derived submenu edges only; highlight/focus visuals live in layout element states (see hud_focus_index.json), BottomHelp prompt data catalogued not decoded here.'}
(out/'smartmenu_focus_graph.json').write_text(json.dumps(graph,indent=1))

focus_re=re.compile(r'highlight|focus|selected|selection|Default',re.I)
layouts=[]
for x in hud['layouts']:
    fe=[e for e in x['elements'] if focus_re.search(e)]
    layouts.append({'layout':x['layout'],'path':x['path'],'size':x['size'],'sha256':x['sha256'],
      'element_count':len(x['elements']),'focus_state_elements':fe,'focus_state_count':len(fe)})
hudidx={'schema':'top-rope/hud-focus-index/v1','signed':'Muse Fringe','date':'2027-01-01','source':hud['source'],
 'catalog_total':hud['catalog_total'],'missing_raw_named':hud['missing_raw_6'],
 'catalog_held':'100/106 (106 catalog - 6 missing named)',
 'layout_files_listed':len(hud['layouts']),
 'reconcile':'102 layout files listed = 63 ingame_HUD + 37 2k22_HUD + 2 ingame_operationHUD; catalog HUD held is 100/106, the 2 operationHUD files sit outside that 106 count. Prior 102/106 phrasing corrected here.',
 'element_strings_total':sum(len(x['elements']) for x in hud['layouts']),
 'layouts_with_focus_state_elements':sum(1 for x in layouts if x['focus_state_count']),
 'focus_state_elements_total':sum(x['focus_state_count'] for x in layouts),
 'layouts':layouts}
(out/'hud_focus_index.json').write_text(json.dumps(hudidx,indent=1))
print(json.dumps({'section8':len(rows),'field_stats':field_stats,'graph_nodes':len(nodes),'graph_edges':len(edges),
 'edge_counts':graph['edge_counts'],'screens':len(st['files']),'uniq_ids':len(uniq),'smart_ids':len(smart_ids),
 'hud_layouts':len(layouts),'hud_focus_layouts':hudidx['layouts_with_focus_state_elements'],
 'hud_focus_elements':hudidx['focus_state_elements_total']},indent=1))
