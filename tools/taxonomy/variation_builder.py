#!/usr/bin/env python3
"""Video/mocap -> clean variation spec. Input JSON: {family,source:'video|mocap',apex_height_m,receiver_rotation_deg,grip,setup,reversal_of?}
Validates against family IK envelope in move_taxonomy.json; emits variation spec (draft, owner approval required before canon). — Muse Cape"""
import json,sys
tax=json.load(open('assets/data/move_taxonomy.json'))
def build(inp):
 fam=inp['family']; env=tax['ik_targeting_envelopes'].get(fam)
 if not env: return {'ok':False,'error':f'no envelope for {fam}; add family study first'}
 errs=[]
 for k in ('apex_height_m','receiver_rotation_deg'):
  lo,hi=env[k]
  if not lo<=inp.get(k,lo)<=hi: errs.append(f'{k} {inp.get(k)} outside [{lo},{hi}]')
 return {'ok':not errs,'errors':errs,'variation':{**inp,'status':'DRAFT_SUGGESTION','owner_approval_required':True,'base_variants':tax['families'][fam]['count']}}
if __name__=='__main__':
 print(json.dumps(build(json.load(open(sys.argv[1]))),indent=1))
