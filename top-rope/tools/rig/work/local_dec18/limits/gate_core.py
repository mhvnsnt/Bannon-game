import json,re,numpy as np
CAUSE=re.compile(r'hit|sell|stun|damage|injur|knock|bump|fall|land|reaction|react|hurt|limp|recover|ragdoll|thrown|throw|slam|drop|suplex|bomb|faint|collapse|ko\b|down',re.I)
SW_M,TW_M,SP_K=10.0,10.0,1.25
def check(stats,lim,name):
    bad=[]
    for j,(sw,thi,tlo,tot,sp) in stats.items():
        if j not in lim or j.endswith('Hips'): continue
        L=lim[j]
        if sw>L['swing999']+SW_M: bad.append((j,'bends %.0f° past the 2K26 limit %.0f°'%(sw,L['swing999'])))
        if thi>L['twist_hi']+TW_M or tlo<L['twist_lo']-TW_M: bad.append((j,'twists %.0f..%.0f°, limit %.0f..%.0f°'%(tlo,thi,L['twist_lo'],L['twist_hi'])))
        if sp>L['speed999']*SP_K: bad.append((j,'spins at %.0f°/s, limit %.0f°/s'%(sp,L['speed999'])))
    cause=bool(CAUSE.search(name or ''))
    return bad,cause
