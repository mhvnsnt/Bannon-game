#!/usr/bin/env python3
"""Rig/joint validation for anim26 bundle clips; writes rig_validation
into record_index_*.json/csv (owner Dec20 09:18 rig drift law).

Per clip: hierarchy (core joints present, track-count tier), rig+bind
provenance, joint error (quat norm err, arm step deg/frame, elbow
bend), staging drift vs its own 20mm/2deg bars. Hard fails are
quarantined and excluded from the bound by move_bank_bound.py, never
bound as exact. Self-collision is NOT proven here (no FK/body mesh in
the clip); arm metrics are joint-error proxies, named as such.
Usage: anim26_rig_validate.py --root <repo> [--bundles anim26_01 ...]
"""
import zipfile, json, os, collections
import numpy as np
ZIPDIR='.'
BUNDLES=[f'anim26_{n:02d}' for n in range(1,20)]+['anim26_20_roles','anim26_21_base']
SKIP={"clips-manifest.json","moveid-map.json","ACTION_TABLE.json"}
ARM=[f"mixamorig:{s}{j}" for s in ("Left","Right") for j in ("Shoulder","Arm","ForeArm","Hand")]
CORE=["mixamorig:Hips","mixamorig:Spine","mixamorig:Spine1","mixamorig:Spine2","mixamorig:Neck","mixamorig:Head"]+ARM+[f"mixamorig:{s}{j}" for s in ("Left","Right") for j in ("UpLeg","Leg","Foot")]
def scan_bundle(bundle):
    out=[]
    z=zipfile.ZipFile(os.path.join(ZIPDIR,bundle+".zip"))
    for name in sorted(z.namelist()):
        base=os.path.basename(name)
        if not base.endswith(".json") or base in SKIP: continue
        if base.startswith("record_index_"): continue
        d=json.loads(z.read(name))
        if not isinstance(d,dict): continue
        rt=d.get("_retarget") or {}
        rec={"bundle":bundle,"clip_file":name,"move":d.get("move"),"fps":d.get("fps"),
             "duration":d.get("duration"),"rig":rt.get("rig"),"quat_bind":rt.get("quat_bind"),
             "keyframe_reduction":rt.get("keyframe_reduction"),"source_file":rt.get("source_file")}
        pass
        dc=(d.get("_staging") or {}).get("drift_check") or {}
        rec["drift_mm"]=dc.get("max_position_mm"); rec["drift_deg"]=dc.get("max_rotation_deg")
        perfs=d.get("performers") or []
        rec["performers"]=len(perfs); rec["roles"]=[p.get("role") for p in perfs]
        max_norm=0.0; max_step=0.0; max_elbow=0.0; max_arm=0.0; issues=[]; tcounts=[]
        for p in perfs:
            tracks=p.get("tracks") or {}
            tcounts.append(len(tracks)); pass
            missing=[j for j in CORE if j not in tracks]
            if missing: issues.append("missing_core:"+",".join(missing))
            for j,tr in tracks.items():
                t=np.asarray(tr.get("t") or [],dtype=float)
                q=np.asarray(tr.get("q") or [],dtype=float)
                if len(q)!=4*len(t): issues.append(f"q_len:{j}"); continue
                if len(t)>1 and np.any(np.diff(t)<=0): issues.append(f"t_nonmono:{j}")
                if len(t) and d.get("duration") and d.get("fps") and t[-1]>round(d["duration"]*d["fps"])+1:
                    issues.append(f"t_beyond:{j}")
                if not np.all(np.isfinite(q)): issues.append(f"nonfinite:{j}"); continue
                qq=q.reshape(-1,4)/1000.0
                norms=np.linalg.norm(qq,axis=1)
                if len(norms): max_norm=max(max_norm,float(np.max(np.abs(norms-1))))
                if j in ARM and len(t)>1:
                    a=qq[:-1]; b=qq[1:]
                    na=np.linalg.norm(a,axis=1); nb=np.linalg.norm(b,axis=1)
                    ok=(na>0)&(nb>0)
                    if ok.any():
                        dot=np.clip(np.abs(np.sum(a[ok]*b[ok],axis=1)/(na[ok]*nb[ok])),0,1)
                        steps=np.degrees(2*np.arccos(dot))/np.maximum(1,np.diff(t)[ok])
                        if len(steps): max_step=max(max_step,float(steps.max()))
                if j.endswith("ForeArm") and len(qq):
                    w=np.clip(np.abs(qq[:,3]/np.maximum(norms,1e-9)),0,1)
                    max_elbow=max(max_elbow,float(np.degrees(2*np.arccos(w)).max()))
                if (j.endswith(":LeftArm") or j.endswith(":RightArm")) and len(qq):
                    w=np.clip(np.abs(qq[:,3]/np.maximum(norms,1e-9)),0,1)
                    max_arm=max(max_arm,float(np.degrees(2*np.arccos(w)).max()))
                pp=tr.get("p")
                if pp is not None and len(pp)!=3*len(t): issues.append(f"p_len:{j}")
            if "_root" not in p: issues.append("no_root")
            if "_hipsLocal" not in p: issues.append("no_hipsLocal")
        rec["track_counts"]=tcounts
        _tn={j for p in perfs for j in (p.get("tracks") or {})}
        rec["companion_only"]=bool(_tn) and _tn<={"J_Dock"}
        if rec["companion_only"]:
            issues=[i for i in issues if not i.startswith("missing_core:")]
        rec["max_quat_norm_err"]=round(max_norm,6)
        rec["max_arm_step_deg_per_frame"]=round(max_step,3)
        rec["max_elbow_bend_deg"]=round(max_elbow,2)
        rec["max_arm_angle_deg"]=round(max_arm,2)
        rec["issues"]=sorted(set(issues))
        out.append(rec)
    return out
