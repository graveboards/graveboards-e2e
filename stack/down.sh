#!/usr/bin/env bash
# Stops the stack and drops its volumes. The suite owns these; the dev stack is untouched.
set -euo pipefail
cd "$(dirname "$0")/.."

if [ ! -f .env ]; then
    echo "No .env, so there is no stack to stop."
    exit 0
fi

compose=(docker compose --env-file .env -f stack/docker-compose.yml)

"${compose[@]}" down --volumes --remove-orphans
