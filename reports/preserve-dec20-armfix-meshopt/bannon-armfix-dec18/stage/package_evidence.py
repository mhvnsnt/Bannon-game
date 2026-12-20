# Package capture output into repo evidence: mp4 chunks (base64, <900KB
# each) + manifest with sha256, gate.json, proof summary, contact sheets.
import base64, hashlib, json, os, subprocess, sys
cap = sys.argv[1]            # capture dir with bannon-selfaudit-proof.mp4 etc
ev = sys.argv[2]             # evidence dir in work tree
os.makedirs(ev, exist_ok=True)
mp4 = os.path.join(cap, 'bannon-selfaudit-proof.mp4')
data = open(mp4, 'rb').read()
sha = hashlib.sha256(data).hexdigest()
chunks = []
CH = 650000
for i in range(0, len(data), CH):
    part = data[i:i+CH]
    name = f'proof.mp4.b64.{i//CH:02d}'
    open(os.path.join(ev, name), 'w').write(base64.b64encode(part).decode())
    chunks.append({'file': name, 'bytes': len(part),
                   'sha256': hashlib.sha256(part).hexdigest()})
manifest = {'mp4': 'bannon-selfaudit-proof.mp4', 'mp4Bytes': len(data),
            'mp4Sha256': sha, 'chunks': chunks,
            'reassemble': 'cat proof.mp4.b64.* | base64 -d > bannon-selfaudit-proof.mp4'}
open(os.path.join(ev, 'manifest.json'), 'w').write(json.dumps(manifest, indent=1))
for f in ('gate.json', 'proof.json'):
    src = os.path.join(cap, f)
    if os.path.exists(src):
        open(os.path.join(ev, f), 'wb').write(open(src, 'rb').read())
# telemetry retained in capture dir; hash already bound in gate.json.
# contact sheets: 1fps tiles
subprocess.run(['ffmpeg', '-y', '-i', mp4, '-vf',
                'fps=1,scale=320:180,tile=6x6', '-frames:v', '4',
                os.path.join(ev, 'sheet%02d.jpg')], capture_output=True)
print(json.dumps(manifest, indent=1))
