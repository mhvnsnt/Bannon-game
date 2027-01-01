#!/usr/bin/env python3
"""Verify pinned pre-done menu/UI sources (Lane 6, Jan 1 2027).
Small docs only; no bulk clones; retail data is own-copy via these tools.
Muse Fringe."""
import json, urllib.request

PINS = {
    "R4veZer0/Gorilla": "3c201b3338f2b991f6b9d09119c0f14035cc911f",
    "Carldvaz/TheLab": "bfbcfa3424cafa66330e1847a08fe33e6aff2368",
    "vyanhursky/DefJamFFNY-recomp": "6b91e6df71599353e7f0af774f1fbf61e83ef415",
    "vyanhursky/DefJam-Modding-Tools": "8db409733ad7b4673c21e2f7b0bea54035b20199",
    "R-drg/defjam-sw": "5381916d7075c285491e87d30bca1d5e72d2bd82",
    "AKI-Club/VPWStudio": "a6452ff33dff96956719907004770f1ff998217d",
    "chaotix610/VirtualProGrappler": "b0b195d569a35afbea40221a45147400882c7d20",
    "shadynightinteractive/ultimate-no-mercy": "1395b1f870ecca243295d6d087576158ff348bf1",
    "pozzum/WrestleMINUS": "905b2ca9442be42cc1df4da1ef9d121f5d022c8b",
    "kactusken/firepromotion": "85fed6a53ccd28e2a76f7bc7d734518b8a01ef90",
    "dotGrx/PRJ-AKI": "5f561e3176f6895ec46017b09a98ea9976ca813d",
}

def head(repo):
    req = urllib.request.Request(
        f"https://api.github.com/repos/{repo}/commits?per_page=1",
        headers={"Accept": "application/vnd.github+json", "User-Agent": "top-rope-lane6"})
    with urllib.request.urlopen(req, timeout=30) as r:
        return json.load(r)[0]["sha"]

if __name__ == "__main__":
    moved = 0
    for repo, pin in PINS.items():
        try:
            now = head(repo)
        except Exception as e:
            print(f"{repo}: UNREACHABLE {e} (pin {pin[:12]})"); continue
        ok = now == pin
        moved += 0 if ok else 1
        print(f"{repo}: {'PIN OK' if ok else 'MOVED ' + now[:12]} pin={pin[:12]}")
    print(f"{len(PINS)} pinned, {moved} moved. Own-copy extraction routes: see 02_PREDONE_SOURCES.md")
