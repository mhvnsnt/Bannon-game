import sys,os,re,json,collections
d=sys.argv[1]; out={}
for fn in sorted(os.listdir(d)):
    if not fn.endswith('.txt'): continue
    name=fn[:-4]; parts=collections.defaultdict(dict); top={}; strs=[]
    for line in open(os.path.join(d,fn)):
        p=line.rstrip('\n').split('\t')
        if len(p)<2: continue
        path,val=p[0],p[1]
        if val=='RAW': continue
        try: v=json.loads(val)
        except Exception: v=val
        if isinstance(v,str) and v and not re.fullmatch(r'[0-9a-f]+',v): strs.append(v)
        m=re.match(r'records\[(\d+)\]\.f0\[(\d+)\]\.(f\d+)$',path)
        if m: parts[(int(m.group(1)),int(m.group(2)))][m.group(3)]=v; continue
        m=re.match(r'records\[(\d+)\]\.(f\d+)$',path)
        if m: top.setdefault(int(m.group(1)),{})[m.group(2)]=v
    recs=[]
    for r in sorted(top):
        recs.append({'fields':top[r],'parts':[parts[k] for k in sorted(parts) if k[0]==r]})
    out[name]={'records':recs,'strings':sorted(set(strs))[:40]}
json.dump(out,open(sys.argv[2],'w'),indent=1)
print(len(out))
