#!/usr/bin/env bash
# Create the render venv. Default: .venv next to this script. Override: VENV=/path bash setup.sh
# Tip: VENV=/dev/shm/lmk puts it in RAM (fast, gone after reboot).
set -e
V=${VENV:-"$(cd "$(dirname "$0")" && pwd)/.venv"}
[ -x "$V/bin/python" ] && "$V/bin/python" -c "import edge_tts, playwright, numpy" 2>/dev/null && { echo "venv ok: $V"; exit 0; }
python3 -m venv "$V"
"$V/bin/pip" install -q edge-tts==7.3.1 playwright==1.64.1 numpy==2.5.4
command -v google-chrome >/dev/null || "$V/bin/python" -m playwright install chromium
command -v ffmpeg >/dev/null || echo "WARNING: ffmpeg not found. Install it (apt install ffmpeg / brew install ffmpeg)."
echo "venv ready: $V"
