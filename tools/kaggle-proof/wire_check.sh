#!/usr/bin/env bash
# Kaggle wire check: existence only, NEVER reads credential contents.
# Exact remaining step (owner account token): kaggle.com/settings ->
# Create New Token -> save as ~/.kaggle/kaggle.json (chmod 600), never
# committed. Then: wire_check.sh --roundtrip
set -u
KAGGLE="${KAGGLE:-env PYTHONPATH=$HOME/workspace/tools/kaggle-pylibs python3 -m kaggle}"
[ -x "$KAGGLE" ] && echo "CLI held: $($KAGGLE --version 2>&1 | head -1)" || echo "CLI absent: pip3 install --target ~/workspace/tools/kaggle-pylibs kaggle"
[ -f "$HOME/.kaggle/kaggle.json" ] && echo "token file: present (not read)" || echo "token file: ABSENT (~/.kaggle/kaggle.json) - exact step above"
if [ "${1:-}" = "--roundtrip" ]; then
  "$KAGGLE" kernels list --mine | head -5
  echo "push:  $KAGGLE kernels push -p tools/kaggle-proof   (set username in kernel-metadata.json first)"
  echo "pull:  $KAGGLE kernels output <user>/bannon-render-route-proof -p /tmp/kaggle-out"
fi
