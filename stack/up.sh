#!/usr/bin/env bash
# Brings up the suite's own stack and seeds it from the pinned fixture bundle.
set -euo pipefail
cd "$(dirname "$0")/.."

# A caller-supplied credential wins over an empty value in .env.
caller_osu_id="${OSU_CLIENT_ID-}"
caller_osu_secret="${OSU_CLIENT_SECRET-}"

if [ ! -f .env ]; then
    echo "Generating .env with fresh secrets"
    umask 077
    cat > .env <<EOF
BASE_URL=http://localhost:3000
API_URL=http://localhost:8000/api/v1
BACKEND_ISSUER=http://localhost:3000
SESSION_SECRET=$(openssl rand -hex 32)
JWT_SECRET_KEY=$(openssl rand -hex 32)
TEST_USER_ID=8990701
TEST_ADMIN_ID=4452992
POSTGRESQL_USERNAME=postgres
POSTGRESQL_PASSWORD=postgres
POSTGRESQL_DATABASE=graveboards_e2e
EOF
fi

set -a
# shellcheck disable=SC1091
. ./.env
set +a

OSU_CLIENT_ID="${caller_osu_id:-${OSU_CLIENT_ID-}}"
OSU_CLIENT_SECRET="${caller_osu_secret:-${OSU_CLIENT_SECRET-}}"

# The default stack runs offline: with no osu! credentials the backend previews a
# beatmapset from the stored snapshot. `NETWORK=1` opts into the live API, which the
# request submission path needs.
if [ "${NETWORK:-0}" != "1" ]; then
    OSU_CLIENT_ID=""
    OSU_CLIENT_SECRET=""
fi

# The bind-mounted instance directory is written by the container, so run it as the
# invoking user rather than leaving root-owned files in the checkout.
E2E_UID="$(id -u)"
E2E_GID="$(id -g)"

export OSU_CLIENT_ID OSU_CLIENT_SECRET E2E_UID E2E_GID

compose=(docker compose --env-file .env -f stack/docker-compose.yml)

# The suite uses fixed ports so .env and the tests agree. Fail early with a useful
# message instead of letting docker report a bind error after a long build.
if [ -z "$("${compose[@]}" ps -q frontend 2>/dev/null)" ]; then
    for port in 3000 8000; do
        if (exec 3<>"/dev/tcp/127.0.0.1/$port") 2>/dev/null; then
            echo "Port $port is already in use. Stop whatever owns it (a dev stack publishes 3000 and 8000) and re-run." >&2
            exit 1
        fi
    done
fi

mkdir -p stack/instance/logs stack/instance/audio/.tmp stack/instance/beatmaps

wait_healthy() {
    local service=$1
    local id

    for _ in $(seq 1 150); do
        id=$("${compose[@]}" ps -q "$service")
        if [ -n "$id" ] && [ "$(docker inspect --format '{{if .State.Health}}{{.State.Health.Status}}{{else}}{{.State.Status}}{{end}}' "$id")" = "healthy" ]; then
            return 0
        fi
        sleep 2
    done

    echo "$service did not become healthy:" >&2
    "${compose[@]}" logs --tail=60 "$service" >&2
    return 1
}

echo "Starting postgresql and redis"
"${compose[@]}" up -d postgresql redis
wait_healthy postgresql
wait_healthy redis

echo "Seeding"
stack/seed.sh

echo "Starting backend and frontend"
"${compose[@]}" up -d --build backend frontend
wait_healthy backend
wait_healthy frontend

echo "Stack ready: $BASE_URL (api $API_URL)"
