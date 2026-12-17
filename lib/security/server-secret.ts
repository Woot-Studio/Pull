import "server-only";

import { createHmac, randomBytes } from "node:crypto";

const EPHEMERAL_PROCESS_SECRET = randomBytes(32).toString("hex");

/**
 * Domain-separated server secret for pseudonymous HMAC keys (rate-limit buckets
 * and storefront engagement deduplication).
 *
 * Prefers `VIEWER_HASH_SECRET` (or `CRON_SECRET` / `SUPABASE_SERVICE_ROLE_KEY`)
 * so keys are deterministic across serverless instances, and falls back to a
 * per-process random secret rather than a public constant so external callers
 * cannot precompute victim buckets when optional env vars are unset.
 */
export function getServerHashSecret(domain: "rate-limit" | "viewer-key"): string {
  const baseSecret =
    process.env.VIEWER_HASH_SECRET?.trim() ||
    process.env.CRON_SECRET?.trim() ||
    process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ||
    EPHEMERAL_PROCESS_SECRET;

  return createHmac("sha256", baseSecret).update(`pull:${domain}`).digest("hex");
}
