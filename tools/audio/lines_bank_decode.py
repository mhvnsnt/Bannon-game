#!/usr/bin/env python3
"""Decode full WWE 2K26 Wwise lines_*.pck banks -> labeled clips manifest.

Usage: lines_bank_decode.py <bank.pck|dir> <out_dir> [--transcribe]
       [--model tiny.en] [--transcripts-json FILE] [--search PHRASE]
       [--limit N] [--no-convert]
Carves embedded .wem (RIFF/WAVE) streams from AKPK .pck banks, converts each
with vgmstream-cli if held else ffmpeg, transcribes with faster-whisper when
--transcribe is given (real run, hard error if the module is missing: no fake
transcripts), labels by meaning keywords (title lines -> pool 'title', title
matches only; unknown lines -> 'quarantine_unlabeled', never generic by
default, so team/superstar-specific lines cannot leak into any match).
Full banks live in fg-03.bin on the Oracle VM (runners offline Dec 23);
this is the ready pipeline for when the .pck files land. Held-clip labels:
assets/audio/2k26/comm-labels.json (48 comm + 6 VO, generic12/title5/
specific29 context-wired, comm_10+12 quarantined).
--transcripts-json accepts {wem_stem_or_name: transcript} from an external
whisper run and labels/searches those without faster-whisper installed.
Writes lines-manifest.json and hardware-candidates.json (search hits) in out.
Muse Fringe, 2026-12-23.
"""
import argparse, hashlib, json, pathlib, re, struct, subprocess, sys

TITLE_WORDS = ('championship', 'champion', 'title', 'gold on the line',
               'hardware', 'belt', 'championship gold')
SPECIFIC_WORDS = ('cage', 'chamber', 'iron man', 'triple threat', 'mixed tag',
                  'no disqualification', 'elimination', 'ladder match',
                  'table match', 'hell in a cell', 'royal rumble',
                  'battle royal', 'tag team', 'trios', 'fatal four',
                  'last man standing', 'i quit', 'submission match',
                  'falls count anywhere', 'extreme rules', ' TLC'.strip().lower())
# Only lines that plainly fit any match may enter the generic pool.
GENERIC_PHRASES = ("ready to go", "ready to get this match started",
                   "match underway", "match gets underway", "here we go",
                   "powerbomb", "bulldog", "cheap shot", "what a move",
                   "oh my god", "unbelievable", "incredible", "wow")


def label(text):
    """Pool for a transcript. Safe default is quarantine, never generic."""
    t = ' ' + re.sub(r'[^a-z0-9 ]', ' ', text.lower()) + ' '
    t = re.sub(r'\s+', ' ', t)
    if not t.strip():
        return 'quarantine_unlabeled'
    if any(w in t for w in TITLE_WORDS):
        return 'title'
    if any(w in t for w in SPECIFIC_WORDS):
        return 'specific'
    if any(p in t for p in GENERIC_PHRASES):
        return 'generic'
    return 'quarantine_unlabeled'


def meaning(text):
    t = text.lower()
    if 'hardware' in t:
        return 'title:real_hardware'
    pool = label(text)
    if pool == 'title':
        return 'title:championship'
    if pool == 'specific':
        for w in SPECIFIC_WORDS:
            if w in t:
                return 'match_type:' + w.replace(' ', '_')
    if pool == 'generic':
        return 'generic:match_action'
    return 'unclear:quarantine'


def carve_wem(data):
    """Return [(offset, bytes)] for valid RIFF/WAVE streams in a Wwise .pck.

    Validates the WAVE tag and declared size so stray 'RIFF' bytes inside
    compressed payloads are not carved as fake clips.
    """
    out, i = [], 0
    while True:
        j = data.find(b'RIFF', i)
        if j < 0 or j + 12 > len(data):
            break
        size = struct.unpack_from('<I', data, j + 4)[0] + 8
        if data[j + 8:j + 12] == b'WAVE' and 44 < size <= len(data) - j:
            out.append((j, data[j:j + size]))
            i = j + size
        else:
            i = j + 4
    return out


def convert(wem, ogg):
    """wem -> ogg via vgmstream-cli else ffmpeg. Returns (ok, tool, error)."""
    if ogg.exists() and ogg.stat().st_size > 0:
        return True, 'existing', ''
    last = ''
    for cmd in (['vgmstream-cli', '-o', str(ogg), str(wem)],
                ['ffmpeg', '-v', 'error', '-y', '-i', str(wem), str(ogg)]):
        try:
            r = subprocess.run(cmd, capture_output=True, text=True, timeout=120)
            if r.returncode == 0 and ogg.exists() and ogg.stat().st_size > 0:
                return True, cmd[0], ''
            last = (r.stderr or r.stdout or '').strip()[-300:]
        except FileNotFoundError:
            last = cmd[0] + ' not found'
        except Exception as e:  # timeout etc: recorded, not hidden
            last = repr(e)
    return False, None, last


