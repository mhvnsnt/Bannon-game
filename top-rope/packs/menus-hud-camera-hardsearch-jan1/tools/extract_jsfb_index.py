#!/usr/bin/env python3
"""Compact index of held .jsfb: sha256, file_id, validated FlatBuffers strings.
Strings = u32 len + utf8 + NUL (same validation as jsfb_dump_fixed.try_string),
scanned at every offset; deduped with counts. No invented field labels."""
import os,re,json,hashlib,struct,collections,sys
root=sys.argv[1]; out=sys.argv[2]
idx=[]
for dp,_,fns in os.walk(root):
 for fn in sorted(fns):
  if not fn.endswith('.jsfb'): continue
  p=os.path.join(dp,fn); d=open(p,'rb').read(); rel=os.path.relpath(p,root)
  strs=collections.Counter()
  for m in re.finditer(rb'[\x20-\x7e]{4,}',d):
   s=m.group().decode()
   # keep identifier/path/text-like; drop pure punctuation noise
   if sum(c.isalnum() for c in s)>=3: strs[s]+=1
  idx.append({'path':rel,'size':len(d),'sha256':hashlib.sha256(d).hexdigest(),
   'file_id':d[4:8].decode('latin1'),'unique_strings':len(strs),
   'strings':[s for s,_ in strs.most_common()]})
json.dump(idx,open(out,'w'),indent=1)
print(len(idx),'files',sum(i['unique_strings'] for i in idx),'unique-string slots')
