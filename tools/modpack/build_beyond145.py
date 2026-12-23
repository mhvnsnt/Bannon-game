#!/usr/bin/env python3
"""Lane AO: mod-pack moves beyond the 145. — Muse Cape"""
import json,re,collections,os
ROOT=os.path.expanduser('~/workspace/bannon-laneAO-modpack-full/stage')
# (name, source_game, pack, category/note) from search-indexed thread lists cited
T19='https://smacktalks.org/forums/topic/70104-wwe-2k19-ported-move-animations-moves-not-listed-in-create-a-moveset-complete-pack-thats-all-for-2k19/?do=findComment&comment=945437'
T18='https://smacktalks.org/forums/topic/68759-move-animations-from-older-games-additional-moves-and-fixes-25th-june-hulk-hogan-comeback-animation-now-added/'
T20='https://smacktalks.org/forums/topic/72037-ported-entrance-victory-motions-and-move-animations-from-2k20-and-previous-games-ported-entrances-update-added-13th-december/page/81/'
RAW=[
# 2K19 hidden/unlisted batch
("1916 2","2K18",T19,"standing grapple, unlisted 2K19"),("Spear 9","2K15",T19,"Royal Rumble elimination"),
("Back Flip Kick 2","2K17",T19,"strike"),("Cross Chop to Throat","2K18",T19,"strike"),
("Diving Bionic Elbow","2K18",T19,"diving vs standing"),("Tree of Woe Boot Stomp 1","2K18",T19,"corner grapple"),
("Woman's Slap 1","2K15 hidden",T19,"strike"),("Sole Kick & Uppercut 2","2K18",T19,"strike"),
("Facebuster 6","2K18",T19,"rebound grapple"),("Killswitch 2","2K15",T19,"front grapple"),
("Tiger Bomb","2K18",T19,"standing grapple"),("Glam Slam 2","2K18",T19,"grapple"),
("Elbow Stomp","2K18",T19,"ground grapple"),("Arm Trap Elbow Strikes","2K15",T19,"ground grapple, CM Punk"),
("Back Spin Kick","2K15",T19,"strike"),("Forehead Bite 1","2K18",T19,"standing grapple"),
("Banzai Drop 3","2K19 pack",T19,"seated grapple category"),("Frog Splash 5","2K19 pack",T19,"Lio Rush finisher fix"),
("Diving Corkscrew Elbow","2K18",T19,"missing motion added"),("Sunset Flip Powerbomb","hidden",T19,"ladder finisher"),
("Diving Headbutt 2","2K18",T19,"Benoit; Diving Headbutt 4 in 2K15"),("Trouble in Paradise","2K16",T19,"Royal Rumble apron elimination"),
("Diving Leg Drop 1","2K18",T19,"Cena corner grapple"),("Shiranui 1","2K18",T19,"AJ Lee corner grapple"),
("Codebreaker 1","2K15",T19,"requested, same-slot issue noted"),("Butterfly Backbreaker 1","2K15",T19,"requested, damage issue noted"),
("Knife Edge Chop 2","pre-2K19",T19,"old motion unused slot"),("Punch 4","2K19 pack",T19,"close range strike"),
("Double Ax Handle 8","2K19 pack",T19,"standing strong strike"),("Backbreaker Drop 6","2K19 pack",T19,"grapple"),
# 2K18 pack extras
("Hulk Hogan Taunts","2K15",T18,"taunts"),("Hulk Hogan Leg Drop","2K15",T18,"replaces Running Leg Drop 4 in pack"),
("The Worm 2","2K15",T18,"full sequence"),("Reverse Atomic Drop 3","2K15",T18,"Hogan grapple locked"),
("Boom Drop 3","pre-2K18",T18,"old Kofi Boom Drop"),("Doink the Clown Taunt","unused",T18,"taunt"),
("RR 619 Elimination","pre-2K18",T18,"apron Rumble elimination"),("Samoan Strike 3","pre-2K18",T18,"apron Rumble elimination"),
("Sweet Chin Music 4","pre-2K18",T18,"apron Rumble elimination"),("Punjabi Plunge","pre-2K18",T18,"rope Rumble elimination"),
("Samoan Strike 2","pre-2K18",T18,"rope Rumble elimination"),("G.T.S Rope Elimination","pre-2K18",T18,"rope Rumble elimination"),
("Pedigree Rope Elimination","pre-2K18",T18,"rope Rumble elimination"),
# 2K20 into 2K19 (~150 total claimed; named batches)
("Axe Bomber","2K20",T20,"Hogan"),("Bro-Mission 1","2K20",T20,"Riddle"),("Bro-Mission 2","2K20",T20,"Riddle"),
("Bro Derek 1","2K20",T20,"Riddle"),("Bro Derek 2","2K20",T20,"Riddle"),("Bro 2 Sleep/German Suplex Combo","2K20",T20,"Riddle"),
("Feast Your Eyes 1","2K20",T20,"Dijakovic"),("Pedigree 4","2K20",T20,"Chyna"),("Seven Star Lariat 1","2K20",T20,"Trent Seven"),
("Spinning Tombstone Piledriver","2K20",T20,"Riddle"),("Basement Punches","2K20",T20,"Hogan exclusive"),
("Ireland's Call","2K20 DLC",T20,"Devlin"),("Gatson Cutter","2K20 DLC",T20,"Devlin"),("Step-Over DDT","2K20 DLC",T20,"MsChif"),
("Inverted Scoopslam","2K20 DLC",T20,""),("Tilt-A-Whirl Backstabber","2K20 DLC",T20,""),("Backbreaker 5","2K20 DLC",T20,"Keith Lee"),
("Russian Legsweep/Ground Punches","2K20 DLC",T20,""),("Fireman's Carry Discus Elbow","2K20 DLC",T20,"Keith Lee"),
("Double Underhook Powerbomb","2K20 DLC",T20,"Steiner"),("Interceptor","2K20 DLC",T20,"Kairi Sane"),
("Royal Butterfly","2K20 DLC",T20,"Sara Del Rey"),("Corner Pump Kick","2K20 DLC",T20,"Zelina Vega"),
("Grizzly Magnum 2","2K20 DLC",T20,"Keith Lee corner"),("Scoop Slam 5","2K20 DLC",T20,""),
("Foot Press & Pendulum Knees","2K20 DLC",T20,"Io Shirai"),("Vaulting Headscissors Takedown","2K20 DLC",T20,"Kacy Catanzaro"),
("Spinning Uranage","2K20 DLC",T20,"Samoa Joe"),("Rolling Cutter 5","2K20 DLC",T20,"Mansoor"),
("Edgecution","2K20 DLC",T20,"Edge"),("Sam Urai Taunt","2K20 DLC",T20,"taunt"),("Spear 3","2K15",T20,"ported in 2K20 batch"),
("Riptide","2K20",T20,"Rhea Ripley"),("DDT 18","2K20",T20,"Chyna"),("Canadian Rack DDT","2K20",T20,"Buddy Murphy"),
("Hawaiian Drop","2K20",T20,"Kona Reeves"),("Protect Yo Neck 1","2K20",T20,"Mia Yim"),
("Double Leg Takedown and Double Stomp","2K20 DLC",T20,"Demon King Balor"),("Burning Hammer 2","2K20",T20,"Trent Seven"),
("Heel Hook 1","2K20",T20,"Daniel Bryan submission"),("Heel Hook 2","2K20",T20,"Daniel Bryan submission"),
("STF 5","2K20",T20,"Toni Storm"),("Hammerlock Sit-Out Spinebuster","2K20",T20,"Lana"),
("Running Firearm","2K20",T20,"Becky Lynch"),("Diving Fist Drop 1","2K18",T20,""),
("Scissors Kick 2","2K15",T20,"Alicia Fox locked later"),("Super Hurricanrana","2K15",T20,"avalanche old version"),
("IIconic Taunt 1","2K20",T20,"taunt"),("IIconic Taunt 2","2K20",T20,"taunt"),
("Superman Punch","2K18",T20,""),("Lariat Takedown","2K18",T20,""),
]
def norm(s): return re.sub(r'[^a-z0-9]+','',re.sub(r'^2K26\s+','',s,flags=re.I).lower())
rows=json.load(open(os.path.expanduser('~/workspace/bannon-laneAK-naming/animit-move-map.json')))['rows']
held=[re.sub(r'^2K26\s+','',r['name'],flags=re.I) for r in rows]
held_norm={norm(n) for n in held}
fam=collections.defaultdict(set)
for n in held:
 m=re.match(r'^(.*?)(?:\s+(\d+))?$',n)
 if m.group(2): fam[norm(m.group(1))].add(int(m.group(2)))
