#!/usr/bin/env bash
# Prepares the deploy database during the Vercel build: applies migrations and
# seeds it once. Runs only on Vercel and only when a database is configured, so
# local `npm run build` is untouched and a no-DB deploy stays in mock mode.
#
# Best-effort: a database error here never fails the build (e.g. a pooled Neon
# URL rejects migrations). If it is skipped, run it once manually:
#   DATABASE_URL="<direct connection string>" npx prisma migrate deploy
#   DATABASE_URL="<direct connection string>" npm run db:seed

if [ -z "$VERCEL" ] || [ -z "$DATABASE_URL" ]; then
  echo "[vercel-db] skipping database setup (not Vercel, or no DATABASE_URL)."
  exit 0
fi

echo "[vercel-db] applying migrations and seeding…"
if npx prisma migrate deploy && npx tsx prisma/seed.ts; then
  echo "[vercel-db] database ready."
else
  echo "[vercel-db] WARNING: migrate/seed failed — seed it manually (see this script's header)."
fi
exit 0
