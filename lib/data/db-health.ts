/**
 * Runtime guard around the database source. `isDbEnabled()` only says a
 * DATABASE_URL is configured — it does not say the database is reachable or has
 * been migrated and seeded. On a fresh deploy (e.g. a Neon database whose
 * migrations never ran) a configured-but-empty database would make every read
 * throw and the demo accounts fail to open.
 *
 * `isDbReady()` checks once per process whether the database actually answers
 * with seeded data, caches the result, and lets callers fall back to the mock
 * backend when it does not. The check is cheap (one COUNT) and the cache means
 * a healthy database is probed only on the first request after a cold start.
 */
import { isDbEnabled } from "@/lib/data/db-source";
import { getDb } from "@/lib/db";

let ready: boolean | null = null;
let inflight: Promise<boolean> | null = null;

/** True when the database is configured, reachable and seeded (has catalog rows). */
export async function isDbReady(): Promise<boolean> {
  if (!isDbEnabled()) return false;
  if (ready !== null) return ready;
  if (inflight) return inflight;
  inflight = (async () => {
    try {
      ready = (await getDb().course.count()) > 0;
    } catch {
      // No tables, bad credentials, or the database is unreachable — serve mock.
      ready = false;
    }
    if (!ready) {
      console.warn("[db] database not ready (unmigrated, empty or unreachable) — serving demo data from mock mode.");
    }
    inflight = null;
    return ready;
  })();
  return inflight;
}

/** Forget the cached health result (after a seed, or to re-probe in tests). */
export function resetDbReady(): void {
  ready = null;
  inflight = null;
}