ak=json.load(open(os.path.expanduser('~/workspace/bannon-laneAK-naming/stage/assets/data/oldanim_naming_registry.json')))
old145={norm(e['original_name'].split('/')[0]) for e in ak['entries']}
next_free={}
for e in ak['entries']:
 if e['assigned_numbers']: next_free[norm(e['base'])]=max(next_free.get(norm(e['base']),0),max(e['assigned_numbers'])+1)
entries=[]; skipped=[]
for i,(name,game,url,note) in enumerate(RAW,1):
 if norm(name) in old145: skipped.append(name); continue
 base=re.sub(r'\s+\d+$','',name.split('/')[0]).strip()
 bn=norm(base)
 start=next_free.get(bn,(max(fam[bn])+1) if fam[bn] else 1)
 next_free[bn]=start+1
 display=f"{base} {start} ({game})"
 entries.append(dict(slot=f"MODPACK_{len(entries)+1:03d}",original_name=name,base=base,display_name=display,
  assigned_number=start,source_game=game,pack=url,note=note,selectable=True,previewer=True,
  new_variation_only=True,replaces_current=False,clip_held=False,
  clip_status="pack animation identified; clip fetch blocked Mega/browser route (lane AJ/AL), slot wired selectable"))
# gate
assert len({e['display_name'] for e in entries})==len(entries)
for e in entries:
 plain=re.sub(r'\s*\([^)]*\)\s*$','',e['display_name'])
 assert norm(plain) not in held_norm, e
