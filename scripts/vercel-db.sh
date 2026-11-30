#!/usr/bin/env bash
# Prepares the deploy database during the Vercel build: applies migrations and
# seeds it once. Runs only on Vercel and only when a database is configured, so
# local `npm run build` is untouched and a no-DB deploy stays in mock mode.
set -e

if [ -z "$VERCEL" ]; then
  echo "[vercel-db] not on Vercel — skipping database setup."
  exit 0
fi
if [ -z "$DATABASE_URL" ]; then
  echo "[vercel-db] no DATABASE_URL — mock-only deploy (staff + DB features disabled)."
  exit 0
fi

echo "[vercel-db] applying migrations…"
npx prisma migrate deploy

echo "[vercel-db] seeding (first deploy only)…"
npx tsx prisma/seed.ts
