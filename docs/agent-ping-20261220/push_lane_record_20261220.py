#!/usr/bin/env python3
"""Push Bannon-game lane local record files to repo: branch -> PR ->
mergeable/checks/0-deletion gate -> squash merge -> verify size+SHA on main."""
import base64, hashlib, json, sys, time, urllib.request, urllib.error
sys.path.insert(0, "/opt/muse/skills/custom-connector-setup/bin")
from dynamic_credentials import add_surrogate_to_request

OWNER, REPO = "mhvnsnt", "Bannon-game"
BRANCH = "push-all-lane-record-20261220"
BASE = "/home/hatch/workspace/bannon-game-agent-ping-20261220/"
FILES = [
    ("docs/agent-ping-20261220/LANDING-RECORD-20261220.json", BASE + "LANDING-RECORD-20261220.json"),
    ("docs/agent-ping-20261220/land_bannon_game_ping.py", BASE + "land_bannon_game_ping.py"),
    ("docs/agent-ping-20261220/push_lane_record_20261220.py", BASE + "push_lane_record_20261220.py"),
]

class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *a):
        raise RuntimeError("redirect refused")

def call(method, path, data=None):
    for attempt in range(4):
        req = urllib.request.Request(
            "https://api.github.com" + path, method=method,
            data=json.dumps(data).encode() if data is not None else None)
        req.add_header("Accept", "application/vnd.github+json")
        req.add_header("X-GitHub-Api-Version", "2022-11-28")
        req.add_header("User-Agent", "Muse-GitHub-Api")
        if data is not None:
            req.add_header("Content-Type", "application/json")
        add_surrogate_to_request(req, "custom.github-api",
                                 allowed_hosts=["api.github.com"])
        try:
            with urllib.request.build_opener(NoRedirect()).open(req, timeout=120) as r:
                b = r.read().decode()
                return r.status, (json.loads(b) if b else {})
        except urllib.error.HTTPError as e:
            body = e.read().decode(errors="replace")
            if e.code in (429, 502, 503, 504) and attempt < 3:
                time.sleep(15 * (attempt + 1)); continue
            return e.code, {"error": body[:2000]}
        except Exception:
            if attempt < 3:
                time.sleep(15 * (attempt + 1)); continue
            raise

def blob_sha(data):
    return hashlib.sha1(b"blob " + str(len(data)).encode() + b"\0" + data).hexdigest()

items = []
for path, local in FILES:
    data = open(local, "rb").read()
    items.append((path, data, blob_sha(data)))
    print("local", path, len(data), blob_sha(data))

# Already all on main identical?
todo = []
for path, data, sha in items:
    s, cur = call("GET", f"/repos/{OWNER}/{REPO}/contents/{path}?ref=main")
    if s == 200 and cur.get("sha") == sha and cur.get("size") == len(data):
        print("already verified on main", path)
    elif s == 200:
        print("DIFFERENT version on main, stop:", path, cur.get("sha"), cur.get("size"))
        sys.exit(2)
    else:
        assert s == 404, (path, s, cur)
        todo.append((path, data, sha))
if not todo:
    print("nothing to push, all verified on main")
    sys.exit(0)

s, main = call("GET", f"/repos/{OWNER}/{REPO}/commits/main")
assert s == 200, (s, main)
print("main head before", main["sha"])
s, ref = call("POST", f"/repos/{OWNER}/{REPO}/git/refs",
              {"ref": f"refs/heads/{BRANCH}", "sha": main["sha"]})
if s not in (200, 201):
    s2, r2 = call("GET", f"/repos/{OWNER}/{REPO}/git/ref/heads/{BRANCH}")
    assert s2 == 200, (s, ref, s2, r2)
    print("branch exists", r2["object"]["sha"])

for path, data, sha in todo:
    s, cur = call("GET", f"/repos/{OWNER}/{REPO}/contents/{path}?ref={BRANCH}")
    body = {"message": f"Push lane record, nothing held hostage: {path} (2026-12-20)",
            "content": base64.b64encode(data).decode(), "branch": BRANCH}
    if s == 200 and cur.get("sha"):
        if cur["sha"] == sha:
            print("already identical on branch", path); continue
        body["sha"] = cur["sha"]
    s, res = call("PUT", f"/repos/{OWNER}/{REPO}/contents/{path}", body)
    assert s in (200, 201), (path, s, res)
    print("put", path, res["content"]["sha"], res["content"]["size"])

s, prs = call("GET", f"/repos/{OWNER}/{REPO}/pulls?head={OWNER}:{BRANCH}&state=open")
assert s == 200, (s, prs)
if prs:
    pr = prs[0]; print("existing PR", pr["number"], pr["html_url"])
else:
    s, pr = call("POST", f"/repos/{OWNER}/{REPO}/pulls", {
        "title": "Push Bannon-game lane record files, nothing held hostage (2026-12-20)",
        "head": BRANCH, "base": "main",
        "body": "Mars 2026-12-20 17:37 CST: push all lane work to the repo, nothing held hostage on the computer. This lane's only local holdings were the AGENT-PING landing record and the two landing scripts (AGENT-PING.md itself already landed verified via PR #8). Additions only, 0 deletions, no secrets."})
    assert s in (200, 201), (s, pr)
    print("PR", pr["number"], pr["html_url"])

for _ in range(12):
    s, pr = call("GET", f"/repos/{OWNER}/{REPO}/pulls/{pr['number']}")
    print("PR", pr["state"], "mergeable", pr.get("mergeable"), pr.get("mergeable_state"))
    if pr.get("mergeable") is not None:
        break
    time.sleep(5)
assert pr.get("mergeable"), "not mergeable, not merging"

runs = []
for _ in range(30):
    s, checks = call("GET", f"/repos/{OWNER}/{REPO}/commits/{pr['head']['sha']}/check-runs?per_page=100")
    runs = checks.get("check_runs", []) if s == 200 else []
    print("checks", [(r["name"], r["status"], r["conclusion"]) for r in runs])
    if all(r["status"] == "completed" for r in runs):
        break
    time.sleep(10)
assert not [r for r in runs if r["conclusion"] in ("failure", "cancelled", "timed_out")], "failing checks"
assert not [r for r in runs if r["status"] != "completed"], "pending checks"

s, files = call("GET", f"/repos/{OWNER}/{REPO}/pulls/{pr['number']}/files?per_page=100")
assert s == 200, (s, files)
print("PR files", [(f["filename"], f["status"], f["additions"], f["deletions"]) for f in files])
assert all(f["status"] != "removed" and f["deletions"] == 0 for f in files), "deletion in PR, stop"

s, merged = call("PUT", f"/repos/{OWNER}/{REPO}/pulls/{pr['number']}/merge",
                 {"merge_method": "squash"})
assert s == 200 and merged.get("merged"), (s, merged)
print("merged", merged["sha"])

for path, data, sha in items:
    s, cur = call("GET", f"/repos/{OWNER}/{REPO}/contents/{path}?ref=main")
    assert s == 200, (path, s, cur)
    ok = cur["sha"] == sha and cur["size"] == len(data)
    print("verify main", path, cur["sha"], cur["size"], "OK" if ok else "MISMATCH")
    assert ok
s, main2 = call("GET", f"/repos/{OWNER}/{REPO}/commits/main")
print("main head after", main2["sha"])
print(json.dumps({"pr": pr["number"], "pr_url": pr["html_url"],
                  "merge_sha": merged["sha"], "main_head": main2["sha"]}))