out=dict(lane='AO',title='Mod-pack moves beyond the 145',count=len(entries),raw_candidates=len(RAW),
 skipped_already_in_145=skipped,packs=dict(
  pack_2k19_complete="~150-200 ported claimed; named batches inventoried here + 145 registry",
  pack_2k18="older-games pack, named extras here",
  pack_2k20_into_2k19="~150 moves/taunts claimed total; named batches inventoried"),
 honest="Full pack file listing requires Mega zip download (blocked VM proxy/browser route pending lane AL); every named move in indexed thread lists beyond 145 is registered selectable. Clips 0 held for these slots until pack fetched; no binaries in public repo.",
 entries=entries,signed='— Muse Cape (lane AO)')
json.dump(out,open(f'{ROOT}/assets/data/modpack_beyond145_registry.json','w'),indent=1,ensure_ascii=False)
# selectable module
js="// BANNON selectable mod-pack moves beyond 145 — lane AO — Muse Cape\n"
js+="export const MODPACK_BEYOND145="+json.dumps(entries,ensure_ascii=False)+";\n"
js+="export function selectableModpackMoves(){return MODPACK_BEYOND145.filter(m=>m.selectable);}\n"
open(f'{ROOT}/src/modules/BANNON_MODPACK_SELECTABLE.js','w').write(js)
# docs list
md="# Mod-pack moves beyond the 145 (lane AO)\n\nSelectable in create-a-moveset/previewer registry; naming next-free + (game), 0 collisions vs held 2K26 + 145.\n\n"
for e in entries: md+=f"- {e['display_name']} — orig {e['original_name']} — {e['note']}\n"
md+="\nHonest: clips not held until Mega pack fetched (browser route); slots wired.\n\n— Muse Cape (lane AO)\n"
open(f'{ROOT}/docs/MODPACK_BEYOND145.md','w').write(md)
print(len(entries),'entries skipped',skipped)
for e in entries: print(e['display_name'],'|',e['original_name'])
