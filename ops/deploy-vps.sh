#!/bin/sh
# Deploy praeco to the VPS. Aborts (does NOT deploy) if MemAvailable < 1,500 MB. Uses pm2 delete + start + save, never restart.
set -eu
cd "$(dirname "$0")/.."
npm test >/dev/null 2>&1 || { echo "tests failing, not deploying"; exit 1; }
MEM=$(ssh -o BatchMode=yes solwatch "awk '/MemAvailable/{print \$2}' /proc/meminfo")
[ "$MEM" -ge 1500000 ] || { echo "MemAvailable ${MEM} kB under 1500000, not deploying"; exit 2; }
rsync -a --exclude node_modules --exclude .git --exclude state --exclude .env ./ solwatch:/opt/praeco/
ssh -o BatchMode=yes solwatch 'cd /opt/praeco && npm ci --omit=dev >/dev/null 2>&1; pm2 delete praeco >/dev/null 2>&1 || true; pm2 start src/server.mjs --name praeco --node-args="--max-old-space-size=192" --cwd /opt/praeco >/dev/null && pm2 save >/dev/null && sleep 4 && pm2 list | grep " praeco "'
