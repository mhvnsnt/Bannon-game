#!/usr/bin/env python3
"""One-command Oracle lines dispatch readiness check (read-only, no secrets).

Checks live: oracle-bannon (mhvnsnt/Bannon) + oracle-ppp
(mhvnsnt/physics-playground-pwa) runner status, Bannon-game runners,
lines release assets in physics-playground-pwa, gh token workflow scope,
Tailscale state, SSH config presence, local lines*.pck / fg-*.bin.
Prints the exact next command for whichever state it finds.
Exit 0 = a runner is online and dispatch can fire; exit 3 = still offline.
Muse Fringe, 2026-12-23.
"""
import json, pathlib, subprocess, sys

def run(cmd):
    try:
        r = subprocess.run(cmd, capture_output=True, text=True, timeout=60)
        return r.returncode, (r.stdout + r.stderr).strip()
    except Exception as e:
        return 1, repr(e)

def gh_json(path):
    rc, out = run(['gh', 'api', path])
    if rc != 0:
        return None, out
    try:
        return json.loads(out), ''
    except Exception:
        return None, out[:200]

online = []
for repo in ('mhvnsnt/Bannon-game', 'mhvnsnt/Bannon',
             'mhvnsnt/physics-playground-pwa'):
    data, err = gh_json(f'repos/{repo}/actions/runners')
    if data is None:
        print(repo, 'runners: ERROR', err)
        continue
    if not data['runners']:
        print(repo, 'runners: 0 registered')
    for r in data['runners']:
        labels = ','.join(l['name'] for l in r['labels'])
        print(f"{repo} runner {r['name']}: {r['status']} busy={r['busy']} [{labels}]")
        if r['status'] == 'online':
            online.append((repo, r['name']))

rc, out = run(['gh', 'release', 'list', '-R', 'mhvnsnt/physics-playground-pwa',
               '--limit', '50'])
lines_releases = [l for l in out.splitlines() if 'lines' in l.lower()]
print('lines releases in physics-playground-pwa:', lines_releases or 'none')

rc, out = run(['gh', 'auth', 'status'])
scope_line = [l.strip() for l in out.splitlines() if 'Token scopes' in l]
print('gh', scope_line[0] if scope_line else 'auth status unreadable',
      '(workflow scope needed to push .github/workflows/* via git)')

rc, out = run(['tailscale', 'status'])
print('tailscale:', out.splitlines()[0] if out else 'no output')
ssh_cfg = pathlib.Path.home() / '.ssh' / 'config'
print('ssh config:', 'present' if ssh_cfg.exists() else 'absent (no Oracle host alias)')

found = []
for base in (pathlib.Path.home() / 'workspace',):
    for pat in ('lines_*.pck', 'ssvo_lines_*.pck', 'fg-0*.bin'):
        found += [str(p) for p in base.glob(pat)]
print('local banks at workspace root:', found or 'none')

print()
if online:
    print('READY: runner online', online)
    print('Next (one dispatch): land docs/evidence/lines-oracle-dec23b/'
          'oracle-lines-extract.yml as .github/workflows/oracle-lines-extract.yml '
          'in mhvnsnt/physics-playground-pwa, then:')
    print('  gh workflow run oracle-lines-extract.yml '
          '-R mhvnsnt/physics-playground-pwa -f release_tag=oracle-lines-pck-2026-12-23')
    print('Then pull assets and decode:')
    print('  gh release download oracle-lines-pck-2026-12-23 '
          '-R mhvnsnt/physics-playground-pwa -D ~/workspace/bannon-lines-pck')
    print('  python3 tools/audio/lines_bank_decode.py ~/workspace/bannon-lines-pck '
          '~/workspace/bannon-lines-decoded --transcribe')
    sys.exit(0)
print('NOT READY: both Oracle runners offline; no SSH/Tailscale route from '
      'this VM; 0 lines banks held locally; nothing decoded, no fake decode.')
print('Next: start/revive bannon-oracle-vm (Oracle console; root disk was '
      '100% full Dec 20, free root space first or runners die again), wait '
      'for oracle-ppp online, rerun this check, then the one dispatch above.')
sys.exit(3)
