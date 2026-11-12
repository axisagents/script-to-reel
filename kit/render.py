#!/usr/bin/env python3
"""line motion kit: renderer. scene.html render(t) -> headless Chrome (playwright) -> ffmpeg, 60 fps; audio from audio.py.
usage: python kit/render.py <reel_dir>                 # full render -> <reel_dir>/out/<name>.mp4 + _sheet.jpg
       python kit/render.py <reel_dir> --still 1.5,4.3  # one tiled preview sheet -> $MOTION_TMP/<name>/stills.jpg
       options: --no-vo (bed + cues only), --name <file stem>, --keep (keep still PNGs)
Builds <reel_dir>/scene.html = head.html + logo.js + lib.js + icons.js + <reel_dir>/scene.js. The reel needs cues.js (voice.py) first.
<reel_dir>/logo.svg, if present, replaces the placeholder logo in kit/logo.js.
Work files live in $MOTION_TMP/<name>/ (default /dev/shm/motion when /dev/shm exists, else the system temp dir).
Browser: system Google Chrome if installed, else playwright's bundled Chromium (`playwright install chromium`)."""
import base64, glob, json, os, subprocess, sys, tempfile
from playwright.sync_api import sync_playwright

KIT = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, KIT)
import audio

ARGS = sys.argv[1:]
if not ARGS or ARGS[0].startswith('-'): sys.exit(__doc__)
REEL = os.path.abspath(ARGS[0])
opt = lambda k: ARGS[ARGS.index(k) + 1] if k in ARGS else None
NAME = opt('--name') or os.path.basename(REEL)
TMP = os.path.join(os.environ.get('MOTION_TMP') or ('/dev/shm/motion' if os.path.isdir('/dev/shm') else os.path.join(tempfile.gettempdir(), 'motion')), NAME); OUT = os.path.join(REEL, 'out')
FPS = 60
os.makedirs(TMP, exist_ok=True); os.makedirs(OUT, exist_ok=True)

FONT_JS = """async () => {
  await document.fonts.load('600 46px Montserrat'); await document.fonts.ready; const img = await window.READY;
  return {mont: document.fonts.check('600 46px Montserrat'), img, D: window.DURATION, n: (window.EVENTS||[]).length};
}"""

def build_scene():
    rd = lambda *p: open(os.path.join(*p)).read()
    if not os.path.exists(os.path.join(REEL, 'cues.js')): sys.exit('no cues.js: run kit/voice.py <reel_dir> first')
    html = rd(KIT, 'head.html').replace('@@TITLE@@', NAME)
    custom = os.path.join(REEL, 'logo.svg')
    logo_js = 'const LOGO_SVG=' + json.dumps(rd(custom)) + ';' if os.path.exists(custom) else rd(KIT, 'logo.js')
    html += logo_js + '\n' + rd(KIT, 'lib.js') + '\n' + rd(KIT, 'icons.js') + '\n' + rd(REEL, 'scene.js') + '\n</script></body></html>\n'
    open(os.path.join(REEL, 'scene.html'), 'w').write(html)

def open_page(p):
    build_scene()
    try: b = p.chromium.launch(channel='chrome', headless=True)
    except Exception: b = p.chromium.launch(headless=True)   # bundled Chromium
    for attempt in range(4):
        pg = b.new_page(viewport={'width': 1080, 'height': 1920}, device_scale_factor=1)
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.goto('file://' + os.path.join(REEL, 'scene.html'), wait_until='networkidle')
        if errs: b.close(); sys.exit('page error: ' + errs[0])
        st = pg.evaluate(FONT_JS); print('page:', st, flush=True)
        if not st['D']: b.close(); sys.exit('scene.js never called KIT.start()')
        if st['mont'] and st['img']: return b, pg
        pg.close()
    b.close(); sys.exit('ABORT: font or logo failed to load')

def grab(pg, t, fmt='png'):
    q = "'image/png'" if fmt == 'png' else "'image/jpeg', .96"
    d = pg.evaluate(f"() => {{ window.render({t:.5f}); return document.getElementById('c').toDataURL({q}); }}")
    return base64.b64decode(d.split(',', 1)[1])

def ff(args):
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error'] + args, check=True)

def stills(pg, ts):
    for f in glob.glob(f'{TMP}/still_*.png'): os.remove(f)
    for k, t in enumerate(ts): open(f'{TMP}/still_{k:03d}.png', 'wb').write(grab(pg, t))
    cols = min(6, len(ts)); rows = -(-len(ts) // cols)
    sheet = f'{TMP}/stills.jpg'
    ff(['-framerate', '1', '-i', f'{TMP}/still_%03d.png', '-vf',
        f"scale=270:480,drawtext=text='%{{eif\\:n\\:d}}':x=8:y=8:fontsize=22:fontcolor=0x888888,tile={cols}x{rows}:padding=4:color=0x333333",
        '-frames:v', '1', '-q:v', '3', sheet])
    if '--keep' not in ARGS:
        for f in glob.glob(f'{TMP}/still_*.png'): os.remove(f)
    print('sheet:', sheet, ' (tiles left to right =', ', '.join(f'{t:g}' for t in ts) + ')')

def main():
    with sync_playwright() as p:
        b, pg = open_page(p)
        D = pg.evaluate('window.DURATION'); events = pg.evaluate('window.EVENTS')
        if opt('--still'):
            stills(pg, [float(x) for x in opt('--still').split(',')]); b.close(); return
        nf = int(round(D * FPS)); vid = f'{TMP}/video.mp4'
        proc = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', str(FPS), '-i', '-',
                                 '-frames:v', str(nf), '-c:v', 'libx264', '-crf', '17', '-preset', 'medium', '-pix_fmt', 'yuv420p',
                                 '-movflags', '+faststart', vid], stdin=subprocess.PIPE)
        for f in range(nf):
            proc.stdin.write(grab(pg, f / FPS, 'jpg'))
            if f % 600 == 0: print(f'frame {f}/{nf}', flush=True)
        proc.stdin.close(); proc.wait(); b.close()
        if proc.returncode: sys.exit('ffmpeg video failed')
    vo_dir = None if '--no-vo' in ARGS else os.path.join(REEL, 'vo')
    wav = f'{TMP}/audio.wav'; audio.write_wav(wav, audio.synth(events, D, vo_dir))
    final = os.path.join(OUT, NAME + '.mp4')
    ff(['-i', vid, '-i', wav, '-c:v', 'copy', '-af', 'highpass=f=45,loudnorm=I=-14:TP=-1:LRA=11', '-ar', '48000', '-c:a', 'aac', '-b:a', '192k',
        '-t', str(D), '-movflags', '+faststart', final])
    ff(['-i', final, '-vf', 'fps=1/2,scale=216:384,tile=6x4:padding=4:color=0x222222', '-frames:v', '1', '-q:v', '4', os.path.join(OUT, '_sheet.jpg')])
    print(f'done: {final}  ({D:.2f} s)\nsheet: {os.path.join(OUT, "_sheet.jpg")}')

if __name__ == '__main__':
    main()
