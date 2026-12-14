# Restructure a compact.py dump of Havok/Ragdoll/RagdollGroup.jsfb into groups of
# (bodyIndex, valueA, valueB) entries. Field names are not in the file (schema-less FlatBuffers).
# usage: python3 -I ragdollgroup.py <compact.txt> <out.json>
import re,collections,json,sys
fn,out=sys.argv[1:3]
groups=collections.OrderedDict(); other=[]
def val(p):
    if p[1]=='RAW':
        fl=p[3][4:].split(',') if len(p)>3 else []
        return float(fl[0]) if fl and fl[0] else None
    return float(p[2]) if p[2] not in ('None','') else int(p[1])
for line in open(fn):
    p=line.rstrip('\n').split('\t')
    m=re.match(r'root_table\.f1\.f0\[(\d+)\]\.f0\[(\d+)\]\.(f\d)',p[0])
    if m:
        e=groups.setdefault(int(m.group(1)),collections.OrderedDict()).setdefault(int(m.group(2)),{})
        e[m.group(3)]=int(p[1]) if m.group(3)=='f0' and p[1]!='RAW' else val(p)
    else: other.append(p)
res={'groupCount':len(groups),'entryCount':sum(len(g) for g in groups.values()),
 'groupSizes':dict(collections.Counter(len(g) for g in groups.values())),
 'bodyIndexValues':sorted({e.get('f0') for g in groups.values() for e in g.values() if isinstance(e.get('f0'),int)}),
 'valueA_counts':collections.Counter(str(e.get('f1')) for g in groups.values() for e in g.values()).most_common(),
 'valueB_counts':collections.Counter(str(e.get('f2')) for g in groups.values() for e in g.values()).most_common(),
 'groups':[[ [e.get('f0'),e.get('f1'),e.get('f2')] for e in g.values()] for g in groups.values()],
 'otherFields':other}
json.dump(res,open(out,'w'),indent=None,separators=(',',':'))
print(fn,res['groupCount'],res['entryCount'],res['groupSizes']); print(' idx',res['bodyIndexValues']); print(' A',res['valueA_counts'][:14]); print(' B',res['valueB_counts'][:14]); [print(' ',o) for o in other]
