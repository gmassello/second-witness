#!/bin/bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
PORT="${PORT:-8765}"
URL="http://127.0.0.1:$PORT/"
ok=0
check() {
  if curl -sf "$URL" | grep -q "<title>Second Witness"; then echo "OK   page answers on $URL"; else echo "FAIL page on $URL"; ok=1; fi
  if python3 -c "import json,sys; d=json.load(open('$ROOT/site/data/stats.json')); sys.exit(0 if d['months'][-1]['id']=='202610' else 1)"; then echo "OK   page data is October 2026"; else echo "FAIL page data is not October 2026"; ok=1; fi
  if [ -f "$ROOT/site/data/pairs-202610.json" ]; then echo "OK   pairs-202610.json"; else echo "FAIL pairs-202610.json missing"; ok=1; fi
  for f in out/narration.wav out/hook.mov out/slide-end.png music.mp3; do
    if [ -f "$ROOT/video/$f" ]; then echo "OK   video/$f"; else echo "FAIL video/$f missing"; ok=1; fi
  done
  exit $ok
}
[ "${1:-}" = "--check" ] && check
python3 "$ROOT/load/export.py" --store "$ROOT/store/gmn-202610.rl"
if ! lsof -nP -iTCP:"$PORT" -sTCP:LISTEN >/dev/null; then
  nohup python3 -m http.server "$PORT" --bind 127.0.0.1 --directory "$ROOT/site" >/tmp/sw-video-server.log 2>&1 &
fi
for i in $(seq 1 30); do curl -sf "$URL" >/dev/null && break; sleep 1; done
check
