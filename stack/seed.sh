#!/usr/bin/env bash
# Recreates the database from the pinned fixture bundle. Safe to re-run.
set -euo pipefail
cd "$(dirname "$0")/.."

set -a
# shellcheck disable=SC1091
. ./.env
set +a

compose=(docker compose --env-file .env -f stack/docker-compose.yml)

# The reset drops and recreates tables, which needs exclusive locks; a running backend
# holds sessions open, so it is stopped first.
"${compose[@]}" stop backend >/dev/null 2>&1 || true

"${compose[@]}" up -d --wait postgresql redis >/dev/null

"${compose[@]}" run --rm --no-deps --entrypoint python backend manage.py reset all -f

"${compose[@]}" up -d backend
