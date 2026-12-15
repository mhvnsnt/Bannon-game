#!/usr/bin/env python3
"""strip_fbx_skeleton.py — strip a Mixamo With-Skin FBX to animation-only.

Keeps, byte-for-byte from the source file: GlobalSettings/Documents/Takes,
Model LimbNode (mixamorig bones), NodeAttribute LimbNode, AnimationStack,
AnimationLayer, AnimationCurveNode connected to a kept bone, and
AnimationCurve connected to a kept curve node, plus their Connections.
Drops Geometry/Mesh models, Deformer Skin/Cluster, Material, Texture,
Video (embedded texture clips are ~40 MB of a CH43 With-Skin download)
and BindPose. Definitions counts are rewritten to the kept set.

The FBX binary node tree is parsed generically and re-serialised; an
unstripped round-trip is byte-identical to the source (verified
2026-12-15 on held walking.fbx and the Mixamo batch-1 downloads).
Lossless-for-bake proof for batch 1: docs/MIXAMO_BATCH1_BAKE_2026-12-15.md
(stripped re-bake JSON identical to raw browser bake, 13/13).

Usage: strip_fbx_skeleton.py <in.fbx> <out.fbx> [<in2> <out2> ...]
"""
#!/usr/bin/env python3
import struct, sys, collections

class Node:
    __slots__=('name','props','children','raw_props','has_term')
    def __init__(s,name,props,raw,children,has_term=False):
        s.name=name; s.props=props; s.raw_props=raw; s.children=children; s.has_term=has_term

def parse_props(data, off, n):
    props=[]; start=off
    for _ in range(n):
        t=chr(data[off]); off+=1
        if t=='Y': v=struct.unpack_from('<h',data,off)[0]; off+=2
        elif t=='C': v=data[off]; off+=1
        elif t=='I': v=struct.unpack_from('<i',data,off)[0]; off+=4
        elif t=='F': v=struct.unpack_from('<f',data,off)[0]; off+=4
        elif t=='D': v=struct.unpack_from('<d',data,off)[0]; off+=8
        elif t=='L': v=struct.unpack_from('<q',data,off)[0]; off+=8
        elif t in 'RS':
            ln=struct.unpack_from('<I',data,off)[0]; off+=4
            v=data[off:off+ln]; off+=ln
            if t=='S': v=v.decode('utf-8','replace')
        elif t in 'fdlib c'.replace(' ',''):
            alen,enc,clen=struct.unpack_from('<III',data,off); off+=12
            v=('array',t,alen,enc,clen); off+=clen
        else: raise ValueError(f'unknown prop type {t!r} at {off}')
        props.append((t,v))
    return props, data[start:off], off

def parse_node(data, off):
    end,nprops,plen=struct.unpack_from('<QQQ',data,off)
    nlen=data[off+24]
    name=data[off+25:off+25+nlen].decode('utf-8','replace')
    if end==0 and nprops==0 and plen==0 and nlen==0:
        return None, off+25
    poff=off+25+nlen
    props,raw,poff2=parse_props(data,poff,nprops)
    assert poff2-poff==plen, (name,poff2-poff,plen)
    children=[]; coff=poff2; has_term=False
    while coff < end:
        child,noff=parse_node(data,coff)
        if child is None:
            has_term=True; coff=noff; break
        children.append(child); coff=noff
    assert coff==end, (name,coff,end)
    return Node(name,props,raw,children,has_term), end

def parse(data):
    assert data[:21]==b'Kaydara FBX Binary  \x00', data[:21]
    ver=struct.unpack_from('<I',data,23)[0]
    nodes=[]; off=27
    while off < len(data):
        # footer begins after null record; stop when remaining looks like footer
        node,noff=parse_node(data,off)
        if node is None:
            off=noff; break
        nodes.append(node); off=noff
    return ver,nodes,data[off:]

def node_size(node):
    size=25+len(node.name.encode())+len(node.raw_props)
    size+=sum(node_size(c) for c in node.children)
    if node.has_term or node.children:
        size+=25
    return size

def write_node(node, start, out):
    size=node_size(node)
    name=node.name.encode()
    out+=struct.pack('<QQQB',start+size,len(node.props),len(node.raw_props),len(name))
    out+=name; out+=node.raw_props
    cur=start+25+len(name)+len(node.raw_props)
    for c in node.children:
        write_node(c,cur,out); cur+=node_size(c)
    if node.has_term or node.children:
        out+=b'\x00'*25
    return out

