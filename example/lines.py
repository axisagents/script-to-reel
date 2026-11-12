# Voiceover script. Each chunk = one caption on screen. Delivery presets live in kit/presets.py.
from presets import *
VOICE = 'en-US-AvaNeural'
LINES = [
    (['your page loads.', 'he reads one line.'], .25, TELL),
    (['three seconds.', ('then he leaves.', None, PUNCH)], .35, HUSH),
    ([('make the first line count.', None, LIFT), 'start with the hook.'], .1, TELL),
]
