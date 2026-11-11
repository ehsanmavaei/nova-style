#!/usr/bin/env bash
# Start production stack in background for e2e / manual CI (log file for failures).
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

LOG="${CI_APP_LOG:-${ROOT}/ci-app.log}"
PID_FILE="${ROOT}/.ci-app.pid"

: >"$LOG"
npm run start:prod-stack >>"$LOG" 2>&1 &
echo $! >"$PID_FILE"
echo "ci-start-app: pid $(cat "$PID_FILE"), log $LOG"
