# script-to-reel

Make short vertical videos (1080x1920, 60 fps) in a line-art style: white line icons draw onto a black screen, one dot glides between them, captions follow the voiceover, and a small music bed with sound cues plays under it.

You write two files per video:

- `lines.py`: what is said. The kit turns it into a voiceover with free text-to-speech and uses the real word timings as the clock.
- `scene.js`: what is drawn. Scenes, icons and dot moves are timed to those words.

The kit does the rest: TTS, timing, rendering in headless Chrome, music, mixing and loudness to -14 LUFS.

![example](docs/example.gif)

Good for animated explainers, Instagram Reels, YouTube Shorts and TikToks made from code, with no video editor. AI agents: see [AGENTS.md](AGENTS.md).

## Requirements

- Python 3.12+
- ffmpeg (with ffprobe)
- Google Chrome, or let `setup.sh` install Playwright's Chromium
- An internet connection for the voice (edge-tts uses Microsoft's online neural voices)

Tested on Linux. macOS should work. Windows is untested.

## Quickstart

```bash
git clone https://github.com/axisagents/script-to-reel
bash script-to-reel/setup.sh                        # venv in script-to-reel/.venv
PY=script-to-reel/.venv/bin/python

python3 script-to-reel/new_reel.py my-reel          # scaffold my-reel/lines.py + scene.js
# edit my-reel/lines.py, then:
$PY script-to-reel/kit/voice.py my-reel             # TTS -> my-reel/vo/, my-reel/cues.js (sets the clock)
# edit my-reel/scene.js, then preview cheaply:
$PY script-to-reel/kit/render.py my-reel --still 1,4,8,12   # one tiled preview sheet
$PY script-to-reel/kit/render.py my-reel            # full: my-reel/out/my-reel.mp4 + _sheet.jpg
```

`example/` is a working 10 s video that shows every piece. Copy from it. To rebuild it: `$PY kit/voice.py example && $PY kit/render.py example`.

Your logo: drop a single-colour `logo.svg` (with a `viewBox`, using `currentColor`) into the reel folder. Without one, a placeholder mark is used.

## Files

| path | what |
|---|---|
| `kit/lib.js` | canvas library: primitives, icons, scenes, dot, captions, sfx, `KIT.start` |
| `kit/icons.js` | 52 more drawings (UI parts, objects, data, effects, text). See `gallery/` |
| `kit/render.py` | builds `scene.html`, renders stills or 60 fps mp4, mixes audio, loudnorm -14 LUFS |
| `kit/audio.py` | 112 bpm bed + sound cues + VO ducking (global VO normalisation) |
| `kit/voice.py` | edge-tts per line, word-boundary timing per caption chunk |
| `kit/presets.py` | delivery presets (rate, pitch, volume), default voice Ava |
| `kit/head.html`, `kit/logo.js` | page shell (Montserrat 500/600/700) and the placeholder logo |
| `new_reel.py` | scaffold |
| `setup.sh` | venv: edge-tts 7.3.1, playwright 1.64.1, numpy 2.5.4 |

## lines.py

```python
from presets import *            # HUSH TELL DRY PUNCH WARM SOFT LIFT, VOICE
VOICE = 'en-US-AvaNeural'        # optional; START = 0.3, SEG_GAP = .09 optional
LINES = [
  (['eleven at night.', 'third tab open.'], .2, HUSH),             # (chunks, gap after, default delivery)
  ([('in 1942', 'in nineteen forty two,'), 'a hardware ad'], .25, TELL),   # (caption, spoken)
  (['not one of them', ('they wanted a hole.', None, PUNCH)], .7, TELL),  # per-chunk delivery
]
```
One chunk = one caption on screen. Spell numbers in the spoken form. Target about 150 to 175 wpm (voice.py prints it).
Tonality: night/intimate HUSH, facts/lists DRY, story TELL, reveal PUNCH, relief WARM, aside SOFT, CTA LIFT.

## scene.js API (lib.js)

- **Canvas**: `W H CX CY CAP_Y ctx`. **Timing**: `CH(i,j)` chunk start, `CHEND(i,j)`, `LEND(i)` line end, `Q` cues.
- **Math**: `clamp lerp seg(t,a,d) pulse(t,a,d)`, easings `eOC eIOC eIC eBack`.
- **Lines** (`p` = draw-on 0..1): `poly(P,p) line circ(x,y,r,p) arcP(x,y,r,a0,a1,p) rr(x,y,w,h,r,p) stroke(lw)`.
- **Light**: `dot halo(x,y,R,a) ring(x,y,r,a) glowOn(g)/glowOff() alpha(a,f) at(x,y,s,f) clipAbove(y,f)`.
- **Type**: `txt(s,x,y,size,a,align,weight) tw(s,size) typed(s,x,y,size,p,align)`.
- **Icons**: `page laptop clock sun moon drill/drillTip cup(x,y,p,t) phone phoneDown pencil check cross person arrow textLines button bars doc`, `logo(x,y,w,a)` (draws `logo.svg` from the reel folder, or the placeholder).
- **Scenes**: `scene(t0, (lt,t)=>{...}, {noExit})`. One at a time; grows from centre, collapses before the next. Keep continuous beats in one scene.
- **Dot**: `hold(a,b, P(x,y,r,alpha) | t=>P(...))`. Gaps between holds become eased glides. It never jumps.
- **Sound**: `sfx(kind,t,i)`. Kinds: `pop tick(i) check(i) step accent pulse wire hit thud drop wipe fire chord`, plus `bed_stop` and `hush` (`sfx('hush',t,0,{d:1.2})` silences the bed for d s). A pop is added at every scene start (`popOnScene:false` to disable).
- **Boot**: `KIT.start({tail:1.6, exit:.24, captions:true, captionY, captionSize, drawOver:t=>{}, duration})`. DURATION = VO_END + tail.

## icons.js (second set)

Render `gallery/` to see all of them (preview: `docs/gallery.jpg`): `python kit/render.py gallery --still 3,7,11` (3 pages of 18, fully drawn).
Convention: UI parts take top-left `(x,y)`, objects take a centre `(x,y)` and size `s`. `p` = draw-on. Things that move take `t, t0`.

- **Web**: `cursor(x,y,p,s) cursorClick(x,y,t,t0) form(x,y,w,rows,p,filled) priceCard(x,y,w,h,p,price) priceTag(x,y,s,p,label) navbar(x,y,w,p) hero(x,y,w,p) cardGrid(x,y,cols,rows,cw,ch,gap,p,hi) toggle(x,y,p,on) checkbox(x,y,s,p,checked) progressBar(x,y,w,p,fill) scrollbar(x,y,h,p,pos) tabs(x,y,w,n,p,active) search(x,y,w,p,q,qp) loader(x,y,r,t) cookieBanner(x,y,w,p)`
- **Objects**: `phoneScreen(x,y,w,h,p,content) watch(x,y,r,p,t) envelope(x,y,w,p,open) bell(x,y,s,p,t,shake) cart bag(x,y,s,p) creditCard(x,y,w,p) coin(x,y,r,p,sym) coinStack(x,y,w,n,p) keyIcon(x,y,s,p) lock(x,y,s,p,open) lightbulb(x,y,s,p,on) hourglass(x,y,s,p,fill) calendar(x,y,s,p,day) megaphone(x,y,s,p,t) eye(x,y,s,p,open) brain(x,y,s,p) handPoint(x,y,s,p) magnet(x,y,s,p,pull) door(x,y,s,p,open)`
- **People**: `crowd(x,y,n,s,p,hi) speech(x,y,w,h,p,text) thought(x,y,w,h,p,text)`
- **Data**: `chartLine(x,y,w,h,vals,p)` returns the head point (park the dot there), `pie(x,y,r,parts,p,hi) counter(x,y,from,to,p,size,pre,suf) funnel(x,y,w,levels,p,labels) bigNum(s,x,y,t,t0,size) percentRing(x,y,r,pct,p,size)`
- **Effects**: `shake(t,t0,dur,amp)` returns `[dx,dy]`, `particles(x,y,t,t0,n,dist) confetti(x,y,t,t0,n,dist) scanline(x,y,w,h,p,f) strike(x1,y1,x2,y2,p) strikeText(s,x,y,size,p,align) underline(s,x,y,size,p,align)`
- **Text**: `wordPop(s,x,y,size,t,t0,per) countdown(x,y,n,t,t0,step,size,r)`
- **Helpers**: `rnd(i) stag(p,k,n,span) arcPts ptAt(P,p) fillRR fillPoly lw(width,f) quadPts`

## Gotchas

- The bed stops at the first `chord` (or `bed_stop`). A chord mid-video kills the music. The soft sine pad runs to the end.
- Work files go to `$MOTION_TMP` (default `/dev/shm/motion`, a RAM disk on Linux, else the system temp dir). Rendering writes many frames fast, so RAM is the safe choice on slow or USB disks.
- Still sheets: pass all the times in one `--still` call and look at the one sheet instead of many images.
- Captions come from `lines.py` chunk text (trailing `.,:` stripped). To change a caption, rerun voice.py.
- Fonts load from Google Fonts at render time, so rendering needs internet too.
- Voices: `edge-tts --list-voices`. Set `VOICE = '...'` in `lines.py`. Check Microsoft's terms for how you use the generated audio.

## License

MIT. Use it for anything, commercial included. See `LICENSE`.
