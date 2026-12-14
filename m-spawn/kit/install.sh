#!/usr/bin/env bash
# Drop M Spawn into a repo: copies this kit to <repo>/.mspawn/ and writes
# a starter config and still-works list if the repo has none yet.
#   bash m-spawn/kit/install.sh /path/to/repo "Repo display name" [kind]
set -eu
KIT="$(cd "$(dirname "$0")" && pwd)"
REPO="${1:?repo path}"; NAME="${2:-$(basename "$REPO")}"; KIND="${3:-game}"
mkdir -p "$REPO/.mspawn/scripts"
cp "$KIT/MSPAWN.md" "$REPO/.mspawn/MSPAWN.md"
cp "$KIT/scripts/"* "$REPO/.mspawn/scripts/"
chmod +x "$REPO/.mspawn/scripts/"*
if [ ! -f "$REPO/.mspawn/mspawn.json" ]; then
cat > "$REPO/.mspawn/mspawn.json" <<JSON
{
  "name": "$NAME",
  "kind": "$KIND",
  "method": "https://github.com/mhvnsnt/Bannon-game/blob/main/m-spawn/SPAWN_METHOD.md",
  "builders": "https://github.com/mhvnsnt/Bannon-game/tree/main/m-spawn/vendor",
  "live_branch": "main",
  "character_folders": [],
  "asset_folders": []
}
JSON
fi
[ -f "$REPO/.mspawn/still_works.txt" ] || printf '# One command per line. Each must pass before a change lands.\ntest -f .mspawn/MSPAWN.md\n' > "$REPO/.mspawn/still_works.txt"
echo "M Spawn installed in $REPO/.mspawn"