def serialize(ver,nodes,footer):
    out=bytearray(b'Kaydara FBX Binary  \x00\x1a\x00'+struct.pack('<I',ver))
    cur=27
    for n in nodes:
        write_node(n,cur,out); cur+=node_size(n)
    out+=b'\x00'*25
    out+=footer
    return bytes(out)

def encode_props(props):
    out=bytearray()
    for t,v in props:
        out+=t.encode()
        if t=='Y': out+=struct.pack('<h',v)
        elif t=='C': out+=bytes([v])
        elif t=='I': out+=struct.pack('<i',v)
        elif t=='F': out+=struct.pack('<f',v)
        elif t=='D': out+=struct.pack('<d',v)
        elif t=='L': out+=struct.pack('<q',v)
        elif t=='S':
            b=v.encode(); out+=struct.pack('<I',len(b))+b
        elif t=='R':
            out+=struct.pack('<I',len(v))+v
        else: raise ValueError('cannot re-encode '+t)
    return bytes(out)

def set_prop(node, idx, value):
    t,_=node.props[idx]; node.props[idx]=(t,value); node.raw_props=encode_props(node.props)

def strip(data):
    ver,nodes,footer=parse(data)
    objects=next(n for n in nodes if n.name=='Objects')
    conns=next(n for n in nodes if n.name=='Connections')
    by_id={}
    for ch in objects.children:
        by_id[ch.props[0][1]]=ch
    # connection list: C props = (type, src, dst[, propname])
    conn_list=[c.props for c in conns.children]
    kept=set()
    for ch in objects.children:
        cls=ch.props[2][1] if len(ch.props)>2 else ''
        if ch.name in ('AnimationStack','AnimationLayer'): kept.add(ch.props[0][1])
        elif ch.name=='Model' and cls=='LimbNode': kept.add(ch.props[0][1])
        elif ch.name=='NodeAttribute' and cls=='LimbNode': kept.add(ch.props[0][1])
    # AnimationCurveNode kept only if OP-connected to a kept Model
    for p in conn_list:
        if p[0][1]=='OP' and p[2][1] in kept:
            src=by_id.get(p[1][1])
            if src is not None and src.name=='AnimationCurveNode':
                kept.add(p[1][1])
    # AnimationCurve kept only if connected to a kept CurveNode
    for p in conn_list:
        if p[2][1] in kept:
            src=by_id.get(p[1][1])
            if src is not None and src.name=='AnimationCurve':
                kept.add(p[1][1])
    objects.children=[c for c in objects.children if c.props[0][1] in kept]
    conns.children=[c for c in conns.children
                    if c.props[1][1] in kept and (c.props[2][1] in kept or c.props[2][1]==0)]
    # Definitions counts
    import collections
    counts=collections.Counter(c.name for c in objects.children)
    defs=next((n for n in nodes if n.name=='Definitions'),None)
    if defs is not None:
        new_children=[]
        for c in defs.children:
            if c.name=='Count':
                set_prop(c,0,sum(counts.values())+1)  # + GlobalSettings, as source
                new_children.append(c)
            elif c.name=='ObjectType':
                tname=c.props[0][1]
                if tname=='GlobalSettings':
                    new_children.append(c)
                elif counts.get(tname,0)>0:
                    for g in c.children:
                        if g.name=='Count': set_prop(g,0,counts[tname])
                    new_children.append(c)
            else:
                new_children.append(c)
        defs.children=new_children
    return serialize(ver,nodes,footer), counts

if __name__=='__main__':
    import os
    args=sys.argv[1:]
    if not args or len(args)%2:
        print(__doc__); sys.exit(2)
    for src,dst in zip(args[::2],args[1::2]):
        data=open(src,'rb').read()
        # parser sanity: unstripped round-trip must be byte-identical
        ver,nodes,footer=parse(data)
        assert serialize(ver,nodes,footer)==data, src+' round-trip mismatch'
        out,counts=strip(data)
        os.makedirs(os.path.dirname(os.path.abspath(dst)),exist_ok=True)
        open(dst,'wb').write(out)
        print(f'{src} {len(data)} -> {dst} {len(out)} kept={dict(counts)}')
