#!/usr/bin/env bash
# Prepares the deploy database during the Vercel build: applies migrations and
# seeds the demo data once. Runs only on Vercel and only when a database is
# configured, so local `npm run build` is untouched and a no-DB deploy stays
# in mock mode.
#
# Migrations need a DIRECT (non-pooled) connection: a pooled Neon/PgBouncer
# endpoint rejects the schema DDL that `prisma migrate deploy` runs, which is
# the usual reason a build "succeeds" but the database stays empty. We pick a
# direct URL from the connection vars the Neon/Vercel integrations expose, and
# otherwise derive one by dropping "-pooler" from the host of DATABASE_URL.
#
# Best-effort: a database error here never fails the build — the app falls back
# to mock mode at runtime so the demo still opens. If it is skipped, seed once
# manually:  DATABASE_URL="<direct url>" npx prisma migrate deploy
#            DATABASE_URL="<direct url>" npm run db:seed

set -u

if [ -z "${VERCEL:-}" ] || [ -z "${DATABASE_URL:-}" ]; then
  echo "[vercel-db] skipping database setup (not Vercel, or no DATABASE_URL)."
  exit 0
fi

# Prefer an explicit unpooled URL (Neon/Vercel set one of these); otherwise
# turn the pooled host into its direct form.
DIRECT_URL="${DATABASE_URL_UNPOOLED:-${POSTGRES_URL_NON_POOLING:-${DIRECT_DATABASE_URL:-}}}"
if [ -z "$DIRECT_URL" ]; then
  DIRECT_URL="${DATABASE_URL/-pooler./.}"
fi

echo "[vercel-db] applying migrations and seeding (direct connection)…"
if DATABASE_URL="$DIRECT_URL" npx prisma migrate deploy && DATABASE_URL="$DIRECT_URL" npx tsx prisma/seed.ts; then
  echo "[vercel-db] database ready."
else
  echo "[vercel-db] WARNING: migrate/seed failed — the app will serve demo data from mock mode."
fi
exit 0
