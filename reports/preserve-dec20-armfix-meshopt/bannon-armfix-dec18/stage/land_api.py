import base64, json, subprocess, sys, os
REPO='mhvnsnt/Bannon-game'; BASE='364b1dc7ab740013607f46dc57d771d1b1db557f'
ROOT=os.path.expanduser('~/workspace/bannon-armfix-dec18')
def gh(method, path, payload=None):
    cmd=['gh','api','-X',method,path]
    inp=None
    if payload is not None:
        cmd+=['--input','-']; inp=json.dumps(payload)
    r=subprocess.run(cmd,input=inp,capture_output=True,text=True)
    if r.returncode!=0:
        print('GH FAIL',method,path,r.stderr[:500],r.stdout[:500]); sys.exit(1)
    return json.loads(r.stdout) if r.stdout.strip() else {}
# verify base still head
cur=gh('GET',f'repos/{REPO}/git/refs/heads/main')['object']['sha']
print('origin main',cur)
assert cur==BASE, 'origin moved, abort'
base_tree=gh('GET',f'repos/{REPO}/git/commits/{BASE}')['tree']['sha']
print('base tree',base_tree)
files={
 'BANNON_v150.html':'work/BANNON_v150.html',
 'BANNON_v150.src.html':'work/BANNON_v150.src.html',
 'index.html':'work/index.html',
 'public/index.html':'work/public/index.html',
 'tools/harness/self_audit_gate.cjs':'work/tools/harness/self_audit_gate.cjs',
 'tools/harness/selfaudit_proof.cjs':'work/tools/harness/selfaudit_proof.cjs',
 'tools/retarget/bricks/BANNON_ANIMFIX.js':'work/tools/retarget/bricks/BANNON_ANIMFIX.js',
 'tools/harness/arm_fk_audit.py':'work/tools/harness/arm_fk_audit.py',
 'tools/harness/arm_weight_audit.py':'work/tools/harness/arm_weight_audit.py',
 'tools/model_diag/reskin_to_2k26.py':'work/tools/model_diag/reskin_to_2k26.py',
 'docs/evidence/handcuff-arm-2026-12-18/REPORT.md':'work/docs/evidence/handcuff-arm-2026-12-18/REPORT.md',
 'docs/evidence/handcuff-arm-2026-12-18/fk-audit.txt':'work/docs/evidence/handcuff-arm-2026-12-18/fk-audit.txt',
 'docs/evidence/armfix-universal-2026-12-18/REPORT.md':'work/docs/evidence/armfix-universal-2026-12-18/REPORT.md',
 'WORK_BOARD.md/WORK_BOARD.md':'stage/WORK_BOARD.md',
}
blob_cache={}
entries=[]
for path,rel in files.items():
    data=open(os.path.join(ROOT,rel),'rb').read()
    import hashlib
    key=hashlib.sha256(data).hexdigest()
    if key not in blob_cache:
        b=gh('POST',f'repos/{REPO}/git/blobs',{'content':base64.b64encode(data).decode(),'encoding':'base64'})
        blob_cache[key]=b['sha']; print('blob',path,len(data),b['sha'][:10])
    entries.append({'path':path,'mode':'100644','type':'blob','sha':blob_cache[key]})
tree=gh('POST',f'repos/{REPO}/git/trees',{'base_tree':base_tree,'tree':entries})
print('tree',tree['sha'])
msg=open(os.path.join(ROOT,'stage/commit-msg.txt')).read()
commit=gh('POST',f'repos/{REPO}/git/commits',{'message':msg,'tree':tree['sha'],'parents':[BASE]})
print('commit',commit['sha'])
# re-verify head before ref update
cur=gh('GET',f'repos/{REPO}/git/refs/heads/main')['object']['sha']
assert cur==BASE, f'origin moved to {cur}, abort ref update'
gh('PATCH',f'repos/{REPO}/git/refs/heads/main',{'sha':commit['sha'],'force':False})
print('LANDED',commit['sha'])
