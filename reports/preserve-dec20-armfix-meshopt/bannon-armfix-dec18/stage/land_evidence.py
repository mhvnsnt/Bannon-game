import base64, json, subprocess, sys, os, hashlib
REPO='mhvnsnt/Bannon-game'
ROOT=os.path.expanduser('~/workspace/bannon-armfix-dec18')
def gh(method, path, payload=None):
    cmd=['gh','api','-X',method,path]; inp=None
    if payload is not None: cmd+=['--input','-']; inp=json.dumps(payload)
    r=subprocess.run(cmd,input=inp,capture_output=True,text=True)
    if r.returncode!=0: print('GH FAIL',method,path,r.stderr[:400]); sys.exit(1)
    return json.loads(r.stdout) if r.stdout.strip() else {}
base=gh('GET',f'repos/{REPO}/git/refs/heads/main')['object']['sha']
print('base',base)
base_tree=gh('GET',f'repos/{REPO}/git/commits/{base}')['tree']['sha']
ev='docs/evidence/armfix-universal-2026-12-18'
files={'tools/harness/selfaudit_proof.cjs':'work/tools/harness/selfaudit_proof.cjs',
 f'{ev}/REPORT.md':f'work/{ev}/REPORT.md',
 f'{ev}/CAPTURE_ATTEMPTS.md':f'work/{ev}/CAPTURE_ATTEMPTS.md',
 f'{ev}/manifest.json':f'work/{ev}/manifest.json',
 f'{ev}/proof.mp4.b64.00':f'work/{ev}/proof.mp4.b64.00',
 f'{ev}/sheet01.jpg':f'work/{ev}/sheet01.jpg'}
entries=[]
for path,rel in files.items():
    data=open(os.path.join(ROOT,rel),'rb').read()
    b=gh('POST',f'repos/{REPO}/git/blobs',{'content':base64.b64encode(data).decode(),'encoding':'base64'})
    entries.append({'path':path,'mode':'100644','type':'blob','sha':b['sha']})
    print('blob',path,len(data))
tree=gh('POST',f'repos/{REPO}/git/trees',{'base_tree':base_tree,'tree':entries})
msg="""ARM/TWIST/GHOST evidence: partial idle-guard proof mp4 chunks+manifest, capture attempts named, harness MAX_FRAMES cap. Deletions: none.

Full-route video OOM/starved x13 under VM crew contention (load 20-61);
partial proof defects named on title card, full walk/strike/grapple/pin
video + gate verdict owed on uncontended re-run. Not claimed fixed on
video. Code+gate on main 8ad80fd9, FK handcuff idle 272/281->0."""
commit=gh('POST',f'repos/{REPO}/git/commits',{'message':msg,'tree':tree['sha'],'parents':[base]})
cur=gh('GET',f'repos/{REPO}/git/refs/heads/main')['object']['sha']
assert cur==base, f'origin moved {cur}'
gh('PATCH',f'repos/{REPO}/git/refs/heads/main',{'sha':commit['sha'],'force':False})
print('LANDED',commit['sha'])
