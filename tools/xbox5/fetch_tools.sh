#!/usr/bin/env bash
# Fetch pinned modding tools for Xbox owned five (2026-12-20).
# Clones/checks out exact pins and verifies HEAD; fails loud on mismatch.
set -euo pipefail
DEST="${1:-$HOME/workspace/bannon-xbox5-tools}"
mkdir -p "$DEST"
pin() { # repo sha
  local repo="$1" sha="$2" dir="$DEST/$(echo "$1" | tr / _)"
  if [ ! -d "$dir/.git" ]; then git clone -q "https://github.com/$repo" "$dir"; fi
  git -C "$dir" fetch -q origin "$sha" || git -C "$dir" fetch -q origin
  git -C "$dir" checkout -q "$sha"
  local head; head="$(git -C "$dir" rev-parse HEAD)"
  [ "$head" = "$sha" ] || { echo "PIN MISMATCH $repo $head != $sha" >&2; exit 1; }
  echo "OK $repo @ $sha"
}
pin detourneme/WWE2k26-Backporter c1425e8a0f5c67b74142ad460e7897e78c23f2d0
pin NicknineTheEagle/Frostbite-Scripts a07ee6d38ecc62598dfc9fdf990be067d9f21929
pin FMTDev/FMT.Releases c88320fd49887c0dd70481321be596ce4a79bbb9
pin Ahmet-Dedeler/awesome-gta6-reverse-engineering cd6ec6023d4505ad923438302b6d52fe2eb73a42
pin Two-Play/openRAGE e4515d12bfd9815753b7a20563c633d898069c5c
pin CadeEvs/FrostyToolsuite 4390a9befccd8a64cd76ca985472478e38a6b80c
echo "All Xbox-five tool pins verified in $DEST"
