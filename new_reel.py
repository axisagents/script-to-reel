#!/usr/bin/env python3
"""Scaffold a new reel folder with lines.py + scene.js templates.
usage: python3 new_reel.py <dir>      e.g. python3 line-motion-kit/new_reel.py my-first-reel"""
import os, sys
if len(sys.argv) < 2: sys.exit(__doc__)
KIT = os.path.dirname(os.path.abspath(__file__))
D = os.path.abspath(sys.argv[1])
if os.path.exists(os.path.join(D, 'scene.js')): sys.exit(f'{D}/scene.js exists, not overwriting')
os.makedirs(D, exist_ok=True)
open(os.path.join(D, 'lines.py'), 'w').write('''# Voiceover script. Each chunk = one caption. Delivery presets: kit/presets.py (HUSH TELL DRY PUNCH WARM SOFT LIFT).
# chunk = 'caption' | ('caption', 'spoken') | ('caption', 'spoken' or None, DELIVERY); line = (chunks, gap_after, default)
from presets import *
LINES = [
    (['first caption.', 'second caption.'], .25, TELL),
    (['your call to action.'], .1, LIFT),
]
''')
open(os.path.join(D, 'scene.js'), 'w').write('''// Scenes, dot holds and sound cues. API: README.md in the kit. Times: CH(line, chunk), CHEND, LEND.
scene(0,(lt,t)=>{
  page(CX-240,CY-200,480,340,eOC(seg(t,.2,1)));
});
hold(0,LEND(0),P(CX,CY+260));

scene(CH(1,0)-.1,(lt,t)=>{
  logo(CX,CY,520,eOC(seg(lt,.1,.6)));
});

sfx('accent',CH(1,0));
sfx('chord',CH(1,0)+.1);   // bed stops at the first chord (or use sfx('bed_stop',t))
KIT.start({tail:1.6});
''')
print('created', D, '\nnext: python', os.path.join(KIT, 'kit', 'voice.py'), sys.argv[1])
