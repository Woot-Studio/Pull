import "server-only";

import { headers } from "next/headers";
import { extractClientAddress } from "@/lib/security/client-address";
import { getServerHashSecret } from "@/lib/security/server-secret";
import { deriveViewerKey } from "@/lib/security/viewer-key";

/**
 * Viewer key for the current request (see deriveViewerKey). Set
 * VIEWER_HASH_SECRET in production so keys remain deterministic across
 * serverless instances.
 */
export async function getRequestViewerKey() {
  const requestHeaders = await headers();
  return deriveViewerKey({
    address: extractClientAddress(requestHeaders),
    userAgent: requestHeaders.get("user-agent"),
    secret: getServerHashSecret("viewer-key"),
  });
}
