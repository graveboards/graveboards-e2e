# graveboards-e2e

Black-box end-to-end suite for the Graveboards stack. Playwright drives the frontend and
the public API is called directly over HTTP, with no imports from either application
repository. It covers search, queues, requests, sessions, health, accessibility and
mobile, and runs in about a minute.

## Quick start

```bash
npm ci
npx playwright install --with-deps chromium
stack/up.sh
npx playwright test
```

`stack/up.sh` builds the suite's own stack, seeds it and waits for both services to
report healthy. It writes `.env` with fresh secrets on first run. `stack/down.sh` stops
the stack and removes its volumes.

## The stack

`stack/docker-compose.yml` is a separate compose project called `graveboards-e2e`. It
publishes only `:3000` and `:8000`, and `up.sh` refuses to start when either port is
taken, because a development stack publishes the same two.

- The frontend is built from the `production` target and runs `node server.js`.
- The backend runs `ENV=dev` with `DISABLE_SECURITY=false`, so authorization is real.
- Every background service except the queue request handler is disabled. The fetchers
  and the sweeper call the live osu! API and write to the database while tests run.
- `stack/bootstrap.e2e.yaml` seeds two identities, 4452992 (admin) and 8990701 (no
  roles). Both come from the beatmapset fixtures and already have a profile row, which
  the queue page needs. The file is mounted over `config/bootstrap.yaml`, a path the
  backend generates and does not track.
- `stack/instance/fixtures` holds the pinned fixture bundle: users, beatmapsets and
  tags. The backend gitignores `instance/`, so the suite carries its own copy. Queues
  and requests are generated on every seed and are not committed.

## Seeding

`stack/seed.sh` runs the backend's `manage.py reset all -f`, which rebuilds the schema,
seeds from the bundle and stamps the alembic revision. Tests create the rest of their
data through the API and delete what they create.

## Network tests

Specs tagged `@network` call the live osu! API and are excluded by default. They need
credentials and a stack started with `NETWORK=1`:

```bash
NETWORK=1 stack/up.sh
npm run test:network
```

Without credentials the backend previews a beatmapset from the stored snapshot, which is
why the preflight specs run offline.

## Authentication

Tests do not drive OAuth. The setup project mints both credentials itself.

The `session` cookie is an HS256 JWT signed with `SESSION_SECRET` carrying
`{userId, token, sub}` and valid for an hour. Server-side rendering reads `userId`. The
`token` inside it is a second HS256 JWT signed with `JWT_SECRET_KEY` carrying
`{sub, iss, iat, exp}`, where `iss` must equal the backend's `BASE_URL`. The frontend
forwards that token as `Authorization: Bearer`, and the backend authorizes against its
`sub`.

Holding both secrets lets the suite run with security enabled instead of through the
dev-identity fallback. Against an environment whose secrets we do not hold, the suite
cannot authenticate, and no OAuth path is implemented yet.

## Environment

Names only; `.env.example` is the reference. `BASE_URL`, `API_URL`, `SESSION_SECRET`,
`JWT_SECRET_KEY`, `BACKEND_ISSUER`, `TEST_USER_ID`, `TEST_ADMIN_ID`, plus the
`POSTGRESQL_*` values consumed by the compose file.

## Writing tests

`pages/` holds locators and user actions; specs hold the assertions, so a failure names
the behaviour that broke rather than the selector that missed.

Locators follow the order the app's own accessibility suggests: `getByRole` with an
accessible name, then `getByLabel` for fields, then `getByText` for stable copy.
Placeholder, CSS and test id selectors are a last resort and carry a comment saying why.
A flow that cannot be reached accessibly gets one small PR adding a name or a test id,
not a workaround here.

Assertions use web-first matchers (`toBeVisible`, `toHaveURL`, `toHaveCount`) and never
fixed sleeps. Tests create their own data through the API, with names unique to the
worker, and delete it afterwards.

## CI

`.github/workflows/e2e.yml` runs on push to `master`, on pull requests and manually
(`workflow_dispatch`, with optional frontend/backend ref overrides). It
checks out this repository next to `graveboards-frontend` and `graveboards-backend`,
because the compose build contexts are sibling paths. Then it starts and seeds the
stack, runs the suite, uploads `playwright-report/` and `test-results/` on failure and
`junit.xml` always, and tears the stack down.

All three repositories are public, so the default workflow token covers the checkouts.
Manual runs also execute the `@network` specs when `OSU_CLIENT_ID` and
`OSU_CLIENT_SECRET` are present.
