import hashlib, http.client, json, os, sys, time, urllib.parse, urllib.request
SRC = "/data/2k/extracted/2k26-subsets/bakedfile01-true588"
REPO = os.environ["GITHUB_REPOSITORY"]; TOKEN = os.environ["GH_TOKEN"]; TAG = os.environ["RELEASE_TAG"]
rows = [l.split("\t") for l in open("/dev/shm/bf01-true588/targets.tsv").read().strip().split("\n")]
files = [(r[0], os.path.join(SRC, r[0]), int(r[1])) for r in rows]
assert len(files) == 96 and sum(s for _, _, s in files) == 25721792
for rel, p, s in files:
    assert os.path.getsize(p) == s, f"size mismatch {rel}"
print(f"upload_files=96 upload_bytes=25721792 tag={TAG}")
def api(method, path, body=None):
    req = urllib.request.Request(f"https://api.github.com{path}", method=method, data=json.dumps(body).encode() if body is not None else None, headers={"Authorization": f"Bearer {TOKEN}", "Accept": "application/vnd.github+json", "Content-Type": "application/json", "User-Agent": "oracle-bf01-true588"})
    try:
        with urllib.request.urlopen(req, timeout=60) as r: return r.status, json.loads(r.read() or b"{}")
    except urllib.error.HTTPError as e: return e.code, json.loads(e.read() or b"{}")
status, rel = api("GET", f"/repos/{REPO}/releases/tags/{urllib.parse.quote(TAG, safe='')}")
if status == 404:
    status, rel = api("POST", f"/repos/{REPO}/releases", {"tag_name": TAG, "name": "Oracle bakedfile01 true-588 MotionArea clips (storage)", "body": "96 MotionArea .clips (25,721,792 B) extracted on bannon-oracle-vm from bakedfile01.cak (fg-01.bin unarc, CAK deleted after verify). Covers 588 file-known motions / 831 records. Asset name = relpath with / -> __. manifest-true588.tsv carries relpath, bytes, sha256, asset name.", "prerelease": True})
if status not in (200, 201) or "id" not in rel: sys.exit(f"release lookup/create failed: {status} {rel}")
rid = rel["id"]; existing = {}; page = 1
while True:
    status, assets = api("GET", f"/repos/{REPO}/releases/{rid}/assets?per_page=100&page={page}")
    if status != 200: sys.exit(f"asset list failed {status}")
    for a in assets: existing[a["name"]] = a
    if len(assets) < 100: break
    page += 1
def sha256_of(path):
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(1024 * 1024), b""): h.update(chunk)
    return h.hexdigest()
def upload(name, path, size, sha):
    if name in existing:
        a = existing[name]; digest = (a.get("digest") or "").removeprefix("sha256:")
        if a["size"] == size and (not digest or digest == sha): print(f"SKIP existing {name}"); return "skipped"
        sys.exit(f"asset exists with different size/digest, refusing overwrite/delete: {name}")
    for attempt in range(1, 4):
        conn = http.client.HTTPSConnection("uploads.github.com", timeout=600)
        q = urllib.parse.urlencode({"name": name})
        with open(path, "rb") as f:
            conn.request("POST", f"/repos/{REPO}/releases/{rid}/assets?{q}", body=f, headers={"Authorization": f"Bearer {TOKEN}", "Accept": "application/vnd.github+json", "Content-Type": "application/octet-stream", "Content-Length": str(size), "User-Agent": "oracle-bf01-true588"})
            resp = conn.getresponse(); payload = resp.read()
        if resp.status == 201:
            a = json.loads(payload); digest = (a.get("digest") or "").removeprefix("sha256:")
            if a["size"] != size or (digest and digest != sha): sys.exit(f"upload verify mismatch {name}")
            existing[name] = a; print(f"UPLOADED {name} bytes={size} sha256={sha}"); return "uploaded"
        print(f"upload attempt {attempt} failed {name}: HTTP {resp.status} {payload[:300]!r}"); time.sleep(10 * attempt)
    sys.exit(f"upload failed after retries: {name}")
manifest_path = "/dev/shm/bf01-true588/manifest-true588.tsv"; uploaded = skipped = up_bytes = 0
with open(manifest_path, "w") as mf:
    mf.write("index\trelpath\tbytes\tsha256\tasset_name\n")
    for i, (relpath, path, size) in enumerate(files):
        sha = sha256_of(path); asset = relpath.replace("/", "__")
        mf.write(f"{i}\t{relpath}\t{size}\t{sha}\t{asset}\n"); mf.flush()
        print(f"[{i}] {relpath} bytes={size} sha256={sha}")
        r = upload(asset, path, size, sha)
        if r == "uploaded": uploaded += 1; up_bytes += size
        else: skipped += 1
upload("manifest-true588.tsv", manifest_path, os.path.getsize(manifest_path), sha256_of(manifest_path))
assert uploaded + skipped == 96
print(f"RESULT files=96 uploaded={uploaded} skipped={skipped} uploaded_bytes={up_bytes} total_bytes=25721792 manifest=manifest-true588.tsv")
