#!/usr/bin/env bash
# Free port 3001 then start the smart-neckband API (so Expo web login works).
# Run from project root: npm run start-api

set -e
cd "$(dirname "$0")/.."
echo "[start-api] Freeing port 3001..."
fuser -k 3001/tcp 2>/dev/null || true
PIDS=$(lsof -ti:3001 2>/dev/null); [ -z "$PIDS" ] || kill -9 $PIDS 2>/dev/null || true
sleep 2
echo "[start-api] Starting API (you should see 'Sentinel: .../.cursor/server_started.json')..."
exec npm run start
