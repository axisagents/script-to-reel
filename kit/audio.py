#!/usr/bin/env python3
"""line motion kit: audio. Bed (112 bpm, D-Bm-G-A), sound cues from window.EVENTS, voiceover mixed with ducking.
  - voiceover is normalised by ONE global peak across all lines, so per-phrase volume presets in lines.py survive.
  - 'bed_stop' event ends the music (falls back to the first 'chord', else D-2).
  - 'hush' event with d=<seconds> drops bed + pad to silence for d seconds (0.25 s fades), e.g. a storyboard pause.
usage (from render.py): st = synth(events, D, vo_dir); write_wav(path, st)
"""
import json, os, wave
import numpy as np

SR = 48000

def env_exp(n, tau, att=0.004):
    t = np.arange(n) / SR
    return np.minimum(1, t / att) * np.exp(-t / tau)

def tone(freqs, dur, tau, amps=None, att=0.004):
    n = int(dur * SR); t = np.arange(n) / SR
    amps = amps or [1] * len(freqs)
    s = sum(a * np.sin(2 * np.pi * f * t) for f, a in zip(freqs, amps))
    return s * env_exp(n, tau, att)

def lowpass_noise(dur, cutoff, seed):
    n = int(dur * SR); x = np.random.default_rng(seed).standard_normal(n)
    X = np.fft.rfft(x); f = np.fft.rfftfreq(n, 1 / SR)
    X *= 1 / (1 + (f / cutoff) ** 4)
    y = np.fft.irfft(X, n); return y / (np.abs(y).max() + 1e-9)


def music(D, events):
    """112 bpm bed audible on phone speakers: kick+click, clap, hats, plucked arp, warm saw pad. D-Bm-G-A."""
    n = int(D * SR); L = np.zeros(n); R = np.zeros(n)
    beat = 60 / 112; bar = 4 * beat
    end_t = next((e['t'] for e in events if e['k'] == 'bed_stop'), None)
    if end_t is None: end_t = next((e['t'] for e in events if e['k'] == 'chord'), D - 2)
    drum_in = 0.0
    rng = np.random.default_rng(7)
    def put(sig, at, g, pan=0.0):
        i = int(at * SR); j = min(n, i + len(sig))
        if i >= n or i < 0: return
        s = sig[:j - i] * g
        L[i:j] += s * np.sqrt((1 - pan) / 2); R[i:j] += s * np.sqrt((1 + pan) / 2)
    def kick():
        m = int(.4 * SR); tt = np.arange(m) / SR
        ph = 2 * np.pi * np.cumsum(48 + 110 * np.exp(-tt / .035)) / SR
        body = np.sin(ph) * np.exp(-tt / .16)
        click = rng.standard_normal(m) * np.exp(-tt / .004) * .35
        return np.tanh(1.6 * (body + click))
    def clap():
        m = int(.25 * SR); tt = np.arange(m) / SR
        nz = lowpass_noise(.25, 3500, 11)
        X = np.fft.rfft(nz); f = np.fft.rfftfreq(m, 1 / SR); X[f < 700] = 0; nz = np.fft.irfft(X, m)
        env = sum(np.exp(-np.maximum(0, tt - d) / .012) * (tt >= d) for d in (0, .011, .022)) / 2 + np.exp(-tt / .07) * .6
        return nz / (np.abs(nz).max() + 1e-9) * env
    def hat():
        m = int(.06 * SR); tt = np.arange(m) / SR
        x = rng.standard_normal(m); X = np.fft.rfft(x); f = np.fft.rfftfreq(m, 1 / SR); X[f < 7000] = 0
        x = np.fft.irfft(X, m); return x / (np.abs(x).max() + 1e-9) * np.exp(-tt / .015)
    def pluck(fr, dur=.32):
        m = int(dur * SR); tt = np.arange(m) / SR
        s = sum((1 / k) * np.sin(2 * np.pi * fr * k * tt) * np.exp(-tt * k * 9) for k in range(1, 7))
        return s * np.minimum(1, tt / .003)
    def saw_pad(freqs, dur):
        m = int(dur * SR); tt = np.arange(m) / SR
        s = sum(sum(np.sin(2 * np.pi * f * k * tt + k) / k ** 1.6 for k in range(1, 6)) for f in freqs)
        env = np.minimum(1, tt / .4) * np.minimum(1, (dur - tt) / .3)
        return s * env / len(freqs)
    prog = [[146.83, 185.0, 220.0], [123.47, 146.83, 185.0], [98.0, 123.47, 146.83], [110.0, 138.59, 164.81]]
    K, C, H = kick(), clap(), hat()
    b = 0
    while b * bar < end_t:
        t0 = b * bar; ch = prog[b % 4]
        put(saw_pad([f * 2 for f in ch], bar + .05), t0, .16)
        put(saw_pad([ch[0]], bar + .05), t0, .07)                      # bass
        arp = [ch[0] * 4, ch[1] * 4, ch[2] * 4, ch[1] * 4]
        for s in range(16):
            ts = t0 + s * beat / 4
            if ts >= end_t: break
            if ts >= 0.4: put(pluck(arp[s % 4] * (2 if s % 8 == 7 else 1)), ts, .13 + .04 * (s % 4 == 0), -.4 if s % 2 else .4)
            if ts >= 0.6 and s % 2 == 0: put(H, ts, .08 + .04 * (s % 4 == 2), .3)
            if ts >= drum_in:
                if s in (0, 8, 10): put(K, ts, .38)
                if s in (4, 12): put(C, ts, .30)
        b += 1
    # sidechain duck on kicks
    duck = np.ones(n)
    b = 0
    while b * bar < end_t:
        for s in (0, 8, 10):
            ts = b * bar + s * beat / 4
            if drum_in <= ts < end_t:
                i = int(ts * SR); m = min(n - i, int(.2 * SR))
                if m > 0: duck[i:i + m] = np.minimum(duck[i:i + m], 1 - .45 * np.exp(-np.arange(m) / SR / .07))
        b += 1
    return L, R, duck

