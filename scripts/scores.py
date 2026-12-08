#!/usr/bin/env python3
"""
Turn the scores in music/*.ly into what the site plays. LilyPond reads each score and writes MIDI; this reads
the MIDI back, finds the melody (the top line of the highest part) and keeps every other part as the record's
real harmony. Writes src/ui/scores.json (harmony, for songs that have parts) and music/melodies.json (each
score's melody, which the tests hold the site's own transcription to).

Needs LilyPond (brew install lilypond). Run after adding or changing a score: python3 scripts/scores.py
"""
import json, os, re, subprocess, sys, tempfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MUSIC = os.path.join(ROOT, 'music')


def wrap(src, unfold=True):
    """a Wikipedia <score> is either bare music (Wikipedia wraps it) or a whole file ('%raw'); add MIDI output"""
    if not re.search(r'^%raw$', src, re.M):
        return ('\\score { \\unfoldRepeats { ' + src + ' } \\midi { } }') if unfold else ('\\score { ' + src + ' \\midi { } }')
    res, pos = '', 0
    for m in re.finditer(r'\\score\s*\{', src):
        if m.start() < pos:
            continue
        depth, j = 0, m.end() - 1
        while True:
            c = src[j]
            if c == '{': depth += 1
            elif c == '}':
                depth -= 1
                if depth == 0: break
            j += 1
        body = src[m.start():j]
        if '\\midi' not in body: body += ' \\midi { } '
        if unfold: body = re.sub(r'^\\score\s*\{', r'\\score { \\unfoldRepeats ', body, count=1)
        res += src[pos:m.start()] + body
        pos = j
    return res + src[pos:]


def vlq(d, i):
    v = 0
    while True:
        b = d[i]; i += 1; v = (v << 7) | (b & 0x7f)
        if b < 0x80: return v, i


def read_midi(path):
    """notes per track as [start, length, pitch], times in whole notes"""
    d = open(path, 'rb').read()
    ntr, div = int.from_bytes(d[10:12], 'big'), int.from_bytes(d[12:14], 'big')
    i, tracks = 14, []
    for _ in range(ntr):
        ln = int.from_bytes(d[i + 4:i + 8], 'big'); j, end = i + 8, i + 8 + ln; i = end
        t, run, on, notes, name = 0, None, {}, [], ''
        while j < end:
            dt, j = vlq(d, j); t += dt
            st = d[j]
            if st == 0xff:
                ty = d[j + 1]; ln2, k = vlq(d, j + 2); data = d[k:k + ln2]; j = k + ln2
                if ty in (3, 4) and not name: name = data.decode('latin1')
                continue
            if st in (0xf0, 0xf7): ln2, k = vlq(d, j + 1); j = k + ln2; continue
            if st & 0x80: run = st; j += 1
            ev = run & 0xf0
            if ev in (0x80, 0x90):
                n, v = d[j], d[j + 1]; j += 2
                if ev == 0x90 and v > 0: on[n] = t
                elif n in on: s = on.pop(n); notes.append([round(s / div / 4, 4), round((t - s) / div / 4, 4), n])
            elif ev in (0xc0, 0xd0): j += 1
            else: j += 2
        if notes: tracks.append({'name': name, 'notes': sorted(notes)})
    return tracks


def top_line(notes):
    """at each onset, the highest note sounding, if it starts there: a held soprano hides the alto moving under it"""
    out = []
    for t in sorted({n[0] for n in notes}):
        sounding = [n for n in notes if n[0] <= t + 1e-4 and n[0] + n[1] > t + 1e-4]
        top = max(sounding, key=lambda n: n[2])
        if abs(top[0] - t) < 1e-4: out.append(top)
    return out


def convert(path, work):
    src = open(path).read()
    base = os.path.join(work, os.path.basename(path)[:-3])
    for unfold in (True, False):
        open(base + '.ly', 'w').write('\\version "2.24.0"\n' + wrap(src, unfold))
        subprocess.run(['convert-ly', '-e', '-q', base + '.ly'], capture_output=True)
        subprocess.run(['lilypond', '-dno-print-pages', '-dmidi-extension=mid', '-l', 'ERROR', '-o', base, base + '.ly'], capture_output=True)
        mids = sorted(f for f in os.listdir(work) if f.startswith(os.path.basename(base)) and f.endswith('.mid'))
        if mids: return read_midi(os.path.join(work, mids[0]))
    sys.exit(f'LilyPond could not read {path}')


def main():
    parts, melodies = {}, {}
    with tempfile.TemporaryDirectory() as work:
        for f in sorted(os.listdir(MUSIC)):
            if not f.endswith('.ly'): continue
            sid = f[:-3]
            tracks = convert(os.path.join(MUSIC, f), work)
            chords = [t for t in tracks if 'guitar' in t['name']]  # chord-name tracks: harmony only if nothing better
            voices = [t for t in tracks if t not in chords]
            mel_track = max(voices, key=lambda t: sum(n[2] for n in top_line(t['notes'])) / len(top_line(t['notes'])))
            melody = top_line(mel_track['notes'])
            ids = {id(n) for n in melody}
            harmony = [n for t in voices for n in t['notes'] if id(n) not in ids]
            if not harmony: harmony = [n for t in chords for n in t['notes']]
            melodies[sid] = melody
            if harmony: parts[sid] = {'from': melody[0], 'notes': sorted(harmony)}
            print(f'{sid:22} melody {len(melody):4}  harmony {len(harmony):4}')
    json.dump(parts, open(os.path.join(ROOT, 'src', 'ui', 'scores.json'), 'w'), separators=(',', ':'))
    json.dump(melodies, open(os.path.join(MUSIC, 'melodies.json'), 'w'), separators=(',', ':'))


if __name__ == '__main__':
    main()
