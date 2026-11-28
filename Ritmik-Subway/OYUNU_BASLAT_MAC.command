#!/bin/bash
DIR="$(cd "$(dirname "$0")" && pwd)"
cd "$DIR"
PORT=8777
if command -v python3 >/dev/null 2>&1; then
  (sleep 0.7 && open "http://localhost:$PORT") &
  python3 -m http.server $PORT
else
  open "$DIR/index.html"
fi
