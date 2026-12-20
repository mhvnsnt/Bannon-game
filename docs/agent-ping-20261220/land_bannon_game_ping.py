#!/usr/bin/env python3
"""Land AGENT-PING.md in mhvnsnt/Bannon-game: branch -> PR -> checks ->
0-deletion check -> squash merge -> verify size+SHA on main."""
import base64, hashlib, json, sys, time, urllib.request, urllib.error
sys.path.insert(0, "/opt/muse/skills/custom-connector-setup/bin")
from dynamic_credentials import add_surrogate_to_request

OWNER, REPO = "mhvnsnt", "Bannon-game"
BRANCH = "agent-ping-20261220"
LOCAL = "/home/hatch/workspace/bannon-game-agent-ping-20261220/AGENT-PING.md"
PATH = "AGENT-PING.md"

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

data = open(LOCAL, "rb").read()
want_sha, want_size = blob_sha(data), len(data)
print("local", PATH, want_size, want_sha)

# Already on main?
s, cur = call("GET", f"/repos/{OWNER}/{REPO}/contents/{PATH}?ref=main")
if s == 200:
    print("already on main", cur["sha"], cur["size"],
          "identical" if cur["sha"] == want_sha else "DIFFERENT - stop")
    sys.exit(0 if cur["sha"] == want_sha and cur["size"] == want_size else 2)
assert s == 404, (s, cur)
print("absent on main, landing")

s, main = call("GET", f"/repos/{OWNER}/{REPO}/commits/main")
assert s == 200, (s, main)
main_sha = main["sha"]
print("main head before", main_sha)

s, ref = call("POST", f"/repos/{OWNER}/{REPO}/git/refs",
              {"ref": f"refs/heads/{BRANCH}", "sha": main_sha})
if s not in (200, 201):
    s2, r2 = call("GET", f"/repos/{OWNER}/{REPO}/git/ref/heads/{BRANCH}")
    assert s2 == 200, (s, ref, s2, r2)
    print("branch exists", r2["object"]["sha"])
else:
    print("branch created", BRANCH)

s, cur = call("GET", f"/repos/{OWNER}/{REPO}/contents/{PATH}?ref={BRANCH}")
body = {"message": "Agent ping: message Mars, check storage, push verified, clean duplicates only (2026-12-20)",
        "content": base64.b64encode(data).decode(), "branch": BRANCH}
if s == 200 and cur.get("sha"):
    if cur["sha"] == want_sha:
        print("already identical on branch, skip put")
        body = None
    else:
        body["sha"] = cur["sha"]
if body is not None:
    s, res = call("PUT", f"/repos/{OWNER}/{REPO}/contents/{PATH}", body)
    assert s in (200, 201), (s, res)
    print("put", res["content"]["sha"], res["content"]["size"])

s, prs = call("GET", f"/repos/{OWNER}/{REPO}/pulls?head={OWNER}:{BRANCH}&state=open")
assert s == 200, (s, prs)
if prs:
    pr = prs[0]
    print("existing PR", pr["number"], pr["html_url"])
else:
    s, pr = call("POST", f"/repos/{OWNER}/{REPO}/pulls", {
        "title": "Agent ping: message Mars, storage check, push verified, clean duplicates only (2026-12-20)",
        "head": BRANCH, "base": "main",
        "body": "Mars 2026-12-20 ping: adds AGENT-PING.md at repo root so any agent on another account messages Mars/owner in its own chat first, checks storage, pushes local work PR-only and verified on main (size+SHA), then cleans only verified duplicates/rebuildables, never sole copies/checkpoints/uncertain files, and reports any blocker instead of stopping silently. Additions only, 0 deletions."})
    assert s in (200, 201), (s, pr)
    print("PR", pr["number"], pr["html_url"])

for _ in range(12):
    s, pr = call("GET", f"/repos/{OWNER}/{REPO}/pulls/{pr['number']}")
    print("PR state", pr["state"], "mergeable", pr.get("mergeable"),
          pr.get("mergeable_state"), "head", pr["head"]["sha"])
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
bad = [r["name"] for r in runs if r["conclusion"] in ("failure", "cancelled", "timed_out")]
pending = [r["name"] for r in runs if r["status"] != "completed"]
assert not bad, ("failing checks", bad)
assert not pending, ("pending checks, not merging yet", pending)

s, files = call("GET", f"/repos/{OWNER}/{REPO}/pulls/{pr['number']}/files?per_page=100")
assert s == 200, (s, files)
print("PR files", [(f["filename"], f["status"], f["additions"], f["deletions"]) for f in files])
assert all(f["status"] != "removed" and f["deletions"] == 0 for f in files), "deletion in PR, stop"

s, merged = call("PUT", f"/repos/{OWNER}/{REPO}/pulls/{pr['number']}/merge",
                 {"merge_method": "squash"})
assert s == 200 and merged.get("merged"), (s, merged)
print("merged", merged["sha"])

s, cur = call("GET", f"/repos/{OWNER}/{REPO}/contents/{PATH}?ref=main")
assert s == 200, (s, cur)
ok = cur["sha"] == want_sha and cur["size"] == want_size
print("verify main", PATH, cur["sha"], cur["size"], "OK" if ok else "MISMATCH")
assert ok
s, main2 = call("GET", f"/repos/{OWNER}/{REPO}/commits/main")
print("main head after", main2["sha"])
print(json.dumps({"repo": f"{OWNER}/{REPO}", "pr": pr["number"],
                  "pr_url": pr["html_url"], "merge_sha": merged["sha"],
                  "main_head": main2["sha"], "path": PATH,
                  "sha": cur["sha"], "size": cur["size"]}))