def synth(events, D, vo_dir=None):
    n = int(D * SR); t = np.arange(n) / SR
    L = np.zeros(n); R = np.zeros(n)
    def add(sig, at, gain, pan=0.0):
        i = int(at * SR); j = min(n, i + len(sig))
        if i >= n: return
        s = sig[:j - i] * gain
        L[i:j] += s * np.sqrt((1 - pan) / 2)
        R[i:j] += s * np.sqrt((1 + pan) / 2)
    # pad: D major-ish sine stack, detuned pairs, slow swell
    pad = np.zeros(n)
    for k, (f, a) in enumerate([(73.42, .9), (110.0, .6), (146.83, .5), (185.0, .28), (220.0, .3), (293.66, .12)]):
        sw = 0.6 + 0.4 * np.sin(2 * np.pi * t / (5.5 + k) + k * 1.3)
        pad += a * sw * (np.sin(2 * np.pi * f * t) + np.sin(2 * np.pi * (f + .18) * t + k)) / 2
    fade = np.minimum(1, t / 1.5) * np.minimum(1, (D - t) / 1.0)
    pad *= fade * 0.025          # mixed in after the hush envelope below
    for e in events:
        k, at = e['k'], e['t']
        if k == 'fire':   # two neurons together: fifth
            add(tone([440, 659.25, 880], .9, .22, [1, .7, .15]), at, .22, -.15)
            add(tone([329.63], .9, .3), at, .08, .15)
        elif k == 'wire':
            n2 = int(2.6 * SR); tt = np.arange(n2) / SR
            sig = (np.sin(2*np.pi*293.66*tt) + .6*np.sin(2*np.pi*440*tt) + .3*np.sin(2*np.pi*587.33*tt)) * np.minimum(1, tt/1.2) * np.exp(-np.maximum(0, tt-1.2)/0.6)
            add(sig, at, .08)
        elif k == 'pop':
            n2 = int(.35 * SR); tt = np.arange(n2) / SR
            ph = 2*np.pi*np.cumsum(520 + 380*np.minimum(1, tt/.06)) / SR
            add(np.sin(ph) * env_exp(n2, .09, .003), at, .16, (hash(round(at, 2)) % 5 - 2) / 6)
        elif k == 'accent':   # naming beat lands: soft bell-ish A major
            add(tone([440, 659.25, 880, 1318.5], 1.6, .55, [1, .55, .35, .08], .015), at, .16)
            add(tone([220], 1.6, .7), at, .06)
        elif k == 'pulse':
            add(tone([587.33, 880, 1174.66], 1.0, .3, [1, .5, .12]), at, .17)
        elif k == 'tick':
            i = e.get('i', 0)
            f = 2200 + 40 * i
            add(tone([f, f * 1.5], .06, .012, [1, .3], .001), at, .10, .35 if i % 2 else -.35)
        elif k == 'wipe':
            nz = lowpass_noise(.7, 1400, int(at * 100)); tt = np.arange(len(nz)) / SR
            add(nz * np.sin(np.pi * np.minimum(1, tt / .7)) ** 2, at - .05, .035)
        elif k == 'check':
            f = [659.25, 783.99, 987.77][e.get('i', 0) % 3]
            add(tone([f, f * 2], .4, .12, [1, .25], .002), at, .2)
        elif k == 'thud':
            n2 = int(.5 * SR); tt = np.arange(n2) / SR
            ph = 2 * np.pi * np.cumsum(70 + 90 * np.exp(-tt / .03)) / SR
            add(np.sin(ph) * np.exp(-tt / .12), at, .45)
        elif k == 'drop':
            n2 = int(.8 * SR); tt = np.arange(n2) / SR
            ph = 2 * np.pi * np.cumsum(900 * np.exp(-tt / .35) + 120) / SR
            add(np.sin(ph) * np.exp(-tt / .3), at, .1)
        elif k == 'step':
            add(tone([392, 523.25], .3, .08), at, .2)
        elif k == 'hit':
            add(tone([220, 329.63, 440, 659.25], 1.2, .4, [1, .7, .6, .2], .005), at, .22)
            add(lowpass_noise(.3, 5000, 3) * env_exp(int(.3 * SR), .05), at, .08)
        elif k == 'chord':
            dur = D - at; n2 = int(dur * SR); tt = np.arange(n2) / SR
            ch = sum(a*np.sin(2*np.pi*f*tt) for f, a in [(146.83, .7), (293.66, .8), (369.99, .55), (440, .55), (659.25, .3), (880, .12)])
            envc = np.minimum(1, tt/.25) * (0.55 + 0.45*np.exp(-tt/0.8)) * np.minimum(1, (dur - tt)/0.9)
            add(ch * envc, at, .09)
    mL, mR, duck = music(D, events)
    # hush: bed and pad fall silent for e['d'] seconds; cues and voice stay
    hg = np.ones(n)
    for e in events:
        if e['k'] == 'hush':
            a, b, f = e['t'], e['t'] + e.get('d', 1.0), .25
            hg = np.minimum(hg, 1 - np.clip((t - a + f) / f, 0, 1) * np.clip((b + f - t) / f, 0, 1))
    mL, mR = mL * hg, mR * hg
    # voiceover (voice.py -> vo/cues.json): centred, music + fx duck ~9 dB under speech
    cj = os.path.join(vo_dir, 'cues.json') if vo_dir else None
    L += pad * hg; R += pad * hg
    L = L * 1.6 + mL * duck; R = R * 1.6 + mR * duck
    if cj and os.path.exists(cj):
        vo = np.zeros(n); gate = np.zeros(n)
        for c in json.load(open(cj))['cues']:
            with wave.open(os.path.join(vo_dir, c['file'])) as w:
                x = np.frombuffer(w.readframes(w.getnframes()), '<i2').astype(float) / 32768
                if w.getnchannels() == 2: x = x.reshape(-1, 2).mean(1)
            i = int(c['t'] * SR); j = min(n, i + len(x)); vo[i:j] += x[:j - i]
            gate[max(0, i - int(.08 * SR)):min(n, j + int(.15 * SR))] = 1
        vo /= np.abs(vo).max() + 1e-9          # one global peak: relative loudness between phrases is kept
        k = int(.12 * SR); g = np.convolve(gate, np.ones(k) / k, 'same')     # smooth duck ramps
        bedgain = 1 - 0.65 * g
        L = L * bedgain; R = R * bedgain
        ref = max(np.abs(L).max(), np.abs(R).max(), .05)
        L += vo * ref * 1.15; R += vo * ref * 1.15
    st = np.stack([L, R], 1)
    st = np.tanh(st / np.abs(st).max() * 1.4) / np.tanh(1.4)       # gentle glue saturation
    peak = np.abs(st).max(); st *= 10 ** (-1.5 / 20) / peak
    return st

def write_wav(path, st):
    a = (np.clip(st, -1, 1) * 32767).astype('<i2')
    with wave.open(path, 'wb') as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(a.tobytes())

