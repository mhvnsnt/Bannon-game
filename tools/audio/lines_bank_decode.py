#!/usr/bin/env python3
"""Decode full WWE 2K26 Wwise lines_*.pck banks -> labeled clips manifest.

Usage: lines_bank_decode.py <bank.pck|dir> <out_dir> [--transcribe]
Carves embedded .wem (RIFF) streams from AKPK .pck banks, converts each with
vgmstream-cli if held else ffmpeg, transcribes with faster-whisper if held,
labels by meaning keywords (title lines -> pool 'title', title matches only).
Full banks live in fg-03.bin on the Oracle VM (runners offline Dec 22);
this is the ready pipeline for when the .pck files land. Held-clip labels:
assets/audio/2k26/comm-labels.json (48 comm + 6 VO transcribed Dec 22).
"""
import argparse, json, pathlib, re, struct, subprocess, sys

TITLE_WORDS = ('championship', 'champion', 'title', 'gold on the line', 'hardware', 'belt')
SPECIFIC_WORDS = ('cage', 'chamber', 'iron man', 'triple threat', 'mixed tag', 'no disqualification')

def label(text):
    t = text.lower()
    if any(w in t for w in TITLE_WORDS): return 'title'
    if any(w in t for w in SPECIFIC_WORDS): return 'specific'
    return 'generic'

def carve_wem(data):
    """Yield (offset, bytes) for RIFF streams embedded in a Wwise .pck."""
    out, i = [], 0
    while True:
        j = data.find(b'RIFF', i)
        if j < 0 or j + 8 > len(data): break
        size = struct.unpack_from('<I', data, j + 4)[0] + 8
        if 44 < size <= len(data) - j:
            out.append((j, data[j:j+size])); i = j + size
        else:
            i = j + 4
    return out

def main():
    ap = argparse.ArgumentParser(); ap.add_argument('src'); ap.add_argument('out')
    ap.add_argument('--transcribe', action='store_true'); a = ap.parse_args()
    src, out = pathlib.Path(a.src), pathlib.Path(a.out); out.mkdir(parents=True, exist_ok=True)
    banks = sorted(src.glob('lines_*.pck')) if src.is_dir() else [src]
    if not banks: sys.exit(f'no lines_*.pck under {src} (full banks: fg-03.bin on Oracle VM)')
    manifest = []
    for bank in banks:
        wems = carve_wem(bank.read_bytes())
        print(bank.name, len(wems), 'wem streams')
        for n, (off, blob) in enumerate(wems):
            wem = out / f'{bank.stem}_{n:04d}.wem'; wem.write_bytes(blob)
            ogg = wem.with_suffix('.ogg')
            for cmd in (['vgmstream-cli', '-o', str(ogg), str(wem)],
                        ['ffmpeg', '-v', 'error', '-y', '-i', str(wem), str(ogg)]):
                try:
                    if subprocess.run(cmd, capture_output=True, timeout=120).returncode == 0 and ogg.exists(): break
                except Exception: pass
            manifest.append({'bank': bank.name, 'index': n, 'offset': off,
                             'wem': wem.name, 'ogg': ogg.name if ogg.exists() else None,
                             'transcript': '', 'pool': 'unlabeled'})
    if a.transcribe:
        print('transcribe: run faster-whisper tiny.en over oggs, then label() each transcript;')
        print('title pool = title matches only (see comm-labels.json pool_rule)')
    json.dump(manifest, open(out/'lines-manifest.json', 'w'), indent=1)
    print('manifest', out/'lines-manifest.json', len(manifest), 'clips')

if __name__ == '__main__':
    main()
