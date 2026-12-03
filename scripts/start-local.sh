#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
node scripts/init-local.mjs
export POSTGRES_PORT="$(node --env-file=.env -p 'new URL(process.env.DATABASE_URL).port || "5432"')"
if [[ "${1:-}" == "--host" ]]; then
  docker compose up -d --wait db
  npm ci
  npm run db:migrate
  node --env-file=.env scripts/seed-local.mjs
  exec npm run dev -- --hostname 127.0.0.1 --port "${WEB_PORT:-3000}"
fi
docker compose --profile local up -d --build --wait db web
docker compose logs --tail=20 web
