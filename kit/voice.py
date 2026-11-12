#!/usr/bin/env python3
"""line motion kit: voiceover. The voice sets the clock.
usage: python kit/voice.py <reel_dir>
Reads <reel_dir>/lines.py:  VOICE (optional, default presets.VOICE), START (0.3), SEG_GAP (.09),
  LINES = [(chunks, gap_after, default_delivery), ...]
  chunk = 'caption' | ('caption', 'spoken') | ('caption', 'spoken' or None, DELIVERY)
Each chunk is one on-screen caption; consecutive chunks with the same delivery share one TTS call.
Writes <reel_dir>/vo/NN.wav, vo/cues.json and <reel_dir>/cues.js (window.CUES, window.VO_END).
Word boundaries give every chunk its real start time: CH(i,j) in scene.js."""
import asyncio, json, os, re, subprocess, sys
import edge_tts

KIT = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, KIT)
import presets
HERE = os.path.abspath(sys.argv[1]) if len(sys.argv) > 1 else sys.exit('usage: voice.py <reel_dir>')
cfg = {}; sys.path.insert(0, HERE)
exec(compile(open(os.path.join(HERE, 'lines.py')).read(), 'lines.py', 'exec'), cfg)
VO = os.path.join(HERE, 'vo')
VOICE = cfg.get('VOICE', presets.VOICE); START = cfg.get('START', 0.3); SEG_GAP = cfg.get('SEG_GAP', .09)
LINES = cfg['LINES']

CAP = lambda c: (c if isinstance(c, str) else c[0]).rstrip('.,:')
SAY = lambda c: c if isinstance(c, str) else (c[1] or c[0])
norm = lambda w: re.sub(r'[^a-z0-9]', '', w.lower())

def dur(p):
    return float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', p]))

async def tts(text, raw, dl):
    words = []
    rate, pitch, vol = dl
    with open(raw, 'wb') as f:
        async for ch in edge_tts.Communicate(text, VOICE, rate=rate, pitch=pitch, volume=vol, boundary='WordBoundary').stream():
            if ch['type'] == 'audio': f.write(ch['data'])
            elif ch['type'] == 'WordBoundary': words.append((ch['offset'] / 1e7, ch['text']))
    if not words: raise edge_tts.exceptions.NoAudioReceived('no word boundaries')
    return words

async def seg(text, dl, p):
    raw = p + '.mp3'
    for attempt in range(5):   # the edge-tts service drops requests now and then
        try:
            words = await tts(text, raw, dl); break
        except edge_tts.exceptions.NoAudioReceived:
            if attempt == 4: raise
            await asyncio.sleep(2 + attempt * 2)
    cut = max(0.0, words[0][0] - .03)   # trim lead-in silence ourselves so word offsets stay exact
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', f'{cut:.3f}', '-i', raw, '-af',
        'areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse', '-ar', '48000', '-ac', '1', p], check=True)
    os.remove(raw)
    return [(o - cut, w) for o, w in words]

async def make(i, chunks, default):
    p = os.path.join(VO, f'{i:02d}.wav')
    DL = lambda c: c[2] if isinstance(c, tuple) and len(c) > 2 else default
    groups = []   # consecutive chunks with the same delivery share one synthesis call
    for c in chunks:
        if groups and groups[-1][0] == DL(c): groups[-1][1].append(c)
        else: groups.append((DL(c), [c]))
    starts = []; parts = []; off = 0.0
    for g, (dl, cs) in enumerate(groups):
        sp = os.path.join(VO, f'{i:02d}_{g}.wav')
        words = await seg(' '.join(SAY(c) for c in cs), dl, sp)
        spoken = [norm(w) for _, w in words]; k = 0
        for c in cs:   # chunk start = first word of the chunk; match the spoken words in order
            first = norm(SAY(c).split()[0]); j = k
            while j < len(spoken) and spoken[j] != first: j += 1
            if j == len(spoken): j = k   # boundary text differs (numbers etc.): fall back to the running index
            starts.append(off + words[min(j, len(words) - 1)][0]); k = j + len(SAY(c).split())
        parts.append(sp); off += dur(sp) + SEG_GAP
    if len(parts) == 1: os.replace(parts[0], p)
    else:
        ins = []; fl = ''
        for n, sp in enumerate(parts): ins += ['-i', sp]; fl += f'[{n}]apad=pad_dur={SEG_GAP}[a{n}];'
        fl += ''.join(f'[a{n}]' for n in range(len(parts))) + f'concat=n={len(parts)}:v=0:a=1,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse'
        subprocess.run(['ffmpeg', '-v', 'error', '-y', *ins, '-filter_complex', fl, '-ar', '48000', '-ac', '1', p], check=True)
        for sp in parts: os.remove(sp)
    return p, starts

async def main():
    os.makedirs(VO, exist_ok=True); out = []; t = START
    for f in os.listdir(VO):
        if f.endswith('.wav'): os.remove(os.path.join(VO, f))   # stale lines from a longer earlier version
    for i, (chunks, gap, dl) in enumerate(LINES):
        p, starts = await make(i, chunks, dl); d = dur(p)
        out.append({'t': round(t, 3), 'dur': round(d, 3), 'file': os.path.basename(p), 'text': ' '.join(SAY(c) for c in chunks),
                    'chunks': [{'t': round(t + s, 3), 'text': CAP(c)} for s, c in zip(starts, chunks)]})
        print(f'{i:2d} {t:6.2f}-{t + d:6.2f}  ' + ' | '.join(f"{x['t']:.2f} {x['text']}" for x in out[-1]['chunks']))
        t += d + gap
    json.dump({'voice': VOICE, 'end': round(t, 3), 'cues': out}, open(os.path.join(VO, 'cues.json'), 'w'), indent=1)
    open(os.path.join(HERE, 'cues.js'), 'w').write('window.CUES=' + json.dumps(out) + ';window.VO_END=' + str(round(t, 3)) + ';\n')
    words = sum(len(x['text'].split()) for x in out); span = t - START - LINES[-1][1]
    print('end', round(t, 2), 'words', words, 'wpm %.1f' % (words / span * 60))

asyncio.run(main())