def validate(r):
    reasons=[]
    if r['issues']: reasons+=r['issues']
    if r['max_quat_norm_err']>0.01: reasons.append('quat_norm_err>0.01')
    if (r['drift_mm'] or 0)>20 or (r['drift_deg'] or 0)>2: reasons.append('staging_drift_over_bar_20mm_2deg')
    if r['max_elbow_bend_deg']>160: reasons.append('elbow_fold>160deg')
    if r['max_arm_step_deg_per_frame']>60: reasons.append('arm_snap_twist_suspect>60deg_per_frame')
    tracks=r['track_counts']
    tier='companion1' if r.get('companion_only') else ('full70' if all(t==70 for t in tracks) else 'reduced'+'/'.join(str(t) for t in tracks))
    return {
        'status':'quarantined' if reasons else 'pass',
        'hierarchy_tier':tier,
        'track_counts':tracks,
        'performers':r['performers'],
        'rig':r['rig'],
        'bind':r['quat_bind'] or 'bind-relative quats (frame_map G=diag(1,-1,-1), k26_to_universal route)',
        'keyframe_reduction':r['keyframe_reduction'],
        'max_quat_norm_err':r['max_quat_norm_err'],
        'max_arm_step_deg_per_frame':r['max_arm_step_deg_per_frame'],
        'max_elbow_bend_deg':r['max_elbow_bend_deg'],
        'max_arm_angle_deg':r['max_arm_angle_deg'],
        'staging_drift_mm':r['drift_mm'],
        'staging_drift_deg':r['drift_deg'],
        'source_file':r['source_file'],
        'reasons':reasons,
    }

def main():
    import argparse, csv, glob
    ap=argparse.ArgumentParser()
    ap.add_argument("--root",default=os.path.join(os.path.dirname(os.path.abspath(__file__)),".."))
    ap.add_argument("--bundles",nargs="*",default=BUNDLES)
    args=ap.parse_args()
    global ZIPDIR
    ZIPDIR=os.path.join(os.path.abspath(args.root),"top-rope/assets/bundles/anim26")
    scan={}
    for bundle in args.bundles:
        for rec in scan_bundle(bundle):
            scan[(rec["bundle"],rec["clip_file"])]=rec
        print(bundle,"scanned",flush=True)
    for bundle in args.bundles:
        path=os.path.join(ZIPDIR,f"record_index_{bundle}.json")
        if not os.path.exists(path) and bundle.endswith("_base"):
            alt=os.path.join(ZIPDIR,f"record_index_{bundle[:-5]}.json")
            if os.path.exists(alt): path=alt
        if not os.path.exists(path):
            print(bundle,"no record index, skipped"); continue
        rows=json.load(open(path)); q=0
        for row in rows:
            rec=scan.get((row["bundle"],row["clip_file"]))
            row["rig_validation"]=validate(rec) if rec else {"status":"unvalidated","reasons":["clip_not_in_scan"]}
            q+=row["rig_validation"]["status"]=="quarantined"
        json.dump(rows,open(path,"w"),indent=1); open(path,"a").write("\n")
        cols=["record_index","motion_id","move_name","clip_id","clip_file","role","phase","status","bundle","rig_status","hierarchy_tier","max_arm_step_deg_per_frame","max_quat_norm_err","max_elbow_bend_deg","staging_drift_mm","staging_drift_deg","rig_reasons"]
        with open(path.replace(".json",".csv"),"w",newline="") as fh:
            w=csv.writer(fh); w.writerow(cols)
            for row in rows:
                v=row["rig_validation"]
                w.writerow([row.get(c) if c in row else v.get(c) if c!="rig_reasons" else ";".join(v.get("reasons",[])) for c in cols])
        print(bundle,"rows",len(rows),"quarantined",q)
if __name__=="__main__":
    main()
