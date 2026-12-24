#!/usr/bin/env python3
"""Gate for lines_bank_decode.py on a synthetic AKPK-like bank (no Oracle
material needed): carve validity, safe labeling, hardware search, and the
--transcribe hard error when faster-whisper is absent.
Run: python3 tools/audio/test_lines_bank_decode.py  (Muse Fringe 2026-12-23)
"""
import importlib.util, json, pathlib, struct, subprocess, sys, tempfile, wave

root = pathlib.Path(__file__).resolve().parent
spec = importlib.util.spec_from_file_location('d', root / 'lines_bank_decode.py')
d = importlib.util.module_from_spec(spec); spec.loader.exec_module(d)
fails = []
def check(name, cond):
    print(('PASS' if cond else 'FAIL'), name)
    if not cond: fails.append(name)

# labeling: title-only hardware, specific never generic, unknown quarantined
check('hardware->title', d.label('a chance to compete for some real hardware') == 'title')
check('hardware meaning', d.meaning('compete for some real hardware') == 'title:real_hardware')
check('team-specific not generic', d.label('A defeat for Fraxiom') == 'quarantine_unlabeled')
check('cage->specific', d.label('the steel cage match is underway') == 'specific')
check('match start->generic', d.label("And we're ready to go, folks") == 'generic')
check('empty->quarantine', d.label('') == 'quarantine_unlabeled')

def wav_bytes(seconds=0.2, rate=8000):
    import io
    buf = io.BytesIO()
    with wave.open(buf, 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(rate)
        w.writeframes(b'\x00\x00' * int(seconds * rate))
    return buf.getvalue()

with tempfile.TemporaryDirectory() as td:
    td = pathlib.Path(td)
    clip1, clip2 = wav_bytes(0.2), wav_bytes(0.3)
    # AKPK magic + junk containing a fake RIFF (no WAVE tag) + two real clips
    fake = b'RIFF' + struct.pack('<I', 100) + b'XXXX' + b'\x00' * 50
    bank = td / 'lines_test.pck'
    bank.write_bytes(b'AKPK' + b'\x00' * 60 + fake + clip1 + b'\x00' * 7 + clip2)
    carved = d.carve_wem(bank.read_bytes())
    check('carve 2 valid WAVE, fake RIFF rejected', len(carved) == 2)
    check('carve bytes exact', carved[0][1] == clip1 and carved[1][1] == clip2)

    transcripts = {'lines_test_0000': 'a chance to compete for some real hardware',
                   'lines_test_0001': 'A defeat for Fraxiom'}
    tj = td / 'tr.json'; tj.write_text(json.dumps(transcripts))
    out = td / 'out'
    r = subprocess.run([sys.executable, str(root / 'lines_bank_decode.py'),
                        str(bank), str(out), '--transcripts-json', str(tj)],
                       capture_output=True, text=True)
    print(r.stdout.strip())
    check('cli exit 0', r.returncode == 0)
    man = json.loads((out / 'lines-manifest.json').read_text())
    check('manifest 2 clips sha+offset', len(man) == 2 and all(
        len(e['sha256']) == 64 and e['offset'] > 0 for e in man))
    check('hardware clip pool title', man[0]['pool'] == 'title' and man[0]['search_match'])
    check('unknown clip quarantined', man[1]['pool'] == 'quarantine_unlabeled')
    cand = json.loads((out / 'hardware-candidates.json').read_text())
    check('hardware exact hit bank/wem named',
          len(cand['exact_phrase_hits']) == 1 and
          cand['exact_phrase_hits'][0]['bank'] == 'lines_test.pck' and
          cand['exact_phrase_hits'][0]['wem'] == 'lines_test_0000.wem')

    # --transcribe without faster-whisper must fail loud, never fake
    try:
        import faster_whisper  # noqa
        print('SKIP transcribe-absent check: faster_whisper installed')
    except ImportError:
        r2 = subprocess.run([sys.executable, str(root / 'lines_bank_decode.py'),
                             str(bank), str(td / 'out2'), '--transcribe'],
                            capture_output=True, text=True)
        check('transcribe absent -> nonzero + install cmd',
              r2.returncode != 0 and 'pip install faster-whisper' in
              (r2.stdout + r2.stderr))

print('FAIL', fails) if fails else print('LINES DECODE GATE PASS')
sys.exit(1 if fails else 0)
