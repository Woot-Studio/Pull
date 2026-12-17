type HeaderReader = {
  get(name: string): string | null;
};

/**
 * Extracts the client IP address from reverse-proxy headers.
 *
 * Prefers single-value headers set by the edge proxy (`x-real-ip`,
 * `x-vercel-forwarded-for`) over `x-forwarded-for`, and reads the rightmost
 * hop when falling back to `x-forwarded-for` so a client-prepended
 * `X-Forwarded-For` value cannot spoof a fresh address per request.
 */
export function extractClientAddress(headers: HeaderReader): string | null {
  const realIp = headers.get("x-real-ip")?.trim();
  if (realIp) return realIp.slice(0, 128);

  const vercelForwarded = headers.get("x-vercel-forwarded-for")?.split(",")[0]?.trim();
  if (vercelForwarded) return vercelForwarded.slice(0, 128);

  const forwardedFor = headers.get("x-forwarded-for");
  if (!forwardedFor) return null;

  const hops = forwardedFor
    .split(",")
    .map((entry) => entry.trim())
    .filter(Boolean);
  const lastHop = hops.at(-1);
  return lastHop ? lastHop.slice(0, 128) : null;
}
