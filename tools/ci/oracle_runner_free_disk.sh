#!/usr/bin/env bash
# Frees disk on the Oracle VM that runs BANNON's self-hosted GitHub runner
# ("oracle-bannon"). Every BANNON check that runs there has failed since
# Dec 12-13 with "No space left on device" (runner had 6 MB free).
#
# Run ON THE VM as the runner user (ubuntu):  bash oracle_runner_free_disk.sh
# It only removes caches, old logs and finished job workspaces; it never
# touches the runner's config (.runner, .credentials) or anything outside
# the runner, docker and system caches. Safe to run again.
set -u
RUNNER="${RUNNER:-$HOME/actions-runner-bannon}"
echo "== before"; df -h / "$RUNNER" 2>/dev/null
# 1. finished job workspaces (re-created by checkout on the next run)
[ -d "$RUNNER/_work" ] && find "$RUNNER/_work" -mindepth 1 -maxdepth 1 \
  ! -name '_tool' ! -name '_actions' -exec rm -rf {} + 2>/dev/null
# 2. runner diagnostic logs older than 2 days
[ -d "$RUNNER/_diag" ] && find "$RUNNER/_diag" -type f -mtime +2 -delete
# 3. cached action downloads and tool caches (re-downloaded on demand)
rm -rf "$RUNNER/_work/_actions" "$RUNNER/_work/_tool" 2>/dev/null
# 4. docker leftovers, if docker is installed
command -v docker >/dev/null && docker system prune -af --volumes 2>/dev/null
# 5. package and journal caches
sudo -n apt-get clean 2>/dev/null
sudo -n journalctl --vacuum-size=200M 2>/dev/null
rm -rf "$HOME/.cache/pip" "$HOME/.npm/_cacache" 2>/dev/null
echo "== after"; df -h / "$RUNNER" 2>/dev/null
echo "== biggest folders left under \$HOME"; du -xh --max-depth=2 "$HOME" 2>/dev/null | sort -rh | head -15
