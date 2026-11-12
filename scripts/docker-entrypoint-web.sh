#!/usr/bin/env sh
set -eu
# Docker sets HOSTNAME to the container id; Next standalone binds to HOSTNAME unless overridden.
export HOSTNAME="${HOSTNAME:-0.0.0.0}"
export PORT="${PORT:-3000}"
exec node server.js