def duration_s(path):
    try:
        r = subprocess.run(['ffprobe', '-v', 'error', '-show_entries',
                            'format=duration', '-of', 'csv=p=0', str(path)],
                           capture_output=True, text=True, timeout=30)
        return round(float(r.stdout.strip()), 3)
    except Exception:
        return None


def transcribe_all(manifest, out, model_name):
    try:
        from faster_whisper import WhisperModel
    except ImportError:
        sys.exit('ERROR: --transcribe needs faster-whisper, not installed. '
                 'Install: python3 -m pip install faster-whisper '
                 '(then rerun; carve/convert results are resume-safe), or '
                 'pass --transcripts-json from an external whisper run. '
                 'No transcripts were faked.')
    model = WhisperModel(model_name, device='cpu', compute_type='int8')
    for e in manifest:
        if e['transcript'] or not e['ogg']:
            continue
        segs, _info = model.transcribe(str(out / e['ogg']), language='en',
                                       beam_size=1, vad_filter=False)
        e['transcript'] = ' '.join(s.text.strip() for s in segs).strip()
        print(e['wem'], '|', e['transcript'], flush=True)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('src')
    ap.add_argument('out')
    ap.add_argument('--transcribe', action='store_true')
    ap.add_argument('--model', default='tiny.en')
    ap.add_argument('--transcripts-json')
    ap.add_argument('--search', default='real hardware')
    ap.add_argument('--limit', type=int, default=0,
                    help='max clips per bank (pilot run)')
    ap.add_argument('--no-convert', action='store_true')
    a = ap.parse_args()
    src, out = pathlib.Path(a.src), pathlib.Path(a.out)
    out.mkdir(parents=True, exist_ok=True)
    if src.is_dir():
        banks = sorted(p for p in src.iterdir()
                       if p.suffix.lower() == '.pck' and 'lines' in p.name.lower())
    else:
        banks = [src] if src.exists() else []
    if not banks:
        sys.exit(f'no lines*.pck under {src} (full banks: fg-03.bin on Oracle VM; '
                 'see docs/evidence/lines-oracle-dec23b/REPORT.md)')
    ext = {}
    if a.transcripts_json:
        ext = json.load(open(a.transcripts_json))
    manifest, seen_sha = [], {}
    for bank in banks:
        data = bank.read_bytes()
        magic = data[:4]
        wems = carve_wem(data)
        print(bank.name, 'magic', magic, len(wems), 'wem streams')
        if a.limit:
            wems = wems[:a.limit]
        for n, (off, blob) in enumerate(wems):
            sha = hashlib.sha256(blob).hexdigest()
            wem = out / f'{bank.stem}_{n:04d}.wem'
            if not wem.exists():
                wem.write_bytes(blob)
            ogg = wem.with_suffix('.ogg')
            ok, tool, err = (False, None, 'skipped --no-convert') if a.no_convert \
                else convert(wem, ogg)
            transcript = ext.get(wem.stem, ext.get(wem.name, ''))
            entry = {'bank': bank.name, 'bank_magic': magic.decode('latin1'),
                     'index': n, 'offset': off, 'bytes': len(blob),
                     'sha256': sha, 'wem': wem.name,
                     'ogg': ogg.name if ok else None, 'convert_tool': tool,
                     'convert_error': err if not ok else '',
                     'duration_s': duration_s(ogg) if ok else None,
                     'duplicate_of': seen_sha.get(sha),
                     'transcript': transcript, 'pool': 'unlabeled',
                     'meaning': ''}
            seen_sha.setdefault(sha, wem.name)
            manifest.append(entry)
    if a.transcribe:
        transcribe_all(manifest, out, a.model)
    phrase = re.sub(r'\s+', ' ', a.search.lower()).strip()
    hits = []
    for e in manifest:
        e['pool'] = label(e['transcript']) if e['transcript'] else 'unlabeled'
        e['meaning'] = meaning(e['transcript']) if e['transcript'] else ''
        norm = re.sub(r'\s+', ' ', e['transcript'].lower())
        e['search_match'] = bool(phrase and phrase in norm)
        if e['search_match'] or 'hardware' in norm:
            hits.append(e)
    json.dump(manifest, open(out / 'lines-manifest.json', 'w'), indent=1)
    json.dump({'search': a.search, 'exact_phrase_hits':
               [h for h in hits if h['search_match']],
               'hardware_word_hits': hits},
              open(out / 'hardware-candidates.json', 'w'), indent=1)
    from collections import Counter
    print('manifest', out / 'lines-manifest.json', len(manifest), 'clips')
    print('pools', dict(Counter(e['pool'] for e in manifest)))
    print('converted', sum(1 for e in manifest if e['ogg']),
          '/', len(manifest))
    print(f"search {a.search!r}: exact={sum(1 for h in hits if h['search_match'])} "
          f"hardware_word={len(hits)} -> {out / 'hardware-candidates.json'}")
    for h in hits:
        print('HIT', h['bank'], h['wem'], h['pool'], '|', h['transcript'])


if __name__ == '__main__':
    main()
