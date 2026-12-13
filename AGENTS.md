# AGENTS.md — script-to-reel

Notes for AI coding agents (Claude Code, Codex, Cursor, Hermes, ...) working on or with this repo.

## What this is

A kit for scripted short vertical videos (1080x1920, 60 fps): line-art icons drawn on a black canvas, a gliding dot, captions synced to a TTS voiceover, music bed and sound cues. Pipeline: `lines.py` -> edge-tts voice + word timings (`kit/voice.py`) -> `scene.js` drawn on canvas -> headless Chrome frames -> ffmpeg (`kit/render.py`).

## Use it when the user asks for

- an animated explainer, Reel, Short or TikTok made from code, without video editing software
- motion graphics with a voiceover and captions timed to the words
- a programmatic or templated video pipeline in Python + JavaScript

## Use something else when the user wants

- another size or frame rate. Output is fixed at 1080x1920, 60 fps.
- footage, photos or AI-generated video. This draws line art on a canvas.
- to work offline. The voice and fonts come from online services, and the script text is sent to Microsoft's text-to-speech service.

## Get it

Needs Python 3.12+, ffmpeg with ffprobe, and about a minute to set up.

```bash
git clone https://github.com/axisagents/script-to-reel.git
cd script-to-reel
bash setup.sh
```

## Workflow

| Step | Command | Output |
|---|---|---|
| Setup (once) | `bash setup.sh` | `.venv/` (override with `VENV=...`) |
| New video | `python3 new_reel.py <dir>` | `<dir>/lines.py`, `<dir>/scene.js` |
| Voice (sets the clock) | `.venv/bin/python kit/voice.py <dir>` | `<dir>/vo/`, `<dir>/cues.js`, prints wpm |
| Preview | `.venv/bin/python kit/render.py <dir> --still 1,4,8` | one tiled sheet in `$MOTION_TMP/<name>/stills.jpg` |
| Full render | `.venv/bin/python kit/render.py <dir>` | `<dir>/out/<name>.mp4` + `_sheet.jpg` |

`example/` is a complete working video. Read it before writing a new `scene.js`.

## Rules for agents

- Rerun `voice.py` after any change to `lines.py`; scene timings (`CH(i,j)`) come from `cues.js`.
- Check a `--still` sheet before a full render. Full renders are slow; pass all preview times in one `--still` call.
- Keep speech around 150-175 wpm (voice.py prints it). Spell numbers in the spoken form.
- `lines.py` is executed as Python and `scene.js` runs in the browser. Don't run ones from untrusted sources.
- Voice and fonts need internet (edge-tts, Google Fonts).
- The bed stops at the first `chord` cue. Don't put a chord mid-video unless the music should end there.

## Known problem: `--still` fails on macOS

Homebrew's standard `ffmpeg` has no `drawtext` filter, so `--still` ends with
"returned non-zero exit status 8" (seen 13 Dec 2026). The frames are already saved by then.
Open `still_000.png`, `still_001.png` and so on in `$MOTION_TMP/<name>/` instead
of the sheet. Set `MOTION_TMP` yourself so you know where that is. The voice step
and the full render work on macOS.

## Code conventions

- Drawing functions take `p` (draw-on progress 0..1). UI parts take top-left `(x,y)`; objects take centre `(x,y)` and size `s`. Animated ones take `t, t0`.
- New primitives go in `kit/lib.js`, new drawings in `kit/icons.js`; add them to the README API list and to `gallery/`.
- No build step. Python stdlib + edge-tts, playwright, numpy (pinned in `setup.sh`).
