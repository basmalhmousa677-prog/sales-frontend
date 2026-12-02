import { seeds, type SalesDb } from "./seed";

/**
 * In-memory mock database, one per company (tenant).
 * Lives on `globalThis` so it survives hot reloads in dev; resets when the server restarts.
 * REPLACE: when the FastAPI backend is ready, services/actions call the API instead and this file goes away.
 */
const store = globalThis as typeof globalThis & { __nawahSalesDbV2?: Record<string, SalesDb> };

export function getDb(companyId: string): SalesDb {
  store.__nawahSalesDbV2 ??= {};
  store.__nawahSalesDbV2[companyId] ??= (seeds[companyId] ?? seeds["noor-tech"])();
  return store.__nawahSalesDbV2[companyId];
}

/** "QT" → "QT-008" */
export function nextId(db: SalesDb, prefix: string) {
  db.counters[prefix] = (db.counters[prefix] ?? 0) + 1;
  return `${prefix}-${String(db.counters[prefix]).padStart(3, "0")}`;
}

export type { SalesDb };
