"""line motion kit: voice delivery presets. (rate, pitch, volume) for edge-tts prosody, calibrated on en-US-AvaNeural
(about 152 wpm overall). Other voices: keep the shape, shift all rates together.
Tonality map: night/intimate = HUSH, lists/facts = DRY, story = TELL, reveal = PUNCH, relief = WARM, aside = SOFT, CTA/hope = LIFT.
lines.py does `from presets import *`."""
VOICE = 'en-US-AvaNeural'   # also good: en-US-AndrewNeural. List all: edge-tts --list-voices
HUSH  = ('-12%', '-6Hz', '-8%')
TELL  = ('-6%', '-2Hz', '+0%')
DRY   = ('+1%', '+2Hz', '+0%')
PUNCH = ('-16%', '-9Hz', '+0%')
WARM  = ('-11%', '+4Hz', '-4%')
SOFT  = ('-14%', '-2Hz', '-12%')
LIFT  = ('-1%', '+5Hz', '+6%')
