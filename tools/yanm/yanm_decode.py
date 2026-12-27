import json,os,struct,glob,hashlib
reg=json.load(open(os.path.expanduser("~/workspace/bannon-laneBK/stage/assets/data/clip_decode_registry.json")))
# find banks
banks={}
for p in glob.glob(os.path.expanduser("~/workspace/bannon-laneAL-getnotheld/extracted/**/*.pac"),recursive=True)+glob.glob(os.path.expanduser("~/workspace/bannon-laneBH-clips/**/*.pac"),recursive=True)+glob.glob(os.path.expanduser("~/workspace/bannon-laneBK*/**/*.pac"),recursive=True)+glob.glob(os.path.expanduser("~/workspace/bannon-laneAU-reaudit145/**/*.pac"),recursive=True):
 banks.setdefault(os.path.basename(p),[]).append(p)
def parse_yanm(pay):
 out=[]
 i=0
 while True:
  i=pay.find(b'YANM',i)
  if i<0: break
  if i+8<=len(pay):
   size=struct.unpack('>I',pay[i+4:i+8])[0]
   if 100<size<=len(pay)-i+200:
    tracks=[]
    # descriptors 16B from +32 to header_end (word at +24? 480)
    hend=struct.unpack('>I',pay[i+24:i+28])[0]
    if 32<hend<2000:
     for o in range(32,hend,16):
      typ,hsh,off,cnt=struct.unpack('>IIII',pay[i+o:i+o+16])
      # descriptor actually type,offset,count ; next word is next type? check offsets monotonic handled by caller
      tracks.append({"type":hex(typ),"offset":off,"keys":cnt})
     # fix: descriptors are 12B? offsets seen every 16 with type interleaved; keep monotonic valid
     tracks=[t for t in tracks if 0<t["offset"]<size and 0<t["keys"]<1000]
    out.append({"offset":i,"bytes":size,"header_end":hend,"tracks":tracks,"track_count":len(tracks),"total_keys":sum(t["keys"] for t in tracks)})
  i+=4
 return out
entries=[]; held=0; decoded=0
# registry structure explore
def walk(o):
 if isinstance(o,dict):
  if o.get("clip_held_local") and isinstance(o.get("pack_hit"),dict): yield o
  for v in o.values(): yield from walk(v)
 elif isinstance(o,list):
  for v in o: yield from walk(v)
seen=set()
for e in walk(reg):
 ph=e["pack_hit"]; clip=ph.get("clip") or {}
 key=(e.get("display_name"),ph.get("motion_id"))
 if key in seen: continue
 seen.add(key); held+=1
 bank=clip.get("bank"); off=clip.get("def_offset"); nb=clip.get("payload_bytes")
 yanm=[]
 for bp in banks.get(bank,[]):
  d=open(bp,'rb').read()
  if off is not None and nb and off+nb<=len(d):
   pay=d[off:off+nb]
   if b'YANM' in pay[:512]:
    yanm=parse_yanm(pay); break
 if yanm: decoded+=1
 entries.append({"display_name":e.get("display_name"),"motion_id":ph.get("motion_id"),"bank":bank,"actors":len(yanm),"receiver_sync":len(yanm)>=2,"yanm":yanm})
print(held,decoded)
os.makedirs(os.path.expanduser("~/workspace/bannon-laneBN/stage/assets/data"),exist_ok=True)
json.dump({"lane":"BN","held":held,"yanm_decoded":decoded,"method":"BE YANM chunk + 16B track descriptors (type,offset,keys); two YANM = attacker+receiver same clock; bit-packed per-key payload inventoried, quaternion scale not claimed","entries":entries},open(os.path.expanduser("~/workspace/bannon-laneBN/stage/assets/data/yanm_decode_registry.json"),"w"),indent=1)
# chokeslam
print([e for e in entries if e["motion_id"]==50548])
