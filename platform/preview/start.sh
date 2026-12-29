#!/usr/bin/env bash
# Starts the private preview: the local stack, the demo people and data, the application and the
# gateway. Safe to run again: the data is kept; `preview/start.sh --fresh` starts it over.
set -euo pipefail
cd "$(dirname "$0")/.."

if [ -n "${CODESPACE_NAME:-}" ]; then
  domain="${GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN:-app.github.dev}"
  export APP_ORIGIN="https://${CODESPACE_NAME}-3000.${domain}"
  export PREVIEW_MAIL_URL="https://${CODESPACE_NAME}-54324.${domain}"
else
  export APP_ORIGIN="${APP_ORIGIN:-http://localhost:3000}"
  export PREVIEW_MAIL_URL="http://127.0.0.1:54324"
fi
export NEXT_PUBLIC_APP_ENV=development DO_NOT_TRACK=1

# Opened a second time while it runs: nothing to start.
exec 9>/tmp/clipmode-preview.lock
flock -n 9 || { echo "The preview is already running or starting: ${APP_ORIGIN}/preview"; exit 0; }

# A space keeps the version it was made with, so each start takes what the branch has since.
if [ -n "${CODESPACE_NAME:-}" ] && [ -z "${PREVIEW_UPDATED:-}" ]; then
  before="$(git rev-parse HEAD)"
  git pull -q --ff-only || echo 'Could not fetch the newest version; starting the one that is here.'
  if [ "$(git rev-parse HEAD)" != "$before" ]; then
    git diff --quiet "$before" HEAD -- package-lock.json || npm ci --no-audit --no-fund
    git diff --quiet "$before" HEAD -- supabase/migrations preview/demo-data.ts || rm -f preview/.accounts.json
    PREVIEW_UPDATED=1 exec preview/start.sh "$@"
  fi
fi

[ -d node_modules ] || npm ci --no-audit --no-fund
if [ "${1:-}" = "--fresh" ]; then rm -f preview/.accounts.json; fi
for _ in $(seq 60); do docker info >/dev/null 2>&1 && break; sleep 1; done
echo 'Starting the database (the first time takes a few minutes)…'
npx supabase start 9>&- >/dev/null
npm run -s env:local
if [ ! -f preview/.accounts.json ]; then
  npx supabase db reset 9>&- >/dev/null
  DEMO_PASSWORD="demo-$(node -p "require('node:crypto').randomBytes(6).toString('hex')")" npx vitest run --config preview/vitest.config.ts
fi

set -a; . ./.env.local; set +a
export PREVIEW_STACK_URL="$SUPABASE_URL" SUPABASE_URL="$APP_ORIGIN" MAIL_PROVIDER=mailpit
[ -f .next/preview-build ] && [ "$(cat .next/preview-build)" = "$APP_ORIGIN $(git rev-parse HEAD)" ] || {
  npm run -s build
  echo "$APP_ORIGIN $(git rev-parse HEAD)" > .next/preview-build
}
trap 'kill 0' EXIT
# By name, not 127.0.0.1: with a number `next start` takes its own rewrites for another server's.
NODE_OPTIONS="--import file://$PWD/preview/reroute.mjs" npx next start -H localhost -p 3001 &
for _ in $(seq 60); do curl -fs -o /dev/null http://localhost:3001/login && break; sleep 1; done
# The first visit asks TikTok and Instagram for the clips' covers; asked here, they are ready before anyone looks.
curl -fs -m 20 -o /dev/null http://localhost:3001/ || true
node preview/gateway.mjs &
wait
