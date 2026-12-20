"""Bannon heavy-render offload kernel (Kaggle). Route proof first:
report GPU/ffmpeg/node held on the kernel, encode a 90-frame test
movie with ffmpeg, write proof.json. Real Bannon frame/gate jobs plug
in here once the round-trip is proven. No secrets in this file."""
import json, shutil, subprocess, time

def run(cmd):
    t = time.time()
    r = subprocess.run(cmd, capture_output=True, text=True)
    return {"cmd": cmd[0], "exit": r.returncode, "wallS": round(time.time() - t, 2),
            "out": (r.stdout + r.stderr).strip().splitlines()[:3]}

proof = {"route": "kaggle-kernel", "tools": {}}
for tool, args in [("nvidia-smi", ["-L"]), ("ffmpeg", ["-version"]), ("node", ["--version"])]:
    proof["tools"][tool] = run([tool] + args) if shutil.which(tool) else "absent"
proof["encode"] = run(["ffmpeg", "-v", "error", "-y", "-f", "lavfi",
                       "-i", "testsrc2=size=960x540:rate=30", "-frames:v", "90",
                       "-c:v", "libx264", "-preset", "veryfast",
                       "/kaggle/working/route-proof-90f.mp4"])
json.dump(proof, open("/kaggle/working/proof.json", "w"), indent=1)
print(json.dumps(proof, indent=1))
