#!/bin/sh
set -e

# The backend's migrations create the schema, not the database; this makes sure the
# database exists before the first connection.
psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname postgres \
    -c "CREATE DATABASE \"$POSTGRES_DB\"" || true
